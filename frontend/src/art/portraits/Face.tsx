import { FACE, type Pose } from "../../game/emotions";
import { INK } from "../palette";

/**
 * Shared, swappable face parts (eyes, brows, nose, mouth, small extras) for every portrait.
 * Expressions are made by swapping parts from the FACE table, never by redrawing a character.
 * Coordinates live in the portrait viewBox (0 0 400 520); the face is centred on `cx`.
 */
export type FaceProps = {
  pose: Pose;
  cx?: number;
  eyeY: number;
  gap?: number; // half distance between eye centres
  mouthY: number;
  skin: string;
  skinShade: string;
  brow?: string;
  browWidth?: number;
  eyeR?: number;
  lashes?: boolean;
  lines?: boolean; // age lines
  nose?: "long" | "small" | "broad";
  lips?: string;
};

export function Face({ pose, cx = 200, eyeY, gap = 34, mouthY, skin, skinShade, brow = INK, browWidth = 6, eyeR = 7.5,
  lashes = false, lines = false, nose = "long", lips }: FaceProps) {
  const p = FACE[pose];
  const L = cx - gap;
  const R = cx + gap;
  return (
    <g className="face" data-eyes={p.eyes} data-brows={p.brows} data-mouth={p.mouth}>
      {lines && <AgeLines cx={cx} eyeY={eyeY} gap={gap} mouthY={mouthY} color={skinShade} />}
      <Nose cx={cx} eyeY={eyeY} mouthY={mouthY} kind={nose} shade={skinShade} />
      <g className="eyes">
        <Eye x={L} y={eyeY} shape={p.eyes} r={eyeR} skin={skin} lashes={lashes} side={-1} />
        <Eye x={R} y={eyeY} shape={p.eyes} r={eyeR} skin={skin} lashes={lashes} side={1} />
      </g>
      <Brows L={L} R={R} y={eyeY - 24} shape={p.brows} color={brow} width={browWidth} />
      <Mouth cx={cx} y={mouthY} shape={p.mouth} lips={lips} />
      {p.extra === "sweat" && (
        <path className="sweat" d={`M ${R + 46} ${eyeY - 30} q -7 12 0 16 q 7 -4 0 -16 z`} fill="#9fd3e6" stroke="#5aa5c2" strokeWidth="1.5" />
      )}
      {p.extra === "flush" && (
        <g fill="#d9483b" opacity="0.28">
          <ellipse cx={L - 12} cy={eyeY + 30} rx="17" ry="9" />
          <ellipse cx={R + 12} cy={eyeY + 30} rx="17" ry="9" />
        </g>
      )}
      {p.extra === "blush" && (
        <g fill="#e8806b" opacity="0.3">
          <ellipse cx={L - 10} cy={eyeY + 28} rx="15" ry="8" />
          <ellipse cx={R + 10} cy={eyeY + 28} rx="15" ry="8" />
        </g>
      )}
      {p.extra === "tear" && (
        <path className="tear" d={`M ${R + 4} ${eyeY + 10} q -6 11 0 15 q 6 -4 0 -15 z`} fill="#bfe3f0" stroke="#6fb3cc" strokeWidth="1.2" />
      )}
    </g>
  );
}

function Eye({ x, y, shape, r, skin, lashes, side }: { x: number; y: number; shape: string; r: number; skin: string; lashes: boolean; side: number }) {
  const stroke = { stroke: INK, strokeWidth: 4.5, strokeLinecap: "round" as const, fill: "none" };
  if (shape === "smile") return <path d={`M ${x - 11} ${y + 3} Q ${x} ${y - 9} ${x + 11} ${y + 3}`} {...stroke} />;
  if (shape === "closed") return <path d={`M ${x - 11} ${y} Q ${x} ${y + 8} ${x + 11} ${y}`} {...stroke} />;
  // "aside": both pupils glance away from the detective; "up": the thinking glance.
  const dx = shape === "aside" ? -5 : shape === "up" ? 4 : 0;
  const dy = shape === "up" ? -4 : shape === "lowered" ? 2 : shape === "aside" ? 1 : 0;
  return (
    <g>
      <ellipse cx={x + dx} cy={y + dy} rx={r * 0.9} ry={r} fill={INK} />
      <circle cx={x + dx + 2.2} cy={y + dy - 2.6} r={r * 0.3} fill="#fff" opacity="0.9" />
      {/* lids: lowered (sad) and narrow (angry) eyes get a skin-coloured lid over the top */}
      {shape === "lowered" && <path d={`M ${x - 13} ${y - 2} Q ${x} ${y - 6} ${x + 13} ${y - 2} L ${x + 13} ${y - 14} L ${x - 13} ${y - 14} Z`} fill={skin} />}
      {shape === "narrow" && (
        <path d={`M ${x - 13} ${y - 1 + side * 2} L ${x + 13} ${y - 1 - side * 2} L ${x + 13} ${y - 14} L ${x - 13} ${y - 14} Z`} fill={skin} />
      )}
      {(shape === "lowered" || shape === "narrow") && (
        <path d={shape === "lowered" ? `M ${x - 12} ${y - 2} Q ${x} ${y - 6} ${x + 12} ${y - 2}` : `M ${x - 12} ${y - 1 + side * 2} L ${x + 12} ${y - 1 - side * 2}`}
          stroke={INK} strokeWidth="3" strokeLinecap="round" fill="none" />
      )}
      {lashes && shape !== "lowered" && shape !== "narrow" && (
        <path d={`M ${x + side * 8} ${y - 6} l ${side * 6} -4`} stroke={INK} strokeWidth="3" strokeLinecap="round" />
      )}
    </g>
  );
}

const BROWS: Record<string, [number, number, number]> = {
  // [inner y offset, outer y offset, arch] relative to the brow line; negative = higher
  relaxed: [0, 0, -4],
  worried: [-9, 3, -1],
  furrowed: [9, -5, 2],
  sorrow: [-8, 5, 2],
  raised: [-7, -6, -7],
  soft: [-6, 2, -2],
  quizzical: [0, 0, -4],
};

function Brows({ L, R, y, shape, color, width }: { L: number; R: number; y: number; shape: string; color: string; width: number }) {
  const [inner, outer, arch] = BROWS[shape] ?? BROWS.relaxed;
  const one = (x: number, side: number, extraLift = 0) => {
    const xi = x - side * 12;
    const xo = x + side * 14;
    const yi = y + inner - extraLift;
    const yo = y + outer - extraLift;
    return `M ${xi} ${yi} Q ${(xi + xo) / 2} ${(yi + yo) / 2 + arch} ${xo} ${yo}`;
  };
  return (
    <g className="brows" stroke={color} strokeWidth={width} strokeLinecap="round" fill="none">
      <path d={one(L, -1)} />
      <path d={one(R, 1, shape === "quizzical" ? 8 : 0)} />
    </g>
  );
}

function Mouth({ cx, y, shape, lips }: { cx: number; y: number; shape: string; lips?: string }) {
  const s = { stroke: INK, strokeWidth: 4.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  switch (shape) {
    case "wavy":
      return <path className="mouth" d={`M ${cx - 16} ${y + 1} q 5 -5 10 0 t 10 0 t 10 0`} {...s} />;
    case "frown":
      return <path className="mouth" d={`M ${cx - 17} ${y + 5} Q ${cx} ${y - 7} ${cx + 17} ${y + 5}`} {...s} strokeWidth={5.5} />;
    case "down":
      return <path className="mouth" d={`M ${cx - 13} ${y + 4} Q ${cx} ${y - 3} ${cx + 13} ${y + 4}`} {...s} />;
    case "grin":
      return (
        <g className="mouth">
          <path d={`M ${cx - 20} ${y - 3} Q ${cx} ${y + 22} ${cx + 20} ${y - 3} Z`} fill="#5a1f1a" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
          <path d={`M ${cx - 16} ${y - 1} L ${cx + 16} ${y - 1} L ${cx + 13} ${y + 4} L ${cx - 13} ${y + 4} Z`} fill="#fff" />
          <path d={`M ${cx - 8} ${y + 12} Q ${cx} ${y + 7} ${cx + 8} ${y + 12}`} fill="#c4574a" />
        </g>
      );
    case "open":
      return <ellipse className="mouth" cx={cx} cy={y + 3} rx="8" ry="6.5" fill="#5a1f1a" stroke={INK} strokeWidth="3" />;
    case "pursed":
      return <path className="mouth" d={`M ${cx - 4} ${y + 2} Q ${cx + 6} ${y - 2} ${cx + 14} ${y + 1}`} {...s} />;
    default:
      return (
        <g className="mouth">
          {lips && <path d={`M ${cx - 13} ${y} Q ${cx} ${y + 9} ${cx + 13} ${y} Q ${cx} ${y + 3} ${cx - 13} ${y} Z`} fill={lips} opacity="0.85" />}
          <path d={`M ${cx - 14} ${y} Q ${cx} ${y + 5} ${cx + 14} ${y}`} {...s} />
        </g>
      );
  }
}

function Nose({ cx, eyeY, mouthY, kind, shade }: { cx: number; eyeY: number; mouthY: number; kind: string; shade: string }) {
  const tip = eyeY + (mouthY - eyeY) * 0.68;
  const w = kind === "broad" ? 12 : kind === "small" ? 7 : 9;
  return (
    <g fill="none" stroke={shade} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      {kind === "long" && <path d={`M ${cx - 2} ${eyeY + 6} Q ${cx + 4} ${tip - 14} ${cx + 6} ${tip - 2}`} />}
      <path d={`M ${cx - w} ${tip - 2} Q ${cx - w + 2} ${tip + 6} ${cx} ${tip + 5} Q ${cx + w - 2} ${tip + 6} ${cx + w} ${tip - 2}`} />
    </g>
  );
}

function AgeLines({ cx, eyeY, gap, mouthY, color }: { cx: number; eyeY: number; gap: number; mouthY: number; color: string }) {
  return (
    <g fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" opacity="0.75">
      <path d={`M ${cx - 26} ${eyeY - 52} q 26 -6 52 0`} />
      <path d={`M ${cx - 20} ${eyeY - 42} q 20 -4 40 0`} />
      <path d={`M ${cx - gap - 22} ${eyeY + 2} l -7 -3 M ${cx - gap - 22} ${eyeY + 7} l -7 2`} />
      <path d={`M ${cx + gap + 22} ${eyeY + 2} l 7 -3 M ${cx + gap + 22} ${eyeY + 7} l 7 2`} />
      <path d={`M ${cx - 24} ${mouthY - 24} q -8 14 -2 26`} />
      <path d={`M ${cx + 24} ${mouthY - 24} q 8 14 2 26`} />
    </g>
  );
}

/** Generic head silhouette: width/height in px, jaw 0 (round) .. 1 (narrow chin). */
export function headPath(cx: number, top: number, w: number, h: number, jaw = 0.5): string {
  const hw = w / 2;
  const bottom = top + h;
  const cheekY = top + h * 0.55;
  const chin = hw * (0.55 - jaw * 0.3);
  return [
    `M ${cx - hw} ${cheekY}`,
    `C ${cx - hw} ${top + h * 0.12}, ${cx - hw * 0.55} ${top}, ${cx} ${top}`,
    `C ${cx + hw * 0.55} ${top}, ${cx + hw} ${top + h * 0.12}, ${cx + hw} ${cheekY}`,
    `C ${cx + hw} ${top + h * 0.8}, ${cx + chin} ${bottom}, ${cx} ${bottom}`,
    `C ${cx - chin} ${bottom}, ${cx - hw} ${top + h * 0.8}, ${cx - hw} ${cheekY} Z`,
  ].join(" ");
}
