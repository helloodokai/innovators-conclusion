import type { Direction } from "../../domain/board.js";
import type { Controller } from "./controller.js";

const DIRECTIONS: Record<string, Direction> = {
  ArrowUp: "in",
  Escape: "in",
  ArrowDown: "out",
  ArrowLeft: "before",
  ArrowRight: "after",
};

const isTyping = (target: EventTarget | null): boolean =>
  target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement;

export const focusCurrent = (): void =>
  document.querySelector<HTMLElement>('#thoughts [aria-current="true"]')?.focus({ preventScroll: true });

/** Arrow keys walk the rings: up is back towards the problem, down is further out. */
export const watchKeys = (isExploring: () => boolean, control: () => Controller): void => {
  window.addEventListener("keydown", (e) => {
    const direction = DIRECTIONS[e.key];
    if (!direction || !isExploring() || isTyping(e.target)) return;
    e.preventDefault();
    control().move(direction);
    focusCurrent();
  });
};
