import { shortName, type ChatMessage, type Suspect } from "../api";
import { Portrait } from "../art/portraits";
import { MapScene } from "../art/scenes/MapScene";
import { lastEmotion } from "../game/emotions";
import { LOCATIONS } from "../game/locations";

type Props = {
  suspects: Suspect[];
  histories: Record<string, ChatMessage[]>;
  current: string | null;
  onTravel: (locationId: string) => void;
};

/** The medina map: click a location to walk there. */
export function MapView({ suspects, histories, current, onTravel }: Props) {
  return (
    <div className="map-view">
      <div className="scene-stage">
        <div className="scene-box">
          <MapScene />
          {LOCATIONS.map((loc) => {
            const s = suspects.find((x) => x.id === loc.suspectId);
            const n = Math.floor((histories[loc.suspectId]?.length ?? 0) / 2);
            return (
              <button
                key={loc.id}
                className={`map-marker ${current === loc.id ? "here" : ""}`}
                style={{ left: `${loc.map.x}%`, top: `${loc.map.y}%` }}
                onClick={() => onTravel(loc.id)}
                aria-label={`Go to ${loc.name}${s ? `, where ${s.name} is` : ""}${n ? ` (${n} questions asked)` : ""}`}
              >
                <span className="marker-face">
                  {s && <Portrait id={s.id} pose={lastEmotion(histories[s.id])} crop="head" />}
                </span>
                <span className="marker-label">
                  <b>{loc.name}</b>
                  <small>
                    {s ? shortName(s.name) : ""}
                    {n ? ` · ${n} question${n > 1 ? "s" : ""}` : ""}
                  </small>
                </span>
                {current === loc.id && <span className="you-are-here">You are here</span>}
              </button>
            );
          })}
        </div>
      </div>
      <p className="map-hint">Choose where to go. Each suspect waits at their own place in the medina.</p>
      <ul className="destinations" aria-label="Destinations">
        {LOCATIONS.map((loc) => {
          const s = suspects.find((x) => x.id === loc.suspectId);
          const n = Math.floor((histories[loc.suspectId]?.length ?? 0) / 2);
          return (
            <li key={loc.id}>
              <button onClick={() => onTravel(loc.id)}>
                <span className="mini-portrait">{s && <Portrait id={s.id} pose={lastEmotion(histories[s.id])} crop="head" />}</span>
                <span>
                  <b>{loc.name}</b>
                  <small>
                    {loc.subtitle}
                    {s ? ` · ${shortName(s.name)}` : ""}
                    {n ? ` · ${n} question${n > 1 ? "s" : ""}` : ""}
                  </small>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
