"""Flask HTTP API. The browser only ever receives public case data, replies and unlocked clues."""
from __future__ import annotations

import logging
import os
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS

from .cases import CaseError, list_cases, public_case
from .config import ROOT, Settings
from .game import Game, GameError
from .llm import LLMError, Provider, make_provider


def create_app(settings: Settings | None = None, provider: Provider | None = None) -> Flask:
    settings = settings or Settings.from_env()
    provider = provider or make_provider(settings)
    game = Game(provider, settings)
    static_dir = ROOT / "frontend" / "dist"

    app = Flask(__name__, static_folder=None)
    app.config["GAME"] = game
    CORS(app, origins=os.getenv("CORS_ORIGINS", "*").split(","))
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")

    @app.errorhandler(GameError)
    def _game_error(e: GameError):
        return jsonify(error=str(e)), e.status

    @app.errorhandler(CaseError)
    def _case_error(e: CaseError):
        return jsonify(error=str(e)), 404

    @app.errorhandler(LLMError)
    def _llm_error(e: LLMError):
        return jsonify(error=f"AI provider error: {e}"), 502

    def body() -> dict:
        data = request.get_json(silent=True)
        return data if isinstance(data, dict) else {}

    @app.get("/api/health")
    def health():
        return jsonify(ok=True, provider=provider.name, model=getattr(provider, "model", ""),
                       judge_model=settings.judge_model if settings.provider != "mock" else "mock-scripted",
                       check_model=settings.check_model if settings.provider != "mock" else "mock-scripted",
                       gm_mode=settings.gm_mode, spoilers=settings.allow_spoilers)

    @app.get("/api/cases")
    def cases():
        return jsonify(cases=list_cases())

    @app.post("/api/sessions")
    def new_session():
        case_id = body().get("case_id") or "stolen-fassi-carpet"
        s = game.new_session(case_id)
        return jsonify(session_id=s.id, case=public_case(game.case(case_id))), 201

    @app.get("/api/sessions/<sid>")
    def get_session(sid):
        s = game.get(sid)
        return jsonify(**game.state(s), case=public_case(game.case(s.case_id)))

    @app.post("/api/sessions/<sid>/ask")
    def ask(sid):
        b = body()
        return jsonify(game.ask(sid, str(b.get("suspect_id", "")), str(b.get("message", ""))))

    @app.post("/api/sessions/<sid>/accuse")
    def accuse(sid):
        b = body()
        return jsonify(game.accuse(sid, str(b.get("suspect_id", "")), str(b.get("motive", "")), str(b.get("evidence", ""))))

    @app.get("/api/sessions/<sid>/debug")
    def debug(sid):
        s = game.get(sid)
        out = {"provider": provider.name, "model": getattr(provider, "model", ""), "gm_mode": settings.gm_mode,
               "events": game.public_events(s), "spoilers": settings.allow_spoilers,
               "confession_allowed": game.confession_allowed(s) if settings.allow_spoilers else None}
        if settings.allow_spoilers:
            case = game.case(s.case_id)
            out["truth"] = {"culprit_id": case["solution"]["culprit_id"], "timeline": case["hidden_timeline"]}
        return jsonify(out)

    @app.post("/api/cases/generate")
    def generate():
        from .generator import generate_case
        b = body()
        theme = str(b.get("theme", "")).strip()[:200] or "a theft in the Marrakech spice souk"
        result = generate_case(provider, settings, theme)
        game._cases.pop(result.get("case_id", ""), None)
        return jsonify(result), (201 if result.get("ok") else 422)

    # Serve the built frontend (single-service deployment). In dev, Vite serves it instead.
    @app.get("/")
    @app.get("/<path:path>")
    def spa(path: str = ""):
        if not static_dir.exists():
            return jsonify(message="Medina Mysteries API. Frontend not built: run the Vite dev server or `npm run build`."), 200
        target = static_dir / path
        if path and target.is_file():
            return send_from_directory(static_dir, path)
        return send_from_directory(static_dir, "index.html")

    return app
