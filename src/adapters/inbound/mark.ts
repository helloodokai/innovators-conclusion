import { TOP_SCORE } from "../../domain/ideas.js";
import { arc, svg } from "./svg.js";

/** The Odokai ring: one lime piece, the rest in the text colour. Angles measured from the logo. */
export const ring = (r: number, width: number): SVGElement[] => [
  svg("path", { class: "ring-rest", d: arc(r, 51, 359), "stroke-width": width }),
  svg("path", { class: "ring-lime", d: arc(r, 4, 46), "stroke-width": width }),
];

export const mark = (className: string, width = 14): SVGElement =>
  svg(
    "svg",
    { class: `mark ${className}`, viewBox: "-100 -100 200 200", "aria-hidden": "true" },
    ...ring(92, width),
  );

const INNER = 42;
const BAND = 11;
const GAP = 5;

const cell = (index: number, level: number, slice: number, score: number): SVGElement =>
  svg("path", {
    class: level < score ? "lit" : "unlit",
    d: arc(INNER + level * BAND, index * slice + GAP / 2, (index + 1) * slice - GAP / 2),
    "stroke-width": BAND - 3,
  });

/** One slice per test, lit outwards from the middle by its score. */
export const scoreRing = (scores: readonly number[]): SVGElement => {
  const slice = 360 / scores.length;
  const levels = Array.from({ length: TOP_SCORE }, (_, level) => level);
  const cells = scores.flatMap((score, i) => levels.map((level) => cell(i, level, slice, score)));
  const sum = svg("text", { "text-anchor": "middle", y: 11 }, document.createTextNode(String(sumOf(scores))));
  const label = `Scores ${sumOf(scores)} out of ${scores.length * TOP_SCORE}`;
  return svg(
    "svg",
    { class: "score-ring", viewBox: "-100 -100 200 200", role: "img", "aria-label": label },
    ...cells,
    sum,
  );
};

const sumOf = (scores: readonly number[]): number => scores.reduce((a, b) => a + b, 0);
