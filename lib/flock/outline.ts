/** Framing a link or a button: twelve places around it, clear of its text. */
import { DOTS, MIN_GAP, type Point } from "./math";

const FRAMED = "a, button, summary";
const MAX_WIDTH = 380; // px
const MAX_HEIGHT = 72;
const PADDING = 6;
/** The shortest outline on which dots keep their distance around a corner. */
const MIN_LENGTH = DOTS * MIN_GAP * Math.SQRT2 + 2;

/** A link or button, and which of its lines if it wraps. */
export type Target = { element: Element; line: number };

export function targetAt(under: Element | null, x: number, y: number): Target | null {
  const element = under?.closest(FRAMED);
  if (!element) return null;
  const lines = [...element.getClientRects()];
  const inside = (r: DOMRect) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  const line = Math.max(0, lines.findIndex(inside));
  const box = lines[line];
  return box && box.width <= MAX_WIDTH && box.height <= MAX_HEIGHT ? { element, line } : null;
}

/** The places now, after walking `walked` px along the outline. It follows scrolling. */
export function outline({ element, line }: Target, walked: number): Point[] | null {
  const box = element.isConnected ? element.getClientRects()[line] : undefined;
  if (!box) return null;
  const pad = Math.max(PADDING, (MIN_LENGTH / 2 - box.width - box.height) / 4);
  const [x, y, w, h] = [box.left - pad, box.top - pad, box.width + pad * 2, box.height + pad * 2];
  const total = 2 * (w + h);
  return Array.from({ length: DOTS }, (_, k): Point => {
    const d = (walked + (k / DOTS) * total) % total;
    if (d < w) return [x + d, y];
    if (d < w + h) return [x + w, y + d - w];
    if (d < 2 * w + h) return [x + 2 * w + h - d, y + h];
    return [x, y + total - d];
  });
}
