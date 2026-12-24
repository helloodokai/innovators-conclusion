import type { Board } from "../../domain/board.js";
import type { BoardStore } from "../../ports/ports.js";
import { type Busy, openBoard, START, type State } from "./state.js";

export type Change = "all" | "quiet";
export type Render = (state: State, change: Change) => void;
export type Session = ReturnType<typeof createSession>;
const SAVE_DELAY_MS = 600;

const createSaver = (store: BoardStore, onFail: (message: string) => void) => {
  let unsaved: Board | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const flush = async (): Promise<void> => {
    clearTimeout(timer);
    if (!unsaved) return;
    const board = unsaved;
    unsaved = null;
    const saved = await store.save(board);
    if (!saved.ok) onFail(saved.error);
  };
  return {
    flush,
    soon: (board: Board): void => {
      if (unsaved && unsaved.id !== board.id) void flush();
      unsaved = board;
      clearTimeout(timer);
      timer = setTimeout(flush, SAVE_DELAY_MS);
    },
    forget: (id: string): void => {
      if (unsaved?.id === id) unsaved = null;
    },
  };
};

/** Holds what is on screen, saves boards, and lets Claude think about one thing at a time. */
export const createSession = (store: BoardStore, now: () => number, render: Render, kept: Partial<State>) => {
  let state: State = { ...START, ...kept };
  let thinking: AbortController | null = null;

  const set = (change: Partial<State>, how: Change = "all"): void => {
    state = { ...state, ...change };
    render(state, how);
  };
  const tell = (notice: string): void => set({ notice, undo: null }, "quiet");
  const saver = createSaver(store, tell);

  const keep = (board: Board, change: Partial<State> = {}, how: Change = "all"): void => {
    const stamped = { ...board, updatedAt: now() };
    const others = state.boards.filter((b) => b.id !== board.id);
    set({ boards: [stamped, ...others], notice: "", undo: null, ...change }, how);
    saver.soon(stamped);
  };

  const stop = (): void => {
    thinking?.abort();
    thinking = null;
    if (state.busy) set({ busy: "", busyWith: "", live: {} });
  };

  /** Null when something else was started, or it was stopped, before the answer came. */
  const think = async <T>(busy: Busy, ask: (signal: AbortSignal) => Promise<T>, busyWith = "") => {
    stop();
    const mine = new AbortController();
    thinking = mine;
    set({ busy, busyWith, live: {}, notice: "", undo: null });
    const answer = await ask(mine.signal);
    if (thinking !== mine) return null;
    thinking = null;
    set({ busy: "", busyWith: "", live: {} });
    return answer;
  };

  return {
    current: () => state,
    board: () => openBoard(state),
    set,
    tell,
    keep,
    stop,
    think,
    flush: saver.flush,
    forget: saver.forget,
    /** Changes a board that may no longer be the open one. */
    change: (boardId: string, revise: (board: Board) => Board, how: Change = "all"): void => {
      const board = state.boards.find((b) => b.id === boardId);
      if (board) keep(revise(board), {}, how);
    },
  };
};
