import { useEffect, useState } from "react";
import { shortName, type ChatMessage, type Suspect } from "../api";
import { Portrait } from "../art/portraits";
import { SCENES } from "../art/scenes";
import { lastEmotion, type Pose } from "../game/emotions";
import type { Hotspot, Location } from "../game/locations";
import { DialogueBox, type Line } from "./DialogueBox";

type Props = {
  location: Location;
  suspect: Suspect;
  history: ChatMessage[];
  thinking: boolean;
  hint: string;
  onSend: (message: string) => Promise<string | undefined>;
};

/** One location: painted background, clickable hotspots, the suspect's portrait and the visual-novel dialogue box. */
export function SceneView({ location, suspect, history, thinking, hint, onSend }: Props) {
  const Art = SCENES[location.scene];
  const [observed, setObserved] = useState<Hotspot | null>(null);
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const [investigate, setInvestigate] = useState(false);

  useEffect(() => {
    if (thinking) setObserved(null);
  }, [thinking]);

  const pose: Pose = thinking ? "thinking" : lastEmotion(history);
  const lastAssistant = [...history].reverse().find((m) => m.role === "assistant");
  const lastUser = [...history].reverse().find((m) => m.role === "user");
  const line: Line = observed
    ? { kind: "observation", text: observed.text, speaker: "", title: observed.label }
    : { kind: "suspect", text: lastAssistant?.content ?? suspect.opening_line, speaker: shortName(suspect.name) };

  const look = (h: Hotspot) => {
    setObserved(h);
    setSeen((s) => new Set(s).add(h.id));
    setInvestigate(false);
  };

  return (
    <div className={`scene-view ${investigate ? "investigating" : ""}`}>
      <div className="scene-stage">
        <div className="scene-box">
          <Art />
          {location.hotspots.map((h) => (
            <button
              key={h.id}
              className={`hotspot ${seen.has(h.id) ? "seen" : ""} ${observed?.id === h.id ? "on" : ""}`}
              style={{ left: `${h.x}%`, top: `${h.y}%` }}
              onClick={() => look(h)}
              aria-label={`Look at: ${h.label}`}
              title={h.label}
            >
              <span aria-hidden>🔍</span>
            </button>
          ))}
        </div>
        <div className="scene-vignette" aria-hidden />
        <div className="scene-label">
          <strong>{location.name}</strong>
          <small>{location.subtitle}</small>
        </div>
        <div className="portrait-wrap">
          <Portrait id={suspect.id} pose={pose} name={suspect.name} />
        </div>
        <button className="investigate-toggle chip" onClick={() => setInvestigate((v) => !v)} aria-pressed={investigate}>
          {investigate ? "← Back to " + shortName(suspect.name) : "🔍 Investigate the scene"}
        </button>
      </div>
      <DialogueBox
        line={line}
        pose={pose}
        suspectName={suspect.name}
        history={history}
        thinking={thinking}
        hint={hint}
        lastQuestion={lastAssistant && lastUser ? lastUser.content : undefined}
        onSend={onSend}
      />
    </div>
  );
}
