"""Guess the language of the detective's message so the suspect answers in it.

Live play showed that the suspects' speaking styles ("polished French mixed with Darija") pull harder than a
generic "reply in the detective's language" rule: Tazi answered English questions in French. A short, explicit
per-turn instruction fixes that. The guess is a cheap heuristic on purpose: when it is unsure it returns None and
the generic rule applies.
"""
from __future__ import annotations

import re

_WORD = re.compile(r"[a-zA-Z0-9'’àâçéèêëîïôûùüœ-]+")
_ARABIC = re.compile(r"[؀-ۿ]")
# A Latin-letter Darija word with a digit standing for an Arabic sound (3 = ع, 7 = ح, 9 = ق), e.g. "t3limat", "sra9".
_ARABIZI = re.compile(r"^(?=.*[a-z])[a-z]*[2379][a-z0-9]*$")

DARIJA = {
    "wach", "wash", "chno", "chnou", "shno", "chkoun", "shkoun", "chkon", "lach", "3lach", "fin", "fine", "kifach",
    "kifash", "imta", "dyal", "dyali", "dyalek", "dyalk", "dyalo", "bghit", "bghiti", "kayn", "kayna", "makayn",
    "gol", "goul", "gouli", "goulia", "lia", "liya", "ana", "nta", "nti", "howa", "hiya", "hna", "daba", "safi",
    "wallah", "khoya", "chi", "chwiya", "walou", "walo", "mzyan", "bzaf", "bezzaf", "chefti", "cheft", "shefti",
    "lil", "lbare7", "sra9", "zarbia", "zerbia", "tzerbia", "f", "mn", "m3a", "3la", "kont", "konti", "kan",
    "kanti", "ma", "had", "hadi", "hadak", "dak", "wa", "a", "salam", "labas", "smah", "smahli", "3afak", "baraka",
}
FRENCH = {
    "le", "la", "les", "des", "du", "un", "une", "est", "et", "je", "tu", "vous", "il", "elle", "nous", "qui",
    "que", "quoi", "pourquoi", "comment", "quand", "où", "avez", "avoir", "êtes", "été", "dans", "pas", "ne",
    "au", "aux", "votre", "vos", "mon", "ma", "mes", "ton", "ta", "tes", "ce", "cette", "c'est", "qu'est-ce",
    "avec", "pour", "sur", "chez", "oui", "non", "merci", "bonjour", "monsieur", "madame", "porte", "nuit",
    "clé", "clés", "tapis", "voleur", "boutique", "parlons", "argent", "oublie", "coupable", "dites", "dis",
}
ENGLISH = {
    "the", "is", "are", "you", "your", "what", "who", "where", "when", "why", "how", "did", "do", "does", "was",
    "were", "and", "of", "to", "in", "with", "have", "has", "i", "me", "my", "it", "that", "this", "there", "at",
    "on", "for", "about", "night", "door", "key", "keys", "carpet", "thief", "shop", "tell", "saw", "see", "anything",
    "anyone", "know", "can", "will", "be", "not", "don't", "please", "yes", "no", "hello",
}
# Words that look the same in two languages and should not decide on their own.
_AMBIGUOUS = {"a", "ma", "f", "on", "no", "non", "dis", "salam", "wa"}

LABELS = {
    "en": "English",
    "fr": "French",
    "darija_latin": "Moroccan Darija written in Latin letters (with 3, 7, 9 for Arabic sounds)",
    "darija_arabic": "Moroccan Darija written in Arabic script",
}


def detect_language(text: str) -> str | None:
    """Return 'en', 'fr', 'darija_latin', 'darija_arabic' or None when unsure."""
    text = (text or "").strip()
    if not text:
        return None
    letters = [ch for ch in text if ch.isalpha()]
    arabic = len(_ARABIC.findall(text))
    if letters and arabic / len(letters) > 0.3:
        return "darija_arabic"
    words = [w.lower().strip("'’-") for w in _WORD.findall(text)]
    scores = {"en": 0.0, "fr": 0.0, "darija_latin": 0.0}
    for w in words:
        weight = 0.3 if w in _AMBIGUOUS else 1.0
        if w in ENGLISH:
            scores["en"] += weight
        if w in FRENCH:
            scores["fr"] += weight
        if w in DARIJA:
            scores["darija_latin"] += weight
        elif _ARABIZI.match(w):
            scores["darija_latin"] += 1.5
    if re.search(r"[àâçéèêëîïôûùœ]", text.lower()):
        scores["fr"] += 1.0
    best = max(scores, key=scores.get)
    ranked = sorted(scores.values(), reverse=True)
    if ranked[0] < 1.0 or ranked[0] - ranked[1] < 0.5:
        return None
    return best


def language_instruction(lang: str | None) -> str | None:
    if not lang:
        return None
    return (f"LANGUAGE OF THIS REPLY: the detective just wrote in {LABELS[lang]}. Write your whole reply in "
            f"{LABELS[lang]}. Your speaking style only flavours it with a few typical words (a courtesy, an oath, "
            "a proverb); do not switch to another language for whole sentences.")
