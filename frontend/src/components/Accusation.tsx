import { useState } from "react";
import type { Clue, PublicCase } from "../api";
import { Portrait } from "../art/portraits";

type Props = {
  kase: PublicCase;
  notebook: Clue[];
  busy: boolean;
  initialEvidence?: string;
  initialSuspect?: string | null;
  onSubmit: (suspectId: string, motive: string, evidence: string) => void;
  onBack: () => void;
};

/** The accusation: pick the thief, explain why and how you know. Evidence can be pre-filled from pinned board cards. */
export function Accusation({ kase, notebook, busy, initialEvidence = "", initialSuspect = null, onSubmit, onBack }: Props) {
  const [who, setWho] = useState<string | null>(initialSuspect);
  const [motive, setMotive] = useState("");
  const [evidence, setEvidence] = useState(initialEvidence);
  const ready = who && motive.trim().length >= 5 && evidence.trim().length >= 5;

  return (
    <div className="overlay accuse-overlay" role="dialog" aria-label="Accusation">
      <div className="accusation">
        <button className="btn small" onClick={onBack}>
          ← Keep investigating
        </button>
        <h2>Your accusation</h2>
        <p className="muted">One chance. The game master will compare your reasoning with what really happened.</p>

        <fieldset className="pick">
          <legend>Who stole the carpet?</legend>
          {kase.suspects.map((s) => (
            <label key={s.id} className={`pick-card ${who === s.id ? "on" : ""}`}>
              <input type="radio" name="culprit" value={s.id} checked={who === s.id} onChange={() => setWho(s.id)} />
              <span className="pick-face">
                <Portrait id={s.id} pose={who === s.id ? "nervous" : "neutral"} crop="head" />
              </span>
              <span>{s.name}</span>
            </label>
          ))}
        </fieldset>

        <label className="field">
          <span>Why? (motive)</span>
          <textarea rows={3} value={motive} maxLength={1500} onChange={(e) => setMotive(e.target.value)} placeholder="What drove them to do it?" />
        </label>

        <label className="field">
          <span>How do you know? (evidence){initialEvidence && <em className="prefilled"> · pre-filled from your pinned cards</em>}</span>
          <textarea rows={5} value={evidence} maxLength={2500} onChange={(e) => setEvidence(e.target.value)} placeholder="Which clues prove it? What rules out the others?" />
        </label>
        {notebook.length > 0 && (
          <div className="cite">
            <small>Cite a clue:</small>
            {notebook.map((c) => (
              <button key={c.id} type="button" className="chip" onClick={() => setEvidence((e) => (e ? e + "\n" : "") + `${c.title}: ${c.description}`)}>
                + {c.title}
              </button>
            ))}
          </div>
        )}

        <button className="btn danger big" disabled={!ready || busy} onClick={() => who && onSubmit(who, motive, evidence)}>
          {busy ? "The game master is deliberating…" : "⚖ Accuse"}
        </button>
      </div>
    </div>
  );
}
