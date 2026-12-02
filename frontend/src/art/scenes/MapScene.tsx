import { PAL } from "../palette";

/** Hand-drawn style map of Fes el-Bali. Location markers are HTML buttons placed on top (see game/locations.ts). */
export function MapScene() {
  // pseudo-random but deterministic rooftop blocks
  const blocks: [number, number, number, number, number, number][] = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let y = 90; y < 860; y += 58) {
    for (let x = 60; x < 1560; x += 64) {
      if (rnd() < 0.18) continue;
      blocks.push([x + rnd() * 14, y + rnd() * 12, 40 + rnd() * 26, 34 + rnd() * 20, (rnd() - 0.5) * 8, Math.floor(rnd() * 10)]);
    }
  }
  return (
    <svg className="scene-art" viewBox="0 0 1600 900" role="img" aria-label="Map of Fes el-Bali">
      <defs>
        <radialGradient id="map-paper" cx="0.5" cy="0.45" r="0.75">
          <stop offset="0" stopColor="#f6e7c8" />
          <stop offset="0.75" stopColor="#ead3a6" />
          <stop offset="1" stopColor="#c9a46a" />
        </radialGradient>
        <pattern id="map-hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <line x1="0" y1="0" x2="0" y2="10" stroke="#9c7a4a" strokeWidth="1.2" opacity="0.35" />
        </pattern>
      </defs>
      <rect width="1600" height="900" fill="url(#map-paper)" />
      {/* hills outside the walls */}
      <path d="M 0 0 L 1600 0 L 1600 90 Q 1200 40 800 70 Q 400 100 0 60 Z" fill="url(#map-hatch)" />
      <path d="M 0 900 L 1600 900 L 1600 840 Q 1200 880 800 850 Q 400 820 0 860 Z" fill="url(#map-hatch)" />

      {/* rooftops */}
      <g stroke="#b8925c" strokeWidth="2">
        {blocks.map(([x, y, w, h, rot, kind], i) => (
          <g key={i} transform={`rotate(${rot} ${x + w / 2} ${y + h / 2})`}>
            <rect x={x} y={y} width={w} height={h} rx="3" fill={["#e4c89a", "#ecd5ab", "#dcbd8c"][kind % 3]} />
            {kind === 7 && <rect x={x + w * 0.3} y={y + h * 0.3} width={w * 0.4} height={h * 0.4} fill="#cfe0c4" stroke="#9bb08a" />}
            {kind === 8 && <circle cx={x + w / 2} cy={y + h / 2} r={Math.min(w, h) * 0.22} fill="#7fa36a" stroke="none" />}
          </g>
        ))}
      </g>
      {/* the oued (river) by the dyers */}
      <path d="M 1600 520 C 1460 560, 1420 700, 1290 760 C 1200 800, 1120 830, 1060 900" stroke="#7fa6b0" strokeWidth="34" fill="none" opacity="0.85" />
      <path d="M 1600 520 C 1460 560, 1420 700, 1290 760 C 1200 800, 1120 830, 1060 900" stroke="#a9c9cf" strokeWidth="12" fill="none" />

      {/* Talaa Kebira, the main street, from Bab Boujloud down into the medina */}
      <path d="M 150 300 C 330 320, 430 420, 600 430 C 760 440, 860 480, 1000 520 C 1120 560, 1200 640, 1300 700"
        stroke="#fbf1dc" strokeWidth="26" fill="none" strokeLinecap="round" />
      <path d="M 150 300 C 330 320, 430 420, 600 430 C 760 440, 860 480, 1000 520 C 1120 560, 1200 640, 1300 700"
        stroke="#b8925c" strokeWidth="2" strokeDasharray="10 8" fill="none" />
      {/* side derbs */}
      <g stroke="#fbf1dc" strokeWidth="12" fill="none" strokeLinecap="round">
        <path d="M 600 430 C 640 500, 700 560, 760 600" />
        <path d="M 1000 520 C 1030 440, 1080 380, 1150 340" />
        <path d="M 420 390 C 430 300, 480 220, 560 180" />
      </g>

      {/* Bab Boujloud */}
      <g transform="translate(150 300)">
        <rect x="-60" y="-46" width="120" height="70" fill={PAL.indigoMid} />
        <path d="M -24 24 L -24 -6 A 26 26 0 1 1 24 -6 L 24 24 Z" fill="#f6e7c8" />
        <rect x="-60" y="-46" width="120" height="10" fill={PAL.zellige} />
        <text x="0" y="56" textAnchor="middle" fontFamily="Amiri, Georgia, serif" fontSize="24" fill={PAL.ink}>Bab Boujloud</text>
      </g>
      {/* Qaraouiyine: green-tiled roofs */}
      <g transform="translate(1080 430)">
        <rect x="-70" y="-40" width="140" height="80" fill="#3f7a4a" />
        <path d="M -70 -40 L 0 -64 L 70 -40 Z" fill="#2f6a3a" />
        <rect x="40" y="-90" width="24" height="60" fill="#e9dcc2" stroke="#b8925c" strokeWidth="2" />
        <text x="0" y="68" textAnchor="middle" fontFamily="Amiri, Georgia, serif" fontSize="22" fill={PAL.ink}>Qaraouiyine</text>
      </g>

      {/* compass rose */}
      <g transform="translate(1460 170)" stroke={PAL.ink} strokeWidth="2">
        <circle r="56" fill="none" opacity="0.5" />
        <path d="M 0 -70 L 12 0 L 0 70 L -12 0 Z" fill={PAL.terracotta} />
        <path d="M -70 0 L 0 12 L 70 0 L 0 -12 Z" fill={PAL.indigoMid} />
        <text x="0" y="-80" textAnchor="middle" fontSize="22" fill={PAL.ink} stroke="none" fontFamily="Amiri, Georgia, serif">N</text>
      </g>
      {/* cartouche */}
      <g transform="translate(250 780)">
        <rect x="-200" y="-56" width="400" height="96" rx="10" fill="#f6e7c8" stroke={PAL.terracotta} strokeWidth="4" />
        <text x="0" y="-12" textAnchor="middle" fontFamily="Amiri, Georgia, serif" fontSize="38" fontWeight="700" fill={PAL.terracottaDark}>Fès el-Bali</text>
        <text x="0" y="22" textAnchor="middle" fontFamily="Amiri, Georgia, serif" fontSize="26" fill={PAL.ink}>فاس البالي</text>
      </g>
    </svg>
  );
}
