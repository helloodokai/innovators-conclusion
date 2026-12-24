import type { Board } from "./board.js";

export type Test = { name: string; question: string };
/** What a shortlisted idea has to survive. Scores are kept in this order. */
export const TESTS: readonly Test[] = [
  { name: "Hurts now", question: "People already pay, or cobble something together, to get round this." },
  { name: "Ten times better", question: "Someone would drop what they use today for it." },
  { name: "Why now", question: "Something changed in the last two years that makes it possible." },
  { name: "First ten customers", question: "You can name them, and they would take your call." },
  { name: "Small start", question: "Two weeks of work gives one person something useful." },
];
export const TOP_SCORE = 5;

export type Verdict = { scores: readonly number[]; against: string };
export type Rival = { name: string; url: string; does: string; misses: string };
export type Bet = {
  change: string;
  measure: string;
  today: string;
  target: string;
  days: string;
  stop: string;
};
export type Outcome = "" | "worked" | "failed" | "unsure";
export type DocKind = "pitch" | "build";
export type Idea = {
  thoughtId: string;
  kept: boolean;
  verdict: Verdict | null;
  rivals: readonly Rival[] | null;
  bet: Bet | null;
  pitch: string;
  build: string;
  outcome: Outcome;
  learned: string;
};

const blankIdea = (thoughtId: string): Idea => ({
  thoughtId,
  kept: false,
  verdict: null,
  rivals: null,
  bet: null,
  pitch: "",
  build: "",
  outcome: "",
  learned: "",
});

export const ideaFor = (board: Board, thoughtId: string): Idea =>
  board.ideas.find((i) => i.thoughtId === thoughtId) ?? blankIdea(thoughtId);

export const changeIdea = (board: Board, thoughtId: string, change: Partial<Idea>): Board => ({
  ...board,
  ideas: [
    ...board.ideas.filter((i) => i.thoughtId !== thoughtId),
    { ...ideaFor(board, thoughtId), ...change },
  ],
});

export const total = ({ scores }: Verdict): number => scores.reduce((sum, s) => sum + s, 0);

/** Kept ideas in the order they were thought of, so cards don't jump while scores change. */
export const shortlist = (board: Board): Idea[] =>
  board.thoughts.map((t) => ideaFor(board, t.id)).filter((i) => i.kept);

export const leader = (ideas: readonly Idea[]): Idea | undefined => {
  const scored = ideas.filter((i) => i.verdict).sort((a, b) => points(b) - points(a));
  const [first, second] = scored;
  return first && second && points(first) > points(second) ? first : undefined;
};

const points = (idea: Idea): number => (idea.verdict ? total(idea.verdict) : 0);

export const weakest = ({ scores }: Verdict): Test | undefined => TESTS[scores.indexOf(Math.min(...scores))];

export const rescore = (verdict: Verdict, index: number, score: number): Verdict => ({
  ...verdict,
  scores: verdict.scores.map((s, i) => (i === index ? score : s)),
});
