"""The handcrafted case is structurally valid, fair and solvable."""
import copy

import pytest

from app.cases import CaseError, load_case, load_mock_script, validate_case
from app.config import Settings
from app.generator import generate_case
from app.llm import ScriptedProvider
from app.mock_provider import MockProvider
from conftest import CASE


@pytest.fixture(scope="module")
def case():
    return load_case(CASE)


def test_case_shape(case):
    assert len(case["suspects"]) == 4
    assert 6 <= len(case["clues"]) <= 8
    assert case["solution"]["red_herrings"], "needs at least one red herring"


def test_every_suspect_has_secrets_with_crack_conditions(case):
    for s in case["suspects"]:
        assert s["secrets"] and all(sec["cracks_when"] for sec in s["secrets"])


def test_key_clues_are_obtainable_and_confession_is_reachable(case):
    clue_ids = {c["id"] for c in case["clues"]}
    for cid in case["solution"]["key_clues"]:
        assert cid in clue_ids
    req = case["solution"]["confession_requires"]
    assert set(req["all_of"]) <= clue_ids and set(req["any_of"]) <= clue_ids


def test_mock_script_can_unlock_every_clue_from_its_sources(case):
    """Each clue's marker phrase appears in a scripted reply of one of its source suspects."""
    script = load_mock_script(CASE)
    for clue in case["clues"]:
        replies = [r["reply"].lower() for src in clue["sources"] for r in script["rules"].get(src, [])]
        markers = script["clue_markers"][clue["id"]]
        assert any(m in r for m in markers for r in replies), clue["id"]


def test_culprit_name_is_not_in_public_bios_as_guilty(case):
    for s in case["suspects"]:
        assert "thief" not in s["public_bio"].lower()


def test_validator_rejects_broken_cases(case):
    broken = copy.deepcopy(case)
    broken["solution"]["culprit_id"] = "ghost"
    broken["solution"]["red_herrings"] = []
    broken["clues"][0]["sources"] = ["nobody"]
    with pytest.raises(CaseError) as e:
        validate_case(broken)
    msg = str(e.value)
    assert "culprit_id" in msg and "red herring" in msg and "unknown source" in msg


def test_generated_case_pipeline_with_mock():
    res = generate_case(MockProvider(), Settings(), "a missing manuscript in Tetouan", save=False)
    assert res["ok"] and res["case_id"].startswith("generated-")


def test_generated_case_is_rejected_when_invalid_or_unsolvable():
    bad = ScriptedProvider(['{"title": "x"}', '{"title": "still x"}'])
    assert not generate_case(bad, Settings(), "t", save=False)["ok"]

    template = load_case(CASE)
    import json
    unsolvable = ScriptedProvider([json.dumps(template), json.dumps({"solvable": False, "problems": ["no clue points to culprit"]})])
    res = generate_case(unsolvable, Settings(), "t", save=False)
    assert not res["ok"] and res["problems"]
