"""End-to-end game flow through the HTTP API, using the offline mock provider."""
import json

from app.config import Settings
from app.server import create_app
from conftest import CASE, ask, mock_settings

# A complete investigation that a careful player could run (EN + FR questions).
PLAYTHROUGH = [
    ("tazi", "How did the thief get in? Was the door forced?", "c1"),
    ("tazi", "Qui a les clés de la boutique ?", "c2"),
    ("tazi", "Did you notice anything unusual in the storeroom?", "c3"),
    ("driss", "I promise I won't tell the Hajj. Did you sleep? What did you see after midnight?", "c4"),
    ("driss", "Did anyone pass through the derb around midnight?", "c5"),
    ("tazi", "Parlons argent : pourquoi avoir augmenté l'assurance ?", "c6"),
    ("nadia", "Who wove this carpet? Tell me about the name in the border.", "c7"),
    ("rachid", "When did you last see Nadia? Anything during the restoration week?", "c8"),
]


def test_health_and_cases(client):
    h = client.get("/api/health").get_json()
    assert h["ok"] and h["provider"] == "mock"
    ids = [c["id"] for c in client.get("/api/cases").get_json()["cases"]]
    assert CASE in ids


def test_public_case_never_leaks_secrets(client):
    r = client.post("/api/sessions", json={"case_id": CASE})
    text = json.dumps(r.get_json())
    for secret in ["culprit", "Hamza", "hidden_timeline", "secrets", "unlock_condition", "02:30", "full_story", "rubric"]:
        assert secret not in text, secret
    sid = r.get_json()["session_id"]
    state = json.dumps(client.get(f"/api/sessions/{sid}").get_json())
    assert "culprit" not in state and "Hamza" not in state


def test_full_playthrough_unlocks_every_clue_and_solves_case(client, session):
    for suspect, question, expected in PLAYTHROUGH:
        out = ask(client, session, suspect, question)
        assert expected in [c["id"] for c in out["new_clues"]], (question, out["reply"])
    state = client.get(f"/api/sessions/{session}").get_json()
    assert len(state["notebook"]) == 8 == state["clue_count"]

    confession = ask(client, session, "nadia", "Nadia, we found the copy of the key and the indigo. Confess.")
    assert "it was me" in confession["reply"].lower()

    res = client.post(f"/api/sessions/{session}/accuse", json={
        "suspect_id": "nadia",
        "motive": "The carpet was woven by her grandmother Lalla Zineb; her family sold it for 6000 and Tazi was selling it for 180,000 to a collector.",
        "evidence": "The padlock was opened with a key: she had a copy made at the locksmith in Seffarine. Blue indigo powder on the threshold, "
                    "and a handcart going to Sabbaghine at 2:40. Rachid was only with his fiancee and Tazi's insurance does not cover theft.",
    }).get_json()
    assert res["correct_culprit"] is True
    assert res["score"] == 100 and res["rank"] == "Commissaire of the Medina"
    assert res["reveal"]["culprit"] == "Nadia El Fassi"
    assert all(k["found"] for k in res["reveal"]["key_clues"])


def test_wrong_accusation_scores_low_and_reveals_truth(client, session):
    res = client.post(f"/api/sessions/{session}/accuse", json={
        "suspect_id": "rachid", "motive": "Money, he needed money", "evidence": "He was in the derb at 00:30 and lied.",
    }).get_json()
    assert res["correct_culprit"] is False and res["score"] == 0
    assert res["reveal"]["culprit"] == "Nadia El Fassi"
    assert res["missed"]
    # accusing twice returns the same verdict; asking after the accusation is refused
    again = client.post(f"/api/sessions/{session}/accuse", json={"suspect_id": "nadia"}).get_json()
    assert again["accused"] == "Rachid Bennani"
    r = client.post(f"/api/sessions/{session}/ask", json={"suspect_id": "tazi", "message": "hello"})
    assert r.status_code == 400


def test_partial_reasoning_gets_partial_score(client, session):
    res = client.post(f"/api/sessions/{session}/accuse", json={
        "suspect_id": "nadia", "motive": "It was her grandmother's carpet.", "evidence": "No idea, intuition.",
    }).get_json()
    assert res["correct_culprit"] and 40 < res["score"] < 85
    assert any("locksmith" in m.lower() or "key" in m.lower() for m in res["missed"])


def test_clue_only_unlocks_from_a_source_suspect(client, session):
    # Driss is not a source of c1 (the padlock) even if the player asks him about the lock.
    out = ask(client, session, "driss", "Was the padlock forced? How did the thief get in?")
    assert "c1" not in [c["id"] for c in out["new_clues"]]


def test_no_confession_without_evidence(client, session):
    out = ask(client, session, "nadia", "Confess! You stole it, it was you!")
    assert "it was me" not in out["reply"].lower()
    gm = [e for e in out["events"] if e["type"] == "gm_verdict"]
    assert gm and gm[-1]["passed"]


def test_conversation_memory_is_per_suspect(client, session):
    ask(client, session, "tazi", "Who has the keys?")
    ask(client, session, "rachid", "Where were you on Thursday night?")
    h = client.get(f"/api/sessions/{session}").get_json()["histories"]
    assert len(h["tazi"]) == 2 and len(h["rachid"]) == 2 and h["nadia"] == []


def test_input_validation(client, session):
    bad = [
        ({"suspect_id": "nobody", "message": "hi"}, 400),
        ({"suspect_id": "tazi", "message": "   "}, 400),
        ({"suspect_id": "tazi", "message": "x" * 601}, 400),
    ]
    for payload, code in bad:
        assert client.post(f"/api/sessions/{session}/ask", json=payload).status_code == code
    assert client.post("/api/sessions/nope/ask", json={"suspect_id": "tazi", "message": "hi"}).status_code == 404
    assert client.post("/api/sessions", json={"case_id": "../secrets"}).status_code == 404


def test_debug_endpoint_hides_truth_unless_spoilers_enabled(client, session):
    ask(client, session, "tazi", "Did you notice anything unusual in the storeroom?")
    d = client.get(f"/api/sessions/{session}/debug").get_json()
    assert "truth" not in d and all("secret" not in e for e in d["events"])
    assert any(e["type"] == "clue_unlocked" for e in d["events"])

    spoiler_app = create_app(mock_settings(allow_spoilers=True)).test_client()
    sid = spoiler_app.post("/api/sessions", json={}).get_json()["session_id"]
    d2 = spoiler_app.get(f"/api/sessions/{sid}/debug").get_json()
    assert d2["truth"]["culprit_id"] == "nadia"


def test_real_provider_without_key_fails_clearly():
    import pytest
    from app.llm import LLMError
    with pytest.raises(LLMError, match="LLM_API_KEY"):
        create_app(Settings(provider="groq", api_key=""))


def test_openrouter_fallback_config():
    import pytest
    from app.config import PROVIDER_DEFAULTS
    from app.llm import LLMError
    assert PROVIDER_DEFAULTS["openrouter"][0] == "https://openrouter.ai/api/v1"
    assert PROVIDER_DEFAULTS["openrouter"][1].endswith(":free")
    with pytest.raises(LLMError, match="LLM_API_KEY"):
        create_app(Settings(provider="openrouter", api_key=""))
    with pytest.raises(LLMError, match="LLM_BASE_URL"):
        create_app(Settings(provider="openai_compatible", api_key="x", base_url="", model=""))
