export type Point = [number, number];

export const DOTS = 12; // even: in the crossing, everyone has a partner opposite
export const MIN_GAP = 10; // px between two dots
export const TAU = Math.PI * 2;
export const STEP = TAU / DOTS;

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** 0..1 to 0..1, with no speed and no acceleration at both ends. */
export const ease = (s: number) => {
  const c = clamp(s, 0, 1);
  return c * c * c * (c * (c * 6 - 15) + 10);
};

/** How much of the way to a target to go in dt, for a smooth approach. */
export const approach = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

export const rotate = ([x, y]: Point, angle: number): Point => {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [x * c - y * s, x * s + y * c];
};
