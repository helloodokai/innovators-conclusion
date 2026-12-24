import { createCanvas } from "./canvas.js";
import type { Controller } from "./controller.js";
import { decidePage } from "./decide.js";
import { button, h, swap } from "./dom.js";
import { below, homePage } from "./home.js";
import { focusCurrent, watchKeys } from "./keys.js";
import { docBody, makePage } from "./make.js";
import { mark } from "./mark.js";
import { panel } from "./panel.js";
import type { Change } from "./session.js";
import { stages } from "./stages.js";
import { openBoard, type State, type View } from "./state.js";

type Scene = "home" | View;

const byId = (id: string): HTMLElement => {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing #${id}`);
  return found;
};

const sceneOf = (state: State): Scene => (openBoard(state) ? state.view : "home");

const createPage = (control: () => Controller) => {
  const page = byId("page");
  let painted: Scene | "" = "";
  return (state: State, scene: Scene): void => {
    const board = openBoard(state);
    if (scene === "decide" && board) swap(page, ...decidePage(state, board, control()));
    else if (scene === "make" && board) swap(page, ...makePage(state, board, control()));
    else if (scene === "board") page.replaceChildren();
    else if (painted === "home") byId("below").replaceWith(below(state, control()));
    else swap(page, ...homePage(state, control()));
    if (scene !== painted) scrollTo(0, 0);
    painted = scene;
  };
};

const createPanel = (control: () => Controller) => {
  const host = byId("panel");
  const typed = (): HTMLInputElement | null => document.getElementById("own") as HTMLInputElement | null;
  let shown = "";
  return (state: State, scene: Scene): void => {
    const board = scene === "board" ? openBoard(state) : undefined;
    const half = shown === state.focusId && state.busy ? (typed()?.value ?? "") : "";
    swap(host, ...(board ? panel(state, board, control()) : []));
    if (shown !== state.focusId) host.scrollTo(0, 0);
    shown = state.focusId;
    const own = typed();
    if (own && half) own.value = half;
  };
};

const paintNotice = ({ notice, undo }: State, control: Controller): void => {
  const host = byId("notice");
  host.hidden = !notice;
  host.replaceChildren(h("span", {}, notice), ...(undo ? [button("undo", "Undo", control.undo)] : []));
};

export const createApp = (control: () => Controller) => {
  const [paintPage, paintPanel] = [createPage(control), createPanel(control)];
  const canvas = createCanvas(byId("canvas"), byId("panel"), (id) => control().focus(id));
  byId("home").prepend(mark("logo"));
  byId("home").onclick = () => control().home();
  byId("all").onclick = canvas.showAll;
  history.scrollRestoration = "manual";
  let latest: State | null = null;

  const render = (state: State, change: Change): void => {
    const [scene, board] = [sceneOf(state), openBoard(state)];
    const arrived = scene === "board" && document.body.dataset.scene !== "board";
    latest = state;
    if (change === "all") {
      document.body.dataset.scene = scene;
      swap(byId("stages"), ...(board ? stages(state, board, control()) : []));
      paintPage(state, scene);
      paintPanel(state, scene);
    } else if (scene === "make" && board && state.busy === "pack")
      byId("doc-body").replaceWith(docBody(state, board, control()));
    canvas.render(state, scene === "board" ? board : undefined);
    if (arrived) focusCurrent();
    paintNotice(state, control());
  };

  window.addEventListener("resize", () => latest && render(latest, "quiet"));
  watchKeys(() => document.body.dataset.scene === "board", control);
  return render;
};
