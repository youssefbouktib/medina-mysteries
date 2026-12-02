// Browser Web Speech API (free, no server). Support varies: Chrome/Edge have both recognition and synthesis;
// Firefox only synthesis. Darija recognition uses "ar-MA" and is imperfect; French/English work best.

type Recognition = {
  lang: string;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};

export function speechRecognitionSupported(): boolean {
  const w = window as unknown as Record<string, unknown>;
  return typeof window !== "undefined" && !!(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function listen(lang: string, onText: (t: string) => void, onEnd: () => void): (() => void) | null {
  const w = window as unknown as Record<string, new () => Recognition>;
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) return null;
  const rec = new Ctor();
  rec.lang = lang;
  rec.interimResults = false;
  rec.onresult = (e) => onText(Array.from(e.results).map((r) => r[0].transcript).join(" "));
  rec.onend = onEnd;
  rec.onerror = onEnd;
  rec.start();
  return () => rec.stop();
}

export function guessLang(text: string): string {
  if (/[؀-ۿ]/.test(text)) return "ar-MA";
  if (/\b(le|la|les|est|vous|je|tu|pas|qui|quoi|avec|une)\b/i.test(text)) return "fr-FR";
  if (/\b(wach|chno|kayn|dyal|bghit|3la|wallah|khoya|a sidi|wlidi)\b/i.test(text)) return "fr-FR"; // Latin-script Darija reads best with a French voice
  return "en-US";
}

export function speak(text: string) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/\*[^*]+\*/g, ""));
  u.lang = guessLang(text);
  u.rate = 1;
  window.speechSynthesis.speak(u);
}
