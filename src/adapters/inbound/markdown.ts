import { h } from "./dom.js";

const inline = (line: string): (Node | string)[] =>
  line.split("**").map((piece, i) => (i % 2 ? h("strong", {}, piece) : piece));

const block = (line: string): HTMLElement => {
  const [, hashes, title] = /^(#+) (.*)$/.exec(line) ?? [];
  if (hashes && title) return h("h3", {}, ...inline(title));
  const [, marker, item] = /^([-*]|\d+\.) (.*)$/.exec(line) ?? [];
  if (!marker || item === undefined) return h("p", {}, ...inline(line));
  const numbered = marker.length > 1;
  return h("p", { className: "item" }, h("i", {}, numbered ? marker : ""), h("span", {}, ...inline(item)));
};

/** The little Markdown Claude is asked for, as elements. Never as HTML. */
export const markdown = (text: string): HTMLElement[] =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map(block);
