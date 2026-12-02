import type { Pose } from "../../game/emotions";
import { Face, headPath } from "./Face";

const SKIN = "#a86f4c";
const SHADE = "#7e4f33";

/** Ba Driss Ouazzani, 67: night guard of the derb. Striped brown wool djellaba, white crocheted taguia, white stubble beard. */
export function DrissArt({ pose }: { pose: Pose }) {
  return (
    <g>
      <g className="body">
        {/* big pointed hood folded behind */}
        <path d="M 116 364 Q 200 276 284 364 L 272 400 Q 200 418 128 400 Z" fill="#5e4329" />
        <path d="M 28 520 C 38 428, 92 378, 160 360 L 240 360 C 308 378, 362 428, 372 520 Z" fill="#7a5a3a" />
        <g stroke="#5e4329" strokeWidth="7" opacity="0.8">
          {[76, 118, 282, 324].map((x) => (
            <path key={x} d={`M ${x} 520 L ${x + (x < 200 ? 18 : -18)} ${x < 100 || x > 300 ? 440 : 400}`} />
          ))}
        </g>
        <g stroke="#e9dcc2" strokeWidth="2" opacity="0.5">
          {[88, 130, 270, 312].map((x) => (
            <path key={x} d={`M ${x} 520 L ${x + (x < 200 ? 18 : -18)} ${x < 100 || x > 300 ? 440 : 400}`} />
          ))}
        </g>
        <rect x="174" y="276" width="52" height="94" rx="16" fill={SKIN} />
        <path d="M 174 306 Q 200 326 226 306 L 226 336 Q 200 346 174 336 Z" fill={SHADE} opacity="0.55" />
        <path d="M 164 360 L 200 412 L 236 360 Z" fill="#d9cdb4" />
        <path d="M 160 358 L 200 418 L 240 358" stroke="#4a331d" strokeWidth="5" fill="none" />
      </g>
      <g className="head">
        <ellipse cx="124" cy="218" rx="15" ry="23" fill={SKIN} />
        <ellipse cx="276" cy="218" rx="15" ry="23" fill={SKIN} />
        <path d={headPath(200, 116, 150, 198, 0.42)} fill={SKIN} />
        {/* white stubble beard and moustache */}
        <path d="M 128 222 C 130 284, 166 322, 200 324 C 234 322, 270 284, 272 222 C 262 266, 238 286, 200 288 C 162 286, 138 266, 128 222 Z" fill="#e8e2d6" />
        <g fill="#cfc7b8">
          {[[150, 270], [170, 292], [200, 300], [230, 292], [250, 270], [160, 248], [240, 248]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="2.2" />
          ))}
        </g>
        <path d="M 168 262 Q 184 248 200 256 Q 216 248 232 262 Q 216 266 200 260 Q 184 266 168 262 Z" fill="#f2ede4" />
        <Face pose={pose} eyeY={206} gap={34} mouthY={276} skin={SKIN} skinShade={SHADE} brow="#e9e3d8" browWidth={7} lines nose="broad" />
        {/* white crocheted taguia */}
        <path d="M 128 162 C 130 96, 270 96, 272 162 Q 200 150 128 162 Z" fill="#f1ebde" />
        <path d="M 130 158 Q 200 146 270 158" stroke="#d8cfbd" strokeWidth="4" fill="none" />
        <g stroke="#d8cfbd" strokeWidth="2.5" fill="none">
          <path d="M 142 140 l 10 -8 l 10 8 l 10 -8 l 10 8 l 10 -8 l 10 8 l 10 -8 l 10 8 l 10 -8 l 10 8 l 10 -8 l 10 8" />
          <path d="M 156 118 l 9 -7 l 9 7 l 9 -7 l 9 7 l 9 -7 l 9 7 l 9 -7 l 9 7 l 9 -7" />
        </g>
      </g>
    </g>
  );
}
