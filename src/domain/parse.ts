import type { Board, Draft, Notes, Thought } from "./board.js";
import { err, ok, type Result } from "./result.js";

type Loose = Record<string, unknown>;
const isRecord = (v: unknown): v is Loose => typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
const records = (v: unknown): Loose[] => (Array.isArray(v) ? v.filter(isRecord) : []);

export const parseDrafts = (answer: unknown): Result<Draft[]> => {
  const drafts = records(isRecord(answer) ? answer.thoughts : answer)
    .map((t) => ({ text: text(t.text), detail: text(t.detail) }))
    .filter((d) => d.text);
  return drafts.length ? ok(drafts) : err("Claude's answer came back jumbled. Try again.");
};

const toThought = (v: Loose): Thought => ({
  id: text(v.id),
  parentId: text(v.parentId) || null,
  text: text(v.text),
  detail: text(v.detail),
});

const toNotes = (v: unknown): Notes | null =>
  isRecord(v) && text(v.text) ? { thoughtId: text(v.thoughtId), text: text(v.text) } : null;

export const parseBoard = (stored: unknown): Board | null => {
  if (!isRecord(stored)) return null;
  const thoughts = records(stored.thoughts)
    .map(toThought)
    .filter((t) => t.id);
  const id = text(stored.id);
  if (!id || thoughts[0]?.id !== id) return null;
  return { id, updatedAt: Number(stored.updatedAt) || 0, thoughts, notes: toNotes(stored.notes) };
};
