import { type Board, findThought, pathTo } from "../../domain/board.js";
import {
  type Idea,
  leader,
  type Rival,
  rescore,
  shortlist,
  TESTS,
  TOP_SCORE,
  type Verdict,
  weakest,
} from "../../domain/ideas.js";
import { STEPS } from "../../domain/steps.js";
import type { Controller } from "./controller.js";
import { button, type Child, h } from "./dom.js";
import { mark, scoreRing } from "./mark.js";
import type { State } from "./state.js";

const verdictLine = (verdict: Verdict): string => `Weakest on: ${weakest(verdict)?.name.toLowerCase() ?? ""}`;

const sliders = (
  idea: Idea,
  verdict: Verdict,
  control: Controller,
  redraw: (scores: readonly number[]) => void,
) => {
  let { scores } = verdict;
  return TESTS.map((test, i) => {
    const id = `score-${idea.thoughtId}-${i}`;
    const input = h("input", {
      id,
      type: "range",
      min: "1",
      max: String(TOP_SCORE),
      value: String(scores[i]),
    });
    const shown = h("output", {}, String(scores[i]));
    input.oninput = () => {
      scores = rescore({ ...verdict, scores }, i, Number(input.value)).scores;
      shown.value = input.value;
      control.setScore(idea.thoughtId, i, Number(input.value));
      redraw(scores);
    };
    return h("li", { title: test.question }, h("label", { htmlFor: id }, test.name), input, shown);
  });
};

const judged = (idea: Idea, verdict: Verdict, control: Controller): HTMLElement => {
  const picture = h("div", { className: "picture" }, scoreRing(verdict.scores));
  const weak = h("p", { className: "weak" }, verdictLine(verdict));
  const redraw = (scores: readonly number[]): void => {
    picture.replaceChildren(scoreRing(scores));
    weak.textContent = verdictLine({ ...verdict, scores });
  };
  const rows = h("ul", { className: "scores" }, ...sliders(idea, verdict, control, redraw));
  const against = h("p", { className: "against" }, h("strong", {}, "The case against. "), verdict.against);
  return h("div", { className: "judged" }, picture, weak, rows, verdict.against && against);
};

const waiting = (state: State, control: Controller): HTMLElement =>
  h(
    "div",
    { className: "judged waiting" },
    h("div", { className: "picture" }, mark(state.busy === "judge" ? "turning on" : "", 6)),
    state.busy === "judge"
      ? h("p", { className: "weak" }, "Claude is looking for the holes")
      : button(`judge-${state.focusId}`, "Score it", () => void control.judge()),
  );

const rivalRow = ({ name, url, does, misses }: Rival): HTMLElement =>
  h(
    "li",
    {},
    url ? h("a", { href: url, target: "_blank", rel: "noopener noreferrer" }, name) : h("strong", {}, name),
    h("span", {}, does),
    misses && h("span", { className: "misses" }, `Leaves undone: ${misses}`),
  );

const rivals = (state: State, { thoughtId, rivals: found }: Idea, control: Controller): HTMLElement => {
  const searching = state.busy === "rivals" && state.busyWith === thoughtId;
  const search = searching
    ? button(`rivals-${thoughtId}`, "Searching the web. Press to stop", control.stop, "busy")
    : button(
        `rivals-${thoughtId}`,
        found ? "Search again" : "Who already does this?",
        () => void control.findRivals(thoughtId),
      );
  const nobody = "Claude's search found nobody close. That can mean a gap, or that nobody wants it.";
  return h(
    "div",
    { className: "rivals" },
    found && (found.length ? h("ul", {}, ...found.map(rivalRow)) : h("p", {}, nobody)),
    search,
  );
};

const card = (state: State, board: Board, idea: Idea, ahead: boolean, control: Controller): HTMLElement => {
  const id = idea.thoughtId;
  const [text, reason] = [findThought(board, id), pathTo(board, id)[1]];
  return h(
    "article",
    { className: ahead ? "idea ahead" : "idea" },
    h("p", { className: "step" }, ahead ? "Ahead so far" : (STEPS[pathTo(board, id).length - 1]?.name ?? "")),
    h("h2", {}, text?.text ?? ""),
    h("p", { className: "because" }, text?.detail || `Because: ${reason?.text ?? ""}`),
    idea.verdict ? judged(idea, idea.verdict, control) : waiting(state, control),
    rivals(state, idea, control),
    h(
      "div",
      { className: "choose" },
      button(`choose-${id}`, "Build this one", () => control.choose(id), "main"),
      button(`drop-${id}`, "Drop it", () => control.toggleKept(id), "quiet"),
    ),
  );
};

const empty = (control: Controller): Child[] => [
  h("h1", {}, "Nothing shortlisted yet."),
  h(
    "p",
    { className: "lede" },
    "Go two rings out, open an idea you like and press Shortlist this. Two or three is plenty.",
  ),
  button("explore-more", "Back to the rings", control.explore, "main"),
];

export const decidePage = (state: State, board: Board, control: Controller): Child[] => {
  const ideas = shortlist(board);
  if (!ideas.length) return empty(control);
  const ahead = leader(ideas)?.thoughtId;
  return [
    h("h1", {}, ideas.length === 1 ? "Is it worth two weeks?" : "Which one is worth two weeks?"),
    h(
      "p",
      { className: "lede" },
      "The scores are Claude's opening guess. You know the customers, so move any that look wrong.",
    ),
    h(
      "div",
      { className: "ideas" },
      ...ideas.map((i) => card(state, board, i, i.thoughtId === ahead, control)),
    ),
  ];
};
