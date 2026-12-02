import { GlowDefs, Lantern, TeaGlass, archPath } from "./shared";

/** The derb behind the bazaar at dawn: the storeroom's back door, Ba Driss's straw chair, a wall lantern. */
export function DerbScene() {
  return (
    <svg className="scene-art" viewBox="0 0 1600 900" role="img" aria-label="The narrow derb behind the bazaar at dawn">
      <defs>
        <linearGradient id="derb-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1e2a4a" />
          <stop offset="0.55" stopColor="#6b5a8a" />
          <stop offset="1" stopColor="#f2b27a" />
        </linearGradient>
        <linearGradient id="derb-wall-l" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#b98a5c" />
          <stop offset="1" stopColor="#8a6040" />
        </linearGradient>
        <linearGradient id="derb-wall-r" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#c99a68" />
          <stop offset="1" stopColor="#8f6646" />
        </linearGradient>
        <linearGradient id="derb-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6e5a4c" />
          <stop offset="1" stopColor="#4a3a30" />
        </linearGradient>
        <GlowDefs id="derb-glow" />
        <radialGradient id="derb-vp" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd9a0" stopOpacity="0.8" />
          <stop offset="1" stopColor="#ffd9a0" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="1600" height="900" fill="url(#derb-sky)" />
      {/* far end of the alley */}
      <rect x="700" y="250" width="260" height="330" fill="#7d6a8a" />
      <path d={archPath(830, 330, 120, 580)} fill="#3b3350" />
      <circle cx="830" cy="470" r="120" fill="url(#derb-vp)" />
      <rect x="700" y="250" width="260" height="20" fill="#5d4d6e" />
      {/* covered passage (sabat) */}
      <path d="M 560 120 L 1060 120 L 1060 300 L 960 300 Q 830 200 700 300 L 560 300 Z" fill="#7a5a44" />
      <path d="M 560 120 L 1060 120 L 1060 150 L 560 150 Z" fill="#5e4434" />
      <g stroke="#4a3426" strokeWidth="6">
        {[600, 660, 720, 780, 840, 900, 960, 1020].map((x) => (
          <line key={x} x1={x} y1="150" x2={x} y2="176" />
        ))}
      </g>

      {/* walls converging to the vanishing point */}
      <path d="M 0 0 L 700 0 L 700 580 L 0 900 Z" fill="url(#derb-wall-l)" />
      <path d="M 1600 0 L 960 0 L 960 580 L 1600 900 Z" fill="url(#derb-wall-r)" />
      <path d="M 0 900 L 700 580 L 960 580 L 1600 900 Z" fill="url(#derb-floor)" />
      {/* cobbles */}
      <g stroke="#3b2e26" strokeWidth="3" fill="none" opacity="0.7">
        {[620, 660, 710, 770, 840].map((y) => (
          <path key={y} d={`M ${700 - (y - 580) * 2.2} ${y} L ${960 + (y - 580) * 2.5} ${y}`} />
        ))}
        {[-3, -2, -1, 0, 1, 2, 3].map((k) => (
          <path key={k} d={`M ${830 + k * 40} 580 L ${830 + k * 230} 900`} />
        ))}
      </g>
      {/* plaster patches and stains */}
      <g opacity="0.18" fill="#3b2a1e">
        <path d="M 60 120 q 60 -20 120 10 q 40 40 -20 70 q -80 10 -100 -80 z" />
        <path d="M 1400 380 q 80 -10 120 30 q -20 60 -100 40 z" />
        <path d="M 300 520 q 50 -10 90 20 q -10 40 -70 30 z" />
      </g>
      {/* small barred window, left wall */}
      <rect x="250" y="190" width="110" height="130" fill="#2c2238" />
      <g stroke="#1c1712" strokeWidth="6">
        {[272, 294, 316, 338].map((x) => (
          <line key={x} x1={x} y1="190" x2={x} y2="320" />
        ))}
      </g>

      {/* the storeroom's back door (right wall), with its old padlock */}
      <path d={archPath(1170, 250, 220, 690)} fill="#d8b98c" />
      <path d={archPath(1170, 268, 186, 690)} fill="#5a3620" />
      <g stroke="#43271a" strokeWidth="5">
        {[1110, 1150, 1190, 1230].map((x) => (
          <line key={x} x1={x} y1="290" x2={x} y2="690" />
        ))}
      </g>
      <g fill="#c8963e">
        {[340, 440, 540, 640].flatMap((y) => [1100, 1170, 1240].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="6" />))}
      </g>
      {/* hasp + padlock */}
      <rect x="1226" y="452" width="46" height="14" rx="4" fill="#6b6b6b" />
      <path d="M 1246 470 q 0 -30 22 -30 q 22 0 22 30" stroke="#7a7a7a" strokeWidth="8" fill="none" />
      <rect x="1238" y="468" width="60" height="52" rx="10" fill="#8a7240" />
      <circle cx="1268" cy="490" r="6" fill="#2a1f17" />
      <path d="M 1268 492 L 1268 506" stroke="#2a1f17" strokeWidth="4" />

      {/* wall lantern on a bracket */}
      <path d="M 1430 160 L 1470 160 L 1470 200 M 1440 160 L 1440 220" stroke="#2a1f17" strokeWidth="6" fill="none" />
      <Lantern x={1440} y={260} s={0.95} glow="derb-glow" />

      {/* Ba Driss's corner: straw chair, crate with thermos and radio */}
      <ellipse cx="610" cy="720" rx="130" ry="20" fill="#000" opacity="0.22" />
      <g>
        <rect x="520" y="470" width="16" height="250" fill="#8a6a3a" />
        <rect x="660" y="470" width="16" height="250" fill="#8a6a3a" />
        <rect x="520" y="470" width="156" height="110" fill="#c9a865" />
        <g stroke="#a8874a" strokeWidth="4">
          {[490, 512, 534, 556].map((y) => (
            <line key={y} x1="524" y1={y} x2="672" y2={y} />
          ))}
        </g>
        <path d="M 504 600 L 692 600 L 710 640 L 486 640 Z" fill="#d8b874" />
        <g stroke="#b2914f" strokeWidth="3">
          {[505, 535, 565, 595, 625, 655, 685].map((x) => (
            <line key={x} x1={x} y1="602" x2={x - 6} y2="638" />
          ))}
        </g>
        <rect x="500" y="640" width="14" height="80" fill="#8a6a3a" />
        <rect x="682" y="640" width="14" height="80" fill="#8a6a3a" />
      </g>
      <g>
        <rect x="730" y="640" width="120" height="90" fill="#7a5530" />
        <path d="M 730 660 L 850 660 M 730 700 L 850 700" stroke="#5e3f22" strokeWidth="4" />
        <TeaGlass x={790} y={640} s={1} />
      </g>
      {/* wall shelf with the radio and the thermos */}
      <rect x="530" y="400" width="200" height="14" rx="3" fill="#6b4428" />
      <path d="M 550 414 L 570 440 M 710 414 L 690 440" stroke="#4a2d19" strokeWidth="6" />
      <g transform="translate(672 314)">
        <rect x="0" y="8" width="36" height="78" rx="10" fill="#c0392b" />
        <rect x="-2" y="0" width="40" height="16" rx="5" fill="#8f2a20" />
        <rect x="5" y="40" width="26" height="8" fill="#f1d9a7" />
      </g>
      <g transform="translate(560 348)">
        <rect x="0" y="0" width="90" height="52" rx="8" fill="#3a3a3a" />
        <circle cx="26" cy="26" r="16" fill="#555" />
        <g stroke="#777" strokeWidth="2">
          {[16, 22, 28, 34].map((y) => (
            <line key={y} x1="12" y1={y} x2="40" y2={y} />
          ))}
        </g>
        <rect x="52" y="12" width="28" height="12" rx="3" fill="#e0a526" />
        <line x1="76" y1="0" x2="98" y2="-40" stroke="#777" strokeWidth="3" />
      </g>
    </svg>
  );
}
