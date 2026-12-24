import { type Board, pathTo } from "../../domain/board.js";
import type { Layout, Spot } from "../../domain/layout.js";
import { ring } from "./mark.js";
import { svg } from "./svg.js";

const HALO_R = 100;

export const drawRings = (world: HTMLElement) => {
  const orbits = [1, 2, 3, 4].map((n) => svg("circle", { class: `orbit orbit-${n}`, r: 0 }));
  world.append(svg("svg", { class: "rings", "aria-hidden": "true" }, ...orbits));
  return ({ rings }: Layout, reached: number): void => {
    orbits.forEach((orbit, i) => {
      (orbit as SVGCircleElement).style.setProperty("r", `${rings[i] ?? 0}px`);
      orbit.classList.toggle("reached", i < reached);
    });
  };
};

/** The Odokai ring round whichever thought is in hand. It turns while Claude thinks. */
export const drawHalo = (world: HTMLElement) => {
  const turning = svg("g", { class: "turning" }, ...ring(HALO_R, 6));
  const halo = svg("g", { class: "halo" }, turning);
  world.append(svg("svg", { class: "halo-layer", "aria-hidden": "true" }, halo));
  return (spot: Spot | undefined, thinking: boolean): void => {
    if (!spot) return;
    halo.style.transform = `translate(${spot.x}px, ${spot.y}px) scale(${spot.r / HALO_R})`;
    turning.classList.toggle("on", thinking);
  };
};

const lineBetween = (from: Spot, to: Spot, chosen: boolean): SVGElement => {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const edge = (spot: Spot, side: number) => ({
    x: spot.x + Math.cos(angle) * spot.r * side,
    y: spot.y + Math.sin(angle) * spot.r * side,
  });
  const [start, end] = [edge(from, 1), edge(to, -1)];
  return svg("line", { x1: start.x, y1: start.y, x2: end.x, y2: end.y, class: chosen ? "chosen" : "" });
};

export const drawLines = (world: HTMLElement) => {
  const layer = svg("svg", { class: "lines", "aria-hidden": "true" });
  world.append(layer);
  return (board: Board, { spots }: Layout, focusId: string): void => {
    const path = new Set(pathTo(board, focusId).map((t) => t.id));
    const drawn = board.thoughts.flatMap(({ id, parentId }) => {
      const [from, to] = [spots.get(parentId ?? ""), spots.get(id)];
      return from && to ? [lineBetween(from, to, path.has(id))] : [];
    });
    layer.replaceChildren(...drawn);
  };
};
