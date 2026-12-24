import { createApp } from "../adapters/inbound/app.js";
import { type Controller, createController } from "../adapters/inbound/controller.js";
import { type State, toKeep } from "../adapters/inbound/state.js";
import { createBrowserExporter } from "../adapters/outbound/browserExporter.js";
import { createClaudeStore } from "../adapters/outbound/claudeStore.js";
import { createClaudeThinker } from "../adapters/outbound/claudeThinker.js";

const boot = (kept: unknown): void => {
  const render = createApp((): Controller => controller);
  const controller = createController(
    {
      store: createClaudeStore(),
      thinker: createClaudeThinker(),
      exporter: createBrowserExporter(),
      newId: () => crypto.randomUUID(),
      now: () => Date.now(),
    },
    render,
    (kept ?? {}) as Partial<State>,
  );
  render(controller.current(), "all");
  addEventListener("pagehide", () => void controller.flush());
  hot?.snapshot(() => {
    void controller.flush();
    return toKeep(controller.current());
  });
  void controller.load();
};

const hot = window.claude?.hot;
if (hot?.ready) hot.ready(boot);
else boot(hot?.data);
