import { useCallback, useEffect, useState } from "react";

export function prefersReducedMotion(): boolean {
  try {
    return !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

/**
 * Reveals `text` character by character. `skip()` shows it all at once (click / key on the dialogue box).
 * With reduced motion the text appears immediately.
 */
export function useTypewriter(text: string, cps = 45) {
  const instant = prefersReducedMotion();
  const [count, setCount] = useState(instant ? text.length : 0);

  useEffect(() => {
    if (instant) {
      setCount(text.length);
      return;
    }
    setCount(0);
    if (!text) return;
    const step = Math.max(1, Math.round(cps / 30)); // ~30 updates per second
    const id = window.setInterval(() => {
      setCount((c) => {
        const next = Math.min(text.length, c + step);
        if (next >= text.length) window.clearInterval(id);
        return next;
      });
    }, (1000 / cps) * step);
    return () => window.clearInterval(id);
  }, [text, cps, instant]);

  const skip = useCallback(() => setCount(text.length), [text]);
  return { shown: text.slice(0, count), done: count >= text.length, skip };
}
