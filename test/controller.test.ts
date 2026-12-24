import { expect, test } from "bun:test";
import { createController, type Ports } from "../src/adapters/inbound/controller.js";
import { openBoard } from "../src/adapters/inbound/state.js";
import { type Board, childrenOf } from "../src/domain/board.js";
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
      askText: async () => ok("## First version"),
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
  expect(childrenOf(board(), board().id).map((t) => t.text)).toEqual(["one", "two"]);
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
