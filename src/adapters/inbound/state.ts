import type { Board } from "../../domain/board.js";
import type { DocKind } from "../../domain/ideas.js";

export type View = "board" | "decide" | "make";
export type Busy = "" | "grow" | "judge" | "rivals" | "pack";
export type State = {
  boards: readonly Board[];
  boardId: string;
  focusId: string;
  view: View;
  doc: DocKind;
  busy: Busy;
  /** The idea Claude is working on, when it is only one. */
  busyWith: string;
  /** What Claude has written so far of documents that aren't finished. */
  live: Partial<Record<DocKind, string>>;
  notice: string;
  undo: Board | null;
  loading: boolean;
};

export const START: State = {
  boards: [],
  boardId: "",
  focusId: "",
  view: "board",
  doc: "pitch",
  busy: "",
  busyWith: "",
  live: {},
  notice: "",
  undo: null,
  loading: true,
};

export const openBoard = (state: State): Board | undefined =>
  state.boards.find((b) => b.id === state.boardId);

/** What survives when a new version of the page loads. */
export const toKeep = ({ boardId, focusId, view, doc }: State): Partial<State> => ({
  boardId,
  focusId,
  view,
  doc,
});
