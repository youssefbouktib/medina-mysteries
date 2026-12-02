import { PAL } from "../palette";
import { GlowDefs, Lantern, Roll, Rug, TeaGlass, Teapot, ZelligePattern, archPath } from "./shared";

/** Bazar Al Andalous, inside: carpet stacks, the arch to the back storeroom, the front grille, mint tea. */
export function ShopScene() {
  return (
    <svg className="scene-art" viewBox="0 0 1600 900" role="img" aria-label="Inside Bazar Al Andalous, a carpet shop">
      <defs>
        <linearGradient id="shop-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9c4527" />
          <stop offset="0.6" stopColor="#c0643a" />
          <stop offset="1" stopColor="#b5532c" />
        </linearGradient>
        <linearGradient id="shop-street" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff1cf" />
          <stop offset="1" stopColor="#e9c98f" />
        </linearGradient>
        <radialGradient id="shop-dark" cx="0.5" cy="0.6" r="0.7">
          <stop offset="0" stopColor="#4a2a1a" />
          <stop offset="1" stopColor="#1e120b" />
        </radialGradient>
        <GlowDefs id="shop-glow" />
        <ZelligePattern id="shop-zellige" size={56} />
      </defs>

      <rect width="1600" height="900" fill="url(#shop-wall)" />
      {/* cedar ceiling beams */}
      <rect width="1600" height="70" fill={PAL.woodDark} />
      {Array.from({ length: 17 }, (_, i) => (
        <g key={i}>
          <rect x={i * 100 - 8} y="0" width="34" height="96" fill={PAL.wood} />
          <path d={`M ${i * 100 - 8} 96 l 17 14 l 17 -14 Z`} fill={PAL.wood} />
        </g>
      ))}
      <rect y="66" width="1600" height="10" fill={PAL.saffron} opacity="0.6" />

      {/* zellige dado and floor */}
      <rect y="520" width="1600" height="90" fill="url(#shop-zellige)" />
      <rect y="512" width="1600" height="10" fill={PAL.cream} />
      <rect y="606" width="1600" height="8" fill={PAL.terracottaDark} />
      <rect y="612" width="1600" height="288" fill="#7a3f24" />
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d={`M ${i * 200 - 40} 900 L ${800 + (i - 4) * 90} 612`} stroke="#6b351e" strokeWidth="3" />
      ))}
      <path d="M 0 700 L 1600 700 M 0 800 L 1600 800" stroke="#6b351e" strokeWidth="3" />

      {/* storeroom arch: dark, empty shelves */}
      <path d={archPath(980, 164, 252, 612)} fill={PAL.cream} />
      <path d={archPath(980, 186, 222, 612)} fill="url(#shop-dark)" />
      <g stroke="#5c3622" strokeWidth="8">
        <line x1="880" y1="380" x2="1080" y2="380" />
        <line x1="880" y1="470" x2="1080" y2="470" />
      </g>
      <Roll x={1040} y={448} r={20} color="#7d5a3c" />
      <rect x="896" y="440" width="70" height="28" rx="6" fill="#6a4a30" opacity="0.7" />
      {/* worn stone threshold */}
      <path d="M 856 612 L 1104 612 L 1118 630 L 842 630 Z" fill="#cdb48a" />
      <path d={archPath(980, 148, 290, 612)} fill="none" stroke={PAL.saffron} strokeWidth="6" opacity="0.55" />

      {/* hanging wall carpets */}
      <g transform="translate(380 120)">
        <rect x="-8" y="-12" width="196" height="12" fill={PAL.woodDark} />
        <Rug x={0} y={0} w={180} h={340} field="#8d2f22" border="#1e2a4a" motif="#e0a526" />
        {Array.from({ length: 12 }, (_, i) => (
          <line key={i} x1={6 + i * 15} y1="340" x2={6 + i * 15} y2="356" stroke={PAL.cream} strokeWidth="3" />
        ))}
      </g>
      <g transform="translate(1410 130)">
        <rect x="-8" y="-12" width="186" height="12" fill={PAL.woodDark} />
        <Rug x={0} y={0} w={170} h={320} field="#1f6f6b" border="#8d2f22" motif="#f1d9a7" />
      </g>

      {/* front door with the iron grille, morning street beyond */}
      <rect x="1188" y="200" width="184" height="412" fill={PAL.woodDark} />
      <rect x="1200" y="214" width="160" height="398" fill="url(#shop-street)" />
      <path d="M 1200 470 L 1360 440 L 1360 612 L 1200 612 Z" fill="#d6b27a" opacity="0.7" />
      <g stroke="#2e2a28" strokeWidth="6">
        {Array.from({ length: 8 }, (_, i) => (
          <line key={i} x1={1210 + i * 20} y1="214" x2={1210 + i * 20} y2="612" />
        ))}
        <line x1="1200" y1="300" x2="1360" y2="300" />
        <line x1="1200" y1="460" x2="1360" y2="460" />
      </g>
      <g fill="none" stroke="#2e2a28" strokeWidth="4">
        {Array.from({ length: 4 }, (_, i) => (
          <circle key={i} cx={1220 + i * 40} cy="380" r="16" />
        ))}
      </g>

      {/* rolled carpet stacks (left) */}
      {[
        [80, 560, 52, "#8d2f22"], [186, 560, 52, "#1f6f6b"], [292, 560, 52, "#c99a3c"],
        [133, 470, 52, "#2b3a67"], [239, 470, 52, "#b5532c"], [186, 380, 52, "#6b4f2a"],
        [60, 650, 58, "#3f7a4a"], [178, 650, 58, "#a8432a"], [296, 650, 58, "#1e2a4a"],
      ].map(([x, y, r, c], i) => (
        <Roll key={i} x={x as number} y={y as number} r={r as number} color={c as string} />
      ))}

      {/* low table with the tea tray */}
      <ellipse cx="660" cy="700" rx="150" ry="22" fill="#000" opacity="0.18" />
      <path d="M 540 600 L 780 600 L 760 690 L 560 690 Z" fill={PAL.woodDark} />
      <path d="M 560 620 Q 660 650 760 620" stroke={PAL.saffron} strokeWidth="4" fill="none" opacity="0.7" />
      <ellipse cx="660" cy="596" rx="132" ry="26" fill={PAL.brass} />
      <ellipse cx="660" cy="592" rx="118" ry="20" fill="#dcb05a" />
      <Teapot x={640} y={592} s={0.85} />
      <TeaGlass x={710} y={596} s={1.1} />
      <TeaGlass x={740} y={590} s={1.05} />
      <TeaGlass x={588} y={594} s={1.05} />

      {/* hanging lantern */}
      <Lantern x={740} y={240} s={1.15} glow="shop-glow" chain={170} />
    </svg>
  );
}
