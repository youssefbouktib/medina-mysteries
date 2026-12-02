export type Suspect = {
  id: string;
  name: string;
  role: string;
  age: number;
  avatar: string;
  public_bio: string;
  opening_line: string;
};

export type PublicCase = {
  id: string;
  title: string;
  language_hint: string;
  setting: { city: string; place: string; time: string };
  briefing: string;
  crime: { what: string; discovered: string; public_facts: string[] };
  suspects: Suspect[];
  clue_count: number;
};

export type Clue = {
  id: string;
  title: string;
  description: string;
  timeline?: { time: string; note: string } | null;
  found_with?: string;
};

export type GameEvent = {
  turn: number;
  type: string;
  suspect: string | null;
  [key: string]: unknown;
};

export type ChatMessage = { role: "user" | "assistant"; content: string; emotion?: string };

export type AskResult = {
  reply: string;
  /** One of the fixed emotion set (validated server-side); older servers omit it. */
  emotion?: string;
  stage?: string;
  suspect_id: string;
  new_clues: Clue[];
  notebook_size: number;
  events: GameEvent[];
};

export type AccusationResult = {
  accused: string;
  correct_culprit: boolean;
  score: number;
  breakdown: { culprit: number; motive: number; evidence: number };
  rank: string;
  covered: string[];
  missed: string[];
  feedback: string;
  judged_by: string;
  reveal: {
    culprit: string;
    motive: string;
    method: string;
    story: string;
    timeline: { time: string; event: string }[];
    key_clues: { title: string; found: boolean }[];
    red_herrings: string[];
  };
  clues_found: number;
  clue_count: number;
  turns: number;
};

export type SessionState = {
  session_id: string;
  case: PublicCase;
  notebook: Clue[];
  clue_count: number;
  histories: Record<string, ChatMessage[]>;
  result: AccusationResult | null;
};

export type Health = { ok: boolean; provider: string; model: string; judge_model: string; gm_mode: string; spoilers: boolean };

export type DebugInfo = {
  provider: string;
  model: string;
  gm_mode: string;
  spoilers: boolean;
  events: GameEvent[];
  truth?: { culprit_id: string; timeline: { time: string; event: string }[] };
};

const BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? "";

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `HTTP ${res.status}`);
  return data as T;
}

export const api = {
  health: () => call<Health>("/api/health"),
  newSession: (case_id = "stolen-fassi-carpet") =>
    call<{ session_id: string; case: PublicCase }>("/api/sessions", { method: "POST", body: JSON.stringify({ case_id }) }),
  session: (id: string) => call<SessionState>(`/api/sessions/${id}`),
  ask: (id: string, suspect_id: string, message: string) =>
    call<AskResult>(`/api/sessions/${id}/ask`, { method: "POST", body: JSON.stringify({ suspect_id, message }) }),
  accuse: (id: string, suspect_id: string, motive: string, evidence: string) =>
    call<AccusationResult>(`/api/sessions/${id}/accuse`, {
      method: "POST",
      body: JSON.stringify({ suspect_id, motive, evidence }),
    }),
  debug: (id: string) => call<DebugInfo>(`/api/sessions/${id}/debug`),
};

export function safeStorage(key: string, value?: string | null): string | null {
  try {
    if (value === undefined) return window.localStorage.getItem(key);
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* storage unavailable (private mode): the game still works */
  }
  return null;
}

/** "Hajj Abdelkrim Tazi" -> "Hajj Tazi", "Ba Driss Ouazzani" -> "Ba Driss", "Nadia El Fassi" -> "Nadia". */
export function shortName(name: string): string {
  const parts = name.split(" ");
  if (parts[0] === "Hajj") return `Hajj ${parts[parts.length - 1]}`;
  if (parts[0] === "Ba") return parts.slice(0, 2).join(" ");
  return parts[0];
}
