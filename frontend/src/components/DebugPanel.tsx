import { useEffect, useState } from "react";
import { api, type DebugInfo, type GameEvent, type Suspect } from "../api";

type Props = { sessionId: string; liveEvents: GameEvent[]; suspects: Suspect[]; onClose: () => void };

const LABEL: Record<string, string> = {
  injection_detected: "🛡 Prompt-injection attempt detected",
  language: "🌐 Language of your question (the suspect must answer in it)",
  reply_generated: "💬 Suspect reply drafted",
  emotion: "🎭 Emotion tag (drives the portrait)",
  gm_verdict: "⚖ Game-master check",
  regenerating: "↻ Draft rejected, regenerating",
  fallback_reply: "⚠ Safe fallback line used",
  clue_unlocked: "🔎 Clue unlocked",
  clue_check: "🔍 Clue detector: nothing new",
  clue_detection_error: "⚠ Clue detector failed",
  gm_unavailable: "⚠ Game-master model unavailable (rules only)",
  confession_unlocked: "🔓 Confession now possible",
  accusation_scored: "🏁 Accusation scored",
  judge_fallback: "⚠ Judge fell back to keyword scoring",
  llm_error: "⚠ Provider error",
};

function details(e: GameEvent): string {
  const skip = new Set(["turn", "type", "suspect", "t", "secret"]);
  return Object.entries(e)
    .filter(([k, v]) => !skip.has(k) && v !== "" && v !== null && v !== undefined)
    .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") || "none" : String(v)}`)
    .join(" · ");
}

export function DebugPanel({ sessionId, liveEvents, suspects, onClose }: Props) {
  const [info, setInfo] = useState<DebugInfo | null>(null);
  useEffect(() => {
    api.debug(sessionId).then(setInfo).catch(() => setInfo(null));
  }, [sessionId, liveEvents.length]);

  const name = (id: string | null) => suspects.find((s) => s.id === id)?.name ?? "";
  const events = (info?.events ?? []).slice(-60).reverse();

  return (
    <div className="debug" role="dialog" aria-label="How the AI works">
      <div className="nb-head">
        <h2>How the AI works</h2>
        <button className="btn small" onClick={onClose} aria-label="Close">
          ×
        </button>
      </div>
      <ol className="pipeline">
        <li>
          <b>Suspect model</b> answers in character from a private case file (secrets, lies, what makes them crack), in the
          language you wrote in (English, French or Darija, detected by code each turn).
        </li>
        <li>
          <b>Emotion tag</b>: the same reply starts with one tag from a fixed set (neutral, nervous, angry, sad, amused,
          confessing). Code validates it, falls back to neutral, and never lets the thief's face "confess" before the evidence
          allows it. The portrait's eyes, brows and mouth follow it.
        </li>
        <li>
          <b>Game master</b> checks the draft: rules (no AI talk, no early confession, no leaked secrets) then a second model call
          against the hidden truth. Fails → one regeneration with feedback.
        </li>
        <li>
          <b>Clue detector</b> returns strict JSON: which clue conditions the reply satisfied. Unknown ids are discarded.
        </li>
        <li>
          <b>Judge</b> grades your accusation against a rubric; whether you named the right person is checked by code, not the model.
        </li>
      </ol>
      <p className="muted">
        Provider: <b>{info?.provider}</b> · {info?.model} · GM mode: {info?.gm_mode}.{" "}
        {info?.spoilers ? "Spoiler mode ON." : "Spoiler-free: hidden truth and rejected drafts are never sent to your browser."}
      </p>
      {info?.truth && (
        <p className="spoiler">
          Culprit (spoiler mode): <b>{name(info.truth.culprit_id)}</b>
        </p>
      )}
      <ul className="events">
        {events.length === 0 && <li className="muted">Ask a suspect something to see the pipeline run.</li>}
        {events.map((e, i) => (
          <li key={i} className={`ev ${e.type} ${e.type === "gm_verdict" ? (e.passed ? "pass" : "fail") : ""}`}>
            <span className="ev-turn">#{e.turn}</span>
            <span>
              <b>{LABEL[e.type] ?? e.type}</b> {e.suspect && <em>{name(e.suspect)}</em>}
              <br />
              <small>{details(e)}</small>
              {e.secret ? <small className="spoiler"><br />{JSON.stringify(e.secret)}</small> : null}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
