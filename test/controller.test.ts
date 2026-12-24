import { expect, test } from "bun:test";
import { createController, type Ports } from "../src/adapters/inbound/controller.js";
import { openBoard } from "../src/adapters/inbound/state.js";
import { type Board, childrenOf } from "../src/domain/board.js";
import { ideaFor } from "../src/domain/ideas.js";
import { err, ok, type Result } from "../src/domain/result.js";

const setUp = (over: Partial<Ports["thinker"]> = {}) => {
  const saved = new Map<string, Board>();
  let n = 0;
  const ports: Ports = {
    store: {
      load: async () => ok([...saved.values()]),
      save: async (board) => {
        saved.set(board.id, board);
        return ok(null);
      },
      remove: async (id) => {
        saved.delete(id);
        return ok(null);
      },
    },
    thinker: {
      askJson: async () => ok({ thoughts: [{ text: "one", detail: "d" }, { text: "two" }] }),
      searchJson: async () => ok({ rivals: [{ name: "Rival", url: "https://rival.test" }] }),
      askText: async (_, __, onText) => {
        onText("## First");
        return ok("## First version");
      },
      ...over,
    },
    exporter: { copy: async () => ok(null), download: async () => ok(null) },
    newId: () => `id${++n}`,
    now: () => n,
  };
  const control = createController(ports, () => {});
  return { control, saved, board: () => openBoard(control.current()) as Board };
};
const settle = () => new Promise((r) => setTimeout(r, 0));

test("naming a problem opens it and grows the first ring", async () => {
  const { control, board, saved } = setUp();
  control.start("Suppliers wait to be paid");
  await settle();
  expect(childrenOf(board(), board().id).map((t) => t.text)).toEqual(["One", "Two"]);
  await control.flush();
  expect(saved.get(board().id)?.thoughts).toHaveLength(3);
});

test("a blank problem does nothing", () => {
  const { control } = setUp();
  control.start("  ");
  expect(control.current().boards).toHaveLength(0);
});

test("when Claude can't answer you're told, and can still add your own", async () => {
  const { control, board } = setUp({ askJson: async () => err("Claude is busy") });
  control.start("x");
  await settle();
  expect(control.current().notice).toBe("Claude is busy");
  control.addOwn("mine");
  expect(childrenOf(board(), board().id).map((t) => t.text)).toEqual(["mine"]);
});

test("moving on while Claude thinks drops the late answer", async () => {
  let answer: (r: Result<unknown>) => void = () => {};
  const { control, board } = setUp({
    askJson: () =>
      new Promise((r) => {
        answer = r;
      }),
  });
  control.start("x");
  control.stop();
  answer(ok({ thoughts: [{ text: "late" }] }));
  await settle();
  expect(board().thoughts).toHaveLength(1);
  expect(control.current().busy).toBe("");
});

test("removing a thought steps back to its parent and can be undone", async () => {
  const { control, board } = setUp();
  control.start("x");
  await settle();
  const [child] = childrenOf(board(), board().id);
  control.focus(child?.id ?? "");
  control.removeFocus();
  expect(control.current().focusId).toBe(board().id);
  expect(board().thoughts).toHaveLength(2);
  control.undo();
  expect(board().thoughts).toHaveLength(3);
});

test("a deleted problem can be brought back", async () => {
  const { control, board, saved } = setUp();
  control.start("x");
  await settle();
  const { id } = board();
  await control.flush();
  await control.removeBoard(id);
  expect(saved.size).toBe(0);
  control.undo();
  await control.flush();
  expect(saved.has(id)).toBe(true);
});

const VERDICTS = { verdicts: [{ scores: [5, 4, 3, 2, 1], against: "Too slow to sell" }] };
const BET = { change: "c", measure: "minutes", today: "40", target: "5", days: 14, stop: "s" };
const answers = (prompt: string): Result<unknown> => {
  if (prompt.includes('"verdicts"')) return ok(VERDICTS);
  return ok(prompt.includes('"measure"') ? BET : { thoughts: [{ text: "one" }] });
};

const withShortlist = async (over: Partial<Ports["thinker"]> = {}) => {
  const all = setUp({ askJson: async (prompt) => answers(prompt), ...over });
  all.control.start("x");
  await settle();
  const id = childrenOf(all.board(), all.board().id)[0]?.id ?? "";
  all.control.toggleKept(id);
  return { ...all, id, idea: () => ideaFor(all.board(), id) };
};

test("comparing scores the shortlist once, then your own scores stand", async () => {
  const { control, id, idea } = await withShortlist();
  control.decide();
  await settle();
  expect(idea().verdict?.against).toBe("Too slow to sell");
  control.setScore(id, 4, 5);
  control.decide();
  await settle();
  expect(idea().verdict?.scores).toEqual([5, 4, 3, 2, 5]);
});

test("a web check records who already does it", async () => {
  const { control, id, idea } = await withShortlist();
  await control.findRivals(id);
  expect(idea().rivals?.map((r) => r.name)).toEqual(["Rival"]);
});

test("choosing an idea writes its bet, pitch and brief", async () => {
  const { control, id, idea, board } = await withShortlist();
  control.choose(id);
  await settle();
  expect(control.current().view).toBe("make");
  expect(board().chosenId).toBe(id);
  expect(idea()).toMatchObject({ pitch: "## First version", build: "## First version" });
  expect(idea().bet?.days).toBe("14");
  expect(control.current().live).toEqual({});
});

test("if one part fails the others are kept and you're told", async () => {
  const { control, id, idea } = await withShortlist({
    askText: async (prompt) => (prompt.includes("Work backwards") ? err("Claude is busy") : ok("notes")),
  });
  control.choose(id);
  await settle();
  expect(idea()).toMatchObject({ pitch: "", build: "notes" });
  expect(control.current().notice).toBe("Claude is busy");
});

test("what happened is saved with the idea", async () => {
  const { control, id, idea, saved, board } = await withShortlist();
  control.choose(id);
  await settle();
  control.setOutcome("failed");
  control.setLearned("Nobody would pay");
  await control.flush();
  expect(idea()).toMatchObject({ outcome: "failed", learned: "Nobody would pay" });
  expect(saved.get(board().id)?.ideas[0]?.outcome).toBe("failed");
});
