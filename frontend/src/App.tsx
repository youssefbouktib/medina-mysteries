import { useCallback, useEffect, useRef, useState } from "react";
import { api, safeStorage, type AccusationResult, type ChatMessage, type Clue, type GameEvent, type Health, type PublicCase } from "./api";
import { ambience } from "./audio/ambient";
import { EMPTY_BOARD, evidenceFromBoard, parseBoard, pinnedSuspect, type BoardState } from "./game/board";
import { LOCATIONS } from "./game/locations";
import { prefersReducedMotion } from "./game/useTypewriter";
import { Accusation } from "./components/Accusation";
import { CaseFile } from "./components/CaseFile";
import { ClueAlert } from "./components/ClueAlert";
import { DebugPanel } from "./components/DebugPanel";
import { EvidenceBoard } from "./components/EvidenceBoard";
import { MapView } from "./components/MapView";
import { Reveal } from "./components/Reveal";
import { SceneView } from "./components/SceneView";
import { Khatam, TitleScreen } from "./components/TitleScreen";

type Screen = "title" | "game" | "reveal";
type Overlay = null | "case" | "board" | "accuse";
const SESSION_KEY = "medina.session";

export default function App() {
  const [health, setHealth] = useState<Health | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [kase, setKase] = useState<PublicCase | null>(null);
  const [screen, setScreen] = useState<Screen>("title");
  const [place, setPlace] = useState<string>("map");
  const [fading, setFading] = useState(false);
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [firstBrief, setFirstBrief] = useState(false);
  const [histories, setHistories] = useState<Record<string, ChatMessage[]>>({});
  const [notebook, setNotebook] = useState<Clue[]>([]);
  const [events, setEvents] = useState<GameEvent[]>([]);
  const [thinking, setThinking] = useState(false);
  const [result, setResult] = useState<AccusationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [alerts, setAlerts] = useState<Clue[]>([]);
  const [fresh, setFresh] = useState<string[]>([]);
  const [board, setBoard] = useState<BoardState>(EMPTY_BOARD);
  const [showDebug, setShowDebug] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const fadeTimer = useRef<number | null>(null);

  useEffect(() => {
    api.health().then(setHealth).catch(() => setError("Cannot reach the game server. Is the backend running?"));
    const saved = safeStorage(SESSION_KEY);
    if (saved) {
      api
        .session(saved)
        .then((s) => {
          setSessionId(s.session_id);
          setKase(s.case);
          setHistories(s.histories);
          setNotebook(s.notebook);
          setResult(s.result);
          setBoard(parseBoard(safeStorage(`medina.board.${s.session_id}`)));
        })
        .catch(() => safeStorage(SESSION_KEY, null));
    }
  }, []);

  useEffect(() => {
    if (sessionId) safeStorage(`medina.board.${sessionId}`, JSON.stringify(board));
  }, [board, sessionId]);

  const toggleSound = () => {
    setSoundOn((on) => {
      if (on) ambience.stop();
      else ambience.start();
      return !on;
    });
  };

  const travel = useCallback((dest: string) => {
    setOverlay(null);
    if (prefersReducedMotion()) {
      setPlace(dest);
      return;
    }
    setFading(true);
    if (fadeTimer.current) window.clearTimeout(fadeTimer.current);
    fadeTimer.current = window.setTimeout(() => {
      setPlace(dest);
      setFading(false);
    }, 280);
  }, []);

  const start = useCallback(async () => {
    setError(null);
    try {
      const s = await api.newSession();
      safeStorage(SESSION_KEY, s.session_id);
      setSessionId(s.session_id);
      setKase(s.case);
      setHistories({});
      setNotebook([]);
      setEvents([]);
      setResult(null);
      setBoard(EMPTY_BOARD);
      setAlerts([]);
      setPlace("map");
      setScreen("game");
      setFirstBrief(true);
      setOverlay("case");
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  const resume = () => {
    if (result) setScreen("reveal");
    else {
      setScreen("game");
      setPlace("map");
    }
  };

  const location = LOCATIONS.find((l) => l.id === place) ?? null;
  const active = location?.suspectId ?? null;

  const send = useCallback(
    async (message: string) => {
      if (!sessionId || !active || thinking) return;
      setError(null);
      setThinking(true);
      setHistories((h) => ({ ...h, [active]: [...(h[active] ?? []), { role: "user", content: message }] }));
      try {
        const r = await api.ask(sessionId, active, message);
        setHistories((h) => ({ ...h, [active]: [...(h[active] ?? []), { role: "assistant", content: r.reply, emotion: r.emotion }] }));
        setEvents((ev) => [...ev, ...r.events]);
        if (r.new_clues.length) {
          const who = kase?.suspects.find((s) => s.id === active)?.name;
          const found = r.new_clues.map((c) => ({ ...c, found_with: who }));
          setNotebook((n) => [...n, ...found]);
          setAlerts((a) => [...a, ...found]);
          setFresh((f) => [...f, ...found.map((c) => c.id)]);
          ambience.chime();
        }
        return r.reply;
      } catch (e) {
        setHistories((h) => ({ ...h, [active]: (h[active] ?? []).slice(0, -1) }));
        setError((e as Error).message);
      } finally {
        setThinking(false);
      }
    },
    [sessionId, active, thinking, kase],
  );

  const accuse = useCallback(
    async (suspectId: string, motive: string, evidence: string) => {
      if (!sessionId) return;
      setThinking(true);
      setError(null);
      try {
        const r = await api.accuse(sessionId, suspectId, motive, evidence);
        setResult(r);
        setOverlay(null);
        setScreen("reveal");
        window.scrollTo({ top: 0 });
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setThinking(false);
      }
    },
    [sessionId],
  );

  const restart = () => {
    safeStorage(SESSION_KEY, null);
    setSessionId(null);
    setKase(null);
    setResult(null);
    setScreen("title");
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (showDebug) setShowDebug(false);
      else if (overlay === "case" || overlay === "accuse") setOverlay(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [overlay, showDebug]);

  const dismissAlert = useCallback(() => setAlerts((a) => a.slice(1)), []);
  const suspect = kase?.suspects.find((s) => s.id === active) ?? null;
  const culpritId = result ? kase?.suspects.find((s) => s.name === result.reveal.culprit)?.id : undefined;

  return (
    <div className={`app screen-${screen}`}>
      {error && (
        <div className="banner error" role="alert">
          {error} <button onClick={() => setError(null)} aria-label="Dismiss">×</button>
        </div>
      )}

      {screen === "title" && (
        <TitleScreen health={health} hasSession={!!sessionId} onStart={start} onResume={resume} soundOn={soundOn} onSound={toggleSound} />
      )}

      {screen === "game" && kase && (
        <>
          <header className="hud">
            <button className="brand" onClick={() => setScreen("title")} aria-label="Back to the title screen">
              <Khatam size={30} />
              <span>
                <strong className="brand-name">Medina Mysteries</strong>
                <small>{location ? location.name : "Map of the medina"}</small>
              </span>
            </button>
            <nav className="hud-nav">
              {location && (
                <button className="chip" onClick={() => travel("map")}>
                  🗺 <span className="long">Map</span>
                </button>
              )}
              <button className={`chip board-chip ${alerts.length ? "bump" : ""}`} onClick={() => setOverlay("board")} aria-label={`Evidence board, ${notebook.length} of ${kase.clue_count} clues`}>
                📌 <span className="long">Evidence </span>
                <b>
                  {notebook.length}/{kase.clue_count}
                </b>
              </button>
              <button className="chip" onClick={() => setOverlay("case")}>
                📜 <span className="long">Case file</span>
              </button>
              <button className="chip ghost" onClick={() => setShowDebug((v) => !v)} aria-expanded={showDebug}>
                ⚙ <span className="long">How the </span>AI<span className="long"> works</span>
              </button>
              <button className="chip ghost" onClick={toggleSound} aria-pressed={soundOn} aria-label={soundOn ? "Mute ambient sound" : "Play ambient sound"}>
                {soundOn ? "🔊" : "🔇"}
              </button>
            </nav>
          </header>

          <main className="stage" key={place}>
            {location && suspect ? (
              <SceneView location={location} suspect={suspect} history={histories[suspect.id] ?? []} thinking={thinking} hint={kase.language_hint} onSend={send} />
            ) : (
              <>
                <MapView suspects={kase.suspects} histories={histories} current={null} onTravel={travel} />
                <div className="map-actions">
                  <button className="btn" onClick={() => setOverlay("board")}>
                    📌 Evidence board
                  </button>
                  <button className="btn danger" onClick={() => setOverlay("accuse")}>
                    ⚖ Make an accusation
                  </button>
                </div>
              </>
            )}
          </main>
          <div className={`fade-curtain ${fading ? "on" : ""}`} aria-hidden />

          {overlay === "case" && (
            <CaseFile
              kase={kase}
              first={firstBrief}
              onClose={() => {
                setOverlay(null);
                setFirstBrief(false);
              }}
            />
          )}
          {overlay === "board" && (
            <EvidenceBoard
              clues={notebook}
              suspects={kase.suspects}
              total={kase.clue_count}
              board={board}
              sessionId={sessionId ?? ""}
              fresh={fresh}
              onChange={setBoard}
              onAccuse={() => {
                setFresh([]);
                setOverlay("accuse");
              }}
              onClose={() => {
                setFresh([]);
                setOverlay(null);
              }}
            />
          )}
          {overlay === "accuse" && (
            <Accusation
              kase={kase}
              notebook={notebook}
              busy={thinking}
              initialEvidence={evidenceFromBoard(board, notebook, kase.suspects)}
              initialSuspect={pinnedSuspect(board, kase.suspects)}
              onSubmit={accuse}
              onBack={() => setOverlay(null)}
            />
          )}
          {alerts[0] && overlay !== "board" && <ClueAlert key={alerts[0].id} clue={alerts[0]} onDone={dismissAlert} />}
        </>
      )}

      {screen === "reveal" && result && <Reveal result={result} onRestart={restart} culpritId={culpritId} />}

      {showDebug && sessionId && <DebugPanel sessionId={sessionId} liveEvents={events} suspects={kase?.suspects ?? []} onClose={() => setShowDebug(false)} />}

      {screen === "title" && (
        <footer className="foot">
          {health ? (
            <span>
              AI: <b>{health.provider}</b> · {health.model}
              {health.provider === "mock" && " (offline scripted mode, no real model)"}
            </span>
          ) : (
            <span>Connecting…</span>
          )}
          <span>A fictional case. Any resemblance to real persons is coincidental. Art drawn in code.</span>
        </footer>
      )}
    </div>
  );
}
