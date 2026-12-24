import { err, ok } from "../../domain/result.js";
import type { Exporter } from "../../ports/ports.js";
import { use } from "./claudeRuntime.js";

export const createBrowserExporter = (): Exporter => ({
  copy: async (text) =>
    navigator.clipboard.writeText(text).then(
      () => ok(null),
      () => err("Your browser blocked copying. Select the text and copy it by hand."),
    ),
  download: async (filename, data) => {
    const downloads = await use("downloads");
    if (!downloads) return err("Downloads aren't available here. Use Copy instead.");
    return downloads.save({ filename, data }).then(
      () => ok(null),
      () => err("The download was cancelled."),
    );
  },
});
