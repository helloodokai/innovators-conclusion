import { type Board, childrenOf, depthOf, findThought } from "../../domain/board.js";
import { type Camera, fit } from "../../domain/camera.js";
import { columnLayout, type Layout, radialLayout, type Spot } from "../../domain/layout.js";
import { h } from "./dom.js";
import { drawNodes } from "./nodes.js";
import { drawHalo, drawLines, drawRings } from "./rings.js";
import type { State } from "./state.js";
import { watchHands } from "./watchHands.js";

const NARROW = 640;
const TOP = 72;
const EDGE = 20;
const WIDE_MIN_ZOOM = 0.62;
const NARROW_MIN_ZOOM = 0.66;

type Look = { board: Board; focusId: string; layout: Layout; narrow: boolean };

const inView = ({ board, focusId, layout }: Look): Spot[] => {
  const parent = findThought(board, focusId)?.parentId;
  const ids = [focusId, parent, ...childrenOf(board, focusId).map((c) => c.id)];
  return ids.map((id) => (id ? layout.spots.get(id) : undefined)).filter((s): s is Spot => Boolean(s));
};

const deepest = (board: Board): number => Math.max(...board.thoughts.map((t) => depthOf(board, t.id)));

const lookAt = (host: HTMLElement, state: State, board: Board): Look => {
  const narrow = host.clientWidth < NARROW;
  const layout = narrow ? columnLayout(board, state.focusId) : radialLayout(board);
  return { board, focusId: state.focusId, layout, narrow };
};

/** The part of the stage the panel leaves free: beside it when wide, above it when not. */
const freeFrame = (host: HTMLElement, panel: HTMLElement) => {
  const beside = panel.offsetWidth < host.clientWidth / 2;
  return {
    width: host.clientWidth - (beside ? panel.offsetWidth : 0),
    height: host.clientHeight,
    top: TOP,
    bottom: EDGE + (beside ? 0 : panel.offsetHeight),
  };
};

const createCamera = (host: HTMLElement, world: HTMLElement, panel: HTMLElement) => {
  let camera: Camera = { x: 0, y: 0, zoom: 1 };
  const aim = (next: Camera, glide: boolean): void => {
    camera = next;
    world.classList.toggle("glide", glide);
    world.style.transform = `translate(${next.x}px, ${next.y}px) scale(${next.zoom})`;
  };
  watchHands(
    host,
    () => camera,
    (next) => aim(next, false),
  );
  return (spots: Spot[], minZoom: number, glide: boolean): void => {
    if (spots.length) aim(fit(spots, freeFrame(host, panel), minZoom), glide);
  };
};

export const createCanvas = (host: HTMLElement, panel: HTMLElement, onPick: (id: string) => void) => {
  const world = h("div", { id: "world" });
  const thoughts = h("div", { id: "thoughts" });
  const [rings, lines] = [drawRings(world), drawLines(world)];
  world.append(thoughts);
  const [halo, nodes] = [drawHalo(world), drawNodes(thoughts, onPick)];
  host.append(world);
  const point = createCamera(host, world, panel);
  let look: Look | null = null;

  const render = (state: State, board: Board | undefined): void => {
    host.hidden = !board;
    if (!board) {
      look = null;
      return;
    }
    const before = look;
    const now = lookAt(host, state, board);
    look = now;
    const first = before?.board.id !== board.id;
    const aim = () => point(inView(now), now.narrow ? NARROW_MIN_ZOOM : WIDE_MIN_ZOOM, !first);
    if (first) aim();
    nodes(board, now.layout, state.focusId);
    rings(now.layout, now.narrow ? 0 : deepest(board));
    lines(board, now.layout, state.focusId);
    halo(now.layout.spots.get(state.focusId), state.busy === "grow");
    if (!first) aim();
  };
  return { render, showAll: () => look && point([...look.layout.spots.values()], 0.2, true) };
};
