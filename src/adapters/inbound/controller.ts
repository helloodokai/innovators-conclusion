import type { BoardStore, Exporter, Thinker } from "../../ports/ports.js";
import { createDeciding } from "./deciding.js";
import { createExploring } from "./exploring.js";
import { createLibrary } from "./library.js";
import { createMaking } from "./making.js";
import { createSession, type Render } from "./session.js";
import type { State } from "./state.js";

export type Ports = {
  store: BoardStore;
  thinker: Thinker;
  exporter: Exporter;
  newId: () => string;
  now: () => number;
};
export type Controller = ReturnType<typeof createController>;

export const createController = (ports: Ports, render: Render, kept: Partial<State> = {}) => {
  const session = createSession(ports.store, ports.now, render, kept);
  return {
    current: session.current,
    flush: session.flush,
    stop: session.stop,
    ...createLibrary(session, ports.store),
    ...createExploring(session, ports),
    ...createDeciding(session, ports.thinker),
    ...createMaking(session, ports.thinker, ports.exporter),
  };
};
