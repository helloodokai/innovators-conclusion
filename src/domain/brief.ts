import { type Board, pathTo } from "./board.js";
import { STEPS } from "./steps.js";

/** The chosen path as Markdown, ready to hand to a developer or a coding agent. */
export const writeBrief = (board: Board, id: string): string => {
  const path = pathTo(board, id);
  const sections = path.map((t, depth) => {
    const body = [t.text, t.detail].filter(Boolean).join("\n\n");
    return `## ${STEPS[depth]?.name}\n\n${body}`;
  });
  const title = path[Math.min(3, path.length - 1)]?.text ?? "";
  const notes = board.notes?.thoughtId === id ? board.notes.text : "";
  return [`# ${title}`, ...sections, notes].filter(Boolean).join("\n\n");
};

export const briefFilename = (board: Board, id: string): string => {
  const path = pathTo(board, id);
  const words = (path[Math.min(3, path.length - 1)]?.text ?? "").toLowerCase().match(/[a-z0-9]+/g) ?? [];
  return `${words.slice(0, 6).join("-") || "brief"}.md`;
};
