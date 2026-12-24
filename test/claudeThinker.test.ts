import { afterEach, expect, test } from "bun:test";
import { createClaudeThinker } from "../src/adapters/outbound/claudeThinker.js";

type Options = { cache?: unknown; webSearch?: boolean; onText?: (update: { text: string }) => void };

const pageWhereClaudeSays = (updates: readonly string[]) => {
  const asked: Options[] = [];
  const answer = async (_: string, options: Options) => {
    asked.push(options);
    updates.forEach((text) => {
      options.onText?.({ text });
    });
    return { text: updates.at(-1) ?? "" };
  };
  const sample = Object.assign(answer, { json: answer, limits: async () => ({ webSearch: true }) });
  Object.assign(globalThis, { window: { claude: { use: async () => sample } } });
  return asked;
};

afterEach(() => {
  Reflect.deleteProperty(globalThis, "window");
});

test("asking again gets a new answer, not a replay of the last one", async () => {
  const asked = pageWhereClaudeSays(["An answer"]);
  const thinker = createClaudeThinker();
  const { signal } = new AbortController();
  await thinker.askJson("p", signal);
  await thinker.searchJson("p", signal);
  await thinker.askText("p", signal, () => undefined);
  expect(asked.map((options) => options.cache)).toEqual([false, false, false]);
});

test("the placeholder shown before Claude writes never reaches the page", async () => {
  pageWhereClaudeSays(["Thinking...", "From today", "From today, any firm"]);
  const seen: string[] = [];
  await createClaudeThinker().askText("p", new AbortController().signal, (text) => seen.push(text));
  expect(seen).toEqual(["From today", "From today, any firm"]);
});
