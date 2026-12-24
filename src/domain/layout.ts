import { type Board, childrenOf, findThought, type Thought } from "./board.js";

export type Spot = { x: number; y: number; r: number };
export type Layout = { spots: ReadonlyMap<string, Spot>; rings: readonly number[] };

export const ROOT_R = 132;
export const NODE_R = 90;
const FIRST_RING = 268;
const RING_GAP = 232;
const COLUMN_FOCUS_R = 106;
const BREATHING = 10;
const FULL_TURN = Math.PI * 2;

const ringRadius = (depth: number): number => FIRST_RING + RING_GAP * (depth - 1);
const ownAngle = (depth: number): number => 2 * Math.asin((NODE_R + BREATHING) / ringRadius(depth));

const innerAngle = (board: Board, id: string, depth: number): number =>
  childrenOf(board, id).reduce((sum, c) => sum + needed(board, c.id, depth + 1), 0);

const needed = (board: Board, id: string, depth: number): number => {
  const inner = innerAngle(board, id, depth);
  return depth === 0 ? inner : Math.max(ownAngle(depth), inner);
};

type Placed = readonly [string, Spot];
type Turn = { depth: number; from: number; slack: number; scale: number };

const placeRing = (board: Board, parentId: string, { depth, from, slack, scale }: Turn): Placed[] =>
  childrenOf(board, parentId).reduce<{ at: number; placed: Placed[] }>(
    ({ at, placed }, child) => {
      const width = needed(board, child.id, depth) / scale;
      const angle = at + (width + slack) / 2;
      const radius = ringRadius(depth) * scale;
      const spot = { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius, r: NODE_R };
      const inner = innerAngle(board, child.id, depth) / scale;
      const outward = placeRing(board, child.id, {
        depth: depth + 1,
        from: angle - inner / 2,
        slack: 0,
        scale,
      });
      return { at: at + width + slack, placed: [...placed, [child.id, spot], ...outward] };
    },
    { at: from, placed: [] },
  ).placed;

/** The problem in the middle and every step on its own ring. Branches never overlap. */
export const radialLayout = (board: Board): Layout => {
  const total = needed(board, board.id, 0);
  const scale = Math.max(1, total / FULL_TURN);
  const count = childrenOf(board, board.id).length;
  const slack = count ? Math.max(0, FULL_TURN - total) / count : 0;
  const placed = placeRing(board, board.id, { depth: 1, from: -Math.PI / 2 - slack / 2, slack, scale });
  return {
    spots: new Map<string, Spot>([[board.id, { x: 0, y: 0, r: ROOT_R }], ...placed]),
    rings: [1, 2, 3, 4].map((depth) => ringRadius(depth) * scale),
  };
};

const inRows = (child: Thought, index: number, count: number): Placed => {
  const across = count > 4 ? 3 : 2;
  const row = Math.floor(index / across);
  const inThisRow = Math.min(across, count - row * across);
  const x = ((index % across) - (inThisRow - 1) / 2) * (NODE_R * 2 + 6);
  return [child.id, { x, y: COLUMN_FOCUS_R + NODE_R + 16 + row * (NODE_R * 2 + 6), r: NODE_R }];
};

/** For phones: the chosen thought with what grew from it in rows underneath. */
export const columnLayout = (board: Board, focusId: string): Layout => {
  const focus = findThought(board, focusId);
  if (!focus) return { spots: new Map(), rings: [] };
  const children = childrenOf(board, focusId);
  const below = children.map((c, i) => inRows(c, i, children.length));
  return {
    spots: new Map<string, Spot>([[focusId, { x: 0, y: 0, r: COLUMN_FOCUS_R }], ...below]),
    rings: [1, 2, 3, 4].map((n) => ROOT_R + n * 150),
  };
};
