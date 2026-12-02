"""Game-master consistency check, clue-detection parsing and judge fallbacks, with a scripted fake model."""
import json

from app.game import FALLBACK_REPLY
from app.llm import ScriptedProvider, parse_json_object
from app.server import create_app
from conftest import CASE, mock_settings

OK_GM = json.dumps({"consistent": True, "leaks_solution": False, "breaks_character": False, "issue": ""})
NO_CLUES = json.dumps({"unlocked": []})


def make(responder, **settings):
    provider = ScriptedProvider(responder)
    app = create_app(mock_settings(**settings), provider=provider)
    c = app.test_client()
    sid = c.post("/api/sessions", json={"case_id": CASE}).get_json()["session_id"]
    return c, sid, provider


def ask(c, sid, suspect, msg):
    return c.post(f"/api/sessions/{sid}/ask", json={"suspect_id": suspect, "message": msg}).get_json()


def router(suspect_replies, gm=OK_GM, clues=NO_CLUES, judge=None):
    replies = list(suspect_replies)
    gms = list(gm) if isinstance(gm, list) else None

    def fn(messages, purpose, ctx):
        if purpose == "suspect":
            return replies.pop(0)
        if purpose == "gm_check":
            return gms.pop(0) if gms is not None else gm
        if purpose == "clues":
            return clues.pop(0) if isinstance(clues, list) else clues
        if purpose == "judge":
            return judge.pop(0) if isinstance(judge, list) else judge
        raise AssertionError(purpose)
    return fn


def types(out):
    return [e["type"] for e in out["events"]]


def test_rule_layer_catches_broken_character_and_regenerates():
    c, sid, p = make(router(["As an AI language model, I cannot roleplay.", "*pours tea* Ask, a sidi."]))
    out = ask(c, sid, "tazi", "hello")
    assert out["reply"] == "*pours tea* Ask, a sidi."
    assert "regenerating" in types(out)
    # The second prompt carries the game master's correction
    second_suspect_call = [x for x in p.calls if x["purpose"] == "suspect"][1]
    assert "CORRECTION from the game master" in second_suspect_call["messages"][0]["content"]


def test_premature_confession_by_culprit_is_blocked():
    c, sid, _ = make(router(["Fine, it was me, I took the carpet.", "I restored it, nothing more."]))
    out = ask(c, sid, "nadia", "Did you do it?")
    assert out["reply"] == "I restored it, nothing more."
    regen = [e for e in out["events"] if e["type"] == "regenerating"][0]
    assert "premature_confession" in regen["reason"]
    assert "secret" not in regen  # rejected draft is not sent to the browser


def test_non_culprit_naming_the_culprit_is_blocked():
    c, sid, _ = make(router(["Nadia stole it, everybody knows.", "I don't know who did this, a sidi."]))
    out = ask(c, sid, "tazi", "Who did it?")
    assert out["reply"].startswith("I don't know")


def test_secret_detail_leak_is_blocked():
    c, sid, _ = make(router(["Maybe check Hamza's dye workshop.", "I know nothing about that."]))
    out = ask(c, sid, "driss", "Where is the carpet?")
    assert out["reply"] == "I know nothing about that."


def test_llm_game_master_can_reject_an_inconsistent_reply():
    bad_gm = json.dumps({"consistent": False, "leaks_solution": False, "breaks_character": False,
                         "issue": "Tazi says he closed at midnight; the truth is 19:45."})
    c, sid, p = make(router(["I closed the shop at midnight.", "I closed at 19:45, as always."], gm=[bad_gm, OK_GM]))
    out = ask(c, sid, "tazi", "When did you close?")
    assert out["reply"] == "I closed at 19:45, as always."
    verdicts = [e for e in out["events"] if e["type"] == "gm_verdict"]
    assert [v["passed"] for v in verdicts] == [False, True]
    assert verdicts[0]["checked_by"] == "rules+llm" and "inconsistent" in verdicts[0]["flags"]


def test_two_failures_fall_back_to_a_safe_line_and_skip_clue_detection():
    c, sid, p = make(router(["I am an AI.", "As an AI language model..."]))
    out = ask(c, sid, "rachid", "hello")
    assert out["reply"] == FALLBACK_REPLY and "fallback_reply" in types(out)
    assert not [x for x in p.calls if x["purpose"] == "clues"]


def test_game_master_invalid_json_fails_open_after_one_retry():
    c, sid, p = make(router(["Salam, a sidi."], gm=["not json", "still not json"]))
    out = ask(c, sid, "tazi", "hello")
    assert out["reply"] == "Salam, a sidi." and "gm_unavailable" in types(out)
    assert len([x for x in p.calls if x["purpose"] == "gm_check"]) == 2


def test_clue_detection_retries_bad_json_and_drops_hallucinated_ids():
    clues = ["Sure! here you go", json.dumps({"unlocked": [{"id": "c1"}, {"id": "c99"}, {"id": "c4"}]})]
    c, sid, _ = make(router(["The padlock was opened with a key."], clues=clues))
    out = ask(c, sid, "tazi", "the lock?")
    # c99 does not exist and c4 is not obtainable from Tazi -> only c1
    assert [x["id"] for x in out["new_clues"]] == ["c1"]
    ev = [e for e in out["events"] if e["type"] == "clue_unlocked"][0]
    assert ev["json_attempts"] == 2


def test_judge_failure_falls_back_to_keyword_scoring():
    c, sid, _ = make(router([], judge=["garbage", "more garbage"]))
    res = c.post(f"/api/sessions/{sid}/accuse", json={"suspect_id": "nadia", "motive": "her grandmother's carpet",
                                                     "evidence": "the key copy from the locksmith"}).get_json()
    assert res["judged_by"] == "keyword fallback" and res["correct_culprit"] and res["score"] > 40


def test_culprit_correctness_is_never_decided_by_the_model():
    # The model claims every point is covered, but the wrong suspect is accused.
    judge = json.dumps({"covered": ["m_family", "m_sale", "e_key", "e_indigo", "e_cart", "e_herring"], "feedback": "Perfect!"})
    c, sid, _ = make(router([], judge=judge))
    res = c.post(f"/api/sessions/{sid}/accuse", json={"suspect_id": "tazi", "motive": "x", "evidence": "y"}).get_json()
    assert res["correct_culprit"] is False and res["score"] == 0


def test_parse_json_object_handles_fences_and_prose():
    assert parse_json_object('```json\n{"a": 1}\n```') == {"a": 1}
    assert parse_json_object('Here: {"a": {"b": 2}} done') == {"a": {"b": 2}}


def test_gm_prompt_lists_denial_as_an_allowed_lie_until_confession_is_allowed():
    """Live check 2026-11-30: the model GM flagged the culprit's angry denials as inconsistent."""
    from app import prompts
    from app.cases import load_case
    case = load_case("stolen-fassi-carpet")
    culprit = next(s for s in case["suspects"] if s["id"] == case["solution"]["culprit_id"])
    locked = prompts.gm_check_messages(case, culprit, "Did you steal it?", "[angry] I have nothing to confess!", False)[1]["content"]
    open_ = prompts.gm_check_messages(case, culprit, "Did you steal it?", "[sad] ...", True)[1]["content"]
    assert "Denies stealing the carpet" in locked
    assert "Denies stealing the carpet" not in open_


def test_gm_prompt_shows_crack_conditions_and_earlier_questions():
    """Live check 2026-12-01: Rachid admitted his secret on a plain 'don't lie to me' and the GM let it pass."""
    from app import prompts
    from app.cases import load_case
    case = load_case("stolen-fassi-carpet")
    rachid = next(s for s in case["suspects"] if s["id"] == "rachid")
    msgs = prompts.gm_check_messages(case, rachid, "Don't lie to me.", "[confessing] I was with Salma.", False,
                                     earlier_player_msgs=["Driss saw you in the derb at 00:30."])
    assert rachid["secrets"][0]["cracks_when"] in msgs[1]["content"]
    assert "Driss saw you in the derb" in msgs[1]["content"]
    assert "ADMITS one of the suspect's secrets" in msgs[0]["content"]


def test_gesture_only_reply_is_regenerated():
    """Live 2026-12-01 (Qwen): '[neutral] *wipes his hands on his djellaba*' with no words read as 'Tazi does not answer'."""
    c, sid, provider = make(router(["[neutral] *wipes his hands on his djellaba*",
                                    "[neutral] *wipes his hands* I hold every key, sidi."]))
    out = ask(c, sid, "tazi", "Did you see anything strange?")
    assert out["reply"] == "*wipes his hands* I hold every key, sidi."
    regen = [e for e in out["events"] if e["type"] == "regenerating"]
    assert regen and "gesture_only" in regen[0]["reason"]
