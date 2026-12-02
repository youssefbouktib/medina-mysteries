import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { shortName, type Clue, type Suspect } from "../api";
import { Portrait } from "../art/portraits";
import { cardTitle, suspectCardId, toggleLink, togglePin, type BoardState } from "../game/board";
import { Notebook } from "./Notebook";

type Props = {
  clues: Clue[];
  suspects: Suspect[];
  total: number;
  board: BoardState;
  sessionId: string;
  fresh?: string[];
  onChange: (b: BoardState) => void;
  onAccuse: () => void;
  onClose: () => void;
};

type Pt = { x: number; y: number };
const TILT = [-2.2, 1.6, -1, 2.4, -1.8, 1.1, -2.6, 0.8, 1.9, -1.3, 2.1, -0.6];

/**
 * Corkboard of unlocked clues and suspects. Pin cards (📌) to use them in the accusation; connect two cards with a red
 * string by dragging from one card's knot to another card (or click a knot, then click another card's knot).
 */
export function EvidenceBoard({ clues, suspects, total, board, sessionId, fresh = [], onChange, onAccuse, onClose }: Props) {
  const corkRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef(new Map<string, HTMLElement>());
  const [centers, setCenters] = useState<Record<string, Pt>>({});
  const [pending, setPending] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ from: string; to: Pt; moved: boolean } | null>(null);
  const [showNotes, setShowNotes] = useState(false);

  const ids = [...suspects.map((s) => suspectCardId(s.id)), ...clues.map((c) => c.id)];

  const measure = useCallback(() => {
    const cork = corkRef.current;
    if (!cork) return;
    const base = cork.getBoundingClientRect();
    const out: Record<string, Pt> = {};
    cardRefs.current.forEach((el, id) => {
      const r = el.getBoundingClientRect();
      out[id] = { x: r.left - base.left + r.width / 2, y: r.top - base.top + 14 };
    });
    setCenters(out);
  }, []);

  useLayoutEffect(measure, [measure, clues.length, suspects.length, board.pinned.length]);
  useEffect(() => {
    const cork = corkRef.current;
    if (!cork || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(cork);
    return () => ro.disconnect();
  }, [measure]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") (pending ? setPending(null) : onClose());
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pending, onClose]);

  const local = (e: { clientX: number; clientY: number }): Pt => {
    const r = corkRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  /** Knot clicked (no drag): first click picks a card, second click on another card ties the string. */
  const knot = (id: string) => {
    if (pending && pending !== id) {
      onChange(toggleLink(board, pending, id));
      setPending(null);
    } else setPending(pending === id ? null : id);
  };

  const onPointerDown = (id: string) => (e: React.PointerEvent) => {
    if (e.button > 0) return; // left button / touch / pen only
    e.preventDefault();
    setDrag({ from: id, to: local(e), moved: false });
  };

  useEffect(() => {
    if (!drag) return;
    const move = (e: PointerEvent) => setDrag((d) => (d ? { ...d, to: local(e), moved: true } : d));
    const up = (e: PointerEvent) => {
      const d = drag;
      setDrag(null);
      const target = (document.elementFromPoint?.(e.clientX, e.clientY) as HTMLElement | null)?.closest?.("[data-card]");
      const to = target?.getAttribute("data-card");
      if (to && to !== d.from) {
        onChange(toggleLink(board, d.from, to));
        setPending(null);
      } else if (!to || to === d.from) knot(d.from);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up, { once: true });
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [drag?.from]);

  const setRef = (id: string) => (el: HTMLElement | null) => {
    if (el) cardRefs.current.set(id, el);
    else cardRefs.current.delete(id);
  };

  const card = (id: string, i: number, body: React.ReactNode, kind: "suspect" | "clue") => {
    const pinned = board.pinned.includes(id);
    const title = cardTitle(id, clues, suspects);
    return (
      <article
        key={id}
        ref={setRef(id)}
        data-card={id}
        className={`card-${kind} ${pinned ? "pinned" : ""} ${pending === id ? "picking" : ""} ${fresh.includes(id) ? "fresh" : ""}`}
        style={{ ["--tilt" as string]: `${TILT[i % TILT.length]}deg` }}
        onClick={() => pending && pending !== id && knot(id)}
      >
        <button
          className="pin"
          onClick={(e) => {
            e.stopPropagation();
            onChange(togglePin(board, id));
          }}
          aria-pressed={pinned}
          aria-label={`${pinned ? "Unpin" : "Pin"} ${title}`}
          title={pinned ? "Pinned: used in your accusation" : "Pin for the accusation"}
        >
          <span aria-hidden>📌</span>
        </button>
        {body}
        <button
          className="knot"
          onPointerDown={onPointerDown(id)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              knot(id);
            }
          }}
          aria-label={pending && pending !== id ? `Tie the string to ${title}` : `Connect ${title} with a string`}
          title="Drag to another card to tie a string"
        >
          <span aria-hidden>🧶</span>
        </button>
      </article>
    );
  };

  const missing = Math.max(0, total - clues.length);
  return (
    <div className="board-overlay" role="dialog" aria-label="Evidence board">
      <div className="board-frame">
        <header className="board-head">
          <div>
            <h2>Evidence board</h2>
            <p className="muted">
              {clues.length}/{total} clues · {board.pinned.length} pinned · {board.links.length} string{board.links.length === 1 ? "" : "s"}
              {pending && <b className="picking-hint"> · now pick a second card to tie the string (Esc to cancel)</b>}
            </p>
          </div>
          <div className="board-actions">
            <button className="btn small" onClick={() => setShowNotes((v) => !v)} aria-expanded={showNotes}>
              {showNotes ? "Hide" : "Timeline & notes"}
            </button>
            <button className="btn danger small" onClick={onAccuse}>
              ⚖ Accuse{board.pinned.length ? ` with ${board.pinned.length} pinned` : ""}
            </button>
            <button className="icon-btn" onClick={onClose} aria-label="Close evidence board">
              ×
            </button>
          </div>
        </header>
        <div className="board-body">
          <div className="cork" ref={corkRef}>
            <svg className="strings" aria-hidden={board.links.length === 0}>
              {board.links.map(([a, b]) =>
                centers[a] && centers[b] ? (
                  <g key={`${a}-${b}`} className="string" onClick={() => onChange(toggleLink(board, a, b))}>
                    <title>{`Cut the string: ${cardTitle(a, clues, suspects)} – ${cardTitle(b, clues, suspects)}`}</title>
                    <path d={sag(centers[a], centers[b])} className="string-hit" />
                    <path d={sag(centers[a], centers[b])} className="string-line" />
                  </g>
                ) : null,
              )}
              {drag?.moved && centers[drag.from] && <path d={sag(centers[drag.from], drag.to)} className="string-line dragging" />}
            </svg>
            <div className="board-grid suspects-row">
              {suspects.map((s, i) =>
                card(
                  suspectCardId(s.id),
                  i,
                  <>
                    <div className="polaroid">
                      <Portrait id={s.id} pose="neutral" crop="head" />
                    </div>
                    <h3>{shortName(s.name)}</h3>
                    <small>{s.role}</small>
                  </>,
                  "suspect",
                ),
              )}
            </div>
            <div className="board-grid clues-row">
              {clues.map((c, i) =>
                card(
                  c.id,
                  i + 4,
                  <>
                    <h3>{c.title}</h3>
                    <p>{c.description}</p>
                    {c.found_with && <small>from {shortName(c.found_with)}</small>}
                  </>,
                  "clue",
                ),
              )}
              {Array.from({ length: missing }, (_, i) => (
                <div key={`m${i}`} className="card-missing" aria-hidden>
                  ?
                </div>
              ))}
            </div>
            {clues.length === 0 && (
              <p className="board-empty">No clues yet. Question the suspects: when someone lets something slip, the game master pins it here.</p>
            )}
          </div>
          {showNotes && (
            <aside className="board-notes">
              <Notebook clues={clues} total={total} sessionId={sessionId} onClose={() => setShowNotes(false)} />
            </aside>
          )}
        </div>
        {board.links.length > 0 && (
          <ul className="string-list" aria-label="Strings on the board">
            {board.links.map(([a, b]) => (
              <li key={`${a}-${b}`}>
                {cardTitle(a, clues, suspects)} — {cardTitle(b, clues, suspects)}
                <button className="icon-btn" onClick={() => onChange(toggleLink(board, a, b))} aria-label={`Cut the string between ${cardTitle(a, clues, suspects)} and ${cardTitle(b, clues, suspects)}`}>
                  ✂
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="sr-only">{ids.length} cards on the board.</p>
      </div>
    </div>
  );
}

/** A string sagging under its own weight between two pins. */
function sag(a: Pt, b: Pt): string {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2 + Math.min(60, Math.hypot(b.x - a.x, b.y - a.y) * 0.12);
  return `M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`;
}
