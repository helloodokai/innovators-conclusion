import { type Board, findThought, problemOf } from "../../domain/board.js";
import { type Bet, type DocKind, type Idea, ideaFor, type Outcome } from "../../domain/ideas.js";
import type { Controller } from "./controller.js";
import { button, type Child, h, writable } from "./dom.js";
import { mark } from "./mark.js";
import { markdown } from "./markdown.js";
import type { State } from "./state.js";

const DOCS: Record<DocKind, string> = { pitch: "The pitch", build: "The build brief" };
const OUTCOMES: readonly [Outcome, string][] = [
  ["worked", "It worked"],
  ["failed", "It didn't"],
  ["unsure", "Too early to say"],
];

const thinkingMark = (label: string): HTMLElement =>
  h("div", { className: "writing", attrs: { role: "status" } }, mark("turning on", 8), h("p", {}, label));

const figures = (bet: Bet, control: Controller): HTMLElement => {
  const field = (key: keyof Bet, label: string): HTMLElement =>
    h(
      "div",
      { className: `figure ${key}` },
      h("label", { htmlFor: `bet-${key}` }, label),
      writable(`bet-${key}`, label, bet[key], (value) => control.editBet({ [key]: value })),
    );
  return h(
    "div",
    { className: "figures" },
    field("today", "Today"),
    field("target", "Target"),
    field("measure", "What you count"),
    field("days", "Days to prove it"),
    field("stop", "Stop if"),
    h(
      "p",
      { className: "unchecked" },
      "Claude estimated these figures. Check today's one, then change any that are wrong.",
    ),
  );
};

const betCard = (state: State, idea: Idea, control: Controller): HTMLElement =>
  h(
    "section",
    { className: "bet", attrs: { "aria-label": "The bet" } },
    h("p", { className: "step" }, "The bet"),
    idea.bet
      ? writable("bet-change", "What changes, and for whom", idea.bet.change, (change) =>
          control.editBet({ change }),
        )
      : null,
    idea.bet
      ? figures(idea.bet, control)
      : state.busy === "pack"
        ? thinkingMark("Turning the idea into something you can win or lose")
        : button("write-bet", "Write the bet", () => void control.write(["bet"]), "main"),
  );

/** Redrawn alone as Claude writes, so the rest of the page holds still. */
export const docBody = (state: State, board: Board, control: Controller): HTMLElement => {
  const saved = ideaFor(board, board.chosenId)[state.doc];
  const text = state.live[state.doc] ?? saved;
  const content = text
    ? markdown(text)
    : state.busy === "pack"
      ? [thinkingMark(`Writing ${DOCS[state.doc].toLowerCase()}`)]
      : [
          button(
            "write-doc",
            `Write ${DOCS[state.doc].toLowerCase()}`,
            () => void control.write([state.doc]),
            "main",
          ),
        ];
  return h("div", { id: "doc-body" }, ...content);
};

const documents = (state: State, board: Board, control: Controller): HTMLElement => {
  const tabs = (Object.keys(DOCS) as DocKind[]).map((kind) => {
    const tab = button(`doc-${kind}`, DOCS[kind], () => control.showDoc(kind));
    tab.setAttribute("aria-pressed", String(kind === state.doc));
    return tab;
  });
  const written = Boolean(ideaFor(board, board.chosenId)[state.doc]) && state.busy !== "pack";
  const again =
    written && button("rewrite", "Write it again", () => void control.write([state.doc]), "quiet");
  return h(
    "section",
    { className: "doc" },
    h("div", { className: "tabs" }, ...tabs, again),
    docBody(state, board, control),
  );
};

const handOver = (state: State, control: Controller): HTMLElement =>
  h(
    "section",
    { className: "hand-over" },
    h("h2", {}, "Take it and build"),
    h("p", {}, "The bet, the pitch, the build brief and how you got here, in one file."),
    button("copy", "Copy for Claude Code", () => void control.exportBrief("copy"), "main"),
    button("download", "Download the file", () => void control.exportBrief("download")),
    state.busy === "pack" && button("stop-pack", "Stop writing", control.stop, "quiet"),
  );

const outcome = (idea: Idea, control: Controller): HTMLElement => {
  const picks = OUTCOMES.map(([value, label]) => {
    const pick = button(
      `outcome-${value}`,
      label,
      () => control.setOutcome(idea.outcome === value ? "" : value),
      "chip",
    );
    pick.setAttribute("aria-pressed", String(idea.outcome === value));
    return pick;
  });
  const learned = writable(
    "learned",
    "What you learned",
    idea.learned,
    control.setLearned,
    "What surprised you? One sentence.",
  );
  const again = button("again", "Work outwards from what you learned", () => {
    control.start(learned.value);
    if (!learned.value.trim()) learned.focus();
  });
  return h(
    "section",
    { className: "outcome" },
    h("h2", {}, "What happened?"),
    h("p", {}, "Come back when the days are up."),
    h("div", { className: "picks" }, ...picks),
    idea.outcome && learned,
    idea.outcome && again,
  );
};

export const makePage = (state: State, board: Board, control: Controller): Child[] => {
  const idea = ideaFor(board, board.chosenId);
  return [
    h("p", { className: "from" }, `To solve: ${problemOf(board)}`),
    h("h1", {}, findThought(board, board.chosenId)?.text ?? ""),
    betCard(state, idea, control),
    h(
      "div",
      { className: "pack" },
      documents(state, board, control),
      h("aside", {}, handOver(state, control), outcome(idea, control)),
    ),
  ];
};
