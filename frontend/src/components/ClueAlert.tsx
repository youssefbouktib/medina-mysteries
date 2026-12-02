import { useEffect } from "react";
import type { Clue } from "../api";

/** "New clue!": a paper card stamps in, then flies off towards the evidence board button. Click to dismiss. */
export function ClueAlert({ clue, onDone }: { clue: Clue; onDone: () => void }) {
  useEffect(() => {
    const t = window.setTimeout(onDone, 3200);
    return () => window.clearTimeout(t);
  }, [clue.id, onDone]);
  return (
    <div className="clue-alert" role="status" onClick={onDone}>
      <div className="sparkles" aria-hidden>
        {Array.from({ length: 10 }, (_, i) => (
          <i key={i} style={{ ["--a" as string]: `${i * 36}deg` }} />
        ))}
      </div>
      <div className="clue-card-fly">
        <span className="stamp">New clue!</span>
        <h3>{clue.title}</h3>
        <p>{clue.description}</p>
        <small>Pinned to your evidence board</small>
      </div>
    </div>
  );
}
