import type { Pose } from "../../game/emotions";
import { Face, headPath } from "./Face";

const SKIN = "#d4a074";
const SHADE = "#ad7650";
const SCARF = "#a8432a";
const SCARF_DARK = "#83301c";
const DYE = "#3b4fa0";

/** Nadia El Fassi, 46: master weaver. Madder-red headscarf, indigo kaftan with gold trim, indigo-stained fingertips, weaving comb. */
export function NadiaArt({ pose }: { pose: Pose }) {
  return (
    <g>
      <g className="body">
        {/* scarf falling behind the shoulders */}
        <path d="M 108 226 C 98 124, 150 84, 200 84 C 250 84, 302 124, 292 226 C 296 300, 306 356, 336 404 L 64 404 C 94 356, 104 300, 108 226 Z" fill={SCARF} />
        <path d="M 36 520 C 48 430, 96 392, 160 378 L 240 378 C 304 392, 352 430, 364 520 Z" fill="#2b3a67" />
        <path d="M 150 380 Q 200 400 250 380 L 244 520 L 156 520 Z" fill="#24315a" />
        <path d="M 156 382 L 160 520 M 244 382 L 240 520" stroke="#e0a526" strokeWidth="5" />
        {[410, 440, 470, 500].map((y) => (
          <circle key={y} cx="200" cy={y} r="4" fill="#e0a526" />
        ))}
        {/* hand holding a wooden weaving comb; fingertips stained indigo */}
        <g className="hand">
          <path d="M 236 470 L 330 432 L 342 452 L 248 492 Z" fill="#8b5a2b" />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <path key={i} d={`M ${300 + i * 6} ${445 - i * 2.4} l 10 24`} stroke="#6b4428" strokeWidth="3" />
          ))}
          <path d="M 222 520 C 220 488, 236 462, 262 458 L 292 456 C 300 456, 302 468, 294 470 L 276 472" fill={SKIN} />
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <rect x={258 + i * 1} y={462 + i * 13} width="40" height="13" rx="6.5" fill={SKIN} />
              <rect x={286 + i * 1} y={462 + i * 13} width="12" height="13" rx="6" fill={DYE} />
            </g>
          ))}
        </g>
      </g>
      <g className="head">
        <path d={headPath(200, 118, 136, 184, 0.55)} fill={SKIN} />
        {/* scarf framing the face */}
        <path d="M 126 186 C 126 122, 164 102, 200 102 C 236 102, 274 122, 274 186 C 266 146, 238 130, 200 130 C 162 130, 134 146, 126 186 Z" fill={SCARF_DARK} />
        <path d="M 122 200 C 118 150, 140 118, 160 110 L 134 250 Z" fill={SCARF} />
        <path d="M 278 200 C 282 150, 260 118, 240 110 L 266 250 Z" fill={SCARF} />
        <path d="M 136 262 C 154 312, 246 312, 264 262 L 296 334 C 252 372, 148 372, 104 334 Z" fill={SCARF} />
        <path d="M 150 300 C 176 322, 224 322, 250 300" stroke={SCARF_DARK} strokeWidth="4" fill="none" />
        <g fill="#e0a526">
          {[150, 172, 194, 216, 238].map((x, i) => (
            <circle key={x} cx={x + 6} cy={348 - Math.abs(i - 2) * 4} r="3" />
          ))}
        </g>
        <Face pose={pose} eyeY={200} gap={30} mouthY={262} skin={SKIN} skinShade={SHADE} brow="#3a2618" browWidth={5}
          eyeR={7} lashes nose="small" lips="#a8524a" />
      </g>
    </g>
  );
}
