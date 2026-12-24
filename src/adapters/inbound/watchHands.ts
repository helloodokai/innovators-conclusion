import { type Camera, zoomAt } from "../../domain/camera.js";

const DRAG_STARTS_AT = 6;
type Point = { x: number; y: number };

const spread = ([a, b]: Point[]): number => (a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0);
const middle = (points: Point[]): Point => ({
  x: points.reduce((s, p) => s + p.x, 0) / points.length,
  y: points.reduce((s, p) => s + p.y, 0) / points.length,
});

/** Drag to move, pinch or scroll to zoom. A drag never counts as a click. */
export const watchHands = (host: HTMLElement, read: () => Camera, move: (camera: Camera) => void): void => {
  const fingers = new Map<number, Point>();
  let travelled = 0;

  host.addEventListener("pointerdown", (e) => {
    if (!fingers.size) travelled = 0;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  window.addEventListener("pointermove", (e) => {
    if (!fingers.has(e.pointerId)) return;
    const before = [...fingers.values()];
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const after = [...fingers.values()];
    const [from, to] = [middle(before), middle(after)];
    travelled += Math.hypot(e.movementX, e.movementY);
    if (travelled < DRAG_STARTS_AT) return;
    const camera = read();
    const moved = { ...camera, x: camera.x + to.x - from.x, y: camera.y + to.y - from.y };
    move(after.length === 2 ? zoomAt(moved, to.x, to.y, spread(after) / (spread(before) || 1)) : moved);
  });
  ["pointerup", "pointercancel"].forEach((type) => {
    window.addEventListener(type, (e) => fingers.delete((e as PointerEvent).pointerId));
  });
  host.addEventListener(
    "click",
    (e) => {
      if (travelled >= DRAG_STARTS_AT && e.detail > 0) e.stopPropagation();
    },
    true,
  );
  host.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      move(zoomAt(read(), e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015)));
    },
    { passive: false },
  );
};
