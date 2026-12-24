import { changeIdea, ideaFor, rescore, shortlist } from "../../domain/ideas.js";
import { parseRivals, parseVerdicts } from "../../domain/parse.js";
import { judgePrompt, rivalsPrompt } from "../../domain/prompts.js";
import type { Thinker } from "../../ports/ports.js";
import type { Session } from "./session.js";

export const createDeciding = (session: Session, thinker: Thinker) => {
  const judge = async (): Promise<void> => {
    const board = session.board();
    if (!board) return;
    const ids = shortlist(board)
      .filter((i) => !i.verdict)
      .map((i) => i.thoughtId);
    if (!ids.length) return;
    const prompt = judgePrompt(board, ids);
    const answer = await session.think("judge", (signal) => thinker.askJson(prompt, signal));
    if (!answer) return;
    const verdicts = answer.ok ? parseVerdicts(answer.value, ids.length) : answer;
    if (!verdicts.ok) return session.tell(verdicts.error);
    session.change(board.id, (latest) =>
      ids.reduce((b, id, i) => changeIdea(b, id, { verdict: verdicts.value[i] ?? null }), latest),
    );
  };

  const findRivals = async (id: string): Promise<void> => {
    const board = session.board();
    if (!board) return;
    const prompt = rivalsPrompt(board, id);
    const answer = await session.think("rivals", (signal) => thinker.searchJson(prompt, signal), id);
    if (!answer) return;
    const rivals = answer.ok ? parseRivals(answer.value) : answer;
    if (rivals.ok) session.change(board.id, (latest) => changeIdea(latest, id, { rivals: rivals.value }));
    else session.tell(rivals.error);
  };

  return {
    judge,
    findRivals,
    decide: (): void => {
      session.set({ view: "decide", notice: "", undo: null });
      void judge();
    },
    setScore: (id: string, index: number, score: number): void =>
      session.change(
        session.current().boardId,
        (board) => {
          const { verdict } = ideaFor(board, id);
          return verdict ? changeIdea(board, id, { verdict: rescore(verdict, index, score) }) : board;
        },
        "quiet",
      ),
  };
};
