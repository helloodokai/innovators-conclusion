import {
  type Board,
  canGrow,
  childrenOf,
  depthOf,
  findThought,
  pathTo,
  type Thought,
} from "../../domain/board.js";
import { ideaFor, shortlist } from "../../domain/ideas.js";
import { FIRST_IDEA_STEP, STEPS, type Step } from "../../domain/steps.js";
import type { Controller } from "./controller.js";
import { button, type Child, h, plural, writable } from "./dom.js";
import type { State } from "./state.js";

const crumbs = (board: Board, thought: Thought, control: Controller): Child => {
  const before = pathTo(board, thought.id).slice(0, -1);
  if (!before.length) return null;
  const steps = before.map((t) =>
    h(
      "li",
      {},
      button(`up-${t.id}`, t.text, () => control.focus(t.id)),
    ),
  );
  return h(
    "nav",
    { className: "crumbs", attrs: { "aria-label": "How you got here" } },
    h("ol", {}, ...steps),
  );
};

const words = (thought: Thought, depth: number, control: Controller): HTMLElement => {
  const hint = depth
    ? "Add the detail: who, when, how much"
    : "Add anything that matters: who it hurts, how often, what it costs";
  return h(
    "div",
    { className: "words" },
    writable("text", "This thought", thought.text, (text) => control.edit({ text })),
    writable("detail", "Detail", thought.detail, (detail) => control.edit({ detail }), hint),
  );
};

const choices = (board: Board, thought: Thought, depth: number, control: Controller): Child => {
  if (!thought.parentId) return null;
  const { kept } = ideaFor(board, thought.id);
  const keep = button("keep", kept ? "On your shortlist" : "Shortlist this", () =>
    control.toggleKept(thought.id),
  );
  keep.setAttribute("aria-pressed", String(kept));
  return h(
    "div",
    { className: "choices" },
    depth >= FIRST_IDEA_STEP && keep,
    button("remove", "Remove", control.removeFocus, "quiet"),
  );
};

const ownThought = (label: string, control: Controller): HTMLElement => {
  const input = h("input", { id: "own", type: "text", placeholder: label, autocomplete: "off" });
  input.setAttribute("aria-label", label);
  const form = h("form", { className: "own" }, input, h("button", { type: "submit", id: "add" }, "Add"));
  form.onsubmit = (e) => {
    e.preventDefault();
    control.addOwn(input.value);
  };
  return form;
};

const lenses = (step: Step, busy: boolean, control: Controller): HTMLElement =>
  h(
    "div",
    { className: "lenses" },
    h("p", {}, "Or push it one way"),
    ...step.lenses.map((lens, i) => {
      const chip = button(`lens-${i}`, lens.name, () => void control.grow(lens), "chip");
      chip.disabled = busy;
      return chip;
    }),
  );

const outwards = (state: State, board: Board, step: Step, control: Controller): HTMLElement => {
  const busy = state.busy === "grow";
  const grown = childrenOf(board, state.focusId).length > 0;
  return h(
    "div",
    { className: "outwards" },
    grown && h("p", { className: "next-hint" }, "Pick a circle to go further out, or ask for more."),
    busy
      ? button("grow", "Thinking. Press to stop", control.stop, "main busy")
      : button("grow", grown ? "Show me others" : step.ask, () => void control.grow(), grown ? "" : "main"),
    lenses(step, busy, control),
    ownThought(step.own, control),
  );
};

const onwards = (board: Board, control: Controller): Child => {
  const count = shortlist(board).length;
  if (!count) return null;
  const label = count === 1 ? "Test the idea you shortlisted" : `Compare your ${plural(count, "idea")}`;
  return h("div", { className: "onwards" }, button("compare", label, control.decide));
};

export const panel = (state: State, board: Board, control: Controller): Child[] => {
  const thought = findThought(board, state.focusId);
  if (!thought) return [];
  const depth = depthOf(board, thought.id);
  const step = STEPS[depth + 1];
  return [
    crumbs(board, thought, control),
    h("p", { className: "step" }, STEPS[depth]?.name ?? ""),
    words(thought, depth, control),
    choices(board, thought, depth, control),
    canGrow(board, thought.id) && step
      ? outwards(state, board, step, control)
      : h(
          "p",
          { className: "next-hint" },
          "This is as far out as it goes. Shortlist it if it's worth two weeks.",
        ),
    onwards(board, control),
  ];
};
