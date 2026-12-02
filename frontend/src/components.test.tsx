import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { shortName, type AccusationResult, type ChatMessage, type PublicCase } from "./api";
import { Portrait } from "./art/portraits";
import { Accusation } from "./components/Accusation";
import { DialogueBox, type Line } from "./components/DialogueBox";
import { EvidenceBoard } from "./components/EvidenceBoard";
import { Notebook } from "./components/Notebook";
import { Reveal } from "./components/Reveal";
import { SceneView } from "./components/SceneView";
import { EMPTY_BOARD, evidenceFromBoard, pinnedSuspect, suspectCardId, toggleLink, togglePin, type BoardState } from "./game/board";
import { EMOTIONS, FACE, lastEmotion, toEmotion } from "./game/emotions";
import { LOCATIONS } from "./game/locations";
import { guessLang } from "./voice";

const suspect = { id: "tazi", name: "Hajj Abdelkrim Tazi", role: "Owner", age: 64, avatar: "AT", public_bio: "", opening_line: "Tfeddel *pours tea*" };
const nadia = { ...suspect, id: "nadia", name: "Nadia El Fassi", avatar: "NF" };
const kase: PublicCase = {
  id: "x", title: "T", language_hint: "", briefing: "", clue_count: 8,
  setting: { city: "Fes", place: "p", time: "t" }, crime: { what: "", discovered: "", public_facts: [] },
  suspects: [suspect, nadia],
};
const clues = [
  { id: "c8", title: "A copy of the key", description: "Nadia had a copy cut." },
  { id: "c3", title: "Blue powder", description: "On the threshold." },
];

afterEach(() => vi.useRealTimers());

describe("helpers", () => {
  it("shortens names respectfully", () => {
    expect(shortName("Hajj Abdelkrim Tazi")).toBe("Hajj Tazi");
    expect(shortName("Ba Driss Ouazzani")).toBe("Ba Driss");
    expect(shortName("Nadia El Fassi")).toBe("Nadia");
  });
  it("guesses a speech language", () => {
    expect(guessLang("Qui a les clés ?")).toBe("fr-FR");
    expect(guessLang("شنو وقع")).toBe("ar-MA");
    expect(guessLang("Where were you?")).toBe("en-US");
  });
});

describe("emotions -> portrait", () => {
  it("validates emotions from the server and falls back to neutral", () => {
    expect(toEmotion("angry")).toBe("angry");
    expect(toEmotion("furious")).toBe("neutral");
    expect(toEmotion(undefined)).toBe("neutral");
    const h: ChatMessage[] = [{ role: "user", content: "q" }, { role: "assistant", content: "a", emotion: "sad" }, { role: "user", content: "q2" }];
    expect(lastEmotion(h)).toBe("sad");
    expect(lastEmotion([])).toBe("neutral");
  });

  it("gives every emotion its own face", () => {
    const faces = EMOTIONS.map((e) => JSON.stringify(FACE[e]));
    expect(new Set(faces).size).toBe(EMOTIONS.length);
  });

  it.each(["tazi", "rachid", "nadia", "driss"])("swaps %s's face parts for each emotion", (id) => {
    for (const e of [...EMOTIONS, "thinking" as const]) {
      const { container, unmount } = render(<Portrait id={id} pose={e} name={id} />);
      const face = container.querySelector(".face")!;
      expect(container.querySelector("svg")!.getAttribute("data-pose")).toBe(e);
      expect(face.getAttribute("data-eyes")).toBe(FACE[e].eyes);
      expect(face.getAttribute("data-brows")).toBe(FACE[e].brows);
      expect(face.getAttribute("data-mouth")).toBe(FACE[e].mouth);
      unmount();
    }
  });

  it("draws extras: sweat when nervous, a tear when confessing, a thought bubble when thinking", () => {
    const { container, rerender } = render(<Portrait id="rachid" pose="nervous" />);
    expect(container.querySelector(".sweat")).toBeTruthy();
    rerender(<Portrait id="rachid" pose="confessing" />);
    expect(container.querySelector(".tear")).toBeTruthy();
    expect(container.querySelector(".sweat")).toBeFalsy();
    rerender(<Portrait id="rachid" pose="thinking" />);
    expect(container.querySelector(".thought")).toBeTruthy();
  });

  it("renders a generic emoting portrait for unknown suspects", () => {
    const { container } = render(<Portrait id="someone-new" pose="amused" name="X" />);
    expect(container.querySelector(".face")!.getAttribute("data-mouth")).toBe("grin");
    expect(screen.getByRole("img", { name: "X, looks amused" })).toBeInTheDocument();
  });
});

describe("DialogueBox", () => {
  const line: Line = { kind: "suspect", text: "Salam. *pours tea* I closed at 19:45.", speaker: "Hajj Tazi" };

  it("types the line out and a click skips to the end", () => {
    vi.useFakeTimers();
    render(<DialogueBox line={line} pose="neutral" suspectName={suspect.name} history={[]} thinking={false} hint="" onSend={vi.fn()} />);
    const el = screen.getByTestId("dialogue-line");
    act(() => {
      vi.advanceTimersByTime(150);
    });
    const partial = el.textContent ?? "";
    expect(partial.length).toBeGreaterThan(0);
    expect(partial.length).toBeLessThan(line.text.replace(/\*/g, "").length);
    fireEvent.click(el);
    expect(el.textContent).toContain("I closed at 19:45.");
    expect(screen.getByText("pours tea").tagName).toBe("EM");
  });

  it("finishes typing by itself", () => {
    vi.useFakeTimers();
    render(<DialogueBox line={line} pose="neutral" suspectName={suspect.name} history={[]} thinking={false} hint="" onSend={vi.fn()} />);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByTestId("dialogue-line").textContent).toContain("I closed at 19:45.");
  });

  it("sends with Enter, shows the mood and the thinking state", () => {
    const onSend = vi.fn().mockResolvedValue("ok");
    const { rerender } = render(<DialogueBox line={line} pose="nervous" suspectName={suspect.name} history={[]} thinking={false} hint="" onSend={onSend} />);
    expect(screen.getByText("nervous")).toBeInTheDocument();
    const input = screen.getByRole("textbox", { name: /Ask Hajj Tazi/ });
    fireEvent.change(input, { target: { value: "Who has the keys?" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onSend).toHaveBeenCalledWith("Who has the keys?");
    rerender(<DialogueBox line={line} pose="thinking" suspectName={suspect.name} history={[{ role: "user", content: "Who has the keys?" }]} thinking hint="" onSend={onSend} />);
    expect(screen.getByLabelText("AI is thinking")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ask" })).toBeDisabled();
  });

  it("shows the conversation log with each reply's emotion", () => {
    const history: ChatMessage[] = [{ role: "user", content: "Money?" }, { role: "assistant", content: "We owe 90,000.", emotion: "sad" }];
    render(<DialogueBox line={line} pose="sad" suspectName={suspect.name} history={history} thinking={false} hint="" onSend={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Conversation log" }));
    const log = screen.getByRole("dialog", { name: "Conversation log" });
    expect(log).toHaveTextContent("We owe 90,000.");
    expect(log).toHaveTextContent("upset");
  });
});

describe("SceneView", () => {
  const shop = LOCATIONS.find((l) => l.id === "shop")!;
  it("shows the emotion of the last reply on the portrait, and a thinking pose while waiting", () => {
    const history: ChatMessage[] = [{ role: "user", content: "Money?" }, { role: "assistant", content: "Hard year.", emotion: "sad" }];
    const { container, rerender } = render(<SceneView location={shop} suspect={suspect} history={history} thinking={false} hint="" onSend={vi.fn()} />);
    expect(container.querySelector(".portrait-wrap svg")!.getAttribute("data-pose")).toBe("sad");
    rerender(<SceneView location={shop} suspect={suspect} history={history} thinking hint="" onSend={vi.fn()} />);
    expect(container.querySelector(".portrait-wrap svg")!.getAttribute("data-pose")).toBe("thinking");
  });

  it("hotspots show an observation in the dialogue box", () => {
    render(<SceneView location={shop} suspect={suspect} history={[]} thinking={false} hint="" onSend={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Look at: The front grille" }));
    expect(screen.getByText("The front grille", { selector: ".nametag span" })).toBeInTheDocument();
    expect(screen.getAllByText(/locked and intact/).length).toBeGreaterThan(0);
  });
});

describe("Evidence board", () => {
  it("pins cards and ties strings between them (keyboard path of the drag)", () => {
    let board: BoardState = EMPTY_BOARD;
    const onChange = vi.fn((b: BoardState) => (board = b));
    const ui = () => (
      <EvidenceBoard clues={clues} suspects={kase.suspects} total={8} board={board} sessionId="s" onChange={onChange} onAccuse={vi.fn()} onClose={vi.fn()} />
    );
    const { rerender } = render(ui());
    fireEvent.click(screen.getByRole("button", { name: "Pin A copy of the key" }));
    expect(board.pinned).toEqual(["c8"]);
    rerender(ui());
    expect(screen.getByRole("button", { name: "Unpin A copy of the key" })).toHaveAttribute("aria-pressed", "true");

    fireEvent.keyDown(screen.getByRole("button", { name: "Connect Nadia El Fassi with a string" }), { key: "Enter" });
    fireEvent.keyDown(screen.getByRole("button", { name: "Tie the string to A copy of the key" }), { key: "Enter" });
    expect(board.links).toEqual([[suspectCardId("nadia"), "c8"]]);
    rerender(ui());
    expect(screen.getByText("Nadia El Fassi — A copy of the key")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Cut the string between Nadia El Fassi and A copy of the key/ }));
    expect(board.links).toEqual([]);
  });

  it("ties a string by dragging from one knot to another card", () => {
    let board: BoardState = EMPTY_BOARD;
    const onChange = vi.fn((b: BoardState) => (board = b));
    render(<EvidenceBoard clues={clues} suspects={kase.suspects} total={8} board={board} sessionId="s" onChange={onChange} onAccuse={vi.fn()} onClose={vi.fn()} />);
    const target = screen.getByText("Blue powder").closest("[data-card]")!;
    const original = document.elementFromPoint;
    document.elementFromPoint = () => target;
    fireEvent.pointerDown(screen.getByRole("button", { name: "Connect A copy of the key with a string" }), { button: 0, clientX: 10, clientY: 10 });
    act(() => {
      window.dispatchEvent(new MouseEvent("pointermove", { clientX: 200, clientY: 120 }));
      window.dispatchEvent(new MouseEvent("pointerup", { clientX: 200, clientY: 120 }));
    });
    document.elementFromPoint = original;
    expect(board.links).toEqual([["c8", "c3"]]);
  });

  it("turns pinned cards and strings into accusation evidence", () => {
    let b = togglePin(togglePin(EMPTY_BOARD, "c8"), suspectCardId("nadia"));
    b = toggleLink(b, "c3", "c8");
    const text = evidenceFromBoard(b, clues, kase.suspects);
    expect(text).toContain("• A copy of the key: Nadia had a copy cut.");
    expect(text).toContain('I connected "Blue powder" with "A copy of the key"');
    expect(text).not.toContain("On the threshold.");
    expect(pinnedSuspect(b, kase.suspects)).toBe("nadia");
    expect(toggleLink(b, "c8", "c3").links).toEqual([]);
    expect(toggleLink(b, "c8", "c8")).toBe(b);
  });
});

describe("Notebook", () => {
  it("shows clues and sorts the timeline across the night", () => {
    render(
      <Notebook
        sessionId="s"
        total={8}
        onClose={() => {}}
        clues={[
          { id: "c1", title: "Padlock", description: "d", timeline: { time: "06:05", note: "found open" } },
          { id: "c2", title: "Keys", description: "d", timeline: { time: "Thu 18:30", note: "key returned" } },
          { id: "c4", title: "Cart", description: "d", timeline: { time: "02:40", note: "handcart" } },
        ]}
      />,
    );
    expect(screen.getByText("3/8 clues")).toBeInTheDocument();
    const items = screen.getAllByRole("listitem").map((li) => li.textContent ?? "");
    const order = ["key returned", "handcart", "found open"].map((t) => items.findIndex((x) => x.includes(t)));
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });
});

describe("Accusation", () => {
  it("requires a suspect, a motive and evidence", () => {
    const onSubmit = vi.fn();
    render(<Accusation kase={kase} notebook={[]} busy={false} onSubmit={onSubmit} onBack={() => {}} />);
    const btn = screen.getByRole("button", { name: /Accuse/ });
    expect(btn).toBeDisabled();
    fireEvent.click(screen.getByLabelText(/Nadia El Fassi/));
    fireEvent.change(screen.getByPlaceholderText(/drove/), { target: { value: "her grandmother's carpet" } });
    fireEvent.change(screen.getByPlaceholderText(/clues prove/), { target: { value: "key copy, indigo" } });
    fireEvent.click(btn);
    expect(onSubmit).toHaveBeenCalledWith("nadia", "her grandmother's carpet", "key copy, indigo");
  });

  it("is pre-filled from the evidence board", () => {
    const onSubmit = vi.fn();
    render(<Accusation kase={kase} notebook={[]} busy={false} initialEvidence="• A copy of the key" initialSuspect="nadia" onSubmit={onSubmit} onBack={() => {}} />);
    expect(screen.getByPlaceholderText(/clues prove/)).toHaveValue("• A copy of the key");
    expect(screen.getByLabelText(/Nadia El Fassi/)).toBeChecked();
    fireEvent.change(screen.getByPlaceholderText(/drove/), { target: { value: "her family's carpet" } });
    fireEvent.click(screen.getByRole("button", { name: /Accuse/ }));
    expect(onSubmit).toHaveBeenCalledWith("nadia", "her family's carpet", "• A copy of the key");
  });
});

describe("Reveal", () => {
  it("shows score, rank, the culprit's portrait and the true story", () => {
    const r: AccusationResult = {
      accused: "Nadia El Fassi", correct_culprit: true, score: 85, rank: "Commissaire of the Medina",
      breakdown: { culprit: 40, motive: 30, evidence: 15 }, covered: ["a"], missed: ["b"], feedback: "Well done.",
      judged_by: "llm", clues_found: 6, clue_count: 8, turns: 12,
      reveal: { culprit: "Nadia El Fassi", motive: "m", method: "x", story: "The full story.", timeline: [{ time: "02:30", event: "e" }],
        key_clues: [{ title: "Copy", found: true }], red_herrings: ["Rachid"] },
    };
    render(<Reveal result={r} onRestart={() => {}} culpritId="nadia" />);
    expect(screen.getByText("85")).toBeInTheDocument();
    expect(screen.getByText("Commissaire of the Medina")).toBeInTheDocument();
    expect(screen.getByText("The full story.")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Nadia El Fassi, looks confessing" })).toBeInTheDocument();
  });
});
