import type { Board, Draft, Thought } from "./board.js";
import { type Bet, type Idea, type Outcome, type Rival, TESTS, TOP_SCORE, type Verdict } from "./ideas.js";
import { err, ok, type Result } from "./result.js";

type Loose = Record<string, unknown>;
const JUMBLED = "Claude's answer came back jumbled. Try again.";
const OUTCOMES: readonly Outcome[] = ["worked", "failed", "unsure"];

const isRecord = (v: unknown): v is Loose => typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown): string =>
  typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "";
const records = (v: unknown): Loose[] => (Array.isArray(v) ? v.filter(isRecord) : []);
const inside = (v: unknown, key: string): Loose[] => records(isRecord(v) ? v[key] : v);

const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export const parseDrafts = (answer: unknown): Result<Draft[]> => {
  const drafts = inside(answer, "thoughts")
    .map((t) => ({ text: capital(text(t.text)), detail: text(t.detail) }))
    .filter((d) => d.text);
  return drafts.length ? ok(drafts) : err(JUMBLED);
};

const toScore = (v: unknown): number => Math.min(TOP_SCORE, Math.max(1, Math.round(Number(v)) || 1));

const toVerdict = (v: unknown): Verdict | null =>
  isRecord(v) && Array.isArray(v.scores) && v.scores.length === TESTS.length
    ? { scores: v.scores.map(toScore), against: text(v.against) }
    : null;

export const parseVerdicts = (answer: unknown, count: number): Result<Verdict[]> => {
  const verdicts = inside(answer, "verdicts")
    .map(toVerdict)
    .filter((v) => v !== null);
  return verdicts.length === count ? ok(verdicts) : err(JUMBLED);
};

const toRival = (v: Loose): Rival => ({
  name: text(v.name),
  url: text(v.url).startsWith("https://") ? text(v.url) : "",
  does: text(v.does),
  misses: text(v.misses),
});
const toRivals = (v: unknown): Rival[] =>
  records(v)
    .map(toRival)
    .filter((r) => r.name);

export const parseRivals = (answer: unknown): Result<Rival[]> =>
  isRecord(answer) && Array.isArray(answer.rivals) ? ok(toRivals(answer.rivals)) : err(JUMBLED);

const toBet = (v: unknown): Bet | null =>
  isRecord(v)
    ? {
        change: text(v.change),
        measure: text(v.measure),
        today: text(v.today),
        target: text(v.target),
        days: text(v.days),
        stop: text(v.stop),
      }
    : null;

export const parseBet = (answer: unknown): Result<Bet> => {
  const bet = toBet(answer);
  return bet?.measure && bet.target ? ok(bet) : err(JUMBLED);
};

const toThought = (v: Loose): Thought => ({
  id: text(v.id),
  parentId: text(v.parentId) || null,
  text: text(v.text),
  detail: text(v.detail),
});

const toIdea = (v: Loose): Idea => ({
  thoughtId: text(v.thoughtId),
  kept: v.kept === true,
  verdict: toVerdict(v.verdict),
  rivals: Array.isArray(v.rivals) ? toRivals(v.rivals) : null,
  bet: toBet(v.bet),
  pitch: text(v.pitch),
  build: text(v.build),
  outcome: OUTCOMES.find((o) => o === v.outcome) ?? "",
  learned: text(v.learned),
});

/** Boards saved before shortlists existed hold one set of build notes instead. */
const fromNotes = (v: unknown): Loose[] =>
  isRecord(v) && text(v.text) ? [{ thoughtId: v.thoughtId, kept: true, build: v.text }] : [];

export const parseBoard = (stored: unknown): Board | null => {
  if (!isRecord(stored)) return null;
  const thoughts = records(stored.thoughts)
    .map(toThought)
    .filter((t) => t.id);
  const id = text(stored.id);
  if (!id || thoughts[0]?.id !== id) return null;
  const ideas = (Array.isArray(stored.ideas) ? records(stored.ideas) : fromNotes(stored.notes)).map(toIdea);
  return { id, updatedAt: Number(stored.updatedAt) || 0, thoughts, ideas, chosenId: text(stored.chosenId) };
};
