"""Free-tier rate limits: on HTTP 429 the provider switches to the next model (each has its own quota).

No network: urllib.request.urlopen is replaced by a fake that answers per model.
"""
import io
import json
import urllib.error

import pytest

from app import llm
from app.config import Settings
from app.llm import LLMError, OpenAICompatibleProvider, _retry_after


def _settings(**kw):
    base = dict(provider="groq", base_url="https://example.invalid/v1", api_key="k", model="big",
                fallback_models=("big", "mid", "small"), max_rate_limit_wait_s=0.01)
    base.update(kw)
    return Settings(**base)


class FakeNet:
    """limited: set of models that answer 429. Records the model of every request."""

    def __init__(self, limited, reset="7.5s", content="[neutral] Salam."):
        self.limited, self.reset, self.content, self.calls = set(limited), reset, content, []

    def __call__(self, req, timeout=None):
        model = json.loads(req.data)["model"]
        self.calls.append(model)
        if model in self.limited:
            raise urllib.error.HTTPError(req.full_url, 429, "Too Many Requests",
                                         {"x-ratelimit-reset-tokens": self.reset}, io.BytesIO(b"{}"))
        body = json.dumps({"choices": [{"message": {"content": self.content}}]}).encode()
        return io.BytesIO(body)


@pytest.fixture
def net(monkeypatch):
    def install(*a, **kw):
        fake = FakeNet(*a, **kw)
        monkeypatch.setattr(llm.urllib.request, "urlopen", fake)
        monkeypatch.setattr(llm.time, "sleep", lambda s: None)
        return fake
    return install


def test_rate_limited_model_falls_back_to_the_next_one_without_waiting(net, monkeypatch):
    fake = net({"big"})
    slept = []
    monkeypatch.setattr(llm.time, "sleep", slept.append)
    p = OpenAICompatibleProvider(_settings())
    assert p.chat([{"role": "user", "content": "hi"}]) == "[neutral] Salam."
    assert fake.calls == ["big", "mid"] and p.last_model == "mid" and slept == []


def test_check_model_starts_its_own_chain(net):
    fake = net({"small"})
    p = OpenAICompatibleProvider(_settings())
    p.chat([{"role": "user", "content": "hi"}], model="small")
    assert fake.calls == ["small", "big"]


def test_every_model_limited_waits_once_then_raises(net, monkeypatch):
    fake = net({"big", "mid", "small"})
    slept = []
    monkeypatch.setattr(llm.time, "sleep", slept.append)
    p = OpenAICompatibleProvider(_settings(max_rate_limit_wait_s=20))
    with pytest.raises(LLMError, match="429"):
        p.chat([{"role": "user", "content": "hi"}])
    assert len(fake.calls) == 6 and slept == [7.5]


def test_no_fallbacks_configured_keeps_the_single_model(net):
    fake = net({"big"})
    p = OpenAICompatibleProvider(_settings(fallback_models=()))
    with pytest.raises(LLMError):
        p.chat([{"role": "user", "content": "hi"}])
    assert set(fake.calls) == {"big"}


def test_think_blocks_are_stripped(net):
    net(set(), content="<think>who am I?</think>\n[sad] My grandmother...")
    p = OpenAICompatibleProvider(_settings())
    assert p.chat([{"role": "user", "content": "hi"}]) == "[sad] My grandmother..."


@pytest.mark.parametrize("headers,expected", [
    ({"retry-after": "3"}, 3.0),
    ({"x-ratelimit-reset-tokens": "7.66s"}, 7.66),
    ({"x-ratelimit-reset-tokens": "1m2s"}, 62.0),
    ({}, 5.0),
])
def test_retry_after_parsing(headers, expected):
    assert _retry_after(headers) == pytest.approx(expected)


def test_groq_default_fallback_chain(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "groq")
    monkeypatch.delenv("LLM_FALLBACK_MODELS", raising=False)
    s = Settings.from_env()
    assert s.fallback_models[0] == s.model and len(s.fallback_models) == 3
    monkeypatch.setenv("LLM_FALLBACK_MODELS", "")
    assert Settings.from_env().fallback_models == ()


def test_player_gets_a_clear_wait_message_when_every_model_is_limited(net):
    from app.server import create_app
    net({"big", "mid", "small"})
    c = create_app(_settings(), provider=OpenAICompatibleProvider(_settings())).test_client()
    sid = c.post("/api/sessions", json={}).get_json()["session_id"]
    r = c.post(f"/api/sessions/{sid}/ask", json={"suspect_id": "tazi", "message": "Salam"})
    assert r.status_code == 503 and "Wait about 30 seconds" in r.get_json()["error"]


class EmptyNet(FakeNet):
    """Models in `empty` answer 200 with no content (seen live with Qwen on 2026-12-01)."""

    def __init__(self, empty, content="[neutral] Salam."):
        super().__init__(set(), content=content)
        self.empty = set(empty)

    def __call__(self, req, timeout=None):
        model = json.loads(req.data)["model"]
        if model in self.empty:
            self.calls.append(model)
            return io.BytesIO(json.dumps({"choices": [{"message": {"content": ""}, "finish_reason": "stop"}]}).encode())
        return super().__call__(req, timeout)


def test_empty_reply_moves_to_the_next_model(monkeypatch):
    fake = EmptyNet({"big"})
    monkeypatch.setattr(llm.urllib.request, "urlopen", fake)
    p = OpenAICompatibleProvider(_settings())
    assert p.chat([{"role": "user", "content": "hi"}]) == "[neutral] Salam." and p.last_model == "mid"


def test_unclosed_thinking_counts_as_empty(monkeypatch):
    fake = EmptyNet(set(), content="<think>I should answer as Tazi but")
    monkeypatch.setattr(llm.urllib.request, "urlopen", fake)
    with pytest.raises(LLMError, match="empty"):
        OpenAICompatibleProvider(_settings()).chat([{"role": "user", "content": "hi"}])


def test_daily_limit_puts_the_model_on_cooldown(net, monkeypatch):
    fake = net({"big"}, reset="2h")
    p = OpenAICompatibleProvider(_settings())
    p.chat([{"role": "user", "content": "1"}])
    p.chat([{"role": "user", "content": "2"}])
    assert fake.calls == ["big", "mid", "mid"]   # the 2nd call does not waste a request on "big"


def test_daily_limit_wait_is_read_from_the_error_text():
    from app.llm import _retry_after
    body = '{"error":{"message":"Rate limit reached ... on tokens per day (TPD): Limit 200000. Please try again in 7m30.5s."}}'
    assert _retry_after({"x-ratelimit-reset-tokens": "915ms"}, body) == pytest.approx(450.5)
    assert _retry_after({"x-ratelimit-reset-tokens": "915ms"}) == pytest.approx(0.915)
    assert _retry_after({"x-ratelimit-reset-requests": "1h10m33.6s"}) == pytest.approx(4233.6)
