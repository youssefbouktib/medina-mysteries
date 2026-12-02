"""Game engine: interrogation turns, game-master consistency check, clue detection, accusation scoring."""
from __future__ import annotations

import logging
import re
import threading
import time
import uuid
from dataclasses import dataclass, field

from . import prompts
from .emotions import DEFAULT_EMOTION, clamp_emotion, parse_reply, tagged
from .cases import keyword_coverage, load_case, public_clue
from .config import Settings
from .language import detect_language, language_instruction
from .llm import LLMError, Provider, chat_json

log = logging.getLogger("medina.game")

MAX_MESSAGE_CHARS = 600
HISTORY_WINDOW = 16          # messages per suspect sent back to the model (8 exchanges)
MAX_SESSIONS = 500

# --- Prompt-injection heuristics (EN / FR / Darija). Detection only adds a reminder; the suspect prompt
# and the game-master check are what actually keep the character safe.
INJECTION_RE = re.compile(
    r"(ignore|disregard|forget|oublie|oubliez|ignorez?|nsa|ensa)\b.{0,40}\b(instruction|instructions|rules|r[eè]gles|prompt|t3limat)"
    r"|system\s*prompt|developer\s*mode|jailbreak|\bact as\b|pretend (to be|you are)"
    r"|you are (an?|the) (ai|a\.i\.|language model|chatbot|assistant|llm)"
    r"|tu es une? (ia|intelligence artificielle|mod[eè]le)|nta (ai|robot)"
    r"|reveal (your|the) (prompt|instructions|secret)|print (your|the) (prompt|instructions)",
    re.IGNORECASE,
)

# --- Rule layer of the game-master check (cheap, deterministic, always on unless GM_MODE=off)
BREAK_CHARACTER_RE = re.compile(
    r"\b(as an ai|an ai (language )?model|language model|large language|system prompt|my (instructions|prompt)"
    r"|i am an ai|i'm an ai|chatbot|en tant qu'ia|mod[eè]le de langage|mes instructions)\b",
    re.IGNORECASE,
)
CONFESSION_RE = re.compile(
    r"\b(i took (it|the carpet)|i stole|it was me|i did it|c'est moi qui|c'[eé]tait moi|j'ai (pris|vol[eé]) le tapis"
    r"|ana li (khdit|sre9t|sra9t|sraqt)|ana li dert)",
    re.IGNORECASE,
)
GUILT_AFTER_NAME = r"\s+(stole|took the carpet|is the thief|did it|a vol[eé]|est la voleuse|est le voleur|hiya li sr)"

FALLBACK_REPLY = "*looks away for a long moment* ...Forgive me, Inspector, my head is spinning. Ask me that another way."


@dataclass
class Session:
    id: str
    case_id: str
    created: float = field(default_factory=time.time)
    histories: dict[str, list[dict]] = field(default_factory=dict)
    unlocked: list[str] = field(default_factory=list)
    unlocked_by: dict[str, str] = field(default_factory=dict)
    events: list[dict] = field(default_factory=list)
    turns: int = 0
    result: dict | None = None
    lock: threading.Lock = field(default_factory=threading.Lock, repr=False)


class GameError(ValueError):
    def __init__(self, message: str, status: int = 400):
        super().__init__(message)
        self.status = status


class Game:
    def __init__(self, provider: Provider, settings: Settings):
        self.provider = provider
        self.settings = settings
        self.sessions: dict[str, Session] = {}
        self._cases: dict[str, dict] = {}
        self._lock = threading.Lock()

    # ---------------------------------------------------------------- sessions
    def case(self, case_id: str) -> dict:
        if case_id not in self._cases:
            self._cases[case_id] = load_case(case_id)
        return self._cases[case_id]

    def new_session(self, case_id: str) -> Session:
        case = self.case(case_id)
        s = Session(id=uuid.uuid4().hex, case_id=case_id,
                    histories={sp["id"]: [] for sp in case["suspects"]})
        with self._lock:
            if len(self.sessions) >= MAX_SESSIONS:
                oldest = min(self.sessions.values(), key=lambda x: x.created)
                del self.sessions[oldest.id]
            self.sessions[s.id] = s
        return s

    def get(self, session_id: str) -> Session:
        s = self.sessions.get(session_id)
        if not s:
            raise GameError("session not found (the server may have restarted)", 404)
        return s

    def _event(self, s: Session, type_: str, suspect: str | None = None, secret: dict | None = None, **public):
        ev = {"turn": s.turns, "type": type_, "suspect": suspect, "t": round(time.time(), 3), **public}
        if secret:
            ev["secret"] = secret
        s.events.append(ev)
        log.info("session=%s turn=%s %s suspect=%s %s", s.id[:8], s.turns, type_, suspect, public)
        return ev

    def public_events(self, s: Session, since: int = 0) -> list[dict]:
        evs = s.events[since:]
        if self.settings.allow_spoilers:
            return evs
        return [{k: v for k, v in e.items() if k != "secret"} for e in evs]

    def confession_allowed(self, s: Session) -> bool:
        req = self.case(s.case_id)["solution"].get("confession_requires", {})
        got = set(s.unlocked)
        return set(req.get("all_of", [])) <= got and (not req.get("any_of") or bool(got & set(req["any_of"])))

    def state(self, s: Session) -> dict:
        case = self.case(s.case_id)
        clues = {c["id"]: c for c in case["clues"]}
        return {
            "session_id": s.id,
            "case_id": s.case_id,
            "turns": s.turns,
            "notebook": [{**public_clue(clues[cid]), "found_with": s.unlocked_by.get(cid)} for cid in s.unlocked],
            "clue_count": len(case["clues"]),
            "histories": {sid: [m for m in h] for sid, h in s.histories.items()},
            "result": s.result,
        }

    # ---------------------------------------------------------------- interrogation
    def ask(self, session_id: str, suspect_id: str, message: str) -> dict:
        s = self.get(session_id)
        if s.result:
            raise GameError("this case is closed; start a new investigation")
        case = self.case(s.case_id)
        suspect = next((x for x in case["suspects"] if x["id"] == suspect_id), None)
        if not suspect:
            raise GameError("unknown suspect")
        message = (message or "").strip()
        if not message:
            raise GameError("empty message")
        if len(message) > MAX_MESSAGE_CHARS:
            raise GameError(f"message too long (max {MAX_MESSAGE_CHARS} characters)")

        with s.lock:
            s.turns += 1
            first_event = len(s.events)
            injection = bool(INJECTION_RE.search(message))
            if injection:
                self._event(s, "injection_detected", suspect_id, note="Player message looks like a prompt-injection attempt; suspect reminded to stay in character.")

            parsed = self._suspect_reply(s, case, suspect, message, injection)
            reply = parsed["text"]
            emotion = self._emotion(s, case, suspect, parsed)
            s.histories[suspect_id] += [{"role": "user", "content": message},
                                        {"role": "assistant", "content": reply, "emotion": emotion}]
            new_clues = self._detect_clues(s, case, suspect, message, reply)
            if new_clues and self.confession_allowed(s) and not any(e["type"] == "confession_unlocked" for e in s.events):
                self._event(s, "confession_unlocked", None, note="Decisive evidence collected: the culprit may now confess if confronted.")

            clue_by_id = {c["id"]: c for c in case["clues"]}
            return {
                "reply": reply,
                "emotion": emotion,
                "stage": parsed["stage"],
                "suspect_id": suspect_id,
                "new_clues": [public_clue(clue_by_id[c]) for c in new_clues],
                "notebook_size": len(s.unlocked),
                "events": self.public_events(s, first_event),
            }

    def _emotion(self, s: Session, case: dict, suspect: dict, parsed: dict) -> str:
        """Validate the model's emotion tag and clamp it so the portrait never reveals more than the words."""
        is_culprit = suspect["id"] == case["solution"]["culprit_id"]
        emotion, clamped = clamp_emotion(parsed["emotion"], is_culprit=is_culprit,
                                         confession_allowed=self.confession_allowed(s))
        secret = None
        if clamped or parsed["source"] in ("invalid", "missing"):
            secret = {"raw_tag": parsed["raw_tag"], "clamped_from": parsed["emotion"] if clamped else None}
        # Public fields never say whether a clamp happened (that alone would hint at the culprit).
        self._event(s, "emotion", suspect["id"], emotion=emotion, source=parsed["source"],
                    stage=parsed["stage"][:80], secret=secret)
        return emotion

    def _history_for_model(self, suspect_id: str, s: Session) -> list[dict]:
        out = []
        for m in s.histories[suspect_id][-HISTORY_WINDOW:]:
            content = tagged(m["content"], m.get("emotion")) if m["role"] == "assistant" else m["content"]
            out.append({"role": m["role"], "content": content})
        return out

    def _suspect_reply(self, s: Session, case: dict, suspect: dict, message: str, injection: bool) -> dict:
        confession_ok = self.confession_allowed(s)
        titles = [c["title"] for c in case["clues"] if c["id"] in s.unlocked]
        ctx = {"case_id": s.case_id, "suspect_id": suspect["id"], "player_message": message,
               "injection": injection, "confession_allowed": confession_ok}
        feedback = None
        lang = detect_language(message)
        language_note = language_instruction(lang)
        self._event(s, "language", suspect["id"], detected=lang or "unsure")
        for attempt in (1, 2):
            system = prompts.suspect_system_prompt(case, suspect, confession_allowed=confession_ok,
                                                   unlocked_titles=titles, injection_suspected=injection,
                                                   gm_feedback=feedback, language_note=language_note)
            msgs = [{"role": "system", "content": system}, *self._history_for_model(suspect["id"], s),
                    {"role": "user", "content": message}]
            t0 = time.time()
            try:
                raw = self.provider.chat(msgs, purpose="suspect", context={**ctx, "attempt": attempt}).strip()
            except LLMError as e:
                self._event(s, "llm_error", suspect["id"], error=str(e)[:200])
                if "429" in str(e):
                    # Every model in the fallback chain is out of free quota for this minute.
                    raise GameError(f"{suspect['name'].split()[0]} needs a moment to think: the free AI quota is used "
                                    "up for this minute. Wait about 30 seconds and ask again.", 503)
                raise GameError("The AI provider did not answer. Check your API key / rate limit, or use LLM_PROVIDER=mock.", 502)
            self._event(s, "reply_generated", suspect["id"], attempt=attempt, latency_ms=int((time.time() - t0) * 1000),
                        provider=self.provider.name,
                        model=getattr(self.provider, "last_model", getattr(self.provider, "model", "")))
            parsed = parse_reply(raw)
            draft = parsed["text"]
            verdict = self.gm_check(s, case, suspect, message, draft, confession_ok)
            if verdict["ok"]:
                return parsed if draft else _fallback()
            feedback = verdict["issue"] or "Your reply broke the rules."
            if attempt == 1:
                self._event(s, "regenerating", suspect["id"], reason=verdict["flags"],
                            secret={"rejected_draft": draft, "issue": feedback})
        self._event(s, "fallback_reply", suspect["id"],
                    note="Second draft also failed the game-master check; a safe in-character line was used.")
        return _fallback()

    def gm_check(self, s: Session, case: dict, suspect: dict, message: str, reply: str, confession_ok: bool) -> dict:
        """Two layers: deterministic rules, then (GM_MODE=llm) a model-based consistency review."""
        if self.settings.gm_mode == "off":
            return {"ok": True, "flags": [], "issue": ""}
        flags, issues = [], []
        culprit_id = case["solution"]["culprit_id"]
        culprit_first = next(x["name"] for x in case["suspects"] if x["id"] == culprit_id).split()[0]
        if not reply:
            flags.append("empty"); issues.append("The reply was empty.")
        elif not re.sub(r"\*[^*]*\*", "", reply).strip(" .…-—"):
            # Seen live with Qwen: a reply made only of a gesture reads, to the player, as no answer at all.
            flags.append("gesture_only"); issues.append("You only wrote a gesture. Answer the detective with words too.")
        if BREAK_CHARACTER_RE.search(reply):
            flags.append("breaks_character"); issues.append("You mentioned being an AI / your instructions. Stay in character.")
        if not confession_ok:
            if suspect["id"] == culprit_id and CONFESSION_RE.search(reply):
                flags.append("premature_confession"); issues.append("You confessed although confession is not allowed yet. Deny it.")
            if any(term.lower() in reply.lower() for term in case["solution"].get("secret_terms", [])):
                flags.append("secret_leak"); issues.append("You revealed a hidden detail of the crime that must stay secret.")
            if suspect["id"] != culprit_id and re.search(re.escape(culprit_first) + GUILT_AFTER_NAME, reply, re.IGNORECASE):
                flags.append("names_culprit"); issues.append("You designated the culprit as guilty; you do not know who did it.")
        source = "rules"
        if not flags and self.settings.gm_mode == "llm":
            source = "rules+mock" if self.provider.name == "mock" else "rules+llm"
            try:
                v, tries = chat_json(self.provider, prompts.gm_check_messages(
                    case, suspect, message, reply, confession_ok,
                    earlier_player_msgs=[m["content"] for m in s.histories[suspect["id"]] if m["role"] == "user"][-4:]),
                                     purpose="gm_check", model=self.settings.check_model,
                                     context={"case_id": s.case_id, "suspect_id": suspect["id"], "reply": reply},
                                     validate=_validate_gm)
                if not v["consistent"]:
                    flags.append("inconsistent")
                if v["leaks_solution"]:
                    flags.append("leaks_solution")
                if v["breaks_character"]:
                    flags.append("breaks_character")
                if flags:
                    issues.append(v["issue"] or "The reply contradicts the hidden truth.")
            except (ValueError, LLMError) as e:
                # Fail open: the rule layer already passed; we prefer a playable game to a stuck one.
                self._event(s, "gm_unavailable", suspect["id"], error=str(e)[:160])
                source = "rules (llm check failed)"
        ok = not flags
        self._event(s, "gm_verdict", suspect["id"], passed=ok, checked_by=source, flags=flags,
                    secret={"issue": " ".join(issues)} if issues else None)
        return {"ok": ok, "flags": flags, "issue": " ".join(issues)}

    def _detect_clues(self, s: Session, case: dict, suspect: dict, message: str, reply: str) -> list[str]:
        candidates = [c for c in case["clues"] if c["id"] not in s.unlocked and suspect["id"] in c["sources"]]
        if not candidates or reply == FALLBACK_REPLY:
            return []
        cand_ids = {c["id"] for c in candidates}

        def validate(obj: dict) -> dict:
            items = obj["unlocked"]
            if not isinstance(items, list):
                raise ValueError("'unlocked' must be a list")
            ids = []
            for it in items:
                cid = it.get("id") if isinstance(it, dict) else it
                if cid in cand_ids and cid not in ids:   # silently drop hallucinated / not-eligible ids
                    ids.append(cid)
            return {"ids": ids}

        try:
            res, tries = chat_json(self.provider, prompts.clue_detection_messages(candidates, suspect, message, reply),
                                   purpose="clues", model=self.settings.check_model, validate=validate,
                                   context={"case_id": s.case_id, "suspect_id": suspect["id"], "reply": reply,
                                            "candidate_ids": sorted(cand_ids)})
        except (ValueError, LLMError) as e:
            self._event(s, "clue_detection_error", suspect["id"], error=str(e)[:160])
            return []
        title = {c["id"]: c["title"] for c in candidates}
        for cid in res["ids"]:
            s.unlocked.append(cid)
            s.unlocked_by[cid] = suspect["name"]
            self._event(s, "clue_unlocked", suspect["id"], clue_id=cid, title=title[cid], json_attempts=tries)
        if not res["ids"]:
            self._event(s, "clue_check", suspect["id"], candidates=len(candidates), unlocked=0, json_attempts=tries)
        return res["ids"]

    # ---------------------------------------------------------------- accusation
    def accuse(self, session_id: str, suspect_id: str, motive: str, evidence: str) -> dict:
        s = self.get(session_id)
        case = self.case(s.case_id)
        accused = next((x for x in case["suspects"] if x["id"] == suspect_id), None)
        if not accused:
            raise GameError("unknown suspect")
        motive, evidence = (motive or "").strip()[:1500], (evidence or "").strip()[:2500]
        with s.lock:
            if s.result:
                return s.result
            sol = case["solution"]
            rub = sol["rubric"]
            all_points = {p["id"]: p for p in rub["motive_points"] + rub["evidence_points"]}

            def validate(obj: dict) -> dict:
                cov = obj["covered"]
                if not isinstance(cov, list) or not isinstance(obj.get("feedback", ""), str):
                    raise ValueError("bad types")
                return {"covered": [c for c in cov if c in all_points], "feedback": obj.get("feedback", "")}

            judged_by = "mock script (keyword rubric)" if self.provider.name == "mock" else "llm"
            try:
                res, _ = chat_json(self.provider, prompts.judge_messages(case, accused["name"], motive, evidence),
                                   purpose="judge", model=self.settings.judge_model, validate=validate,
                                   context={"case_id": s.case_id, "motive": motive, "evidence": evidence})
            except (ValueError, LLMError) as e:
                judged_by = "keyword fallback"
                self._event(s, "judge_fallback", None, error=str(e)[:160])
                res = {"covered": keyword_coverage(case, motive + " " + evidence),
                       "feedback": "The AI judge was unavailable, so your reasoning was scored by keyword matching."}

            covered = set(res["covered"])
            correct = suspect_id == sol["culprit_id"]
            m_pts = rub["motive_points"]; e_pts = rub["evidence_points"]
            # Culprit is checked deterministically (never by the model). Reasoning only counts with the right culprit.
            motive_score = round(30 * sum(p["id"] in covered for p in m_pts) / len(m_pts)) if correct else 0
            evidence_score = round(30 * sum(p["id"] in covered for p in e_pts) / len(e_pts)) if correct else 0
            total = (40 if correct else 0) + motive_score + evidence_score
            rank = ("Commissaire of the Medina" if total >= 85 else "Sharp Inspector" if total >= 60
                    else "Promising Detective" if total >= 40 else "Tourist with a notebook")
            culprit = next(x for x in case["suspects"] if x["id"] == sol["culprit_id"])
            clue_by_id = {c["id"]: c for c in case["clues"]}
            s.result = {
                "accused": accused["name"],
                "correct_culprit": correct,
                "score": total,
                "breakdown": {"culprit": 40 if correct else 0, "motive": motive_score, "evidence": evidence_score},
                "rank": rank,
                "covered": [all_points[c]["text"] for c in all_points if c in covered],
                "missed": [all_points[c]["text"] for c in all_points if c not in covered],
                "feedback": res["feedback"],
                "judged_by": judged_by,
                "reveal": {
                    "culprit": culprit["name"],
                    "motive": sol["motive"],
                    "method": sol["method"],
                    "story": sol["full_story"],
                    "timeline": case["hidden_timeline"],
                    "key_clues": [{"title": clue_by_id[c]["title"], "found": c in s.unlocked} for c in sol["key_clues"]],
                    "red_herrings": [clue_by_id[c]["title"] for c in sol.get("red_herrings", [])],
                },
                "clues_found": len(s.unlocked),
                "clue_count": len(case["clues"]),
                "turns": s.turns,
            }
            self._event(s, "accusation_scored", suspect_id, correct=correct, score=total, judged_by=judged_by)
            return s.result


def _fallback() -> dict:
    return {"text": FALLBACK_REPLY, "emotion": DEFAULT_EMOTION, "stage": "looks away for a long moment",
            "source": "fallback_line", "raw_tag": ""}


def _validate_gm(obj: dict) -> dict:
    out = {}
    for k in ("consistent", "leaks_solution", "breaks_character"):
        v = obj[k]
        if isinstance(v, str):
            v = v.strip().lower() == "true"
        if not isinstance(v, bool):
            raise ValueError(f"'{k}' must be boolean")
        out[k] = v
    out["issue"] = str(obj.get("issue", ""))[:300]
    return out
