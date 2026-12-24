import type { Board } from "../../domain/board.js";
import { parseBoard } from "../../domain/parse.js";
import { err, ok, type Result } from "../../domain/result.js";
import type { BoardStore } from "../../ports/ports.js";
import { type Db, use } from "./claudeRuntime.js";

const LOAD_LIMIT_MS = 10_000;
const NOT_SAVED = "Not saved: this view can't reach your saved problems. Copy anything you want to keep.";

type Shelf = { db: Db; path: string };

const openShelf = async (): Promise<Shelf | null> => {
  const [db, user] = await Promise.all([use("db"), use("user")]);
  const id = await user?.id();
  return db && id ? { db, path: `data/users/${id}` } : null;
};

const timeout = (ms: number): Promise<never> =>
  new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms));

export const createClaudeStore = (): BoardStore => {
  const shelf = openShelf().catch(() => null);
  const queues = new Map<string, Promise<Result<null>>>();

  const write = (
    id: string,
    act: (doc: ReturnType<Db["doc"]>) => Promise<unknown>,
  ): Promise<Result<null>> => {
    const run = async (): Promise<Result<null>> => {
      const open = await shelf;
      if (!open) return err(NOT_SAVED);
      return act(open.db.doc(`${open.path}/${id}`)).then(
        () => ok(null),
        () => err("That change didn't save. Make another change to retry."),
      );
    };
    const next = (queues.get(id) ?? Promise.resolve(ok(null))).then(run);
    queues.set(id, next);
    return next;
  };

  const read = async (): Promise<Result<Board[]>> => {
    const open = await shelf;
    if (!open) return err(NOT_SAVED);
    const found = await open.db.collection(open.path).get();
    return ok(found.docs.map((doc) => parseBoard(doc.data())).filter((board) => board !== null));
  };

  return {
    load: () =>
      Promise.race([read(), timeout(LOAD_LIMIT_MS)]).catch(() =>
        err("Couldn't load your saved problems. They're still there: reload the page to try again."),
      ),
    save: (board) => write(board.id, (doc) => doc.set(board)),
    remove: (id) => write(id, (doc) => doc.delete()),
  };
};
