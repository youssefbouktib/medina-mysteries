import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.config import Settings  # noqa: E402
from app.server import create_app  # noqa: E402

CASE = "stolen-fassi-carpet"


def mock_settings(**kw) -> Settings:
    return Settings(provider="mock", model="mock-scripted", judge_model="mock-scripted", gm_mode="llm", **kw)


@pytest.fixture
def client():
    app = create_app(mock_settings())
    return app.test_client()


@pytest.fixture
def session(client):
    r = client.post("/api/sessions", json={"case_id": CASE})
    assert r.status_code == 201
    return r.get_json()["session_id"]


def ask(client, sid, suspect, message):
    r = client.post(f"/api/sessions/{sid}/ask", json={"suspect_id": suspect, "message": message})
    assert r.status_code == 200, r.get_json()
    return r.get_json()
