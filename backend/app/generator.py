"""Stretch feature: AI-generated cases.

Pipeline: the model writes a case JSON from the handcrafted template -> strict structural validation
(validate_case) -> a second model call reviews solvability -> saved as cases/generated-<slug>.json.
Each step can reject the case; nothing unvalidated reaches players.
"""
from __future__ import annotations

import json
import re
from pathlib import Path

from . import prompts
from .cases import CaseError, load_case, validate_case
from .config import CASES_DIR, Settings
from .llm import LLMError, Provider, chat_json

TEMPLATE_ID = "stolen-fassi-carpet"


def generate_case(provider: Provider, settings: Settings, theme: str, *, save: bool = True,
                  cases_dir: Path = CASES_DIR) -> dict:
    template = load_case(TEMPLATE_ID, cases_dir)
    steps = []
    try:
        case, tries = chat_json(provider, prompts.case_generation_messages(template, theme), purpose="generate_case",
                                model=settings.model, validate=validate_case,
                                context={"template": template, "theme": theme})
        steps.append(f"generated + schema-valid (json attempts: {tries})")
    except (ValueError, CaseError, LLMError) as e:
        return {"ok": False, "steps": steps, "error": f"generation/validation failed: {e}"}

    slug = re.sub(r"[^a-z0-9]+", "-", str(case.get("id", "")).lower()).strip("-")[:40] or "case"
    case["id"] = slug if slug.startswith("generated-") else f"generated-{slug}"
    case["generated"] = True

    try:
        review, _ = chat_json(provider, prompts.solvability_messages(case), purpose="solvability",
                              model=settings.judge_model)
    except (ValueError, LLMError) as e:
        return {"ok": False, "steps": steps, "error": f"solvability review failed: {e}"}
    if not review.get("solvable"):
        return {"ok": False, "steps": steps + ["rejected by game-master review"], "problems": review.get("problems", [])}
    steps.append("game-master solvability review passed")

    if save:
        (cases_dir / f"{case['id']}.json").write_text(json.dumps(case, ensure_ascii=False, indent=2), encoding="utf-8")
        steps.append("saved")
    return {"ok": True, "case_id": case["id"], "title": case["title"], "steps": steps}
