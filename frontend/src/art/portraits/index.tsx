import type { ComponentType } from "react";
import { EMOTION_LABEL, type Pose } from "../../game/emotions";
import { DrissArt } from "./Driss";
import { Face, headPath } from "./Face";
import { NadiaArt } from "./Nadia";
import { RachidArt } from "./Rachid";
import { TaziArt } from "./Tazi";

export type PortraitArt = ComponentType<{ pose: Pose }>;

/**
 * Suspect id -> portrait art. To use a drawn PNG instead, replace an entry with a component that renders
 * <image href="/art/tazi-nervous.png" width="400" height="520" /> for the given pose (see docs/ART.md).
 */
export const PORTRAITS: Record<string, PortraitArt> = {
  tazi: TaziArt,
  rachid: RachidArt,
  nadia: NadiaArt,
  driss: DrissArt,
};

/** Used for suspects of other (e.g. generated) cases: a neutral silhouette that still emotes. */
function GenericArt({ pose }: { pose: Pose }) {
  return (
    <g>
      <g className="body">
        <path d="M 40 520 C 50 430, 98 386, 164 370 L 236 370 C 302 386, 350 430, 360 520 Z" fill="#7a5c3e" />
        <rect x="178" y="270" width="44" height="110" rx="16" fill="#c08a60" />
      </g>
      <g className="head">
        <path d={headPath(200, 116, 144, 188, 0.5)} fill="#c08a60" />
        <path d="M 130 170 C 130 100, 270 100, 270 170 Q 200 140 130 170 Z" fill="#3a2a20" />
        <Face pose={pose} eyeY={204} mouthY={266} skin="#c08a60" skinShade="#94633f" />
      </g>
    </g>
  );
}

type Props = { id: string; pose: Pose; name?: string; crop?: "full" | "head"; className?: string };

export function Portrait({ id, pose, name, crop = "full", className = "" }: Props) {
  const Art = PORTRAITS[id] ?? GenericArt;
  const label = name ? `${name}, ${pose === "thinking" ? "thinking" : `looks ${EMOTION_LABEL[pose]}`}` : undefined;
  return (
    <svg
      className={`portrait pose-${pose} ${className}`}
      viewBox={crop === "head" ? "100 52 200 236" : "0 0 400 520"}
      preserveAspectRatio="xMidYMax meet"
      role="img"
      aria-label={label}
      data-pose={pose}
      data-suspect={id}
    >
      <g className="breath">
        <g key={pose} className="emote">
          <Art pose={pose} />
        </g>
      </g>
      {pose === "thinking" && crop === "full" && (
        <g className="thought" aria-hidden>
          <circle cx="300" cy="112" r="7" fill="#fffaf1" opacity="0.9" />
          <circle cx="318" cy="88" r="11" fill="#fffaf1" opacity="0.9" />
          <ellipse cx="350" cy="52" rx="40" ry="26" fill="#fffaf1" opacity="0.95" />
          {[334, 350, 366].map((x, i) => (
            <circle key={x} className="think-dot" style={{ animationDelay: `${i * 0.18}s` }} cx={x} cy="53" r="4.5" fill="#2a1f17" />
          ))}
        </g>
      )}
    </svg>
  );
}
