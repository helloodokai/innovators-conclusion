import type { Spot } from "./layout.js";

export type Camera = { x: number; y: number; zoom: number };
export type Frame = { width: number; height: number; top: number; bottom: number };

const MARGIN = 18;
const MAX_ZOOM = 1.1;
const MIN_ZOOM = 0.2;

const clamp = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, n));

/** Where the origin lands on screen, and how big, so that every spot is inside the free area. */
export const fit = (spots: readonly Spot[], frame: Frame, minZoom: number): Camera => {
  const left = Math.min(...spots.map((s) => s.x - s.r)) - MARGIN;
  const right = Math.max(...spots.map((s) => s.x + s.r)) + MARGIN;
  const top = Math.min(...spots.map((s) => s.y - s.r)) - MARGIN;
  const bottom = Math.max(...spots.map((s) => s.y + s.r)) + MARGIN;
  const free = frame.height - frame.top - frame.bottom;
  const zoom = clamp(Math.min(frame.width / (right - left), free / (bottom - top)), minZoom, MAX_ZOOM);
  const spill = Math.max(0, (bottom - top) * zoom - free) / 2;
  return {
    x: frame.width / 2 - ((left + right) / 2) * zoom,
    y: frame.top + free / 2 + spill - ((top + bottom) / 2) * zoom,
    zoom,
  };
};

export const zoomAt = (camera: Camera, px: number, py: number, factor: number): Camera => {
  const zoom = clamp(camera.zoom * factor, MIN_ZOOM, 2);
  const k = zoom / camera.zoom;
  return { x: px - (px - camera.x) * k, y: py - (py - camera.y) * k, zoom };
};
