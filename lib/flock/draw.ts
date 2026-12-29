/** Puts the dots on the canvas: their trails, and the ducks they become on text. */
import { TAU } from "./math";

const RADIUS = 2.25; // px
const INK = [27, 26, 23]; // --ink
const ACCENT = [53, 80, 107]; // --accent
const PAPER = [246, 243, 236]; // --bg
const OPACITY = 0.9;
const TRAIL_OPACITY = 0.2;
export const TRAIL = 0.24; // s, the same length on every screen
const TRAIL_POINTS = 48; // enough for TRAIL at 144 Hz

export type Dot = {
  x: number;
  y: number;
  /** 0 a dot, 1 a duck. */
  grown: number;
  tilt: number;
  face: number;
  /** Where it has been, latest first. */
  trail: { x: number; y: number; at: number }[];
};

export function leaveTrail(dot: Dot, now: number) {
  dot.trail.unshift({ x: dot.x, y: dot.y, at: now });
  if (dot.trail.length > TRAIL_POINTS) dot.trail.pop();
}

const mixColor = (a: number[], b: number[], u: number) => a.map((c, i) => c + (b[i] - c) * u);
const css = (color: number[]) => `rgb(${color.map(Math.round).join(", ")})`;

/**
 * A dot that is `grown` 0..1 into a duck, in the current fill color. At 0 it
 * is exactly the dot.
 */
function drawDuck(ctx: CanvasRenderingContext2D, { x, y, grown: g, tilt, face }: Dot, size: number) {
  const mix = (a: number, b: number) => a + (b * size - a) * g;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt * g);
  ctx.beginPath();
  const bodyX = mix(RADIUS, 3.5);
  const bodyY = mix(RADIUS, 2.4);
  ctx.ellipse(0, 0, bodyX, bodyY, 0, 0, Math.PI * 2);
  const headX = face * 2.7 * size * g;
  const headY = -3.2 * size * g;
  const head = mix(RADIUS * 0.7, 1.75);
  ctx.moveTo(headX + head, headY);
  ctx.ellipse(headX, headY, head, head, 0, 0, Math.PI * 2);
  ctx.fill();
  // Neck, beak and tail
  const s = face * size * g;
  const u = size * g;
  ctx.beginPath();
  ctx.moveTo(1.1 * s, -3 * u);
  ctx.lineTo(4 * s, -2.6 * u);
  ctx.lineTo(3.3 * s, 0);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.moveTo(3.9 * s, -4.2 * u);
  ctx.lineTo(6.5 * s, -2.9 * u);
  ctx.lineTo(3.9 * s, -2.3 * u);
  ctx.closePath();
  ctx.moveTo(-1.6 * s, -2 * u);
  ctx.lineTo(-5 * s, -2.5 * u);
  ctx.lineTo(-3 * s, 1 * u);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function createPainter(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  // Only the part drawn last time is cleared.
  let dirty: [number, number, number, number] | null = null;

  return {
    resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * ratio);
      canvas.height = Math.round(window.innerHeight * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      dirty = null;
    },

    /** `tint` 0 is ink, 1 is the accent color. */
    paint(dots: Dot[], now: number, tint: number, duckSize: number) {
      if (dirty) ctx.clearRect(...dirty);
      const color = mixColor(INK, ACCENT, tint);
      const seen = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
      const include = (x: number, y: number) => {
        seen.left = Math.min(seen.left, x);
        seen.top = Math.min(seen.top, y);
        seen.right = Math.max(seen.right, x);
        seen.bottom = Math.max(seen.bottom, y);
      };

      ctx.strokeStyle = css(color);
      ctx.lineWidth = 1;
      ctx.lineCap = "round";
      for (const dot of dots) {
        include(dot.x, dot.y);
        let from: { x: number; y: number } = dot;
        for (const point of dot.trail) {
          const age = (now - point.at) / TRAIL;
          if (age > 1) break;
          ctx.globalAlpha = TRAIL_OPACITY * (1 - age) * (1 - dot.grown);
          ctx.beginPath();
          ctx.moveTo(from.x, from.y);
          ctx.lineTo(point.x, point.y);
          ctx.stroke();
          include(point.x, point.y);
          from = point;
        }
      }

      for (const dot of dots) {
        // A duck is several shapes on top of each other, so it is the same shade but solid.
        const duck = dot.grown > 0;
        ctx.globalAlpha = duck ? 1 : OPACITY;
        ctx.fillStyle = css(duck ? mixColor(PAPER, color, OPACITY) : color);
        if (duck) {
          drawDuck(ctx, dot, duckSize);
        } else {
          ctx.beginPath();
          ctx.arc(dot.x, dot.y, RADIUS, 0, TAU);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      const pad = RADIUS + 4 + (dots.some((dot) => dot.grown > 0) ? 8 * duckSize : 0);
      const left = Math.floor(seen.left - pad);
      const top = Math.floor(seen.top - pad);
      dirty = [left, top, Math.ceil(seen.right + pad) - left, Math.ceil(seen.bottom + pad) - top];
    },
  };
}
