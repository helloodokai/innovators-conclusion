import { err, ok, type Result } from "../../domain/result.js";
import type { Thinker } from "../../ports/ports.js";
import { type Sample, use } from "./claudeRuntime.js";

const MESSAGES: Record<string, string> = {
  not_granted: "Claude needs your permission to think on this page. Press the button again and allow it.",
  rate_limited: "Claude is busy or you've hit a usage limit. Wait a minute, then try again.",
};
const PLACEHOLDER = "Thinking...";
/** Claude replays an identical question for five minutes unless told not to. */
const FRESH = { modelTier: "complex", cache: false } as const;
const STOPPED = "Stopped.";
const NO_SEARCH = "Web search isn't available in this view, so nothing was checked.";

const explain = (cause: unknown): string => {
  const code = typeof cause === "object" && cause && "code" in cause ? String(cause.code) : "";
  return MESSAGES[code] ?? "Claude didn't answer that one. Try again.";
};

const ask = async <T>(signal: AbortSignal, call: (sample: Sample) => Promise<T>): Promise<Result<T>> => {
  const sample = await use("sample");
  if (!sample) return err("Claude isn't available in this view. You can still add your own thoughts.");
  return call(sample).then(ok, (cause) => err(signal.aborted ? STOPPED : explain(cause)));
};

const canSearch = async (): Promise<boolean> => {
  const sample = await use("sample");
  const limits = await sample?.limits().catch(() => null);
  return Boolean(limits?.webSearch);
};

export const createClaudeThinker = (): Thinker => ({
  askJson: (prompt, signal) => ask(signal, (sample) => sample.json(prompt, { ...FRESH, signal })),
  searchJson: async (prompt, signal) =>
    (await canSearch())
      ? ask(signal, (sample) => sample.json(prompt, { ...FRESH, signal, webSearch: true }))
      : err(NO_SEARCH),
  askText: (prompt, signal, onText) =>
    ask(signal, async (sample) => {
      const answer = await sample(prompt, {
        ...FRESH,
        signal,
        onText: ({ text }) => {
          if (text !== PLACEHOLDER) onText(text);
        },
      });
      return answer.text.trim();
    }),
});
