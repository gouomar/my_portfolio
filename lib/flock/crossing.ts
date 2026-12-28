/**
 * The crossing: every dot goes to the opposite side of the ring through the
 * same center, at the same time, and no two touch.
 *
 * It is the textbook hard case for moving agents, who usually jam in the
 * middle. Here each one reserves a departure time that keeps its whole path
 * clear of every path already reserved, and keeps to the right, so partners
 * pass each other.
 */
import { clamp, DOTS, ease, STEP, type Point } from "./math";

const WIDE = 56; // px, the ring opens to this radius first
const LANE = 8; // px to the right at the center
const CROSS = 1.3; // s for one dot to cross
const CLEAR = 11; // px kept between any two dots
const OPEN = 0.5; // s
const CLOSE = 0.6; // s

export type Crossing = { departures: number[]; duration: number };

function path(k: number, t: number, departures: number[]): Point {
  const s = ease((t - departures[k]) / CROSS);
  const x = Math.cos(k * STEP);
  const y = Math.sin(k * STEP);
  const side = LANE * Math.sin(Math.PI * s);
  return [WIDE * x * (1 - 2 * s) + y * side, WIDE * y * (1 - 2 * s) - x * side];
}

function collides(a: number, b: number, departures: number[]): boolean {
  const end = Math.max(departures[a], departures[b]) + CROSS;
  for (let t = 0; t <= end; t += 1 / 120) {
    const [ax, ay] = path(a, t, departures);
    const [bx, by] = path(b, t, departures);
    if (Math.hypot(ax - bx, ay - by) < CLEAR) return true;
  }
  return false;
}

/** Takes about 20 ms, so it runs once, when the browser is idle. */
export function planCrossing(): Crossing | null {
  const half = DOTS / 2;
  const departures: number[] = new Array(DOTS).fill(0);
  const reserved: number[] = [];
  // Partners go one after the other: each one ends where the other began.
  const order = Array.from({ length: half }, (_, k) => ((k * 3) % half) + Math.floor((k * 3) / half));
  for (const dot of order.flatMap((k) => [k, k + half])) {
    let clear = false;
    for (let t = 0; t < 6 && !clear; t += 0.02) {
      departures[dot] = t;
      clear = !reserved.some((other) => collides(dot, other, departures));
    }
    if (!clear) return null; // better no crossing than an unsafe one
    reserved.push(dot);
  }
  return { departures, duration: OPEN + Math.max(...departures) + CROSS + CLOSE };
}

/** Where dot k is, t seconds into the crossing of a ring of this radius. */
export function crossingAt({ departures, duration }: Crossing, k: number, t: number, radius: number): Point {
  const x = Math.cos(k * STEP);
  const y = Math.sin(k * STEP);
  if (t < OPEN) {
    const r = radius + (WIDE - radius) * ease(t / OPEN);
    return [x * r, y * r];
  }
  if (t < duration - CLOSE) return path(k, t - OPEN, departures);
  const r = WIDE + (radius - WIDE) * ease(clamp((t - duration + CLOSE) / CLOSE, 0, 1));
  return [-x * r, -y * r];
}
