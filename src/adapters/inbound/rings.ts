import { type Board, pathTo } from "../../domain/board.js";
import type { Layout, Spot } from "../../domain/layout.js";
import { STEPS } from "../../domain/steps.js";

const SVG = "http://www.w3.org/2000/svg";
const LABEL_INSET = 25;

const svg = (tag: string, attributes: Record<string, string | number>, ...children: Node[]): SVGElement => {
  const element = document.createElementNS(SVG, tag);
  Object.entries(attributes).forEach(([name, value]) => {
    element.setAttribute(name, String(value));
  });
  element.append(...children);
  return element;
};

const arc = (r: number): string => `M ${-r} 0 A ${r} ${r} 0 0 1 ${r} 0`;

const ringLabel = (name: string, index: number, radius: number): SVGElement[] => {
  const id = `arc-${index}`;
  const words = svg("textPath", { href: `#${id}`, startOffset: "50%" }, document.createTextNode(name));
  return [
    svg("path", { id, d: arc(radius - LABEL_INSET), fill: "none" }),
    svg("text", { "text-anchor": "middle" }, words),
  ];
};

export const drawRings = (world: HTMLElement) => {
  const discs = [4, 3, 2, 1].map((n) => svg("circle", { class: `ring ring-${n}`, r: 0 }));
  const labels = svg("g", { class: "ring-labels" });
  const ripple = svg("g", { class: "ripple" }, ...[0, 1, 2].map(() => svg("circle", { r: 90 })));
  world.append(svg("svg", { class: "rings", "aria-hidden": "true" }, ...discs, labels, ripple));
  return ({ rings, spots }: Layout, thinkingAt: Spot | undefined): void => {
    discs.forEach((disc, i) => {
      (disc as SVGCircleElement).style.setProperty("r", `${rings[3 - i] ?? 0}px`);
    });
    const named = spots.size > 0 && rings[0] !== undefined;
    labels.replaceChildren(
      ...(named ? rings.flatMap((r, i) => ringLabel(STEPS[i + 1]?.name ?? "", i + 1, r)) : []),
    );
    ripple.classList.toggle("on", Boolean(thinkingAt));
    if (thinkingAt) ripple.setAttribute("transform", `translate(${thinkingAt.x} ${thinkingAt.y})`);
  };
};

const lineBetween = (from: Spot, to: Spot, chosen: boolean): SVGElement =>
  svg("line", { x1: from.x, y1: from.y, x2: to.x, y2: to.y, class: chosen ? "chosen" : "" });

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
