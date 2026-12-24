import { type Board, canGrow, childrenOf, depthOf, findThought, type Thought } from "../../domain/board.js";
import { LAST_STEP, STEPS } from "../../domain/steps.js";
import type { Controller } from "./controller.js";
import { button, h } from "./dom.js";
import type { State } from "./state.js";

const words = (thought: Thought, depth: number, control: Controller): HTMLElement => {
  const text = h("textarea", {
    id: "text",
    value: thought.text,
    rows: 1,
    attrs: { "aria-label": "This thought" },
  });
  text.oninput = () => control.edit({ text: text.value });
  const detail = h("textarea", {
    id: "detail",
    value: thought.detail,
    rows: 2,
    placeholder: depth
      ? "Add the detail: who, when, how much"
      : "Add anything that matters: who it hurts, how often, what it costs",
    attrs: { "aria-label": "Detail" },
  });
  detail.oninput = () => control.edit({ detail: detail.value });
  return h("div", { className: "words" }, text, detail);
};

const ownThought = (label: string, control: Controller): HTMLElement => {
  const input = h("input", {
    id: "own",
    placeholder: label,
    autocomplete: "off",
    attrs: { "aria-label": label },
  });
  const form = h("form", { className: "own" }, input, h("button", { type: "submit", id: "add" }, "Add"));
  form.onsubmit = (e) => {
    e.preventDefault();
    control.addOwn(input.value);
  };
  return form;
};

const growButton = (state: State, board: Board, depth: number, control: Controller): HTMLElement => {
  if (state.busy === "grow") return button("grow", "Thinking… stop", control.stop, "main busy");
  const grown = childrenOf(board, state.focusId).length > 0;
  const ask = STEPS[depth + 1]?.ask ?? "";
  return button("grow", grown ? "Show me others" : ask, control.grow, grown ? "" : "main");
};

const steer = (state: State, thought: Thought, depth: number, control: Controller): HTMLElement =>
  h(
    "div",
    { className: "steer" },
    h("p", {}, STEPS[depth]?.name ?? ""),
    thought.parentId && button("back", "Step back", control.back, "quiet"),
    thought.parentId && button("remove", "Remove", control.removeFocus, "quiet"),
    depth >= 2 &&
      depth < LAST_STEP &&
      button("brief", "Turn this path into a brief", () => control.show("brief"), "quiet strong"),
    state.busy === "grow" &&
      h("span", { className: "status", attrs: { role: "status" } }, "Claude is thinking"),
  );

export const bar = (state: State, board: Board, control: Controller): Node[] => {
  const thought = findThought(board, state.focusId);
  if (!thought) return [];
  const depth = depthOf(board, thought.id);
  const step = STEPS[depth + 1];
  const ending = button("finish", "Write the brief", () => control.show("brief"), "main");
  return [
    steer(state, thought, depth, control),
    words(thought, depth, control),
    canGrow(board, thought.id) && step
      ? h(
          "div",
          { className: "next" },
          growButton(state, board, depth, control),
          ownThought(step.own, control),
        )
      : h("div", { className: "next" }, ending),
  ];
};
