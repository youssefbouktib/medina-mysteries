import { useEffect, useRef, useState } from "react";
import { shortName, type ChatMessage } from "../api";
import { EMOTION_LABEL, toEmotion, type Pose } from "../game/emotions";
import { useTypewriter } from "../game/useTypewriter";
import { listen, speak, speechRecognitionSupported } from "../voice";

export type Line = { kind: "suspect" | "observation"; text: string; speaker: string; title?: string };

type Props = {
  line: Line;
  pose: Pose;
  suspectName: string;
  history: ChatMessage[];
  thinking: boolean;
  hint: string;
  lastQuestion?: string;
  onSend: (message: string) => Promise<string | undefined>;
};

const STARTERS = ["Where were you last night?", "Qui avait les clés ?", "Chno chefti had lil?"];
const MIC_LANGS = [
  { code: "fr-FR", label: "FR" },
  { code: "en-US", label: "EN" },
  { code: "ar-MA", label: "دارجة" },
];

/** Render *gestures* in italics without innerHTML; also handles a gesture still being typed ("*pours te"). */
export function Speech({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*[^*]*\*?)/g).map((part, i) =>
        part.startsWith("*") && part.length > 1 ? (
          <em key={i} className="gesture">
            {part.replace(/^\*|\*$/g, "")}
          </em>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

export function DialogueBox({ line, pose, suspectName, history, thinking, hint, lastQuestion, onSend }: Props) {
  const [text, setText] = useState("");
  const [voiceOut, setVoiceOut] = useState(false);
  const [micLang, setMicLang] = useState("fr-FR");
  const [listening, setListening] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const stopRef = useRef<(() => void) | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { shown, done, skip } = useTypewriter(thinking ? "" : line.text);

  useEffect(() => {
    // Desktop only: on phones, focusing would pop the keyboard over the scene.
    if (!thinking && window.matchMedia?.("(pointer: fine)").matches) inputRef.current?.focus({ preventScroll: true });
  }, [thinking]);

  const submit = async (msg: string) => {
    const m = msg.trim();
    if (!m || thinking) return;
    setText("");
    const reply = await onSend(m);
    if (reply && voiceOut) speak(reply);
  };

  const toggleMic = () => {
    if (listening) {
      stopRef.current?.();
      return;
    }
    setListening(true);
    stopRef.current = listen(micLang, (t) => setText((prev) => (prev ? prev + " " : "") + t), () => setListening(false));
    if (!stopRef.current) setListening(false);
  };

  const isObs = line.kind === "observation";
  return (
    <section className={`dialogue ${isObs ? "obs" : ""}`} aria-label="Dialogue">
      <div className="nametag">
        <span>{isObs ? line.title ?? "You notice" : line.speaker}</span>
        {!isObs && (
          <span className={`mood mood-${pose}`} title="Emotion chosen by the AI for this reply">
            {EMOTION_LABEL[pose]}
          </span>
        )}
      </div>
      <div className="dialogue-tools">
        <button type="button" className="icon-btn" onClick={() => setShowLog(true)} aria-label="Conversation log" title="Conversation log">
          ☰ <span className="long">Log</span>
        </button>
        <label className="icon-btn" title="Read replies aloud (browser speech)">
          <input type="checkbox" checked={voiceOut} onChange={(e) => setVoiceOut(e.target.checked)} /> 🔊
        </label>
      </div>

      {lastQuestion && !isObs && (
        <p className="asked">
          <span>You:</span> {lastQuestion}
        </p>
      )}
      {thinking ? (
        <div className="line thinking" aria-label="AI is thinking">
          <span className="dots">
            <i />
            <i />
            <i />
          </span>
          <small>{shortName(suspectName)} is thinking… the game master is listening</small>
        </div>
      ) : (
        <div
          className={`line ${done ? "done" : "typing"}`}
          role="button"
          tabIndex={0}
          aria-label={done ? undefined : "Show the whole line"}
          onClick={skip}
          onKeyDown={(e) => {
            if (e.key === " " || e.key === "Enter") {
              e.preventDefault();
              skip();
            }
          }}
          data-testid="dialogue-line"
        >
          <Speech text={shown} />
          {!done && <span className="caret" aria-hidden />}
          {done && <span className="next" aria-hidden>▾</span>}
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {thinking ? "" : `${isObs ? "" : line.speaker + ": "}${line.text}`}
      </p>

      {history.length === 0 && !thinking && (
        <div className="starters">
          {STARTERS.map((s) => (
            <button key={s} type="button" className="chip" onClick={() => submit(s)}>
              {s}
            </button>
          ))}
        </div>
      )}

      <form
        className="composer"
        onSubmit={(e) => {
          e.preventDefault();
          submit(text);
        }}
      >
        <textarea
          ref={inputRef}
          value={text}
          maxLength={600}
          rows={1}
          aria-label={`Ask ${shortName(suspectName)} a question`}
          placeholder={`Ask ${shortName(suspectName)} anything…`}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit(text);
            }
          }}
        />
        {speechRecognitionSupported() && (
          <>
            <select value={micLang} onChange={(e) => setMicLang(e.target.value)} aria-label="Voice input language">
              {MIC_LANGS.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
            <button type="button" className={`icon-btn ${listening ? "rec" : ""}`} onClick={toggleMic} aria-label="Voice input">
              🎙
            </button>
          </>
        )}
        <button className="btn primary" type="submit" disabled={thinking || !text.trim()}>
          Ask
        </button>
      </form>
      <p className="hint">{hint}</p>

      {showLog && (
        <div className="log-modal" role="dialog" aria-label="Conversation log" onClick={() => setShowLog(false)}>
          <div className="log-card" onClick={(e) => e.stopPropagation()}>
            <div className="nb-head">
              <h2>Conversation with {shortName(suspectName)}</h2>
              <button className="icon-btn" onClick={() => setShowLog(false)} aria-label="Close log">
                ×
              </button>
            </div>
            <ol className="log">
              {history.length === 0 && <li className="muted">Nothing asked yet.</li>}
              {history.map((m, i) => (
                <li key={i} className={m.role === "user" ? "me" : "them"}>
                  <b>{m.role === "user" ? "You" : shortName(suspectName)}</b>
                  {m.role === "assistant" && <span className={`mood mood-${toEmotion(m.emotion)}`}>{EMOTION_LABEL[toEmotion(m.emotion)]}</span>}
                  <p>
                    <Speech text={m.content} />
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </section>
  );
}
