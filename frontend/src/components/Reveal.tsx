import type { AccusationResult } from "../api";
import { Portrait } from "../art/portraits";
import { RevealScene } from "../art/scenes/RevealScene";

type Props = { result: AccusationResult; onRestart: () => void; culpritId?: string };

/** Ending scene: the carpet in the morning light, the verdict, then the true story. */
export function Reveal({ result, onRestart, culpritId }: Props) {
  const r = result;
  return (
    <div className="reveal-screen">
      <div className="reveal-bg" aria-hidden>
        <RevealScene />
      </div>
      <p className="reveal-caption">The Lalla Zineb carpet, safe. Her name is still woven in the border.</p>
      <div className="reveal">
        <div className={`verdict ${r.correct_culprit ? "win" : "lose"}`}>
          {culpritId && (
            <div className="verdict-portrait">
              <Portrait id={culpritId} pose={r.correct_culprit ? "confessing" : "sad"} name={r.reveal.culprit} />
            </div>
          )}
          <div className="verdict-body">
            <p className="eyebrow">{r.correct_culprit ? "Case solved" : "The thief walks free"}</p>
            <h2>{r.rank}</h2>
            <div className="score" aria-label={`Score ${r.score} out of 100`}>
              <span>{r.score}</span>
              <small>/100</small>
            </div>
            <p>
              You accused <b>{r.accused}</b>. {r.correct_culprit ? "Correct." : `The thief was ${r.reveal.culprit}.`}
            </p>
            <ul className="breakdown">
              <li>Culprit {r.breakdown.culprit}/40</li>
              <li>Motive {r.breakdown.motive}/30</li>
              <li>Evidence {r.breakdown.evidence}/30</li>
              <li>
                {r.clues_found}/{r.clue_count} clues · {r.turns} questions
              </li>
            </ul>
          </div>
        </div>

        <div className="paper">
          <h3>The game master's notes</h3>
          <p>{r.feedback}</p>
          <div className="two-col">
            {r.covered.length > 0 && (
              <div>
                <h4>✓ You saw</h4>
                <ul>{r.covered.map((c) => <li key={c}>{c}</li>)}</ul>
              </div>
            )}
            {r.missed.length > 0 && (
              <div>
                <h4>✗ You missed</h4>
                <ul>{r.missed.map((c) => <li key={c}>{c}</li>)}</ul>
              </div>
            )}
          </div>
          <small className="muted">Scored by: {r.judged_by === "llm" ? "AI game master (culprit checked by code)" : r.judged_by}</small>
        </div>

        <div className="paper story">
          <h3>What really happened</h3>
          <p className="story-text">{r.reveal.story}</p>
          <h4>The night, minute by minute</h4>
          <ul className="timeline">
            {r.reveal.timeline.map((t) => (
              <li key={t.time + t.event}>
                <b>{t.time}</b> {t.event}
              </li>
            ))}
          </ul>
          <h4>Key clues</h4>
          <ul className="keyclues">
            {r.reveal.key_clues.map((k) => (
              <li key={k.title} className={k.found ? "found" : ""}>
                {k.found ? "✓" : "○"} {k.title}
              </li>
            ))}
          </ul>
          <p className="muted">Red herrings: {r.reveal.red_herrings.join(" · ")}</p>
        </div>

        <button className="btn primary big" onClick={onRestart}>
          Play again
        </button>
      </div>
    </div>
  );
}
