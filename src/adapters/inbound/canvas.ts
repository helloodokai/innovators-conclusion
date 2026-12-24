import { type Board, childrenOf, findThought, pathTo } from "../../domain/board.js";
import { type Camera, fit } from "../../domain/camera.js";
import { columnLayout, type Layout, radialLayout, type Spot } from "../../domain/layout.js";
import { h } from "./dom.js";
import { drawLines, drawRings } from "./rings.js";
import type { State } from "./state.js";
import { watchHands } from "./watchHands.js";

const NARROW = 640;
const TOP = 70;
const WIDE_MIN_ZOOM = 0.66;
const NARROW_MIN_ZOOM = 0.74;

type Look = { board: Board; focusId: string; layout: Layout; narrow: boolean };

const place = (element: HTMLElement, spot: Spot, scale = 1): void => {
  element.style.width = `${spot.r * 2}px`;
  element.style.height = `${spot.r * 2}px`;
  element.style.transform = `translate(${spot.x - spot.r}px, ${spot.y - spot.r}px) scale(${scale})`;
};

const inView = ({ board, focusId, layout }: Look): Spot[] => {
  const parent = findThought(board, focusId)?.parentId;
  const ids = [focusId, parent, ...childrenOf(board, focusId).map((c) => c.id)];
  return ids.map((id) => (id ? layout.spots.get(id) : undefined)).filter((s): s is Spot => Boolean(s));
};

export const createCanvas = (
  host: HTMLElement,
  bar: HTMLElement,
  onPick: (id: string) => void,
): { render: (state: State, board: Board | undefined) => void; showAll: () => void } => {
  const world = h("div", { id: "world" });
  const thoughts = h("div", { id: "thoughts" });
  const [rings, lines] = [drawRings(world), drawLines(world)];
  world.append(thoughts);
  host.append(world);
  const nodes = new Map<string, HTMLButtonElement>();
  let look: Look | null = null;
  let camera: Camera = { x: 0, y: 0, zoom: 1 };

  const aim = (next: Camera, glide: boolean): void => {
    camera = next;
    world.classList.toggle("glide", glide);
    world.style.transform = `translate(${next.x}px, ${next.y}px) scale(${next.zoom})`;
  };
  const frame = () => ({
    width: host.clientWidth,
    height: host.clientHeight,
    top: TOP,
    bottom: bar.offsetHeight ? bar.offsetHeight + 28 : 24,
  });
  const lookAt = (spots: Spot[], minZoom: number, glide = true): void => {
    if (spots.length) aim(fit(spots, frame(), minZoom), glide);
  };
  const lookAtFocus = (glide = true): void => {
    if (look) lookAt(inView(look), look.narrow ? NARROW_MIN_ZOOM : WIDE_MIN_ZOOM, glide);
  };

  const nodeFor = (id: string, from: Spot | undefined): HTMLButtonElement => {
    const known = nodes.get(id);
    if (known) return known;
    const node = h("button", { type: "button", id: `t-${id}`, onclick: () => onPick(id) }, h("span"));
    place(node, from ?? { x: 0, y: 0, r: 90 }, 0.2);
    node.classList.add("new");
    thoughts.append(node);
    nodes.set(id, node);
    node.getBoundingClientRect();
    return node;
  };

  const paintNodes = ({ board, focusId, layout }: Look): void => {
    const path = new Set(pathTo(board, focusId).map((t) => t.id));
    board.thoughts.forEach(({ id, parentId, text }) => {
      const spot = layout.spots.get(id);
      const known = nodes.has(id);
      const node = nodeFor(id, layout.spots.get(parentId ?? id));
      node.hidden = !spot;
      if (!spot) return;
      if (node.textContent !== text) node.replaceChildren(h("span", {}, text));
      const long = text.length > (parentId ? 48 : 90);
      node.className = [!parentId && "root", path.has(id) && "path", long && "long"]
        .filter(Boolean)
        .join(" ");
      node.setAttribute("aria-current", String(id === focusId));
      if (!known)
        node.style.transitionDelay = `${childrenOf(board, parentId ?? "").findIndex((c) => c.id === id) * 70}ms`;
      else node.style.transitionDelay = "";
      place(node, spot);
    });
    [...nodes].forEach(([id, node]) => {
      if (findThought(board, id)) return;
      node.remove();
      nodes.delete(id);
    });
  };

  const render = (state: State, board: Board | undefined): void => {
    host.hidden = !board;
    if (!board) {
      look = null;
      return;
    }
    const narrow = host.clientWidth < NARROW;
    const layout = narrow ? columnLayout(board, state.focusId) : radialLayout(board);
    const first = look?.board.id !== board.id;
    look = { board, focusId: state.focusId, layout, narrow };
    if (first) lookAtFocus(false);
    paintNodes(look);
    rings(layout, state.busy === "grow" ? layout.spots.get(state.focusId) : undefined);
    lines(board, layout, state.focusId);
    lookAtFocus(!first);
  };

  watchHands(
    host,
    () => camera,
    (next) => aim(next, false),
  );
  return {
    render,
    showAll: () => look && lookAt([...look.layout.spots.values()], 0.2),
  };
};
