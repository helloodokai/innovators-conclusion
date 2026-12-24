import { bar } from "./bar.js";
import { createCanvas } from "./canvas.js";
import type { Controller } from "./controller.js";
import { button, h, swap } from "./dom.js";
import { briefPage, problemsPage, startHints, startPage } from "./pages.js";
import { openBoard, type State } from "./state.js";

const byId = (id: string): HTMLElement => {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing #${id}`);
  return found;
};

const sceneOf = (state: State): "start" | "board" | "problems" | "brief" => {
  if (state.view === "problems") return "problems";
  if (!openBoard(state)) return "start";
  return state.view;
};

export const createApp = (control: () => Controller) => {
  const [page, dock, notice] = [byId("page"), byId("bar"), byId("notice")];
  const canvas = createCanvas(byId("canvas"), dock, (id) => control().focus(id));
  byId("home").onclick = () => control().fresh();
  byId("problems").onclick = () => control().show("problems");
  byId("all").onclick = canvas.showAll;
  let painted = "";
  let latest: State | null = null;

  const paintNotice = ({ notice: text, undo }: State): void => {
    notice.hidden = !text;
    notice.replaceChildren(h("span", {}, text), ...(undo ? [button("undo", "Undo", control().undo)] : []));
  };

  const paintPage = (state: State, scene: ReturnType<typeof sceneOf>): void => {
    const board = openBoard(state);
    if (scene === "problems") swap(page, ...problemsPage(state, control()));
    else if (scene === "brief" && board) swap(page, ...briefPage(state, board, control()));
    else if (scene === "board") page.replaceChildren();
    else if (painted === "start") byId("hints").replaceWith(startHints(state, control()));
    else swap(page, ...startPage(state, control()));
  };

  const paintBar = (state: State, scene: string): void => {
    const board = openBoard(state);
    const half = (document.getElementById("own") as HTMLInputElement | null)?.value ?? "";
    const place = dock.dataset.place;
    dock.dataset.place = state.focusId;
    swap(dock, ...(board && scene === "board" ? bar(state, board, control()) : []));
    const own = document.getElementById("own") as HTMLInputElement | null;
    if (own && place === state.focusId && state.busy) own.value = half;
  };

  const render = (state: State, change: "all" | "quiet"): void => {
    const scene = sceneOf(state);
    latest = state;
    if (change === "all") {
      document.body.dataset.scene = scene;
      paintPage(state, scene);
      paintBar(state, scene);
      if (scene !== painted) scrollTo(0, 0);
      painted = scene;
    }
    canvas.render(state, scene === "board" ? openBoard(state) : undefined);
    paintNotice(state);
  };

  window.addEventListener("resize", () => latest && render(latest, "quiet"));
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.body.dataset.scene === "board") control().back();
  });
  return render;
};
