import { type Board, findThought } from "../../domain/board.js";
import type { BoardStore } from "../../ports/ports.js";
import type { Session } from "./session.js";
import type { State } from "./state.js";

const placeIn = (board: Board | undefined, state: State): Partial<State> => {
  if (!board) return { boardId: "", focusId: "", view: "board" };
  const lost = state.view === "make" && !board.chosenId;
  return {
    focusId: findThought(board, state.focusId) ? state.focusId : board.id,
    view: lost ? "board" : state.view,
  };
};

/** The person's saved problems: loading, opening and deleting them. */
export const createLibrary = (session: Session, store: BoardStore) => ({
  load: async (): Promise<void> => {
    const found = await store.load();
    const state = session.current();
    const mine = new Set(state.boards.map((b) => b.id));
    const stored = found.ok ? found.value.filter((b) => !mine.has(b.id)) : [];
    const boards = [...state.boards, ...stored].sort((a, b) => b.updatedAt - a.updatedAt);
    const place = placeIn(
      boards.find((b) => b.id === state.boardId),
      state,
    );
    session.set({ boards, loading: false, notice: found.ok ? state.notice : found.error, ...place });
  },
  open: (boardId: string): void => {
    session.stop();
    session.set({ boardId, focusId: boardId, view: "board", notice: "", undo: null });
  },
  home: (): void => {
    session.stop();
    session.set({ boardId: "", focusId: "", view: "board", notice: "", undo: null });
  },
  explore: (): void => session.set({ view: "board", notice: "", undo: null }),
  removeBoard: async (id: string): Promise<void> => {
    const { boards } = session.current();
    const board = boards.find((b) => b.id === id);
    if (!board) return;
    session.forget(id);
    session.set({ boards: boards.filter((b) => b.id !== id), notice: "Problem deleted.", undo: board });
    const gone = await store.remove(id);
    if (!gone.ok) session.tell(gone.error);
  },
});
