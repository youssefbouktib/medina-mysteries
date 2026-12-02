import type { Pose } from "../../game/emotions";
import { INK } from "../palette";
import { Face, headPath } from "./Face";

const SKIN = "#c98e62";
const SHADE = "#a0673f";

/** Hajj Abdelkrim Tazi, 64: carpet merchant. Cream djellaba with braided trim, red Fassi tarbouch, glasses, grey beard. */
export function TaziArt({ pose }: { pose: Pose }) {
  return (
    <g>
      <g className="body">
        {/* folded hood behind the neck */}
        <path d="M 128 362 Q 200 300 272 362 L 262 392 Q 200 408 138 392 Z" fill="#ddd0b6" />
        <path d="M 24 520 C 34 424, 88 374, 160 356 L 240 356 C 312 374, 366 424, 376 520 Z" fill="#efe6d2" />
        <path d="M 70 520 C 80 470, 96 440, 118 420" stroke="#d6c7a8" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M 330 520 C 320 470, 304 440, 282 420" stroke="#d6c7a8" strokeWidth="5" fill="none" strokeLinecap="round" />
        {/* neck + white shirt */}
        <rect x="176" y="270" width="48" height="96" rx="16" fill={SKIN} />
        <path d="M 176 300 Q 200 322 224 300 L 224 330 Q 200 340 176 330 Z" fill={SHADE} opacity="0.5" />
        <path d="M 166 356 L 200 420 L 234 356 Z" fill="#fbf8f1" />
        {/* sfifa braid trim and knotted buttons */}
        <path d="M 160 354 L 200 428 L 240 354" stroke="#9a6b2f" strokeWidth="6" fill="none" strokeLinejoin="round" />
        <line x1="200" y1="428" x2="200" y2="520" stroke="#9a6b2f" strokeWidth="6" />
        {[446, 470, 494].map((y) => (
          <circle key={y} cx="200" cy={y} r="5" fill="#7a4f1d" />
        ))}
      </g>
      <g className="head">
        <ellipse cx="124" cy="210" rx="13" ry="20" fill={SKIN} />
        <ellipse cx="276" cy="210" rx="13" ry="20" fill={SKIN} />
        <path d={headPath(200, 112, 152, 194, 0.32)} fill={SKIN} />
        {/* grey hair at the temples */}
        <path d="M 126 150 Q 122 182 130 200 L 140 196 Q 136 172 142 150 Z" fill="#b9b3a9" />
        <path d="M 274 150 Q 278 182 270 200 L 260 196 Q 264 172 258 150 Z" fill="#b9b3a9" />
        {/* trimmed grey beard */}
        <path d="M 130 214 C 132 276, 166 316, 200 318 C 234 316, 268 276, 270 214 C 258 256, 236 274, 200 276 C 164 274, 142 256, 130 214 Z" fill="#c9c4bb" />
        <path d="M 172 258 Q 186 246 200 252 Q 214 246 228 258 Q 214 262 200 257 Q 186 262 172 258 Z" fill="#b5afa5" />
        <Face pose={pose} eyeY={198} gap={33} mouthY={272} skin={SKIN} skinShade={SHADE} brow="#8d877d" browWidth={6.5} nose="long" />
        {/* thin gold glasses */}
        <g fill="none" stroke="#b08a3a" strokeWidth="3">
          <circle cx="167" cy="199" r="18" />
          <circle cx="233" cy="199" r="18" />
          <path d="M 185 197 Q 200 190 215 197" />
          <path d="M 149 196 L 132 190 M 251 196 L 268 190" />
        </g>
        <g opacity="0.25" fill="#fff">
          <path d="M 156 190 l 8 -6 l 3 3 l -8 6 z" />
          <path d="M 222 190 l 8 -6 l 3 3 l -8 6 z" />
        </g>
        {/* red Fassi tarbouch with black tassel */}
        <path d="M 136 148 L 148 62 Q 200 54 252 62 L 264 148 Q 200 160 136 148 Z" fill="#a8302a" />
        <path d="M 136 148 Q 200 160 264 148 L 262 136 Q 200 148 138 136 Z" fill="#7f211d" />
        <ellipse cx="200" cy="62" rx="52" ry="8" fill="#8a2621" />
        <path d="M 200 60 Q 236 64 250 96" stroke={INK} strokeWidth="3.5" fill="none" />
        <path d="M 246 94 l -6 34 M 250 95 l 0 36 M 254 94 l 6 34 M 248 95 l -2 35" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      </g>
    </g>
  );
}
