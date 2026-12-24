import { err, ok, type Result } from "../../domain/result.js";
import type { Thinker } from "../../ports/ports.js";
import { type Sample, use } from "./claudeRuntime.js";

const MESSAGES: Record<string, string> = {
  not_granted: "Claude needs your permission to think on this page. Press the button again and allow it.",
  rate_limited: "Claude is busy or you've hit a usage limit. Wait a minute, then try again.",
};
const STOPPED = "Stopped.";

const explain = (cause: unknown): string => {
  const code = typeof cause === "object" && cause && "code" in cause ? String(cause.code) : "";
  return MESSAGES[code] ?? "Claude didn't answer that one. Try again.";
};

const ask = async <T>(signal: AbortSignal, call: (sample: Sample) => Promise<T>): Promise<Result<T>> => {
  const sample = await use("sample");
  if (!sample) return err("Claude isn't available in this view. You can still add your own thoughts.");
  return call(sample).then(ok, (cause) => err(signal.aborted ? STOPPED : explain(cause)));
};

export const createClaudeThinker = (): Thinker => ({
  askJson: (prompt, signal) => ask(signal, (sample) => sample.json(prompt, { signal, modelTier: "complex" })),
  askText: (prompt, signal) =>
    ask(signal, async (sample) => (await sample(prompt, { signal, modelTier: "complex" })).text.trim()),
});
