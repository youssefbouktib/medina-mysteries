import type { Health } from "../api";
import { TitleScene } from "../art/scenes/TitleScene";

type Props = { health: Health | null; hasSession: boolean; onStart: () => void; onResume: () => void; soundOn: boolean; onSound: () => void };

/** Eight-point star (khatam) used in the logo. */
export function Khatam({ size = 44 }: { size?: number }) {
  return (
    <svg className="khatam" width={size} height={size} viewBox="-50 -50 100 100" aria-hidden>
      <rect x="-30" y="-30" width="60" height="60" fill="#e0a526" />
      <rect x="-30" y="-30" width="60" height="60" fill="#e0a526" transform="rotate(45)" />
      <rect x="-21" y="-21" width="42" height="42" fill="#1e2a4a" />
      <rect x="-21" y="-21" width="42" height="42" fill="#1e2a4a" transform="rotate(45)" />
      <circle r="11" fill="#b5532c" />
    </svg>
  );
}

export function TitleScreen({ health, hasSession, onStart, onResume, soundOn, onSound }: Props) {
  return (
    <div className="title-screen">
      <TitleScene />
      <div className="title-shade" aria-hidden />
      <div className="title-content">
        <div className="logo">
          <Khatam size={64} />
          <h1>
            <span>Medina</span> <span>Mysteries</span>
          </h1>
          <p className="logo-ar" lang="ar">ألغاز المدينة</p>
        </div>
        <p className="case-tag">Case nº 1 · The Stolen Fassi Carpet</p>
        <p className="title-lede">
          Fes el-Bali, before the dawn prayer. A century-old silk carpet has vanished from a locked storeroom. Four people were
          close to it last night. Question them in Darija, French or English. They are played by an AI, and they lie.
        </p>
        <div className="title-actions">
          <button className="btn primary big" onClick={onStart} disabled={!health}>
            {hasSession ? "New investigation" : "Open the case"}
          </button>
          {hasSession && (
            <button className="btn big ghost" onClick={onResume}>
              Continue
            </button>
          )}
        </div>
        <button className="sound-toggle chip" onClick={onSound} aria-pressed={soundOn}>
          {soundOn ? "🔊 Ambient sound on" : "🔇 Ambient sound off"}
        </button>
        {health?.provider === "mock" && (
          <p className="title-note">
            Offline mock mode: suspects follow a fixed English script. Add a free Groq key in <code>.env</code> for real AI suspects.
          </p>
        )}
        {!health && <p className="title-note">Connecting to the game server…</p>}
      </div>
    </div>
  );
}
