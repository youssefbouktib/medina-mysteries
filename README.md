# Medina Mysteries

**A 2D visual-novel detective game set in the Fes medina, where the characters are played by an AI.** You are the detective. Four suspects, each played by an AI with their own memory, secrets and lies, wait for your questions. Write anything you like, in **Darija, French or English**. A second AI acts as the **game master**: it checks every answer against the hidden truth, writes the clues you uncover into your notebook, and grades your final accusation.

**▶ Play it online: https://youssefbouktib.pythonanywhere.com** · **🎬 Demo video (2:19, live model answers): https://youtu.be/cn9Bf2Q9eXc** · Devpost: https://devpost.com/software/medina-mysteries

> Case nº 1: **The Stolen Fassi Carpet**. Before the dawn prayer, Hajj Tazi finds his storeroom empty. A century-old silk carpet, due to be sold to a Geneva collector at noon, has vanished. The padlock was not forced.

![Ba Driss cracks: his face changes because the AI tagged the reply "confessing"](docs/screenshots/11-driss-confessing.png)

| | | |
|---|---|---|
| ![Title](docs/screenshots/01-title.png) | ![Map of the medina](docs/screenshots/03-map.png) | ![New clue](docs/screenshots/06-new-clue.png) |
| ![Nadia angry](docs/screenshots/13-nadia-angry.png) | ![Evidence board](docs/screenshots/17-evidence-board.png) | ![Reveal](docs/screenshots/19-reveal.png) |
| ![Mobile scene](docs/screenshots/23-mobile-scene.png) | ![Mobile map](docs/screenshots/22-mobile-map.png) | ![Mobile board](docs/screenshots/26-mobile-board.png) |

All 26 screenshots are in [`docs/screenshots/`](docs/screenshots/) (desktop 1280x800 and mobile 390x844).

## Why

Most detective games give you a menu of three questions. Here you can ask anything. Suspects lie, deflect, get offended, and crack when you confront them with the right evidence. The language you use is the language they answer in, Moroccan Darija included. It is a small, honest prototype of what "interactive fiction with real characters" can look like when the model is kept on a leash by a game master.

**Who it's for:** players who like Cluedo, Ace Attorney or Return of the Obra Dinn; Moroccan and Francophone players who rarely see their own city, language and crafts in games; and teachers who want a playful way to practise French, English or deductive reasoning.

## How to play

1. **Open the case** from the title screen and read the briefing.
2. **Travel** on the illustrated map of the medina between 4 places: the carpet shop, the café across the street, the derb behind the bazaar, and the dyers' souk. Each suspect waits at their own place.
3. **Question them freely** in the dialogue box (Enter sends; click the line to skip the typewriter). Watch their **face**: each reply comes with an emotion chosen by the AI (calm, nervous, angry, upset, amused, confessing).
4. **Investigate the scene**: magnifier hotspots give flavour and hints. They never unlock clues; only what people say does.
5. Clues land on your **evidence board** with a "New clue!" card. Pin the cards that matter, tie strings between them by dragging from a card's knot to another card, and read the timeline of the night.
6. **Accuse** someone: the accusation is pre-filled from your pinned cards and strings. You get one chance.
7. The game master **scores your reasoning** (culprit 40, motive 30, evidence 30), tells you what you missed, and the ending scene reveals what really happened.

Open **⚙ How the AI works** at any time to watch the pipeline: emotion tags, game-master verdicts, regenerations, injection attempts, clue triggers. The hidden truth is never sent to the browser unless the server runs with `ALLOW_SPOILERS=true`. Ambient sound (Web Audio, generated in the browser) is off by default; the speaker button turns it on.

## AI-driven emotions

Each suspect reply starts with one tag from a fixed set: `[neutral] [nervous] [angry] [sad] [amused] [confessing]`, optionally followed by a stage direction in asterisks (`*wipes his hands*`). The backend (`backend/app/emotions.py`):

- parses the tag (also `[emotion: x]`, `**[x]**`, a trailing tag, an `Emotion: x` line, or a JSON `{"text","emotion"}`), maps synonyms (`anxious` → nervous, `offended` → angry) and **falls back to neutral** when the tag is missing or unknown;
- strips it from the text the player reads, and from the text the game master and the clue detector check;
- **clamps** `confessing` to `sad` for the culprit while the engine has not yet allowed a confession, so the face can never give the solution away before the words could. The clamp is logged only in the spoiler field of the event;
- replays the history to the model with tags re-attached, so the format holds turn after turn.

The frontend swaps face parts (eyes, brows, mouth, sweat, tear) from that emotion, with breathing and blinking idle animations, and a "thinking" pose while the AI works.

## Architecture

```mermaid
flowchart LR
  UI["React + Vite UI<br/>(map, scenes, portraits, dialogue,<br/>evidence board, accusation)"] -->|"/api (public data only)"| API["Flask API"]
  API --> ENG["Game engine<br/>(sessions in memory)"]
  CASE[("cases/*.json<br/>hidden truth, secrets,<br/>clue conditions")] --> ENG
  ENG -->|"1. suspect prompt + history"| LLM["LLM provider<br/>Groq / OpenRouter / mock"]
  ENG -->|"2. game-master check<br/>(rules, then JSON verdict)"| LLM
  ENG -->|"3. clue detection (JSON)"| LLM
  ENG -->|"4. accusation judge (JSON)"| LLM
  ENG -.->|"draft rejected: regenerate once<br/>with feedback, else safe line"| ENG
```

One player turn:

1. **Suspect reply + emotion.** The reply starts with an emotion tag, which the engine parses, validates and clamps (see above). The system prompt is built from the case file: personality, speaking style, what they know, each secret with its *lie* and its *crack condition*, plus absolute rules (stay in character, never name the thief, answer in the player's language). The culprit gets the hidden timeline and a flag saying whether **confession is allowed yet**. The engine sets that flag from the clues you have found, not the model.
2. **Game-master check.** First deterministic rules: no "as an AI…", no premature confession, no secret details (e.g. where the carpet is hidden), no suspect naming the thief. Then a second model call compares the reply with the hidden truth and returns `{consistent, leaks_solution, breaks_character, issue}`. If either layer fails, the reply is regenerated once with the game master's feedback, and if that fails too, a safe in-character line is used. Every step is logged.
3. **Clue detection.** Only clues that this suspect can give and that are not yet found are candidates. The model returns `{"unlocked": [{"id": ...}]}`; invalid JSON gets one corrective retry, and unknown or ineligible ids are dropped.
4. **Accusation.** Whether you named the right person is checked **by code**. The model only decides which rubric points (motive, evidence) your text covers and writes feedback. If the judge fails, keyword scoring takes over.

| Path | What |
|---|---|
| `cases/stolen-fassi-carpet.json` | The handcrafted case: setting, 4 suspects, 8 clues, hidden timeline, solution, rubric |
| `cases/stolen-fassi-carpet.mock.json` | Script for the offline mock provider (never shown to real models) |
| `backend/app/game.py` | Engine: turns, game-master check, clue detection, scoring, injection heuristics |
| `backend/app/emotions.py` | Emotion tag parsing, validation, synonym mapping, neutral fallback, anti-leak clamp |
| `backend/app/prompts.py` | Every prompt in one file |
| `backend/app/llm.py` | OpenAI-compatible client (stdlib only), JSON parsing + retry, scripted test provider |
| `backend/app/mock_provider.py` | Deterministic offline provider |
| `backend/app/generator.py` | Stretch: AI-generated cases (schema validation + solvability review) |
| `frontend/src/art/` | All art, drawn in code: `portraits/` (4 suspects, face parts per emotion) and `scenes/` (shop, café, derb, dyers, map, title, reveal). See [docs/ART.md](docs/ART.md) |
| `frontend/src/game/` | Locations and hotspots, emotion → face table, typewriter hook, evidence-board logic |
| `frontend/src/components/` | Title, map, scene, dialogue box, evidence board, accusation, reveal, case file, debug panel, gallery |
| `frontend/src/audio/ambient.ts` | Web Audio ambience (noise, drone, oud-like plucks), muted by default |
| `scripts/` | `dev.mjs` (run both), `setup.mjs`, `playthrough.py` (HTTP play-through), `screenshots.mjs` |

## Setup (Windows, macOS, Linux)

Requirements: **Python 3.11+** and **Node 20+**. No Docker, no GPU, no local model, nothing heavy: the backend depends on Flask, flask-cors and python-dotenv only.

```bash
npm run setup     # creates backend/.venv, installs backend + frontend deps, copies .env.example to .env
npm run dev       # API on http://127.0.0.1:5050 + UI on http://127.0.0.1:5173 (Ctrl+C stops both)
```

Then open http://127.0.0.1:5173. `http://127.0.0.1:5173/?gallery` shows every portrait in every expression and every scene.

To run a second copy next to a running one: `API_PORT=5051 WEB_PORT=5174 node scripts/dev.mjs`. Out of the box it runs in **mock mode** (scripted suspects, no key, no network).

### Choose the AI provider (`.env`)

| Provider | Cost | Setup |
|---|---|---|
| **Groq** (default for real play) | free tier | Create a key at https://console.groq.com/keys, then `LLM_PROVIDER=groq`, `LLM_API_KEY=...`, `LLM_MODEL=openai/gpt-oss-120b` |
| **OpenRouter** (fallback) | free `:free` models | Key at https://openrouter.ai/keys, then `LLM_PROVIDER=openrouter`, `LLM_API_KEY=...`, `LLM_MODEL=google/gemma-4-31b-it:free` (tested 2026-12-01: the key worked, but 11 of 12 requests were refused with 429 "rate-limited upstream" (a pool shared by all free users), so it is not a usable fallback today; Groq is the reliable option) |
| **mock** | none | `LLM_PROVIDER=mock`: deterministic, keyword-based, English only. For tests and UI work |

Useful knobs: `LLM_CHECK_MODEL` (default `openai/gpt-oss-20b` on Groq) is the smaller model for the per-turn game-master and clue checks, which keeps play under the free-tier tokens-per-minute limit; `LLM_JUDGE_MODEL` (defaults to `LLM_MODEL`) scores the final accusation. `GM_MODE=rules` skips the model-based check (one fewer call per turn). `LLM_JSON_MODE=false` is for models that reject `response_format`. `ALLOW_SPOILERS=true` shows the truth in the debug panel.

Each turn costs up to 3 model calls (suspect, game master, clues), plus 1 more if a draft is regenerated. On Groq's free tier that is plenty for a full game; if a model hits its rate limit (HTTP 429), the client switches at once to the next model in `LLM_FALLBACK_MODELS` (each Groq model has its own quota), and only waits when all of them are limited. You can also switch to OpenRouter by changing two lines in `.env`.

**Never commit `.env`.** It is ignored by git, and `.env.example` contains placeholders only.

### Without npm scripts (PowerShell)

```powershell
py -3 -m venv backend\.venv
backend\.venv\Scripts\python -m pip install -r backend\requirements-dev.txt
cd frontend; npm install; cd ..
Copy-Item .env.example .env
# terminal 1
backend\.venv\Scripts\python backend\run.py
# terminal 2
cd frontend; npm run dev
```

## Tests

```bash
npm test                                   # backend pytest (mock provider) + frontend vitest
npm run build                              # type-check + production build
npm run playthrough                        # with `npm run dev` running: plays the whole case over HTTP
node scripts/screenshots.mjs [uiUrl] [outDir]   # with the servers running (mock): drives headless Edge/Chrome through every screen
```

Real-model smoke tests (injection in 3 languages, clue unlock, Darija, valid emotion tags) are skipped by default:

```bash
LIVE_LLM=1 backend/.venv/Scripts/python -m pytest backend/tests/test_live.py -s     # Git Bash, needs a key in .env
```

See [docs/TESTING.md](docs/TESTING.md) for the test plan and results.

## Single-service / deployment

`npm run build`, then `npm start`: Flask serves the built UI and the API on port 5050.

**Live deployment:** https://youssefbouktib.pythonanywhere.com runs on PythonAnywhere's free plan (no card needed; `api.groq.com` is on its outbound allowlist). Setup: `git clone` the repo, `pip3.12 install --user flask-cors python-dotenv`, upload the built `frontend/dist/`, create a *Manual configuration* web app (Python 3.12) whose WSGI file is:

```python
import sys
sys.path.insert(0, "/home/<user>/medina-mysteries/backend")
from run import app as application
```

and put `LLM_PROVIDER=groq` and `LLM_API_KEY=...` in `~/medina-mysteries/.env`. The free plan runs one process, which suits the in-memory sessions; log in once a month to keep the site running.

Other options: the [`Dockerfile`](Dockerfile) builds the same single service as one container (any Docker host), and [`render.yaml`](render.yaml) is a Render blueprint (Render asks for a card even on its free plan; set `LLM_API_KEY` in the dashboard). `frontend/netlify.toml` is an optional split setup that uses `VITE_API_URL` and `CORS_ORIGINS`. Sessions live in memory, so run one worker; a restart ends running games.

## Stretch features

- **Voice**: 🎙 dictation (FR / EN / ar-MA) and 🔊 read-aloud through the browser's free Web Speech API (best in Chrome or Edge).
- **AI-generated cases**: `POST /api/cases/generate {"theme": "..."}` asks the model for a new case in the template's structure, validates it strictly (`validate_case`), asks the game master to review solvability, and only then saves it as `cases/generated-*.json`. It is tested with the mock and scripted providers only; there is no UI button yet.

## Credits and honesty

Built during the AI OpenBuild hackathon (Nov–Dec 2026) by **Youssef Bouktib** (solo), with AI assistance from **Claude Code** (Anthropic) for code, case writing and docs. Everything in this repo was created during the event. Open-source pieces: Flask, flask-cors, python-dotenv, React, Vite, TypeScript, Vitest, Testing Library; fonts Amiri and Source Sans 3 (Google Fonts, OFL). All art is drawn in code (inline SVG/CSS); no image assets, no AI-generated images. The ambient sound is synthesised in the browser. The default model is open-weight `openai/gpt-oss-120b` on Groq's free tier (OpenRouter free models as a fallback). No datasets were used. The case, the characters and the shop are fictional.
