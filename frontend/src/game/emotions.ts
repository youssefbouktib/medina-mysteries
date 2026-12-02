/** The fixed emotion set returned by the backend (backend/app/emotions.py) plus one UI-only pose. */
export const EMOTIONS = ["neutral", "nervous", "angry", "sad", "amused", "confessing"] as const;
export type Emotion = (typeof EMOTIONS)[number];
/** "thinking" is never sent by the AI: the UI shows it while the model is generating. */
export type Pose = Emotion | "thinking";

export function toEmotion(value: unknown): Emotion {
  return typeof value === "string" && (EMOTIONS as readonly string[]).includes(value) ? (value as Emotion) : "neutral";
}

export type EyeShape = "open" | "aside" | "narrow" | "lowered" | "smile" | "closed" | "up";
export type BrowShape = "relaxed" | "worried" | "furrowed" | "sorrow" | "raised" | "soft" | "quizzical";
export type MouthShape = "line" | "wavy" | "frown" | "down" | "grin" | "open" | "pursed";
export type Extra = "sweat" | "flush" | "tear" | "blush" | "none";

export type FaceParts = { eyes: EyeShape; brows: BrowShape; mouth: MouthShape; extra: Extra };

/** Emotion -> face parts. Every portrait draws the same parts, so one table drives all four characters. */
export const FACE: Record<Pose, FaceParts> = {
  neutral: { eyes: "open", brows: "relaxed", mouth: "line", extra: "none" },
  nervous: { eyes: "aside", brows: "worried", mouth: "wavy", extra: "sweat" },
  angry: { eyes: "narrow", brows: "furrowed", mouth: "frown", extra: "flush" },
  sad: { eyes: "lowered", brows: "sorrow", mouth: "down", extra: "none" },
  amused: { eyes: "smile", brows: "raised", mouth: "grin", extra: "blush" },
  confessing: { eyes: "closed", brows: "soft", mouth: "open", extra: "tear" },
  thinking: { eyes: "up", brows: "quizzical", mouth: "pursed", extra: "none" },
};

export const EMOTION_LABEL: Record<Pose, string> = {
  neutral: "calm",
  nervous: "nervous",
  angry: "angry",
  sad: "upset",
  amused: "amused",
  confessing: "confessing",
  thinking: "thinking…",
};

/** Latest emotion shown by a suspect, from their history (most recent assistant line). */
export function lastEmotion(history: { role: string; emotion?: string }[] | undefined): Emotion {
  const last = [...(history ?? [])].reverse().find((m) => m.role === "assistant");
  return toEmotion(last?.emotion);
}
