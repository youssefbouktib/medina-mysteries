"""AI-driven emotions: every suspect reply carries one emotion tag from a fixed set.

The suspect model is asked to START its reply with a tag such as ``[nervous]``. The engine parses it,
validates it against ``EMOTIONS``, strips it from the text the player reads, and falls back to
``neutral`` when the tag is missing or unknown. The frontend swaps the portrait's face parts from it.

Design choices (see docs/DEVPOST.md):
- A tag, not JSON mode: a malformed tag costs nothing (fallback to neutral), whereas a provider-side
  JSON validation failure would cost a whole turn. A JSON reply {"text", "emotion"} is still accepted.
- The tag is validated by code; synonyms ("anxious", "furious", ...) are mapped onto the fixed set.
- Anti-leak clamp: ``confessing`` from the culprit before the engine allows a confession is downgraded
  to ``sad`` (an emotional admission, not a confession), so the face can never give the solution away earlier than the words could.
"""
from __future__ import annotations

import difflib
import json
import re

EMOTIONS = ("neutral", "nervous", "angry", "sad", "amused", "confessing")
DEFAULT_EMOTION = "neutral"

SYNONYMS = {
    "calm": "neutral", "serene": "neutral", "polite": "neutral", "curious": "neutral", "thoughtful": "neutral",
    "pensive": "neutral", "proud": "neutral", "neutre": "neutral", "dignified": "neutral", "warm": "neutral",
    "anxious": "nervous", "worried": "nervous", "scared": "nervous", "afraid": "nervous", "fearful": "nervous",
    "uneasy": "nervous", "defensive": "nervous", "evasive": "nervous", "guarded": "nervous", "tense": "nervous",
    "embarrassed": "nervous", "ashamed": "nervous", "nerveux": "nervous", "nerveuse": "nervous", "inquiet": "nervous",
    "annoyed": "angry", "offended": "angry", "furious": "angry", "irritated": "angry", "indignant": "angry",
    "outraged": "angry", "insulted": "angry", "frustrated": "angry", "en colère": "angry", "fâché": "angry",
    "upset": "sad", "hurt": "sad", "sorrowful": "sad", "melancholic": "sad", "grieving": "sad", "triste": "sad",
    "wistful": "sad", "regretful": "sad", "moved": "sad",
    "amusement": "amused", "laughing": "amused", "happy": "amused", "cheerful": "amused", "playful": "amused",
    "joking": "amused", "smiling": "amused", "jovial": "amused", "amusé": "amused", "amusée": "amused",
    "confess": "confessing", "confession": "confessing", "relieved": "confessing", "resigned": "confessing",
    "admitting": "confessing", "remorseful": "confessing", "guilty": "confessing", "soulagé": "confessing",
}

# A leading tag: "[nervous]", "[emotion: nervous]", "[[nervous]]", "(nervous)", "**[nervous]**".
# Markdown bold around the tag (**[amused]**) is allowed, but a single "*" right after the tag starts a gesture.
_LEAD_TAG = re.compile(r"^\s*(?:\*\*)?\s*[\[(]{1,2}\s*(?:emotion|mood|émotion)?\s*[:=]?\s*([^\])\n]{1,40}?)\s*[\])]{1,2}(?:\*\*)?\s*",
                       re.IGNORECASE)
# The same tag anywhere (models sometimes put it at the end): only explicit "emotion:" form or a known word.
_ANY_TAG = re.compile(r"[\[(]{1,2}\s*(?:emotion|mood|émotion)\s*[:=]\s*([^\])\n]{1,40}?)\s*[\])]{1,2}", re.IGNORECASE)
_BARE_WORD_TAG = re.compile(r"\[\s*([a-zA-Zéè ]{3,20})\s*\]")
_EMOTION_LINE = re.compile(r"^\s*(?:emotion|mood|émotion)\s*[:=]\s*([A-Za-zéè ]{3,20})\s*$", re.IGNORECASE | re.MULTILINE)
_GESTURE = re.compile(r"\*([^*\n]{2,120})\*")
# A tag written like a gesture: "*neutral*", "*[nervous]*", or a typo such as "*nneutral*" (seen live with Qwen).
_STAR_TAG = re.compile(r"^\s*\*\s*\[?([A-Za-z]{4,14})\]?\s*\*\s*")


def normalize_emotion(value: object) -> str | None:
    """Map a raw label onto the fixed set, or None if it is not recognisable."""
    if not isinstance(value, str):
        return None
    v = value.strip().strip("*_ .!").lower()
    if v in EMOTIONS:
        return v
    if v in SYNONYMS:
        return SYNONYMS[v]
    first = v.split("|")[0].split(",")[0].split("/")[0].strip()
    if first in EMOTIONS:
        return first
    return SYNONYMS.get(first)


def parse_reply(raw: str) -> dict:
    """Split a raw suspect reply into {text, emotion, stage, source, raw_tag}.

    source: "tag" (valid tag), "json" (the model answered with a JSON object), "synonym" (tag mapped from a
    synonym), "invalid" (a tag was present but not in the set), "missing" (no tag at all).
    """
    text = (raw or "").strip()
    emotion, source, raw_tag = None, "missing", None

    # 1. A JSON object {"text": ..., "emotion": ...} (some models answer in JSON when asked for structure).
    if text.startswith("{") and text.endswith("}"):
        try:
            obj = json.loads(text)
        except json.JSONDecodeError:
            obj = None
        if isinstance(obj, dict) and isinstance(obj.get("text") or obj.get("reply"), str):
            raw_tag = str(obj.get("emotion", ""))
            text = (obj.get("text") or obj.get("reply")).strip()
            emotion = normalize_emotion(raw_tag)
            source = "json" if emotion else "invalid"
            if isinstance(obj.get("stage"), str) and obj["stage"].strip() and not _GESTURE.search(text):
                text = f"*{obj['stage'].strip().strip('*')}* {text}"

    # 2. A leading tag.
    if raw_tag is None:
        m = _LEAD_TAG.match(text)
        if m:
            label, whole = m.group(1).strip(), m.group(0).lower()
            explicit = "emotion" in whole or "mood" in whole or "émotion" in whole
            if normalize_emotion(label) or explicit:
                raw_tag, text = label, text[m.end():].strip()
            elif whole.lstrip(" *").startswith("[") and len(label.split()) == 1:
                # "[sighs]": an unknown one-word tag. Count it as an invalid tag but keep it as a gesture.
                raw_tag, text = label, f"*{label}* {text[m.end():].strip()}"

    # 2b. A tag written like a gesture ("*neutral*", "*nneutral*"). Only close matches of the six emotions count,
    # so real one-word gestures such as "*sighs*" stay gestures.
    if raw_tag is None:
        m = _STAR_TAG.match(text)
        if m:
            close = difflib.get_close_matches(m.group(1).lower(), EMOTIONS, n=1, cutoff=0.8)
            if close:
                raw_tag, text = close[0], text[m.end():].strip()

    # 3. A tag elsewhere ("... [emotion: sad]") or an "Emotion: sad" line.
    if raw_tag is None:
        for rx in (_ANY_TAG, _EMOTION_LINE):
            m = rx.search(text)
            if m:
                raw_tag = m.group(1)
                text = (text[:m.start()] + text[m.end():]).strip()
                break
    if raw_tag is None:
        m = _BARE_WORD_TAG.search(text)
        if m and normalize_emotion(m.group(1)):
            raw_tag = m.group(1)
            text = (text[:m.start()] + text[m.end():]).strip()

    if raw_tag is not None and source == "missing":
        emotion = normalize_emotion(raw_tag)
        if emotion is None:
            source = "invalid"
        elif raw_tag.strip().lower() in EMOTIONS:
            source = "tag"
        else:
            source = "synonym"

    # Remove any stray leftover tags so the player never sees brackets.
    text = _ANY_TAG.sub("", text)
    text = re.sub(r"\[\s*(?:%s)\s*\]" % "|".join(EMOTIONS), "", text, flags=re.IGNORECASE)
    text = re.sub(r"[ \t]{2,}", " ", text).strip()

    g = _GESTURE.search(text)
    return {
        "text": text,
        "emotion": emotion or DEFAULT_EMOTION,
        "stage": g.group(1).strip() if g else "",
        "source": source,
        "raw_tag": (raw_tag or "")[:40],
    }


def clamp_emotion(emotion: str, *, is_culprit: bool, confession_allowed: bool) -> tuple[str, bool]:
    """The face must not reveal more than the words may. Returns (emotion, was_clamped)."""
    if emotion == "confessing" and is_culprit and not confession_allowed:
        return "sad", True
    return emotion, False


def tagged(content: str, emotion: str | None) -> str:
    """Re-attach the tag when replaying history to the model, so it keeps the format turn after turn."""
    return f"[{emotion or DEFAULT_EMOTION}] {content}"
