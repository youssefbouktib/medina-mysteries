import { PAL } from "../palette";

/** Reusable drawing pieces for scenes. Every scene is a 1600x900 SVG (16:9). */
export const W = 1600;
export const H = 900;

/** An 8-point star zellige tile, as an SVG <pattern>. */
export function ZelligePattern({ id, size = 80, bg = PAL.cream, a = PAL.zellige, b = PAL.terracotta, c = PAL.indigoMid }: {
  id: string; size?: number; bg?: string; a?: string; b?: string; c?: string;
}) {
  const s = size;
  const h = s / 2;
  const q = s * 0.22;
  return (
    <pattern id={id} width={s} height={s} patternUnits="userSpaceOnUse">
      <rect width={s} height={s} fill={bg} />
      <g transform={`translate(${h} ${h})`}>
        <rect x={-q} y={-q} width={q * 2} height={q * 2} fill={a} />
        <rect x={-q} y={-q} width={q * 2} height={q * 2} fill={a} transform="rotate(45)" />
        <circle r={q * 0.55} fill={bg} />
        <circle r={q * 0.3} fill={b} />
      </g>
      {[[0, 0], [s, 0], [0, s], [s, s]].map(([x, y]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
          <rect x={-q * 0.6} y={-q * 0.6} width={q * 1.2} height={q * 1.2} fill={c} transform="rotate(45)" />
        </g>
      ))}
      <path d={`M ${h} 0 L ${h} ${s} M 0 ${h} L ${s} ${h}`} stroke={bg} strokeWidth="2" opacity="0.6" />
    </pattern>
  );
}

/** Horseshoe arch path: an arc wider than its opening, the signature of Maghrebi architecture. */
export function archPath(cx: number, top: number, w: number, bottom: number): string {
  const r = (w / 2) * 1.12;
  const spring = top + r + Math.sqrt(r * r - (w / 2) * (w / 2)); // so that `top` is the arch's real apex
  return `M ${cx - w / 2} ${bottom} L ${cx - w / 2} ${spring} A ${r} ${r} 0 1 1 ${cx + w / 2} ${spring} L ${cx + w / 2} ${bottom} Z`;
}

export function GlowDefs({ id, color = "#ffcf7a" }: { id: string; color?: string }) {
  return (
    <radialGradient id={id}>
      <stop offset="0" stopColor={color} stopOpacity="0.85" />
      <stop offset="0.35" stopColor={color} stopOpacity="0.35" />
      <stop offset="1" stopColor={color} stopOpacity="0" />
    </radialGradient>
  );
}

/** Hanging brass lantern with a flickering glow (the glow animates via the .lantern-glow class). */
export function Lantern({ x, y, s = 1, glow, chain = 0 }: { x: number; y: number; s?: number; glow: string; chain?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle className="lantern-glow" r="170" fill={`url(#${glow})`} />
      {chain > 0 && <line x1="0" y1={-chain} x2="0" y2="-60" stroke={PAL.woodDark} strokeWidth="3" />}
      <path d="M -10 -62 L 10 -62 L 6 -48 L -6 -48 Z" fill={PAL.brass} />
      <path d="M -30 -48 L 30 -48 L 22 -30 L -22 -30 Z" fill="#a87a2c" />
      <path d="M -26 -30 L 26 -30 L 32 30 L -32 30 Z" fill="#ffd98a" />
      <g stroke="#8a5f1f" strokeWidth="3.5" fill="none">
        <path d="M -26 -30 L -32 30 M 26 -30 L 32 30 M -9 -30 L -11 30 M 9 -30 L 11 30" />
        <path d="M -28 -10 L 28 -10 M -30 10 L 30 10" />
      </g>
      <path d="M -36 30 L 36 30 L 22 48 L -22 48 Z" fill="#a87a2c" />
      <path d="M -6 48 L 6 48 L 0 64 Z" fill={PAL.brass} />
    </g>
  );
}

/** A flat Moroccan carpet with a border and a diamond field (rotated or skewed by the caller). */
export function Rug({ x, y, w, h, field = PAL.madder, border = PAL.indigoMid, motif = PAL.saffron, accent = PAL.cream }: {
  x: number; y: number; w: number; h: number; field?: string; border?: string; motif?: string; accent?: string;
}) {
  const b = Math.min(w, h) * 0.12;
  const diamonds = Math.max(1, Math.round(h / w * 2));
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={border} />
      <rect x={x + b} y={y + b} width={w - 2 * b} height={h - 2 * b} fill={field} />
      <rect x={x + b * 0.45} y={y + b * 0.45} width={w - b * 0.9} height={h - b * 0.9} fill="none" stroke={accent} strokeWidth="2" strokeDasharray="6 6" />
      {Array.from({ length: diamonds }, (_, i) => {
        const cy = y + b + ((h - 2 * b) * (i + 0.5)) / diamonds;
        const dw = (w - 2 * b) * 0.36;
        const dh = Math.min(((h - 2 * b) / diamonds) * 0.4, dw * 1.3);
        return (
          <g key={i}>
            <path d={`M ${x + w / 2} ${cy - dh} L ${x + w / 2 + dw} ${cy} L ${x + w / 2} ${cy + dh} L ${x + w / 2 - dw} ${cy} Z`} fill={motif} />
            <path d={`M ${x + w / 2} ${cy - dh * 0.5} L ${x + w / 2 + dw * 0.5} ${cy} L ${x + w / 2} ${cy + dh * 0.5} L ${x + w / 2 - dw * 0.5} ${cy} Z`} fill={border} />
          </g>
        );
      })}
    </g>
  );
}

/** Rolled carpet seen end-on (for the shop's stacks). */
export function Roll({ x, y, r, color, inner = PAL.cream }: { x: number; y: number; r: number; color: string; inner?: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={color} />
      <circle cx={x} cy={y} r={r * 0.68} fill="none" stroke={inner} strokeWidth={r * 0.1} opacity="0.55" />
      <circle cx={x} cy={y} r={r * 0.38} fill="none" stroke={inner} strokeWidth={r * 0.1} opacity="0.45" />
      <circle cx={x} cy={y} r={r * 0.12} fill={PAL.woodDark} />
    </g>
  );
}

/** Classic Moroccan tea glass with mint. */
export function TeaGlass({ x, y, s = 1, tint = "#c9a24a" }: { x: number; y: number; s?: number; tint?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M -12 -36 L 12 -36 L 9 0 L -9 0 Z" fill="#fff" opacity="0.45" stroke="#e6d6b8" strokeWidth="1.5" />
      <path d="M -10.5 -24 L 10.5 -24 L 9 0 L -9 0 Z" fill={tint} opacity="0.85" />
      <path d="M -11 -32 L 11 -32" stroke={PAL.gold} strokeWidth="3" />
      <path d="M -4 -30 q 4 -10 8 0" fill={PAL.green} />
    </g>
  );
}

/** Moroccan teapot (berrad). */
export function Teapot({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M 30 -32 Q 62 -46 70 -70" stroke="#b8b8b8" strokeWidth="7" fill="none" strokeLinecap="round" />
      <path d="M -30 -50 Q -62 -40 -40 -10" stroke="#9c9c9c" strokeWidth="7" fill="none" />
      <path d="M -36 0 Q -44 -40 -20 -60 L 20 -60 Q 44 -40 36 0 Z" fill="#cfcfcf" />
      <path d="M -36 0 Q -44 -40 -20 -60 L -8 -60 Q -26 -40 -22 0 Z" fill="#e8e8e8" />
      <path d="M -20 -60 Q 0 -96 20 -60 Z" fill="#bdbdbd" />
      <circle cx="0" cy="-90" r="6" fill="#bdbdbd" />
      <path d="M -36 0 L 36 0 L 30 8 L -30 8 Z" fill="#9c9c9c" />
    </g>
  );
}
