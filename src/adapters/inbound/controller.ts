import { type Board, createBoard, type Draft, findThought, grow, prune, revise } from "../../domain/board.js";
import { briefFilename, writeBrief } from "../../domain/brief.js";
import { parseDrafts } from "../../domain/parse.js";
import { growPrompt, notesPrompt } from "../../domain/prompts.js";
import type { BoardStore, Exporter, Thinker } from "../../ports/ports.js";
import { openBoard, START, type State } from "./state.js";

export type Ports = {
  store: BoardStore;
  thinker: Thinker;
  exporter: Exporter;
  newId: () => string;
  now: () => number;
};
export type Controller = ReturnType<typeof createController>;
const SAVE_DELAY_MS = 600;

export const createController = (
  { store, thinker, exporter, newId, now }: Ports,
  render: (state: State, change: "all" | "quiet") => void,
  kept: Partial<State> = {},
) => {
  let state: State = { ...START, ...kept };
  let unsaved: Board | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let thinking: AbortController | null = null;

  const set = (change: Partial<State>, how: "all" | "quiet" = "all"): void => {
    state = { ...state, ...change };
    render(state, how);
  };
  const tell = (notice: string): void => set({ notice, undo: null }, "quiet");

  const flush = async (): Promise<void> => {
    clearTimeout(timer);
    if (!unsaved) return;
    const board = unsaved;
    unsaved = null;
    const saved = await store.save(board);
    if (!saved.ok) tell(saved.error);
  };

  const keep = (board: Board, change: Partial<State> = {}, how: "all" | "quiet" = "all"): void => {
    if (unsaved && unsaved.id !== board.id) void flush();
    unsaved = { ...board, updatedAt: now() };
    const others = state.boards.filter((b) => b.id !== board.id);
    set({ boards: [unsaved, ...others], notice: "", undo: null, ...change }, how);
    clearTimeout(timer);
    timer = setTimeout(flush, SAVE_DELAY_MS);
  };

  const stop = (): void => {
    thinking?.abort();
    thinking = null;
    if (state.busy) set({ busy: "" });
  };

  const think = async <T>(busy: "grow" | "notes", ask: (signal: AbortSignal) => Promise<T>) => {
    stop();
    const mine = new AbortController();
    thinking = mine;
    set({ busy, notice: "", undo: null });
    const answer = await ask(mine.signal);
    if (thinking !== mine) return null;
    thinking = null;
    set({ busy: "" });
    return answer;
  };

  const addTo = (boardId: string, parentId: string, drafts: readonly Draft[]): void => {
    const board = state.boards.find((b) => b.id === boardId);
    if (board) keep(grow(board, parentId, drafts, newId));
  };

  const growFocus = async (): Promise<void> => {
    const board = openBoard(state);
    const { focusId } = state;
    if (!board) return;
    const answer = await think("grow", (signal) => thinker.askJson(growPrompt(board, focusId), signal));
    if (!answer) return;
    const drafts = answer.ok ? parseDrafts(answer.value) : answer;
    if (drafts.ok) addTo(board.id, focusId, drafts.value);
    else tell(drafts.error);
  };

  const start = (problem: string): void => {
    if (!problem.trim()) return;
    const board = createBoard(newId(), now(), problem);
    keep(board, { boardId: board.id, focusId: board.id, view: "board" });
    void growFocus();
  };

  const focus = (focusId: string): void => {
    if (focusId === state.focusId && state.view === "board") return;
    stop();
    set({ focusId, view: "board", notice: "", undo: null });
  };

  const removeFocus = (): void => {
    const board = openBoard(state);
    const thought = board && findThought(board, state.focusId);
    if (!board || !thought?.parentId) return;
    stop();
    keep(prune(board, thought.id), {
      focusId: thought.parentId,
      notice: `Removed “${thought.text}”.`,
      undo: board,
    });
  };

  const removeBoard = async (id: string): Promise<void> => {
    const board = state.boards.find((b) => b.id === id);
    if (!board) return;
    if (unsaved?.id === id) unsaved = null;
    set({ boards: state.boards.filter((b) => b.id !== id), notice: "Problem deleted.", undo: board });
    const gone = await store.remove(id);
    if (!gone.ok) tell(gone.error);
  };

  const writeNotes = async (): Promise<void> => {
    const board = openBoard(state);
    const { focusId } = state;
    if (!board) return;
    const answer = await think("notes", (signal) => thinker.askText(notesPrompt(board, focusId), signal));
    if (!answer) return;
    const latest = state.boards.find((b) => b.id === board.id);
    if (!answer.ok) tell(answer.error);
    else if (latest) keep({ ...latest, notes: { thoughtId: focusId, text: answer.value } });
  };

  const exportBrief = async (how: "copy" | "download"): Promise<void> => {
    const board = openBoard(state);
    if (!board) return;
    const brief = writeBrief(board, state.focusId);
    const done = await (how === "copy"
      ? exporter.copy(brief)
      : exporter.download(briefFilename(board, state.focusId), brief));
    tell(
      done.ok
        ? how === "copy"
          ? "Copied. Paste it into Claude Code."
          : "Saved to your downloads."
        : done.error,
    );
  };

  const load = async (): Promise<void> => {
    const found = await store.load();
    const mine = new Set(state.boards.map((b) => b.id));
    const stored = found.ok ? found.value.filter((b) => !mine.has(b.id)) : [];
    const boards = [...state.boards, ...stored].sort((a, b) => b.updatedAt - a.updatedAt);
    const open = boards.find((b) => b.id === state.boardId);
    const place = open
      ? { focusId: findThought(open, state.focusId) ? state.focusId : open.id }
      : { boardId: "", focusId: "", view: state.view === "brief" ? ("board" as const) : state.view };
    set({ boards, loading: false, notice: found.ok ? state.notice : found.error, ...place }, "all");
  };

  return {
    current: () => state,
    load,
    flush,
    start,
    stop,
    focus,
    grow: growFocus,
    writeNotes,
    exportBrief,
    removeFocus,
    removeBoard,
    addOwn: (text: string) => {
      if (text.trim()) addTo(state.boardId, state.focusId, [{ text: text.trim(), detail: "" }]);
    },
    edit: (change: Partial<Draft>) => {
      const board = openBoard(state);
      if (board) keep(revise(board, state.focusId, change), {}, "quiet");
    },
    back: () => {
      const board = openBoard(state);
      const parentId = board && findThought(board, state.focusId)?.parentId;
      if (parentId) focus(parentId);
    },
    undo: () => {
      if (state.undo) keep(state.undo);
    },
    open: (boardId: string) => {
      stop();
      set({ boardId, focusId: boardId, view: "board", notice: "", undo: null });
    },
    fresh: () => {
      stop();
      set({ boardId: "", focusId: "", view: "board", notice: "", undo: null });
    },
    show: (view: State["view"]) => set({ view, notice: "", undo: null }),
  };
};
