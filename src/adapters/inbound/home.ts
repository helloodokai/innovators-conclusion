import { type Board, findThought, problemOf } from "../../domain/board.js";
import { ideaFor, type Outcome, shortlist } from "../../domain/ideas.js";
import type { Controller } from "./controller.js";
import { button, h, plural } from "./dom.js";
import { mark } from "./mark.js";
import type { State } from "./state.js";

const EXAMPLES = [
  "Small suppliers are paid months late",
  "New starters take a month to be useful",
  "Nobody trusts answers they can't check",
];
const ENDINGS: Record<Exclude<Outcome, "">, string> = {
  worked: "It worked",
  failed: "It didn't work",
  unsure: "Too early to say",
};

export const homePage = (state: State, control: Controller): Node[] => {
  const input = h("textarea", {
    id: "problem",
    rows: 3,
    maxLength: 240,
    placeholder: "Say it in one plain sentence",
  });
  const form = h(
    "form",
    { id: "start-form" },
    mark("giant", 5),
    h("label", { htmlFor: "problem" }, "What do you want to solve?"),
    input,
    h("button", { type: "submit", id: "go", className: "main" }, "Work outwards"),
  );
  const begin = (e: Event): void => {
    e.preventDefault();
    control.start(input.value);
  };
  form.onsubmit = begin;
  input.onkeydown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) begin(e);
  };
  return [h("div", { className: "opening" }, form), below(state, control)];
};

const fillProblem = (text: string): void => {
  const input = document.getElementById("problem") as HTMLTextAreaElement;
  input.value = text;
  input.focus();
};

const examples = (): HTMLElement =>
  h(
    "div",
    { className: "examples" },
    h("p", {}, "Or start from one of these"),
    ...EXAMPLES.map((text, i) => button(`example-${i}`, text, () => fillProblem(text), "chip")),
  );

const progress = (board: Board): string => {
  const chosen = findThought(board, board.chosenId);
  const { outcome } = ideaFor(board, board.chosenId);
  if (chosen) return `${outcome ? ENDINGS[outcome] : "Building"}: ${chosen.text}`;
  const kept = shortlist(board).length;
  const thoughts = plural(board.thoughts.length - 1, "thought");
  return kept ? `${thoughts}, ${kept} shortlisted` : thoughts;
};

const problemRow = (board: Board, control: Controller): HTMLElement =>
  h(
    "li",
    {},
    h(
      "button",
      { id: `open-${board.id}`, type: "button", className: "problem", onclick: () => control.open(board.id) },
      h("strong", {}, problemOf(board)),
      h("span", {}, progress(board)),
    ),
    button(`delete-${board.id}`, "Delete", () => void control.removeBoard(board.id), "quiet"),
  );

/** Repainted alone once saved problems arrive, so nothing already typed is lost. */
export const below = ({ boards }: State, control: Controller): HTMLElement =>
  boards.length
    ? h(
        "section",
        { id: "below", className: "saved" },
        h("h2", {}, "Your problems"),
        h("ul", {}, ...boards.map((b) => problemRow(b, control))),
      )
    : h("section", { id: "below" }, examples());
