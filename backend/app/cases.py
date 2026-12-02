"""Loading, validating and redacting case files.

The full case file (culprit, timeline, secrets) never leaves the server. ``public_case`` builds the
only view the browser receives.
"""
from __future__ import annotations

import json
import re
from pathlib import Path

from .config import CASES_DIR

ID_RE = re.compile(r"^[a-z0-9][a-z0-9-]{1,60}$")


class CaseError(ValueError):
    pass


def validate_case(case: dict) -> dict:
    """Structural + solvability checks. Raises CaseError with every problem found."""
    errors: list[str] = []

    def need(obj: dict, keys: list[str], where: str):
        for k in keys:
            if k not in obj or obj[k] in (None, "", []):
                errors.append(f"{where}: missing '{k}'")

    need(case, ["id", "title", "briefing", "setting", "crime", "suspects", "clues", "solution", "hidden_timeline"], "case")
    if errors:
        raise CaseError("; ".join(errors))
    if not ID_RE.match(str(case["id"])):
        errors.append("case: id must be lowercase letters, digits and dashes")

    suspects = case["suspects"]
    if not (3 <= len(suspects) <= 6):
        errors.append("case: needs 3 to 6 suspects")
    sids = [s.get("id") for s in suspects]
    if len(set(sids)) != len(sids):
        errors.append("case: duplicate suspect ids")
    for s in suspects:
        need(s, ["id", "name", "role", "public_bio", "personality", "speaking_style", "knows", "secrets", "opening_line"], f"suspect {s.get('id')}")
        for sec in s.get("secrets", []):
            need(sec, ["id", "truth", "lie", "cracks_when"], f"secret {sec.get('id')}")

    clues = case["clues"]
    if not (4 <= len(clues) <= 10):
        errors.append("case: needs 4 to 10 clues")
    cids = {c.get("id") for c in clues}
    for c in clues:
        need(c, ["id", "title", "description", "sources", "unlock_condition"], f"clue {c.get('id')}")
        for src in c.get("sources", []):
            if src not in sids:
                errors.append(f"clue {c.get('id')}: unknown source suspect '{src}'")

    sol = case["solution"]
    need(sol, ["culprit_id", "motive", "method", "key_clues", "full_story", "rubric"], "solution")
    if sol.get("culprit_id") not in sids:
        errors.append("solution: culprit_id is not a suspect")
    for cid in sol.get("key_clues", []) + sol.get("red_herrings", []):
        if cid not in cids:
            errors.append(f"solution: unknown clue '{cid}'")
    if len(sol.get("key_clues", [])) < 2:
        errors.append("solution: at least 2 key clues are needed for a fair mystery")
    if not sol.get("red_herrings"):
        errors.append("solution: at least one red herring is required")
    req = sol.get("confession_requires", {})
    for cid in req.get("all_of", []) + req.get("any_of", []):
        if cid not in cids:
            errors.append(f"solution.confession_requires: unknown clue '{cid}'")
    rub = sol.get("rubric", {})
    if not rub.get("motive_points") or not rub.get("evidence_points"):
        errors.append("solution.rubric: needs motive_points and evidence_points")

    if errors:
        raise CaseError("; ".join(errors))
    return case


def load_case(case_id: str, cases_dir: Path = CASES_DIR) -> dict:
    if not ID_RE.match(case_id):
        raise CaseError("bad case id")
    path = cases_dir / f"{case_id}.json"
    if not path.exists():
        raise CaseError(f"case '{case_id}' not found")
    return validate_case(json.loads(path.read_text(encoding="utf-8")))


def load_mock_script(case_id: str, cases_dir: Path = CASES_DIR) -> dict:
    path = cases_dir / f"{case_id}.mock.json"
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}


def list_cases(cases_dir: Path = CASES_DIR) -> list[dict]:
    out = []
    for p in sorted(cases_dir.glob("*.json")):
        if p.name.endswith(".mock.json"):
            continue
        try:
            c = load_case(p.stem, cases_dir)
        except (CaseError, json.JSONDecodeError):
            continue
        out.append({"id": c["id"], "title": c["title"], "city": c["setting"].get("city", ""),
                    "generated": bool(c.get("generated"))})
    return out


def public_case(case: dict) -> dict:
    """The ONLY case data sent to the browser: no culprit, secrets, timeline or clue conditions."""
    return {
        "id": case["id"],
        "title": case["title"],
        "language_hint": case.get("language_hint", ""),
        "setting": case["setting"],
        "briefing": case["briefing"],
        "crime": {"what": case["crime"].get("what", ""), "discovered": case["crime"].get("discovered", ""),
                  "public_facts": case["crime"].get("public_facts", [])},
        "suspects": [
            {k: s.get(k) for k in ("id", "name", "role", "age", "avatar", "public_bio", "opening_line")}
            for s in case["suspects"]
        ],
        "clue_count": len(case["clues"]),
    }


def keyword_coverage(case: dict, text: str) -> list[str]:
    """Deterministic rubric matching, used by the mock judge and as the fallback if the LLM judge fails."""
    t = (text or "").lower()
    rub = case["solution"]["rubric"]
    return [p["id"] for p in rub["motive_points"] + rub["evidence_points"]
            if any(k.lower() in t for k in p["keywords"])]


def public_clue(clue: dict) -> dict:
    return {k: clue.get(k) for k in ("id", "title", "description", "timeline")}
