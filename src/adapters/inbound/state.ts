import type { Board } from "../../domain/board.js";

export type State = {
  boards: readonly Board[];
  boardId: string;
  focusId: string;
  view: "board" | "problems" | "brief";
  busy: "" | "grow" | "notes";
  notice: string;
  undo: Board | null;
  loading: boolean;
};

export const START: State = {
  boards: [],
  boardId: "",
  focusId: "",
  view: "board",
  busy: "",
  notice: "",
  undo: null,
  loading: true,
};

export const openBoard = (state: State): Board | undefined =>
  state.boards.find((b) => b.id === state.boardId);

/** What survives when a new version of the page loads. */
export const toKeep = ({ boardId, focusId, view }: State): Partial<State> => ({ boardId, focusId, view });
