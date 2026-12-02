import { PAL } from "../palette";
import { GlowDefs, archPath } from "./shared";

/** Nadia's atelier in Sabbaghine, the dyers' souk: a vertical loom, drying skeins, dye vats through the arch. */
export function DyersScene() {
  const skeins: [number, string][] = [
    [1210, "#2b3a9a"], [1262, "#e0a526"], [1314, "#a8432a"], [1366, "#3b4fa0"], [1418, "#c99a3c"], [1470, "#1f6f6b"], [1522, "#7a2a5a"],
  ];
  return (
    <svg className="scene-art" viewBox="0 0 1600 900" role="img" aria-label="A weaver's atelier beside the dye vats of Sabbaghine">
      <defs>
        <linearGradient id="dye-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9d3df" />
          <stop offset="1" stopColor="#a9b6c6" />
        </linearGradient>
        <linearGradient id="dye-out" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbe3b0" />
          <stop offset="1" stopColor="#e2b77a" />
        </linearGradient>
        <GlowDefs id="dye-glow" color="#fff0c8" />
      </defs>
      <rect width="1600" height="900" fill="url(#dye-wall)" />
      {/* dye stains on the lime wash */}
      <g opacity="0.16">
        <ellipse cx="120" cy="420" rx="60" ry="110" fill={PAL.indigoDye} />
        <ellipse cx="300" cy="200" rx="40" ry="70" fill={PAL.saffron} />
        <ellipse cx="1200" cy="600" rx="40" ry="60" fill={PAL.madder} />
      </g>
      {/* shelf of dye jars on the left wall */}
      <rect x="60" y="250" width="300" height="14" fill={PAL.wood} />
      {[["#2b3a9a", 90], ["#e0a526", 150], ["#a8432a", 210], ["#3f7a4a", 270], ["#7a2a5a", 320]].map(([c, x]) => (
        <g key={x as number}>
          <rect x={x as number} y="196" width="40" height="54" rx="8" fill="#efe3cc" />
          <rect x={(x as number) + 4} y="214" width="32" height="32" rx="6" fill={c as string} />
        </g>
      ))}
      <rect y="0" width="1600" height="56" fill="#5a4636" />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
        <rect key={i} x={i * 190 + 20} y="0" width="30" height="80" fill="#6b5442" />
      ))}

      {/* arch onto the dye pits outside */}
      <path d={archPath(640, 150, 300, 620)} fill="#e9e2d6" />
      <path d={archPath(640, 168, 266, 620)} fill="url(#dye-out)" />
      <g>
        <rect x="508" y="360" width="264" height="260" fill="#d8b98c" />
        {[[560, 470, "#2b3a9a"], [680, 470, "#e0a526"], [620, 540, "#a8432a"], [740, 560, "#3b4fa0"], [520, 560, "#7a2a5a"]].map(([x, y, c], i) => (
          <g key={i}>
            <ellipse cx={x as number} cy={y as number} rx="50" ry="22" fill="#efe3cc" />
            <ellipse cx={x as number} cy={(y as number) + 2} rx="40" ry="15" fill={c as string} />
          </g>
        ))}
        <g fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity="0.55" className="steam">
          <path d="M 556 440 q -14 -20 0 -40 q 14 -20 0 -40" />
          <path d="M 690 440 q 14 -20 0 -40 q -14 -20 0 -40" />
        </g>
      </g>
      <circle cx="640" cy="300" r="260" fill="url(#dye-glow)" opacity="0.6" />

      {/* floor */}
      <rect y="620" width="1600" height="280" fill="#8a7b6a" />
      <g stroke="#776858" strokeWidth="3">
        {[680, 760, 850].map((y) => (
          <line key={y} x1="0" y1={y} x2="1600" y2={y} />
        ))}
      </g>
      <ellipse cx="300" cy="700" rx="120" ry="18" fill={PAL.indigoDye} opacity="0.18" />

      {/* vertical loom with a half-woven border */}
      <g>
        <rect x="860" y="110" width="26" height="540" fill={PAL.wood} />
        <rect x="1144" y="110" width="26" height="540" fill={PAL.wood} />
        <rect x="840" y="110" width="350" height="26" rx="6" fill={PAL.woodDark} />
        <rect x="840" y="590" width="350" height="26" rx="6" fill={PAL.woodDark} />
        <g stroke="#efe3cc" strokeWidth="2">
          {Array.from({ length: 26 }, (_, i) => (
            <line key={i} x1={892 + i * 10} y1="136" x2={892 + i * 10} y2="590" />
          ))}
        </g>
        <rect x="890" y="380" width="252" height="210" fill="#8d2f22" />
        <rect x="890" y="380" width="252" height="36" fill={PAL.indigoMid} />
        <g fill={PAL.saffron}>
          {Array.from({ length: 8 }, (_, i) => (
            <path key={i} d={`M ${906 + i * 31} 398 l 10 -10 l 10 10 l -10 10 z`} />
          ))}
        </g>
        <path d="M 940 500 L 1016 450 L 1092 500 L 1016 550 Z" fill={PAL.saffron} />
        <path d="M 980 500 L 1016 476 L 1052 500 L 1016 524 Z" fill={PAL.indigoMid} />
        <rect x="890" y="364" width="252" height="10" fill="#c9b18a" />
        <path d="M 880 364 L 1150 364" stroke={PAL.wood} strokeWidth="8" />
      </g>

      {/* skeins drying on a pole */}
      <rect x="1180" y="120" width="420" height="14" rx="7" fill={PAL.woodDark} />
      {skeins.map(([x, c]) => (
        <g key={x}>
          <path d={`M ${x} 127 q -20 70 -6 170 q 6 18 14 0 q 14 -100 -8 -170 z`} fill={c} />
          <path d={`M ${x - 4} 150 q -6 60 0 130`} stroke="#000" strokeOpacity="0.15" strokeWidth="3" fill="none" />
        </g>
      ))}

      {/* work table: weaving comb, shears, spools */}
      <rect x="1200" y="540" width="330" height="22" rx="4" fill={PAL.wood} />
      <rect x="1214" y="562" width="18" height="120" fill={PAL.woodDark} />
      <rect x="1498" y="562" width="18" height="120" fill={PAL.woodDark} />
      <g transform="translate(1250 500) rotate(-12)">
        <rect x="0" y="20" width="110" height="22" rx="6" fill="#8b5a2b" />
        {Array.from({ length: 10 }, (_, i) => (
          <rect key={i} x={6 + i * 10} y="0" width="5" height="22" fill="#6b4428" />
        ))}
        <rect x="86" y="20" width="24" height="22" rx="6" fill={PAL.indigoDye} opacity="0.7" />
      </g>
      <g transform="translate(1400 520)">
        <circle cx="0" cy="0" r="10" fill="none" stroke="#777" strokeWidth="4" />
        <circle cx="22" cy="0" r="10" fill="none" stroke="#777" strokeWidth="4" />
        <path d="M 6 6 L 60 22 M 16 6 L 60 14" stroke="#999" strokeWidth="4" />
      </g>
      {[[1478, "#2b3a9a"], [1506, "#e0a526"]].map(([x, c]) => (
        <g key={x as number}>
          <rect x={(x as number) - 11} y="506" width="22" height="34" rx="3" fill={c as string} />
          <rect x={(x as number) - 13} y="502" width="26" height="6" fill={PAL.wood} />
          <rect x={(x as number) - 13} y="538" width="26" height="6" fill={PAL.wood} />
        </g>
      ))}
    </svg>
  );
}
