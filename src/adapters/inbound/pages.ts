import { type Board, problemOf } from "../../domain/board.js";
import { writeBrief } from "../../domain/brief.js";
import type { Controller } from "./controller.js";
import { button, h, plural } from "./dom.js";
import type { State } from "./state.js";

const EXAMPLES = [
  "People repeat their story to every team",
  "Small suppliers are paid months late",
  "Nobody trusts answers they can't check",
];

export const startPage = (state: State, control: Controller): Node[] => {
  const input = h("textarea", {
    id: "problem",
    rows: 3,
    maxLength: 240,
    placeholder: "Say it in one plain sentence",
  });
  const form = h(
    "form",
    { id: "start-form" },
    h("label", { htmlFor: "problem" }, "What do you want to solve?"),
    input,
    h("button", { type: "submit", id: "go" }, "Work outwards"),
  );
  const begin = (e: Event): void => {
    e.preventDefault();
    control.start(input.value);
  };
  form.onsubmit = begin;
  input.onkeydown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) begin(e);
  };
  return [
    h(
      "div",
      { className: "discs", attrs: { "aria-hidden": "true" } },
      ...[4, 3, 2, 1].map((n) => h("i", { className: `disc-${n}` })),
    ),
    form,
    startHints(state, control),
  ];
};

const fillProblem = (text: string): void => {
  const input = document.getElementById("problem") as HTMLTextAreaElement;
  input.value = text;
  input.focus();
};

/** Repainted alone once saved problems arrive, so nothing already typed is lost. */
export const startHints = ({ boards }: State, control: Controller): HTMLElement => {
  const saved = boards.length > 0;
  return h(
    "div",
    { className: "examples", id: "hints" },
    h(
      "p",
      {},
      saved ? `You have ${plural(boards.length, "problem")} on the go.` : "Or start from one of these",
    ),
    ...(saved
      ? [button("resume", "Carry on with one", () => control.show("problems"))]
      : EXAMPLES.map((text, i) => button(`example-${i}`, text, () => fillProblem(text)))),
  );
};

const problemRow = (board: Board, control: Controller): HTMLElement =>
  h(
    "li",
    {},
    button(`open-${board.id}`, problemOf(board), () => control.open(board.id), "problem"),
    h("span", {}, plural(board.thoughts.length - 1, "thought")),
    button(`delete-${board.id}`, "Delete", () => void control.removeBoard(board.id), "quiet"),
  );

export const problemsPage = (state: State, control: Controller): Node[] => [
  h("h1", {}, "Your problems"),
  state.boards.length
    ? h("ul", {}, ...state.boards.map((b) => problemRow(b, control)))
    : h("p", {}, state.loading ? "Loading…" : "Nothing here yet."),
  button("new-problem", "Solve something new", control.fresh, "main"),
];

export const briefPage = (state: State, board: Board, control: Controller): Node[] => {
  const writing = state.busy === "notes";
  const ask =
    board.notes?.thoughtId === state.focusId ? "Rewrite the build notes" : "Have Claude add build notes";
  return [
    button("close-brief", "Back to the circles", () => control.show("board"), "quiet"),
    h("h1", {}, "Your brief"),
    h(
      "p",
      {},
      "This is the path you chose, from the problem to the test. Paste it into Claude Code and start building.",
    ),
    h(
      "div",
      { className: "actions" },
      button("copy", "Copy", () => void control.exportBrief("copy"), "main"),
      button("download", "Download", () => void control.exportBrief("download")),
      writing
        ? button("notes", "Writing… stop", control.stop, "busy")
        : button("notes", ask, () => void control.writeNotes()),
    ),
    h("article", {}, ...paragraphs(writeBrief(board, state.focusId))),
  ];
};

const paragraphs = (markdown: string): HTMLElement[] =>
  markdown.split("\n").flatMap((line) => {
    const plain = line.replace(/\*\*/g, "").trim();
    if (!plain) return [];
    if (plain.startsWith("## ")) return [h("h3", {}, plain.slice(3))];
    if (plain.startsWith("# ")) return [h("h2", {}, plain.slice(2))];
    return [h("p", { className: /^([-*]|\d+\.) /.test(plain) ? "item" : "" }, plain.replace(/^[-*] /, "• "))];
  });
