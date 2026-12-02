import { shortName, type PublicCase } from "../api";
import { Portrait } from "../art/portraits";
import { locationOf } from "../game/locations";

type Props = { kase: PublicCase; onClose: () => void; first?: boolean };

/** The briefing, as a parchment case file: what happened, the public facts, who to question and where. */
export function CaseFile({ kase, onClose, first }: Props) {
  return (
    <div className="overlay" role="dialog" aria-label="Case file" onClick={onClose}>
      <div className="case-file" onClick={(e) => e.stopPropagation()}>
        <p className="eyebrow">Case file nº 1 · {kase.setting.city}</p>
        <h2>{kase.title}</h2>
        <p className="case-place">
          {kase.setting.place}. {kase.setting.time}.
        </p>
        <p>{kase.briefing}</p>
        <h3>Established facts</h3>
        <ul className="facts">
          {kase.crime.public_facts.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
        <h3>The four people to question</h3>
        <ul className="dossier">
          {kase.suspects.map((s) => (
            <li key={s.id}>
              <div className="mini-portrait">
                <Portrait id={s.id} pose="neutral" crop="head" />
              </div>
              <div>
                <b>{s.name}</b>, {s.age} · <span className="muted">{s.role}</span>
                <p>{s.public_bio}</p>
                <small className="where">📍 {locationOf(s.id)?.name ?? "In the medina"}</small>
              </div>
            </li>
          ))}
        </ul>
        <button className="btn primary big" onClick={onClose}>
          {first ? "Into the medina →" : "Close the file"}
        </button>
        <p className="muted small">
          Tip: travel on the map, talk to {kase.suspects.map((s) => shortName(s.name)).join(", ")}, look around with 🔍, and pin your clues on the evidence board.
        </p>
      </div>
    </div>
  );
}
