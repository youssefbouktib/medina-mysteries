import type { Pose } from "../../game/emotions";
import { Face, headPath } from "./Face";

const SKIN = "#b97a52";
const SHADE = "#8f5634";
const HAIR = "#1f1812";

/** Rachid Bennani, 24: apprentice salesman. Teal jabador with saffron embroidery, curly hair, the front-grille key on a cord. */
export function RachidArt({ pose }: { pose: Pose }) {
  const curls: [number, number, number][] = [
    [134, 150, 17], [146, 126, 19], [168, 110, 20], [194, 102, 21], [220, 106, 20], [244, 118, 19], [262, 138, 17], [270, 160, 13],
    [130, 172, 12], [182, 120, 16], [210, 122, 16],
  ];
  return (
    <g>
      <g className="body">
        <path d="M 46 520 C 58 432, 102 388, 166 370 L 234 370 C 298 388, 342 432, 354 520 Z" fill="#1f6f6b" />
        <path d="M 90 520 C 96 480, 110 452, 128 434" stroke="#185a57" strokeWidth="6" fill="none" strokeLinecap="round" />
        <path d="M 310 520 C 304 480, 290 452, 272 434" stroke="#185a57" strokeWidth="6" fill="none" strokeLinecap="round" />
        <rect x="178" y="268" width="44" height="110" rx="16" fill={SKIN} />
        <path d="M 178 296 Q 200 318 222 296 L 222 326 Q 200 336 178 326 Z" fill={SHADE} opacity="0.5" />
        {/* embroidered V neckline (sfifa) */}
        <path d="M 170 370 L 200 430 L 230 370 Z" fill={SKIN} />
        <path d="M 164 368 L 200 438 L 236 368" stroke="#e0a526" strokeWidth="7" fill="none" strokeLinejoin="round" />
        <path d="M 200 438 L 200 520" stroke="#e0a526" strokeWidth="5" strokeDasharray="2 7" strokeLinecap="round" />
        {/* the front-grille key on a cord */}
        <path d="M 182 372 Q 186 420 200 452 Q 214 420 218 372" stroke="#3a2a20" strokeWidth="2.5" fill="none" />
        <g transform="translate(200 452) rotate(12)">
          <circle r="9" fill="none" stroke="#c8963e" strokeWidth="4" />
          <path d="M 0 9 L 0 34 M 0 26 L 7 26 M 0 32 L 6 32" stroke="#c8963e" strokeWidth="4" strokeLinecap="round" />
        </g>
      </g>
      <g className="head">
        <ellipse cx="132" cy="214" rx="11" ry="18" fill={SKIN} />
        <ellipse cx="268" cy="214" rx="11" ry="18" fill={SKIN} />
        <path d={headPath(200, 116, 140, 186, 0.62)} fill={SKIN} />
        {/* light stubble */}
        <path d="M 134 228 C 140 280, 172 302, 200 302 C 228 302, 260 280, 266 228 C 256 262, 232 282, 200 284 C 168 282, 144 262, 134 228 Z" fill={HAIR} opacity="0.16" />
        {/* curly hair */}
        <g fill={HAIR}>
          {curls.map(([x, y, r], i) => (
            <circle key={i} cx={x} cy={y} r={r} />
          ))}
          <path d="M 128 160 L 132 206 L 140 204 L 140 162 Z" />
          <path d="M 272 160 L 268 206 L 260 204 L 260 162 Z" />
        </g>
        <Face pose={pose} eyeY={204} gap={31} mouthY={264} skin={SKIN} skinShade={SHADE} brow={HAIR} browWidth={7.5} nose="small" />
      </g>
    </g>
  );
}
