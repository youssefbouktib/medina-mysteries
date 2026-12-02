import type { Health, PublicCase } from "../api";

type Props = { kase: PublicCase | null; health: Health | null; onStart: () => void; hasSession: boolean; onResume: () => void };

export function Intro({ kase, health, onStart, hasSession, onResume }: Props) {
  return (
    <div className="intro">
      <div className="arch">
        <p className="eyebrow">Fes el-Bali · Case file nº 1</p>
        <h1>The Stolen Fassi Carpet</h1>
        <p className="lede">
          Before the dawn prayer, Hajj Tazi opened his storeroom and found it empty. A century-old silk carpet, due to be sold at
          noon, has vanished. Four people were close to it last night.
        </p>
        <div className="intro-actions">
          <button className="btn primary" onClick={onStart} disabled={!health}>
            {hasSession ? "Start a new investigation" : "Open the case"}
          </button>
          {hasSession && kase && (
            <button className="btn" onClick={onResume}>
              Resume investigation
            </button>
          )}
        </div>
      </div>

      <div className="howto">
        <div>
          <h3>🗣 Question freely</h3>
          <p>Type anything, in Darija, French or English. Each suspect is played by an AI with their own memory, secrets and lies.</p>
        </div>
        <div>
          <h3>📜 Collect clues</h3>
          <p>When a suspect lets something slip, a game master AI notices and writes it into your notebook.</p>
        </div>
        <div>
          <h3>⚖ Accuse</h3>
          <p>Name the thief, the motive and your evidence. The AI grades your reasoning, then tells you what really happened.</p>
        </div>
      </div>
      {health?.provider === "mock" && (
        <p className="note">
          Running in <b>offline mock mode</b>: suspects follow a fixed script (keyword based, English). Add a free Groq key in
          <code>.env</code> for real AI suspects.
        </p>
      )}
    </div>
  );
}
