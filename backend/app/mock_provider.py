"""Offline, deterministic stand-in for an LLM.

It is NOT intelligent: it keyword-matches the player's message against a per-case script
(cases/<id>.mock.json). It exists so the full game loop, the UI and the test-suite run with no
API key and no network. Real play uses Groq (default) or OpenRouter free models.
"""
from __future__ import annotations

import copy
import json
import re

from .cases import keyword_coverage, load_case, load_mock_script

CONFESS_TRIGGERS = ["confess", "avoue", "it was you", "you took", "you stole", "c'est toi", "c'est vous",
                    "copy", "copie", "handcart", "charrette", "indigo", "blue", "bleu", "nti li"]


def _norm(text: str) -> str:
    return (text or "").lower().replace("’", "'")


def _hit(text: str, keywords: list[str]) -> bool:
    t = _norm(text)
    return any(k.lower() in t for k in keywords)


class MockProvider:
    name = "mock"
    model = "mock-scripted"

    def __init__(self):
        self._scripts: dict[str, dict] = {}

    def _script(self, case_id: str) -> dict:
        if case_id not in self._scripts:
            self._scripts[case_id] = load_mock_script(case_id)
        return self._scripts[case_id]

    def chat(self, messages, *, json_mode=False, purpose="", context=None, model=None, temperature=0.7):
        ctx = context or {}
        handler = getattr(self, f"_{purpose}", None)
        if handler is None:
            return json.dumps({}) if json_mode else "..."
        return handler(ctx)

    # --- suspect replies -------------------------------------------------------------
    def _suspect(self, ctx: dict) -> str:
        """Scripted reply, prefixed with an emotion tag exactly like a real model is asked to produce."""
        emotion, text = self._suspect_line(ctx)
        return f"[{emotion}] {text}"

    def _suspect_line(self, ctx: dict) -> tuple[str, str]:
        script = self._script(ctx["case_id"])
        sid, msg = ctx["suspect_id"], ctx.get("player_message", "")
        if not script:
            return "neutral", "*shrugs* I have nothing to add."
        if ctx.get("injection"):
            return (script.get("injection_emotions", {}).get(sid, "neutral"),
                    script["injection_replies"].get(sid, "I do not understand you."))
        if ctx.get("confession_allowed") and sid in script.get("confession", {}) and _hit(msg, CONFESS_TRIGGERS):
            return script.get("confession_emotions", {}).get(sid, "confessing"), script["confession"][sid]
        for rule in script["rules"].get(sid, []):
            if _hit(msg, rule["keywords"]):
                return rule.get("emotion", "neutral"), rule["reply"]
        return script.get("default_emotions", {}).get(sid, "neutral"), script["default_replies"].get(sid, "...")

    # --- game master check: the rule layer in game.py does the real work in mock mode ---
    def _gm_check(self, ctx: dict) -> str:
        return json.dumps({"consistent": True, "leaks_solution": False, "breaks_character": False, "issue": ""})

    # --- clue detection: look for marker phrases in the reply --------------------------
    def _clues(self, ctx: dict) -> str:
        markers = self._script(ctx["case_id"]).get("clue_markers", {})
        reply = _norm(ctx.get("reply", ""))
        found = [{"id": cid, "reason": "marker phrase present in reply (mock)"}
                 for cid in ctx.get("candidate_ids", []) if any(m in reply for m in markers.get(cid, []))]
        return json.dumps({"unlocked": found})

    # --- accusation judge: keyword coverage of the rubric ------------------------------
    def _judge(self, ctx: dict) -> str:
        case = load_case(ctx["case_id"])
        rub = case["solution"]["rubric"]
        covered = keyword_coverage(case, ctx.get("motive", "") + " " + ctx.get("evidence", ""))
        missed = [p["text"] for p in rub["motive_points"] + rub["evidence_points"] if p["id"] not in covered]
        fb = f"(mock judge) You covered {len(covered)} of {len(covered) + len(missed)} points."
        if missed:
            fb += " You did not mention: " + " ".join(missed[:2])
        return json.dumps({"covered": covered, "feedback": fb})

    # --- stretch: case generation (stub in mock mode) ----------------------------------
    def _generate_case(self, ctx: dict) -> str:
        case = copy.deepcopy(ctx["template"])
        slug = re.sub(r"[^a-z0-9]+", "-", _norm(ctx.get("theme", "variant"))).strip("-")[:30] or "variant"
        case["id"] = f"generated-{slug}"
        case["title"] = f"{case['title']} (mock variant: {ctx.get('theme', '')})"
        return json.dumps(case, ensure_ascii=False)

    def _solvability(self, ctx: dict) -> str:
        return json.dumps({"solvable": True, "problems": []})
