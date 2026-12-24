import { LAST_STEP } from "./steps.js";

export type Draft = { text: string; detail: string };
export type Thought = Draft & { id: string; parentId: string | null };
/** Build notes are about one path, named by the thought it ends at. */
export type Notes = { thoughtId: string; text: string };
export type Board = { id: string; updatedAt: number; thoughts: readonly Thought[]; notes: Notes | null };

export const createBoard = (id: string, updatedAt: number, problem: string): Board => ({
  id,
  updatedAt,
  thoughts: [{ id, parentId: null, text: problem.trim(), detail: "" }],
  notes: null,
});

export const findThought = (board: Board, id: string): Thought | undefined =>
  board.thoughts.find((t) => t.id === id);

export const childrenOf = (board: Board, id: string): Thought[] =>
  board.thoughts.filter((t) => t.parentId === id);

/** From the problem out to the given thought. */
export const pathTo = (board: Board, id: string): Thought[] => {
  const thought = findThought(board, id);
  if (!thought) return [];
  return thought.parentId ? [...pathTo(board, thought.parentId), thought] : [thought];
};

export const depthOf = (board: Board, id: string): number => pathTo(board, id).length - 1;
export const canGrow = (board: Board, id: string): boolean => depthOf(board, id) < LAST_STEP;

export const grow = (board: Board, parentId: string, drafts: readonly Draft[], newId: () => string): Board =>
  findThought(board, parentId)
    ? { ...board, thoughts: [...board.thoughts, ...drafts.map((d) => ({ ...d, id: newId(), parentId }))] }
    : board;

export const revise = (board: Board, id: string, change: Partial<Draft>): Board => ({
  ...board,
  thoughts: board.thoughts.map((t) => (t.id === id ? { ...t, ...change } : t)),
});

const branch = (board: Board, id: string): string[] => [
  id,
  ...childrenOf(board, id).flatMap((child) => branch(board, child.id)),
];

export const prune = (board: Board, id: string): Board => {
  const gone = new Set(branch(board, id));
  return { ...board, thoughts: board.thoughts.filter((t) => !gone.has(t.id)) };
};

export const problemOf = (board: Board): string => board.thoughts[0]?.text ?? "";
