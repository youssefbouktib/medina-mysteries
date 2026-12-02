"""Runtime configuration, read from environment variables (see .env.example)."""
from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CASES_DIR = ROOT / "cases"

PROVIDER_DEFAULTS = {
    "groq": ("https://api.groq.com/openai/v1", "openai/gpt-oss-120b"),
    "openrouter": ("https://openrouter.ai/api/v1", "google/gemma-4-31b-it:free"),
    # Any other OpenAI-compatible endpoint: set LLM_BASE_URL and LLM_MODEL yourself (not documented/tested).
    "openai_compatible": ("", ""),
    "mock": ("", "mock-scripted"),
}

CHECK_MODEL_DEFAULTS = {"groq": "openai/gpt-oss-20b"}

# Tried in order when a model hits its rate limit (each Groq model has its own tokens-per-minute quota).
FALLBACK_MODEL_DEFAULTS = {"groq": "openai/gpt-oss-120b,qwen/qwen3.8-27b,openai/gpt-oss-20b"}


def _bool(name: str, default: bool) -> bool:
    val = os.getenv(name)
    if val is None or val == "":
        return default
    return val.strip().lower() in {"1", "true", "yes", "on"}


@dataclass
class Settings:
    provider: str = "mock"
    base_url: str = ""
    api_key: str = ""
    model: str = "mock-scripted"
    judge_model: str = "mock-scripted"   # model used for scoring the final accusation
    check_model: str = "mock-scripted"   # smaller/cheaper model for per-turn game-master checks and clue detection
    json_mode: bool = True               # send response_format={"type":"json_object"} for structured calls
    gm_mode: str = "llm"                 # "llm" (rules + model check), "rules" (rules only), "off"
    allow_spoilers: bool = False         # lets the debug endpoint reveal the hidden truth
    timeout_s: float = 60.0
    fallback_models: tuple[str, ...] = ()  # models to switch to on HTTP 429, in order
    max_rate_limit_wait_s: float = 20.0    # longest wait when every model is rate-limited

    @classmethod
    def from_env(cls) -> "Settings":
        provider = os.getenv("LLM_PROVIDER", "mock").strip().lower()
        if provider not in PROVIDER_DEFAULTS:
            raise ValueError(f"Unknown LLM_PROVIDER '{provider}'. Use one of: {', '.join(PROVIDER_DEFAULTS)}")
        default_url, default_model = PROVIDER_DEFAULTS[provider]
        model = os.getenv("LLM_MODEL") or default_model
        return cls(
            provider=provider,
            base_url=(os.getenv("LLM_BASE_URL") or default_url).rstrip("/"),
            api_key=os.getenv("LLM_API_KEY", ""),
            model=model,
            judge_model=os.getenv("LLM_JUDGE_MODEL") or model,
            # Per-turn checks run 2 calls per question; on Groq's free tier a smaller model keeps us under the
            # tokens-per-minute limit while the big model still plays the characters.
            check_model=os.getenv("LLM_CHECK_MODEL") or CHECK_MODEL_DEFAULTS.get(provider) or model,
            json_mode=_bool("LLM_JSON_MODE", True),
            gm_mode=os.getenv("GM_MODE", "llm").strip().lower(),
            allow_spoilers=_bool("ALLOW_SPOILERS", False),
            timeout_s=float(os.getenv("LLM_TIMEOUT", "60")),
            fallback_models=tuple(m.strip() for m in (os.getenv("LLM_FALLBACK_MODELS")
                                                      if os.getenv("LLM_FALLBACK_MODELS") is not None
                                                      else FALLBACK_MODEL_DEFAULTS.get(provider, "")).split(",") if m.strip()),
            max_rate_limit_wait_s=float(os.getenv("LLM_MAX_RATE_LIMIT_WAIT", "20")),
        )
