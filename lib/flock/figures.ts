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

const polar = (r: number, a: number): Point => [Math.cos(a) * r, Math.sin(a) * r];

export const FIGURES: Record<string, Figure> = {
  star: {
    points: Array.from({ length: DOTS }, (_, k) => polar(k % 2 ? 30 : 56, k * STEP - TAU / 4)),
    turns: true,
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
