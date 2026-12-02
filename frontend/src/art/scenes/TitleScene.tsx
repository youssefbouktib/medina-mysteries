import { PAL } from "../palette";
import { GlowDefs, Lantern, ZelligePattern, archPath } from "./shared";

/** Title screen: a blue-tiled medina gate before dawn, a minaret through the arch, lanterns. */
export function TitleScene() {
  const stars = Array.from({ length: 46 }, (_, i) => [(i * 337) % 1600, (i * 191) % 360, (i % 3) + 1.2]);
  return (
    <svg className="scene-art" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A medina gate before dawn">
      <defs>
        <linearGradient id="title-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0f1428" />
          <stop offset="0.55" stopColor="#2b3a67" />
          <stop offset="0.85" stopColor="#a8607a" />
          <stop offset="1" stopColor="#f2a96a" />
        </linearGradient>
        <ZelligePattern id="title-zellige" size={64} bg="#1d3f73" a="#2a6db0" b="#f1d9a7" c="#14315e" />
        <GlowDefs id="title-glow" />
      </defs>
      <rect width="1600" height="900" fill="url(#title-sky)" />
      {stars.map(([x, y, r], i) => (
        <circle key={i} className="star" style={{ animationDelay: `${(i % 7) * 0.6}s` }} cx={x} cy={y} r={r} fill="#fff6dc" />
      ))}
      <path d="M 1320 120 a 44 44 0 1 0 30 76 a 36 36 0 1 1 -30 -76 z" fill="#fff1c8" />

      {/* distant rooftops and minaret seen through the arch */}
      <path d="M 0 700 L 0 610 L 120 610 L 120 580 L 260 580 L 260 620 L 400 620 L 400 590 L 560 590 L 560 640 L 1040 640 L 1040 590 L 1200 590 L 1200 615 L 1360 615 L 1360 575 L 1600 575 L 1600 700 Z" fill="#1a1630" />
      <rect x="760" y="360" width="80" height="280" fill="#2a2040" />
      <rect x="752" y="350" width="96" height="20" fill="#3a2c55" />
      <rect x="778" y="300" width="44" height="54" fill="#2a2040" />
      <circle cx="800" cy="290" r="10" fill={PAL.saffron} />

      {/* the gate */}
      <path d={`M 360 900 L 360 260 L 1240 260 L 1240 900 Z ${archPath(800, 330, 380, 900)}`} fill="url(#title-zellige)" fillRule="evenodd" />
      <path d={archPath(800, 316, 410, 900)} fill="none" stroke="#f1d9a7" strokeWidth="10" />
      <path d={archPath(800, 296, 450, 900)} fill="none" stroke={PAL.saffron} strokeWidth="5" />
      <rect x="360" y="230" width="880" height="40" fill="#f1d9a7" />
      <g fill="#1d3f73">
        {Array.from({ length: 22 }, (_, i) => (
          <path key={i} d={`M ${372 + i * 40} 230 l 14 -26 l 14 26 z`} />
        ))}
      </g>
      <rect x="360" y="266" width="880" height="10" fill={PAL.saffron} />
      {/* side walls */}
      <rect x="0" y="420" width="360" height="480" fill="#c9844e" />
      <rect x="1240" y="420" width="360" height="480" fill="#c9844e" />
      <g fill="#a86a3a">
        {Array.from({ length: 9 }, (_, i) => (
          <rect key={i} x={i * 40 + 4} y="400" width="26" height="24" />
        ))}
        {Array.from({ length: 9 }, (_, i) => (
          <rect key={i} x={1244 + i * 40} y="400" width="26" height="24" />
        ))}
      </g>
      <Lantern x={300} y={520} s={1.1} glow="title-glow" />
      <Lantern x={1300} y={520} s={1.1} glow="title-glow" />
      <rect y="860" width="1600" height="40" fill="#5a3c2a" />
    </svg>
  );
}
