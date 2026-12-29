/**
 * The figures the dots draw while the mouse rests on an empty spot.
 *
 * No two dots of a figure may be closer than 1.5 * MIN_GAP. Then no two meet
 * on the way to another figure either: `pair` never lets two dots swap sides,
 * and that alone keeps them at 1 / sqrt(2) of that distance.
 */
import { DOTS, rotate, STEP, TAU, type Point } from "./math";

export type Figure = {
  points: Point[];
  /** Keeps turning. The others stay upright and only sway. */
  turns?: boolean;
};

/** Twelve points at equal distances along a curve, u from 0 to 1. */
function along(curve: (u: number) => Point, closed: boolean, offset = 0): Point[] {
  const samples = Array.from({ length: 1201 }, (_, i) => curve(i / 1200));
  const lengths = [0];
  for (let i = 1; i < samples.length; i++) {
    const [a, b] = [samples[i - 1], samples[i]];
    lengths.push(lengths[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const total = lengths[lengths.length - 1];
  return Array.from({ length: DOTS }, (_, k) => {
    const goal = ((k + offset) / (closed ? DOTS : DOTS - 1)) * total;
    return samples[Math.max(0, lengths.findIndex((l) => l >= goal - 1e-6))];
  });
}

const polar = (r: number, a: number): Point => [Math.cos(a) * r, Math.sin(a) * r];

/** Points from one angle to another on a circle, ends included. */
const arc = ([x, y]: Point, r: number, from: number, to: number, count: number): Point[] =>
  Array.from({ length: count }, (_, k) => {
    const [px, py] = polar(r, from + ((to - from) * k) / (count - 1));
    return [x + px, y + py];
  });

export const FIGURES: Record<string, Figure> = {
  star: {
    points: Array.from({ length: DOTS }, (_, k) => polar(k % 2 ? 30 : 56, k * STEP - TAU / 4)),
    turns: true,
  },
  heart: {
    points: along((u) => {
      const a = u * TAU;
      const y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
      return [3.1 * 16 * Math.sin(a) ** 3, -3.1 * (y + 2)];
    }, true),
  },
  infinity: {
    // Half a step off, so that no dot sits where the line crosses itself.
    points: along((u) => {
      const a = u * TAU;
      const d = 1 + Math.sin(a) ** 2;
      return [(68 * Math.cos(a)) / d, (80 * Math.sin(a) * Math.cos(a)) / d];
    }, true, 0.5),
  },
  spiral: {
    points: along((u) => polar(6 + 52 * u, u * TAU * 1.9), false),
    turns: true,
  },
  cube: {
    // Two squares, and the middle of the edges that join them.
    points: [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([x, y]): Point[] =>
      [0, 0.5, 1].map((far): Point => [x * 28 - 17 + far * 34, y * 28 + 17 - far * 34]),
    ),
  },
  wave: {
    points: along((u) => [(u - 0.5) * 140, Math.sin(u * TAU * 1.5) * 27], false),
  },
  pinwheel: {
    points: Array.from({ length: DOTS }, (_, k) => {
      const out = k % 4;
      return polar(14 + out * 15, Math.floor(k / 4) * (TAU / 3) + out * 0.42);
    }),
    turns: true,
  },
  moon: {
    points: [
      ...arc([0, 0], 50, 0.8, TAU - 0.8, 8),
      ...arc([30, 0], 36, TAU - 1.44, 1.44, 6).slice(1, 5),
    ].map((p) => rotate(p, -0.4)),
  },
  diamond: {
    points: [
      [-30, -34], [-10, -34], [10, -34], [30, -34],
      [-54, -9], [0, -9], [54, -9],
      [-36, 11], [36, 11], [-18, 31], [18, 31], [0, 51],
    ],
  },
};

/** Where a figure's points are after t seconds. */
export function figureAt({ points, turns }: Figure, t: number): Point[] {
  const angle = turns ? t * 0.25 : Math.sin(t * 0.8) * 0.1;
  return points.map((p) => rotate(p, angle));
}

/** Who goes where with little travel: dot k goes to `to[result[k]]`. */
export function pair(from: Point[], to: Point[]): number[] {
  const goal = from.map((_, k) => k);
  const cost = (k: number, g: number) => (from[k][0] - to[g][0]) ** 2 + (from[k][1] - to[g][1]) ** 2;
  for (let better = true; better; ) {
    better = false;
    for (let i = 0; i < goal.length; i++) {
      for (let j = i + 1; j < goal.length; j++) {
        if (cost(i, goal[j]) + cost(j, goal[i]) < cost(i, goal[i]) + cost(j, goal[j]) - 1e-6) {
          [goal[i], goal[j]] = [goal[j], goal[i]];
          better = true;
        }
      }
    }
  }
  return goal;
}
