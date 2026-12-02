import { useEffect, useState } from "react";
import { safeStorage, type Clue } from "../api";

type Props = { clues: Clue[]; total: number; sessionId: string; onClose: () => void };

// Times like "Thu 18:30", "00:30", "06:05", "Tue" sorted into one night.
function sortKey(t: string): number {
  const day = /tue/i.test(t) ? 0 : /thu/i.test(t) ? 1 : 2;
  const m = t.match(/(\d{1,2}):(\d{2})/);
  if (!m) return day * 10000;
  let h = Number(m[1]);
  if (day === 2 && h >= 12) h -= 24; // a bare evening time belongs to Thursday
  return (day === 1 ? 10000 : day === 0 ? 0 : 20000) + h * 60 + Number(m[2]);
}

export function Notebook({ clues, total, sessionId, onClose }: Props) {
  const noteKey = `medina.notes.${sessionId}`;
  const [notes, setNotes] = useState(() => safeStorage(noteKey) ?? "");
  useEffect(() => {
    safeStorage(noteKey, notes);
  }, [noteKey, notes]);

  const timeline = clues
    .filter((c) => c.timeline)
    .map((c) => c.timeline!)
    .sort((a, b) => sortKey(a.time) - sortKey(b.time));

  return (
    <div className="notebook">
      <div className="nb-head">
        <h2>Notebook</h2>
        <span className="count">
          {clues.length}/{total} clues
        </span>
        <button className="btn small close-side" onClick={onClose} aria-label="Close notebook">
          ×
        </button>
      </div>
      {clues.length === 0 ? (
        <p className="muted">No clues yet. Ask about doors, keys, the night, the carpet… Suspects only give up what you ask for.</p>
      ) : (
        <ol className="clues">
          {clues.map((c) => (
            <li key={c.id} className="clue">
              <strong>{c.title}</strong>
              <p>{c.description}</p>
              {c.found_with && <small>from {c.found_with}</small>}
            </li>
          ))}
        </ol>
      )}

      {timeline.length > 0 && (
        <>
          <h3>Timeline</h3>
          <ul className="timeline">
            {timeline.map((t) => (
              <li key={t.time + t.note}>
                <b>{t.time}</b> {t.note}
              </li>
            ))}
          </ul>
        </>
      )}

      <h3>My notes</h3>
      <textarea className="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Hunches, contradictions, questions to ask…" rows={5} />
    </div>
  );
}
