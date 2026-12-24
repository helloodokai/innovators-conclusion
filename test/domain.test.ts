import { expect, test } from "bun:test";
import {
  canGrow,
  childrenOf,
  createBoard,
  grow,
  neighbour,
  pathTo,
  prune,
  revise,
} from "../src/domain/board.js";
import { briefFilename, writeBrief } from "../src/domain/brief.js";
import { fit } from "../src/domain/camera.js";
import { changeIdea, ideaFor, leader, rescore, shortlist, weakest } from "../src/domain/ideas.js";
import { columnLayout, radialLayout, type Spot } from "../src/domain/layout.js";
import { parseBet, parseBoard, parseDrafts, parseRivals, parseVerdicts } from "../src/domain/parse.js";
import { growPrompt } from "../src/domain/prompts.js";

const ids = () => {
  let n = 0;
  return () => `t${++n}`;
};
const drafts = (n: number, name: string) =>
  Array.from({ length: n }, (_, i) => ({ text: `${name} ${i}`, detail: `about ${name}` }));

const deepBoard = () => {
  const newId = ids();
  const one = grow(createBoard("p", 1, " Residents repeat themselves "), "p", drafts(5, "why"), newId);
  const two = ["t1", "t2", "t3"].reduce((b, id) => grow(b, id, drafts(4, "if"), newId), one);
  const three = ["t6", "t7", "t10"].reduce((b, id) => grow(b, id, drafts(4, "start"), newId), two);
  return grow(three, "t18", drafts(4, "test"), newId);
};

test("a thought knows its path back to the problem", () => {
  expect(pathTo(deepBoard(), "t18").map((t) => t.text)).toEqual([
    "Residents repeat themselves",
    "why 0",
    "if 0",
    "start 0",
  ]);
});

test("growth stops at the last ring", () => {
  expect(canGrow(deepBoard(), "t18")).toBe(true);
  expect(canGrow(deepBoard(), "t30")).toBe(false);
});

test("removing a thought takes everything beyond it and leaves the rest", () => {
  const left = prune(deepBoard(), "t1");
  expect(left.thoughts.some((t) => ["t1", "t6", "t18", "t30"].includes(t.id))).toBe(false);
  expect(childrenOf(left, "t2")).toHaveLength(4);
});

const gap = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r;

test("no two circles overlap, however far it grows", () => {
  const newId = ids();
  const crowded = ["t1", "t2", "t3", "t4", "t5"].reduce(
    (b, id) => grow(b, id, drafts(9, "x"), newId),
    grow(createBoard("p", 1, "p"), "p", drafts(5, "w"), newId),
  );
  [deepBoard(), crowded].forEach((board) => {
    const spots = [...radialLayout(board).spots.values()];
    expect(spots).toHaveLength(board.thoughts.length);
    spots.forEach((a, i) => {
      spots.slice(i + 1).forEach((b) => {
        expect(gap(a, b)).toBeGreaterThan(0);
      });
    });
  });
});

test("on a phone the chosen thought and its children don't overlap", () => {
  const spots = [...columnLayout(deepBoard(), "p").spots.values()];
  expect(spots).toHaveLength(6);
  spots.forEach((a, i) => {
    spots.slice(i + 1).forEach((b) => {
      expect(gap(a, b)).toBeGreaterThan(0);
    });
  });
});

test("on a phone the first five reasons all show above the panel", () => {
  const spots = [...columnLayout(deepBoard(), "p").spots.values()];
  const frame = { width: 360, height: 740, top: 72, bottom: 279 };
  const camera = fit(spots, frame, 0.6);
  spots.forEach((s) => {
    expect((s.x - s.r) * camera.zoom + camera.x).toBeGreaterThanOrEqual(0);
    expect((s.y + s.r) * camera.zoom + camera.y).toBeLessThanOrEqual(frame.height - frame.bottom);
  });
});

test("the camera keeps every circle in the free area", () => {
  const frame = { width: 1200, height: 800, top: 70, bottom: 200 };
  const spots = [...radialLayout(deepBoard()).spots.values()];
  const camera = fit(spots, frame, 0.1);
  spots.forEach((s) => {
    expect((s.x - s.r) * camera.zoom + camera.x).toBeGreaterThanOrEqual(0);
    expect((s.y - s.r) * camera.zoom + camera.y).toBeGreaterThanOrEqual(70);
    expect((s.y + s.r) * camera.zoom + camera.y).toBeLessThanOrEqual(600);
  });
});

const BET = { change: "c", measure: "minutes", today: "about 40", target: "5", days: "14", stop: "s" };

test("the brief holds the chosen path and what was made for it, nothing else", () => {
  const board = changeIdea(deepBoard(), "t18", { bet: BET, build: "A form", pitch: "Now you can" });
  const brief = writeBrief(board, "t18");
  expect(brief).toStartWith("# start 0");
  expect(brief).toContain("- Target: 5");
  expect(brief).toContain("# Build brief\n\nA form");
  expect(brief).not.toContain("why 1");
  expect(writeBrief(board, "t19")).not.toContain("A form");
  expect(briefFilename(board, "t18")).toBe("start-0.md");
});

test("the brief warns that figures are unchecked and keeps rivals out of the pitch", () => {
  const rivals = [{ name: "Chaser", url: "", does: "Nags.", misses: "Everything" }];
  const brief = writeBrief(changeIdea(deepBoard(), "t18", { bet: BET, rivals, pitch: "Now" }), "t18");
  expect(brief).toContain("have not been checked");
  expect(brief.indexOf("## Already out there")).toBeLessThan(brief.indexOf("# The pitch"));
});

test("the shortlist names a leader only when one is clearly ahead", () => {
  const score = (n: number) => ({ kept: true, verdict: { scores: [n, 3, 3, 3, 1], against: "" } });
  const tied = changeIdea(changeIdea(deepBoard(), "t7", score(4)), "t6", score(4));
  expect(shortlist(tied).map((i) => i.thoughtId)).toEqual(["t6", "t7"]);
  expect(leader(shortlist(tied))).toBeUndefined();
  const ahead = changeIdea(tied, "t7", { verdict: rescore({ scores: [4, 3, 3, 3, 1], against: "" }, 4, 5) });
  expect(leader(shortlist(ahead))?.thoughtId).toBe("t7");
  expect(weakest({ scores: [4, 3, 3, 3, 1], against: "" })?.name).toBe("Small start");
});

test("removing a thought takes its place on the shortlist and its choice with it", () => {
  const chosen = { ...changeIdea(deepBoard(), "t6", { kept: true }), chosenId: "t6" };
  const left = prune(chosen, "t1");
  expect(shortlist(left)).toHaveLength(0);
  expect(left.chosenId).toBe("");
});

test("arrow keys walk in, out and round the siblings", () => {
  const board = deepBoard();
  expect(neighbour(board, "t1", "in")).toBe("p");
  expect(neighbour(board, "t1", "out")).toBe("t6");
  expect(neighbour(board, "t1", "before")).toBe("t5");
  expect(neighbour(board, "t5", "after")).toBe("t1");
  expect(neighbour(board, "p", "after")).toBeUndefined();
});

test("asking again tells Claude what is already there", () => {
  expect(growPrompt(deepBoard(), "p")).toContain('"why 4"');
  expect(growPrompt(createBoard("p", 1, "x"), "p")).toContain("exactly 5");
  expect(growPrompt(deepBoard(), "p", { name: "n", push: "Only rules" })).toContain("Only rules");
});

test("Claude's answers are checked before use", () => {
  expect(parseDrafts({ thoughts: [{ text: " a " }, { detail: "no text" }, 4] })).toEqual({
    ok: true,
    value: [{ text: "A", detail: "" }],
  });
  expect(parseDrafts("nope").ok).toBe(false);
  expect(parseVerdicts({ verdicts: [{ scores: [9, 0, "3", 2, 5], against: "x" }] }, 1)).toEqual({
    ok: true,
    value: [{ scores: [5, 1, 3, 2, 5], against: "x" }],
  });
  expect(parseVerdicts({ verdicts: [{ scores: [1, 2] }] }, 1).ok).toBe(false);
  expect(parseRivals({ rivals: [] })).toEqual({ ok: true, value: [] });
  expect(parseRivals({}).ok).toBe(false);
  expect(parseRivals({ rivals: [{ name: "a", url: "javascript:x" }] })).toMatchObject({
    value: [{ name: "a", url: "" }],
  });
  expect(parseBet({ ...BET, days: 14 })).toEqual({ ok: true, value: BET });
});

test("a saved board comes back the same and a broken one is ignored", () => {
  const board = changeIdea(revise(deepBoard(), "t1", { text: "changed" }), "t6", { kept: true, bet: BET });
  expect(parseBoard(JSON.parse(JSON.stringify(board)))).toEqual(board);
  expect(parseBoard({ id: "x", thoughts: [] })).toBeNull();
});

test("build notes saved by the first version become a shortlisted idea", () => {
  const { id, updatedAt, thoughts } = deepBoard();
  const board = parseBoard({ id, updatedAt, thoughts, notes: { thoughtId: "t18", text: "A form" } });
  expect(board && ideaFor(board, "t18")).toMatchObject({ kept: true, build: "A form" });
});
