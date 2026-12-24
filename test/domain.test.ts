import { expect, test } from "bun:test";
import { canGrow, childrenOf, createBoard, grow, pathTo, prune, revise } from "../src/domain/board.js";
import { briefFilename, writeBrief } from "../src/domain/brief.js";
import { fit } from "../src/domain/camera.js";
import { columnLayout, radialLayout, type Spot } from "../src/domain/layout.js";
import { parseBoard, parseDrafts } from "../src/domain/parse.js";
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

test("the brief follows the chosen path only", () => {
  const board = { ...deepBoard(), notes: { thoughtId: "t30", text: "## First version\n\nA form" } };
  const brief = writeBrief(board, "t30");
  expect(brief).toStartWith("# start 0");
  expect(brief).toContain("## How you'd know\n\ntest 0");
  expect(brief).toEndWith("A form");
  expect(brief).not.toContain("why 1");
  expect(writeBrief(board, "t31")).not.toContain("A form");
  expect(briefFilename(board, "t30")).toBe("start-0.md");
});

test("asking again tells Claude what is already there", () => {
  expect(growPrompt(deepBoard(), "p")).toContain('"why 4"');
  expect(growPrompt(createBoard("p", 1, "x"), "p")).toContain("exactly 5");
});

test("Claude's answers are checked before use", () => {
  expect(parseDrafts({ thoughts: [{ text: " a " }, { detail: "no text" }, 4] })).toEqual({
    ok: true,
    value: [{ text: "a", detail: "" }],
  });
  expect(parseDrafts("nope").ok).toBe(false);
});

test("a saved board comes back the same and a broken one is ignored", () => {
  const board = revise(deepBoard(), "t1", { text: "changed" });
  expect(parseBoard(JSON.parse(JSON.stringify(board)))).toEqual(board);
  expect(parseBoard({ id: "x", thoughts: [] })).toBeNull();
});
