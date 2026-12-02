import { PAL } from "../palette";
import { GlowDefs } from "./shared";

/** Ending: the Lalla Zineb carpet, safe, unrolled in the morning light, with the weaver's name in its border. */
export function RevealScene() {
  const motif = (x: number, y: number, s: number, c: string) => (
    <path key={`${x}-${y}-${s}`} d={`M ${x} ${y - s} L ${x + s} ${y} L ${x} ${y + s} L ${x - s} ${y} Z`} fill={c} />
  );
  return (
    <svg className="scene-art" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" role="img"
      aria-label="The stolen carpet, unrolled and safe, with a name woven in its border">
      <defs>
        <linearGradient id="rev-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3d9a8" />
          <stop offset="1" stopColor="#e0b77a" />
        </linearGradient>
        <linearGradient id="rev-beam" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff6d8" stopOpacity="0.85" />
          <stop offset="1" stopColor="#fff6d8" stopOpacity="0" />
        </linearGradient>
        <GlowDefs id="rev-glow" color="#fff0c0" />
      </defs>
      <rect width="1600" height="900" fill="url(#rev-wall)" />
      <rect y="760" width="1600" height="140" fill="#9c7a56" />
      {/* the carpet, hung on a pole */}
      <g transform="translate(150 90)">
        <rect x="-30" y="-14" width="660" height="18" rx="9" fill={PAL.woodDark} />
        <rect x="0" y="0" width="600" height="640" fill={PAL.indigoMid} />
        <rect x="34" y="34" width="532" height="572" fill="#f1d9a7" />
        <rect x="56" y="56" width="488" height="528" fill="#8d2f22" />
        {/* border motifs */}
        {Array.from({ length: 11 }, (_, i) => motif(30 + i * 54, 17, 9, PAL.saffron))}
        {Array.from({ length: 11 }, (_, i) => motif(30 + i * 54, 623, 9, PAL.saffron))}
        {Array.from({ length: 11 }, (_, i) => motif(17, 40 + i * 56, 9, PAL.saffron))}
        {Array.from({ length: 11 }, (_, i) => motif(583, 40 + i * 56, 9, PAL.saffron))}
        {/* central medallion */}
        <path d="M 300 150 L 460 320 L 300 490 L 140 320 Z" fill={PAL.indigoMid} />
        <path d="M 300 190 L 420 320 L 300 450 L 180 320 Z" fill={PAL.saffron} />
        <path d="M 300 240 L 372 320 L 300 400 L 228 320 Z" fill="#8d2f22" />
        <circle cx="300" cy="320" r="26" fill="#f1d9a7" />
        {[[120, 130], [480, 130], [120, 510], [480, 510]].map(([x, y]) => (
          <g key={`${x}-${y}`}>{motif(x, y, 34, PAL.zellige)}{motif(x, y, 14, "#f1d9a7")}</g>
        ))}
        {/* the weaver's name, woven small in the inner border */}
        <text x="300" y="601" textAnchor="middle" fontFamily="Amiri, Georgia, serif" fontSize="18" fill={PAL.indigoMid} className="woven-name">
          للا زينب · Lalla Zineb · 1925
        </text>
        {Array.from({ length: 24 }, (_, i) => (
          <line key={i} x1={8 + i * 25} y1="640" x2={8 + i * 25} y2="664" stroke="#f1d9a7" strokeWidth="4" />
        ))}
      </g>
      {/* morning light from a high window */}
      <path d="M 760 0 L 980 0 L 600 900 L 180 900 Z" fill="url(#rev-beam)" className="beam" />
      <circle cx="880" cy="20" r="240" fill="url(#rev-glow)" />
      {/* folded cotton blanket on the floor */}
      <path d="M 820 800 L 1060 790 L 1080 840 L 810 852 Z" fill="#f7f1e4" />
      <path d="M 820 800 L 1060 790 L 1064 806 L 824 816 Z" fill="#e6dcc8" />
    </svg>
  );
}
