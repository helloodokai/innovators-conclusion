import { type Board, findThought, pathTo } from "./board.js";
import { type Bet, type Idea, ideaFor, type Rival } from "./ideas.js";
import { STEPS } from "./steps.js";

const section = (heading: string, body: string): string => (body ? `${heading}\n\n${body}` : "");

const betText = (bet: Bet): string =>
  [
    `${bet.change}\n`,
    `- What we count: ${bet.measure}`,
    `- Today: ${bet.today}`,
    `- Target: ${bet.target}`,
    `- Time allowed: ${bet.days} days`,
    `- Stop if: ${bet.stop}`,
    "\nThe figures may be estimates and have not been checked. Confirm today's figure before building.",
  ].join("\n");

const rivalText = ({ name, url, does, misses }: Rival): string =>
  `- ${name}${url ? ` (${url})` : ""}: ${does} Leaves undone: ${misses}`;

const thinking = (board: Board, id: string): string =>
  pathTo(board, id)
    .map((t, depth) => `- **${STEPS[depth]?.name}:** ${[t.text, t.detail].filter(Boolean).join(". ")}`)
    .join("\n");

const extras = ({ bet, build, pitch, rivals }: Idea): string[] => [
  section("## The bet", bet ? betText(bet) : ""),
  section("## Already out there", (rivals ?? []).map(rivalText).join("\n")),
  section("# Build brief", build),
  section("# The pitch", pitch),
];

/** Everything known about one idea as Markdown, ready to hand to a developer or a coding agent. */
export const writeBrief = (board: Board, id: string): string =>
  [
    `# ${findThought(board, id)?.text ?? ""}`,
    section("## How we got here", thinking(board, id)),
    ...extras(ideaFor(board, id)),
  ]
    .filter(Boolean)
    .join("\n\n");

export const briefFilename = (board: Board, id: string): string => {
  const words = (findThought(board, id)?.text ?? "").toLowerCase().match(/[a-z0-9]+/g) ?? [];
  return `${words.slice(0, 6).join("-") || "brief"}.md`;
};
