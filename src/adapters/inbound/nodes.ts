import { type Board, childrenOf, findThought, pathTo } from "../../domain/board.js";
import { ideaFor } from "../../domain/ideas.js";
import type { Layout, Spot } from "../../domain/layout.js";
import { h } from "./dom.js";

const STAGGER_MS = 70;
const LONG = 44;
const LONG_PROBLEM = 80;

const place = (element: HTMLElement, spot: Spot, scale = 1): void => {
  element.style.width = `${spot.r * 2}px`;
  element.style.height = `${spot.r * 2}px`;
  element.style.transform = `translate(${spot.x - spot.r}px, ${spot.y - spot.r}px) scale(${scale})`;
};

const classesOf = (board: Board, id: string, onPath: boolean): string => {
  const thought = findThought(board, id);
  const problem = !thought?.parentId;
  const long = (thought?.text.length ?? 0) > (problem ? LONG_PROBLEM : LONG);
  return [problem && "root", onPath && "path", long && "long", ideaFor(board, id).kept && "kept"]
    .filter(Boolean)
    .join(" ");
};

/** The circles themselves. Each new one grows out of its parent. */
export const drawNodes = (host: HTMLElement, onPick: (id: string) => void) => {
  const nodes = new Map<string, HTMLButtonElement>();

  const create = (board: Board, id: string, from: Spot | undefined): HTMLButtonElement => {
    const node = h("button", { type: "button", id: `t-${id}`, onclick: () => onPick(id) }, h("span"));
    const parentId = findThought(board, id)?.parentId ?? "";
    const turn = childrenOf(board, parentId).findIndex((c) => c.id === id);
    place(node, from ?? { x: 0, y: 0, r: 90 }, 0.2);
    node.style.transitionDelay = `${Math.max(0, turn) * STAGGER_MS}ms`;
    host.append(node);
    nodes.set(id, node);
    node.getBoundingClientRect();
    return node;
  };

  return (board: Board, layout: Layout, focusId: string): void => {
    const path = new Set(pathTo(board, focusId).map((t) => t.id));
    board.thoughts.forEach(({ id, parentId, text }) => {
      const spot = layout.spots.get(id);
      const known = nodes.get(id);
      const node = known ?? create(board, id, layout.spots.get(parentId ?? id));
      if (known) node.style.transitionDelay = "";
      node.hidden = !spot;
      if (!spot) return;
      if (node.textContent !== text) node.replaceChildren(h("span", {}, text));
      node.className = classesOf(board, id, path.has(id));
      node.setAttribute("aria-current", String(id === focusId));
      place(node, spot);
    });
    [...nodes].forEach(([id, node]) => {
      if (findThought(board, id)) return;
      node.remove();
      nodes.delete(id);
    });
  };
};
