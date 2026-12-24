import type { Board } from "../../domain/board.js";
import { briefFilename, writeBrief } from "../../domain/brief.js";
import { type Bet, changeIdea, type DocKind, type Idea, ideaFor, type Outcome } from "../../domain/ideas.js";
import { parseBet } from "../../domain/parse.js";
import { betPrompt, docPrompt } from "../../domain/prompts.js";
import type { Result } from "../../domain/result.js";
import type { Exporter, Thinker } from "../../ports/ports.js";
import type { Session } from "./session.js";

export type Part = "bet" | DocKind;
const PARTS: readonly Part[] = ["bet", "pitch", "build"];

const createWriting = (session: Session, thinker: Thinker) => {
  const writePart = async (board: Board, id: string, part: Part, signal: AbortSignal) => {
    const show = (soFar: string): void => {
      if (!signal.aborted) session.set({ live: { ...session.current().live, [part]: soFar } }, "quiet");
    };
    const written: Result<Partial<Idea>> =
      part === "bet"
        ? await askBet(thinker, betPrompt(board, id), signal)
        : await askDoc(thinker, docPrompt(board, id, part), part, signal, show);
    if (written.ok && !signal.aborted)
      session.change(board.id, (latest) => changeIdea(latest, id, written.value));
    return written;
  };

  return async (parts: readonly Part[]): Promise<void> => {
    const board = session.board();
    if (!board?.chosenId || !parts.length) return;
    const { chosenId } = board;
    const written = await session.think("pack", (signal) =>
      Promise.all(parts.map((part) => writePart(board, chosenId, part, signal))),
    );
    const failed = written?.find((w) => !w.ok);
    if (failed && !failed.ok) session.tell(failed.error);
  };
};

const askBet = async (
  thinker: Thinker,
  prompt: string,
  signal: AbortSignal,
): Promise<Result<Partial<Idea>>> => {
  const answer = await thinker.askJson(prompt, signal);
  const bet = answer.ok ? parseBet(answer.value) : answer;
  return bet.ok ? { ok: true, value: { bet: bet.value } } : bet;
};

const askDoc = async (
  thinker: Thinker,
  prompt: string,
  part: DocKind,
  signal: AbortSignal,
  show: (soFar: string) => void,
): Promise<Result<Partial<Idea>>> => {
  const answer = await thinker.askText(prompt, signal, show);
  return answer.ok ? { ok: true, value: { [part]: answer.value } } : answer;
};

const createExporting = (session: Session, exporter: Exporter) => async (how: "copy" | "download") => {
  const board = session.board();
  if (!board) return;
  const brief = writeBrief(board, board.chosenId);
  const done = await (how === "copy"
    ? exporter.copy(brief)
    : exporter.download(briefFilename(board, board.chosenId), brief));
  const said = how === "copy" ? "Copied. Paste it into Claude Code." : "Saved to your downloads.";
  session.tell(done.ok ? said : done.error);
};

export const createMaking = (session: Session, thinker: Thinker, exporter: Exporter) => {
  const write = createWriting(session, thinker);
  const revise = (change: (idea: Idea) => Partial<Idea>, how: "all" | "quiet"): void =>
    session.change(
      session.current().boardId,
      (board) => changeIdea(board, board.chosenId, change(ideaFor(board, board.chosenId))),
      how,
    );
  const make = (): void => {
    const board = session.board();
    if (!board?.chosenId) return;
    session.set({ view: "make", notice: "", undo: null });
    const idea = ideaFor(board, board.chosenId);
    if (session.current().busy !== "pack") void write(PARTS.filter((part) => !idea[part]));
  };
  return {
    write,
    make,
    choose: (chosenId: string): void => {
      session.stop();
      session.change(session.current().boardId, (b) => ({
        ...changeIdea(b, chosenId, { kept: true }),
        chosenId,
      }));
      make();
    },
    showDoc: (doc: DocKind): void => session.set({ doc }),
    editBet: (change: Partial<Bet>): void =>
      revise(({ bet }) => ({ bet: bet && { ...bet, ...change } }), "quiet"),
    setOutcome: (outcome: Outcome): void => revise(() => ({ outcome }), "all"),
    setLearned: (learned: string): void => revise(() => ({ learned }), "quiet"),
    exportBrief: createExporting(session, exporter),
  };
};
