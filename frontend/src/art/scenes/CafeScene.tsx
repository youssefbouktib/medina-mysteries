import { PAL } from "../palette";
import { GlowDefs, Lantern, TeaGlass, Teapot, ZelligePattern, archPath } from "./shared";

/** A café terrace on Talaa Kebira, across the street from the bazaar (its front grille is down). */
export function CafeScene() {
  return (
    <svg className="scene-art" viewBox="0 0 1600 900" role="img" aria-label="A café terrace on Talaa Kebira, facing the closed bazaar">
      <defs>
        <linearGradient id="cafe-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6d49a" />
          <stop offset="1" stopColor="#f2e2c0" />
        </linearGradient>
        <linearGradient id="cafe-street" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9a77a" />
          <stop offset="1" stopColor="#9c7a52" />
        </linearGradient>
        <GlowDefs id="cafe-glow" />
        <ZelligePattern id="cafe-zellige" size={48} a={PAL.zellige} b={PAL.saffron} c={PAL.terracotta} />
      </defs>

      <rect width="1600" height="900" fill="url(#cafe-sky)" />
      {/* facades across the street */}
      <rect x="0" y="80" width="1600" height="520" fill="#e6c79a" />
      <rect x="300" y="60" width="380" height="540" fill="#dcb88a" />
      <rect x="1220" y="40" width="380" height="560" fill="#d9b080" />
      <rect x="0" y="580" width="1600" height="24" fill="#b89268" />
      {/* the bazaar across the street, grille down */}
      <rect x="720" y="150" width="480" height="430" fill="#cfa26c" />
      <rect x="760" y="160" width="400" height="70" fill={PAL.woodDark} />
      <text x="960" y="208" textAnchor="middle" fontFamily="Amiri, Georgia, serif" fontSize="40" fill={PAL.saffron} fontWeight="700">
        Bazar Al Andalous
      </text>
      <rect x="770" y="250" width="380" height="330" fill="#3a3330" />
      <g stroke="#6e6660" strokeWidth="5">
        {Array.from({ length: 20 }, (_, i) => (
          <line key={i} x1="770" y1={262 + i * 16} x2="1150" y2={262 + i * 16} />
        ))}
      </g>
      <rect x="944" y="540" width="32" height="26" rx="4" fill="#8a7240" />
      {/* neighbouring stall with babouches */}
      <path d={archPath(470, 230, 240, 580)} fill="#3d2a1e" />
      {[["#e0a526", 400, 330], ["#b5532c", 450, 330], ["#1f6f6b", 500, 330], ["#f1d9a7", 540, 330],
        ["#2b3a67", 420, 410], ["#e0a526", 470, 410], ["#a8432a", 520, 410], ["#e0a526", 410, 490], ["#1f6f6b", 470, 490], ["#b5532c", 530, 490]]
        .map(([c, x, y], i) => (
          <path key={i} d={`M ${x} ${y} q 14 -8 22 6 l -6 46 q -8 8 -16 0 z`} fill={c as string} />
        ))}
      <rect x="1290" y="200" width="200" height="170" fill="#3d2a1e" />
      <rect x="1300" y="210" width="180" height="150" fill="#2f4f4a" />
      {/* chalkboard menu */}
      <g transform="translate(1250 240) rotate(-3)">
        <rect x="0" y="0" width="190" height="230" rx="6" fill={PAL.woodDark} />
        <rect x="12" y="12" width="166" height="206" fill="#26302c" />
        <g fill="#f3ead7" fontFamily="Amiri, Georgia, serif" fontSize="23">
          <text x="95" y="48" textAnchor="middle" fontSize="27">Café</text>
          <text x="26" y="92">Atay b nana</text>
          <text x="26" y="128">Nous-nous</text>
          <text x="26" y="164">Msemen</text>
          <text x="26" y="200">Bissara</text>
        </g>
      </g>

      {/* street */}
      <path d="M 0 604 L 1600 604 L 1600 900 L 0 900 Z" fill="url(#cafe-street)" />
      <g stroke="#8a6a44" strokeWidth="3" opacity="0.6">
        {[640, 690, 750, 820].map((y) => (
          <line key={y} x1="0" y1={y} x2="1600" y2={y} />
        ))}
      </g>

      {/* awning */}
      <path d="M 0 0 L 1600 0 L 1600 70 L 0 70 Z" fill={PAL.green} />
      {Array.from({ length: 16 }, (_, i) => (
        <path key={i} d={`M ${i * 100} 0 L ${i * 100 + 50} 0 L ${i * 100 + 50} 70 Q ${i * 100 + 25} 96 ${i * 100} 70 Z`} fill="#f3ead7" />
      ))}
      {Array.from({ length: 16 }, (_, i) => (
        <path key={i} d={`M ${i * 100 + 50} 70 Q ${i * 100 + 75} 96 ${i * 100 + 100} 70`} fill={PAL.green} />
      ))}
      <Lantern x={250} y={190} s={0.9} glow="cafe-glow" chain={110} />
      <Lantern x={1520} y={190} s={0.9} glow="cafe-glow" chain={110} />

      {/* café table with tea */}
      <g transform="translate(0 -96)">
      <ellipse cx="690" cy="820" rx="160" ry="24" fill="#000" opacity="0.2" />
      <rect x="680" y="660" width="20" height="160" fill="#4a4a4a" />
      <ellipse cx="690" cy="820" rx="70" ry="12" fill="#3a3a3a" />
      <ellipse cx="690" cy="660" rx="170" ry="40" fill="url(#cafe-zellige)" />
      <ellipse cx="690" cy="660" rx="170" ry="40" fill="none" stroke="#3a3a3a" strokeWidth="8" />
      <Teapot x={650} y={668} s={0.8} />
      <TeaGlass x={740} y={668} s={1.25} />
      <TeaGlass x={590} y={664} s={1.15} />
      </g>
      {/* bistro chair */}
      <g stroke="#3a3a3a" strokeWidth="8" fill="none" strokeLinecap="round">
        <path d="M 930 560 L 930 740 M 1050 560 L 1050 740 M 920 740 L 1060 740 M 930 560 Q 990 530 1050 560" />
        <path d="M 920 740 L 910 880 M 1060 740 L 1070 880 M 950 740 L 950 880 M 1030 740 L 1030 880" />
      </g>
    </svg>
  );
}
