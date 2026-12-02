"""LLM providers behind one tiny interface.

Every provider implements ``chat(messages, *, json_mode, purpose, context, model)`` and returns text.
``purpose`` and ``context`` are ignored by real providers; the offline MockProvider uses them to
pick deterministic scripted replies so the game and the tests run without any API key.
"""
from __future__ import annotations

import json
import logging
import re
import threading
import time
import urllib.error
import urllib.request
from typing import Any, Callable, Protocol

from .config import Settings

Message = dict[str, str]
log = logging.getLogger("medina.llm")


class LLMError(RuntimeError):
    pass


class Provider(Protocol):
    name: str
    model: str

    def chat(self, messages: list[Message], *, json_mode: bool = False, purpose: str = "",
             context: dict | None = None, model: str | None = None, temperature: float = 0.7) -> str: ...


class OpenAICompatibleProvider:
    """Works with any OpenAI-compatible /chat/completions endpoint (Groq, OpenRouter, ...)."""

    def __init__(self, settings: Settings):
        self.name = settings.provider
        self.model = settings.model
        self.settings = settings
        self._local = threading.local()   # the model that actually answered the last call, per thread
        # Models out of quota for a long time (e.g. a daily token limit): skipped until this time.monotonic() value.
        self._cooldown: dict[str, float] = {}
        self._cooldown_lock = threading.Lock()

    @property
    def last_model(self) -> str:
        return getattr(self._local, "model", "") or self.model

    def chat(self, messages, *, json_mode=False, purpose="", context=None, model=None, temperature=0.7):
        # Free tiers limit tokens per minute PER MODEL. On a 429 we switch to the next model in the chain at once
        # (a fresh quota) instead of making the player wait; only when every model is limited do we wait.
        first = model or self.model
        chain = [first] + [m for m in self.settings.fallback_models if m != first]
        # Models known to be out of quota for minutes or hours go last instead of costing a failed call every turn.
        now = time.monotonic()
        with self._cooldown_lock:
            cooling = {m for m in chain if self._cooldown.get(m, 0) > now}
        if cooling and len(cooling) < len(chain):
            chain = [m for m in chain if m not in cooling]
        rate_limited: list[str] = []
        empty: list[str] = []
        waits: list[float] = []
        for _round in range(2):
            for m in chain:
                try:
                    out = self._call(m, messages, json_mode=json_mode, temperature=temperature)
                except RateLimited as e:
                    rate_limited.append(m)
                    waits.append(e.retry_after)
                    if e.retry_after > LONG_LIMIT_S:
                        with self._cooldown_lock:
                            self._cooldown[m] = time.monotonic() + e.retry_after
                    continue
                except EmptyReply:
                    empty.append(m)   # a model that answers nothing is as useless as a limited one: try the next
                    continue
                self._local.model = m
                return out
            if empty and not waits:
                break
            # Every model is rate-limited: wait for the shortest advertised reset once, then try the chain again.
            if _round == 0 and waits:
                time.sleep(min(max(min(waits), 1.0), self.settings.max_rate_limit_wait_s))
                waits.clear()
        if not rate_limited:
            raise LLMError(f"{self.name}: empty reply from {', '.join(dict.fromkeys(empty))}")
        raise LLMError(f"{self.name} HTTP 429: rate limit reached on {', '.join(dict.fromkeys(rate_limited + empty))}")

    def _call(self, model: str, messages, *, json_mode: bool, temperature: float) -> str:
        body: dict[str, Any] = {
            "model": model,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": 700,
        }
        if "gpt-oss" in model:
            # Reasoning model: keep thinking short (fast, cheap on the free tier). Reasoning tokens count
            # toward max_tokens, so leave room for the visible answer.
            body["reasoning_effort"] = "low"
            body["max_tokens"] = 1500
        elif "qwen3" in model and self.name == "groq":
            # Qwen3 thinks before answering; keep the thinking out of the reply text.
            body["reasoning_format"] = "hidden"
            body["max_tokens"] = 1500
        if json_mode and self.settings.json_mode:
            body["response_format"] = {"type": "json_object"}
        # A User-Agent is required: the provider's firewall rejects the default Python-urllib agent.
        headers = {"Content-Type": "application/json", "User-Agent": "medina-mysteries/1.0"}
        if self.settings.api_key:
            headers["Authorization"] = f"Bearer {self.settings.api_key}"
        url = f"{self.settings.base_url}/chat/completions"
        data = json.dumps(body).encode("utf-8")

        for attempt in range(3):
            req = urllib.request.Request(url, data=data, headers=headers, method="POST")
            try:
                with urllib.request.urlopen(req, timeout=self.settings.timeout_s) as resp:
                    payload = json.loads(resp.read().decode("utf-8"))
                choice = payload["choices"][0]
                raw = choice["message"].get("content") or ""
                content = _THINK_BLOCK.sub("", raw)
                content = content.split("<think>", 1)[0].strip()   # an unclosed thinking block (cut by max_tokens)
                if not content:
                    log.warning("empty reply from %s (finish_reason=%s, raw=%r)", model, choice.get("finish_reason"), raw[:200])
                    raise EmptyReply(model)
                return content
            except urllib.error.HTTPError as e:
                if e.code == 429:
                    body_text = e.read().decode("utf-8", "replace")[:500]
                    raise RateLimited(_retry_after(e.headers, body_text)) from e
                if e.code in (500, 502, 503) and attempt < 2:
                    time.sleep(2.0 * (attempt + 1))
                    continue
                detail = e.read().decode("utf-8", "replace")[:300]
                raise LLMError(f"{self.name} HTTP {e.code} ({model}): {detail}") from e
            except (urllib.error.URLError, TimeoutError, KeyError, json.JSONDecodeError) as e:
                if attempt < 2:
                    time.sleep(1.0)
                    continue
                raise LLMError(f"{self.name} request failed: {e}") from e
        raise LLMError("unreachable")


LONG_LIMIT_S = 60.0   # a 429 that resets later than this (daily quota) puts the model on cooldown


class EmptyReply(Exception):
    pass


class RateLimited(Exception):
    def __init__(self, retry_after: float):
        super().__init__(f"rate limited, retry after {retry_after:.1f}s")
        self.retry_after = retry_after


_THINK_BLOCK = re.compile(r"<think>.*?</think>", re.DOTALL | re.IGNORECASE)
_DURATION = re.compile(r"^(?:(\d+(?:\.\d+)?)h)?(?:(\d+(?:\.\d+)?)m(?!s))?(?:(\d+(?:\.\d+)?)s)?(?:(\d+(?:\.\d+)?)ms)?$")
_TRY_AGAIN = re.compile(r"try again in ([0-9hms.]+)", re.IGNORECASE)


def _duration(val: str) -> float | None:
    """'7.66s', '1m2s', '1h10m33.6s', '915ms' or a bare number of seconds -> seconds."""
    val = (val or "").strip()
    if not val:
        return None
    try:
        return float(val)
    except ValueError:
        m = _DURATION.match(val)
        if not m or not any(m.groups()):
            return None
        h, mi, s, ms = (float(g) if g else 0.0 for g in m.groups())
        return h * 3600 + mi * 60 + s + ms / 1000


def _retry_after(headers, body: str = "") -> float:
    """Seconds until the quota frees up. The error text wins ('Please try again in 7m30s'): for a daily limit it is
    the only accurate value, while the reset headers describe the per-minute window."""
    m = _TRY_AGAIN.search(body or "")
    if m and (d := _duration(m.group(1).rstrip("."))) is not None:
        return d
    for name in ("retry-after", "x-ratelimit-reset-tokens", "x-ratelimit-reset-requests"):
        d = _duration((headers.get(name) if headers else None) or "")
        if d is not None:
            return d
    return 5.0


class ScriptedProvider:
    """Test helper: returns queued responses in order (or calls a function)."""

    def __init__(self, responder: Callable[[list[Message], str, dict], str] | list[str]):
        self.name = "scripted"
        self.model = "scripted"
        self.calls: list[dict] = []
        self._queue = list(responder) if isinstance(responder, list) else None
        self._fn = None if isinstance(responder, list) else responder

    def chat(self, messages, *, json_mode=False, purpose="", context=None, model=None, temperature=0.7):
        self.calls.append({"purpose": purpose, "messages": messages, "context": context or {}})
        if self._fn:
            return self._fn(messages, purpose, context or {})
        if not self._queue:
            raise LLMError("ScriptedProvider ran out of responses")
        return self._queue.pop(0)


_JSON_BLOCK = re.compile(r"\{.*\}", re.DOTALL)


def parse_json_object(text: str) -> dict:
    """Strict-ish JSON parsing: accept a bare object or one wrapped in prose / ```json fences."""
    text = (text or "").strip()
    try:
        obj = json.loads(text)
    except json.JSONDecodeError:
        m = _JSON_BLOCK.search(text)
        if not m:
            raise ValueError("no JSON object found")
        obj = json.loads(m.group(0))
    if not isinstance(obj, dict):
        raise ValueError("JSON is not an object")
    return obj


def chat_json(provider: Provider, messages: list[Message], *, purpose: str, context: dict | None = None,
              model: str | None = None, validate: Callable[[dict], dict] | None = None) -> tuple[dict, int]:
    """Ask for a JSON object; on parse/validation failure retry once with a corrective message.

    Returns (object, attempts). Raises ValueError if both attempts fail; callers decide the fallback.
    """
    last_err = ""
    msgs = list(messages)
    for attempt in (1, 2):
        raw = provider.chat(msgs, json_mode=True, purpose=purpose, context=context, model=model, temperature=0.1)
        try:
            obj = parse_json_object(raw)
            return (validate(obj) if validate else obj), attempt
        except (ValueError, KeyError, TypeError) as e:
            last_err = str(e)
            msgs = msgs + [
                {"role": "assistant", "content": raw[:2000]},
                {"role": "user", "content": f"That was not valid ({last_err}). Reply with ONLY one valid JSON object matching the requested schema."},
            ]
    raise ValueError(f"invalid JSON after retry: {last_err}")


def make_provider(settings: Settings) -> Provider:
    if settings.provider == "mock":
        from .mock_provider import MockProvider
        return MockProvider()
    if settings.provider in ("groq", "openrouter") and not settings.api_key:
        raise LLMError(f"LLM_PROVIDER={settings.provider} needs LLM_API_KEY in .env (or use LLM_PROVIDER=mock).")
    if not settings.base_url or not settings.model:
        raise LLMError("LLM_PROVIDER=openai_compatible needs LLM_BASE_URL and LLM_MODEL.")
    return OpenAICompatibleProvider(settings)
