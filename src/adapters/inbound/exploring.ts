import {
  createBoard,
  type Direction,
  type Draft,
  findThought,
  grow,
  neighbour,
  prune,
  revise,
} from "../../domain/board.js";
import { changeIdea, ideaFor } from "../../domain/ideas.js";
import { parseDrafts } from "../../domain/parse.js";
import { growPrompt } from "../../domain/prompts.js";
import type { Lens } from "../../domain/steps.js";
import type { Thinker } from "../../ports/ports.js";
import type { Session } from "./session.js";

type Needs = { thinker: Thinker; newId: () => string; now: () => number };

const createGrowing = (session: Session, { thinker, newId }: Needs) => {
  const add = (boardId: string, parentId: string, drafts: readonly Draft[]): void =>
    session.change(boardId, (board) => grow(board, parentId, drafts, newId));

  return {
    grow: async (lens?: Lens): Promise<void> => {
      const board = session.board();
      const { focusId } = session.current();
      if (!board) return;
      const prompt = growPrompt(board, focusId, lens);
      const answer = await session.think("grow", (signal) => thinker.askJson(prompt, signal), focusId);
      if (!answer) return;
      const drafts = answer.ok ? parseDrafts(answer.value) : answer;
      if (drafts.ok) add(board.id, focusId, drafts.value);
      else session.tell(drafts.error);
    },
    addOwn: (text: string): void => {
      const { boardId, focusId } = session.current();
      if (text.trim()) add(boardId, focusId, [{ text: text.trim(), detail: "" }]);
    },
  };
};

const createMoving = (session: Session) => {
  const focus = (focusId: string): void => {
    const { focusId: here, view } = session.current();
    if (focusId === here && view === "board") return;
    if (session.current().busy === "grow") session.stop();
    session.set({ focusId, view: "board", notice: "", undo: null });
  };
  return {
    focus,
    move: (direction: Direction): void => {
      const board = session.board();
      const next = board && neighbour(board, session.current().focusId, direction);
      if (next) focus(next);
    },
  };
};

const createEditing = (session: Session) => ({
  edit: (change: Partial<Draft>): void => {
    const { boardId, focusId } = session.current();
    session.change(boardId, (board) => revise(board, focusId, change), "quiet");
  },
  toggleKept: (id: string): void =>
    session.change(session.current().boardId, (board) =>
      changeIdea(board, id, { kept: !ideaFor(board, id).kept }),
    ),
  removeFocus: (): void => {
    const board = session.board();
    const thought = board && findThought(board, session.current().focusId);
    if (!board || !thought?.parentId) return;
    session.stop();
    const change = { focusId: thought.parentId, notice: `Removed “${thought.text}”.`, undo: board };
    session.keep(prune(board, thought.id), change);
  },
  undo: (): void => {
    const { undo } = session.current();
    if (undo) session.keep(undo);
  },
});

export const createExploring = (session: Session, needs: Needs) => {
  const growing = createGrowing(session, needs);
  return {
    ...growing,
    ...createMoving(session),
    ...createEditing(session),
    start: (problem: string): void => {
      if (!problem.trim()) return;
      const board = createBoard(needs.newId(), needs.now(), problem);
      session.keep(board, { boardId: board.id, focusId: board.id, view: "board" });
      void growing.grow();
    },
  };
};
