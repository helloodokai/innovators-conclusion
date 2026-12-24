import type { Board } from "../../domain/board.js";
import { shortlist } from "../../domain/ideas.js";
import type { Controller } from "./controller.js";
import { button } from "./dom.js";
import type { State } from "./state.js";

/** Explore, Compare, Build: where you are, and what is ready. */
export const stages = (state: State, board: Board, control: Controller): HTMLElement[] => {
  const kept = shortlist(board).length;
  const tab = (id: string, label: string, view: State["view"], go: () => void): HTMLButtonElement => {
    const made = button(id, label, go);
    if (state.view === view) made.setAttribute("aria-current", "step");
    return made;
  };
  const build = tab("stage-make", "Build", "make", control.make);
  build.disabled = !board.chosenId;
  build.title = board.chosenId ? "" : "Choose an idea under Compare first";
  return [
    tab("stage-explore", "Explore", "board", control.explore),
    tab("stage-decide", kept ? `Compare ${kept}` : "Compare", "decide", control.decide),
    build,
  ];
};
