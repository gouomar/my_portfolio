/**
 * Checks that the dots never touch: in each figure, on the way from any figure
 * to any other, and during the crossing.
 * Run with `pnpm check:flock` after editing lib/flock.
 */
import { crossingAt, planCrossing } from "../lib/flock/crossing";
import { FIGURES, figureAt, pair, type Figure } from "../lib/flock/figures";
import { DOTS, ease, MIN_GAP, STEP, type Point } from "../lib/flock/math";

const RING = 34; // px, as in lib/flock/index.ts
let failures = 0;

function closest(dots: Point[]): number {
  let gap = Infinity;
  dots.forEach(([x, y], i) => {
    for (const [u, v] of dots.slice(i + 1)) gap = Math.min(gap, Math.hypot(x - u, y - v));
  });
  return gap;
}

function report(name: string, gap: number) {
  const ok = gap >= MIN_GAP;
  if (!ok) failures++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name.padEnd(10)} closest ${gap.toFixed(1)} px`);
}

const ring: Figure = {
  points: Array.from({ length: DOTS }, (_, k): Point => [Math.cos(k * STEP) * RING, Math.sin(k * STEP) * RING]),
  turns: true,
};
const figures = Object.entries({ ring, ...FIGURES });

for (const [name, from] of figures) {
  let gap = closest(from.points);
  for (const [other, to] of figures) {
    if (other === name) continue;
    for (let t = 0; t < 26; t += 1.3) {
      const goal = pair(figureAt(from, t), figureAt(to, t));
      for (let s = 0; s <= 1; s += 0.02) {
        const a = figureAt(from, t + s * 1.5);
        const b = figureAt(to, t + s * 1.5);
        const u = ease(s);
        gap = Math.min(
          gap,
          closest(a.map(([x, y], k): Point => [x + (b[goal[k]][0] - x) * u, y + (b[goal[k]][1] - y) * u])),
        );
      }
    }
  }
  report(name, gap);
}

const plan = planCrossing();
let gap = plan ? Infinity : 0;
for (let t = 0; plan && t <= plan.duration; t += 1 / 240) {
  gap = Math.min(gap, closest(Array.from({ length: DOTS }, (_, k) => crossingAt(plan, k, t, RING))));
}
report("crossing", gap);
process.exit(failures ? 1 : 0);
