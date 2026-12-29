/**
 * The duck parade: the flock's dots walk along the tops of the letters of one
 * line of text, in single file. At the end the leader stops, the others close
 * up behind it, and the last one, who was lagging, runs and bumps into them.
 * The bump travels through the queue, they turn around, and walk back.
 *
 * Every duck has a position and a speed along the line, and only ever changes
 * speed gradually. Bumps are soft springs between neighbours, so the ripple is
 * not scripted. index.ts brings the dots to the line, draw.ts draws them.
 */
import { approach, clamp } from "./math";

export type Spot = {
  x: number;
  y: number;
  tilt: number;
  /** -1 looks left, 1 looks right. */
  face: number;
  /** On the letters, not still on the way to them. */
  landed: boolean;
};

export type Line = { block: Element; top: number };

export type Parade = {
  size: number;
  line: Line;
  /** Stop and stand still after the next bump. */
  finish(): void;
  resting(): boolean;
  /** Whether a point is on this line of text. */
  covers(x: number, y: number): boolean;
  /** Advance by dt seconds. False once the text is gone. */
  step(dt: number): boolean;
  /** Where duck i is; they are numbered from left to right. */
  spot(i: number): Spot;
};

// For a duck of size 1, in px and seconds
const SPEED = 62;
const GAP = 15; // between walking ducks
const TOUCH = 10; // between ducks standing in the queue
const LATE = 34; // how far the last one lags
const RUN = 2.7; // times the walking speed
const STRIDE = 12;
const BOB = 1.5;
const BODY = 2.4; // from the middle of the body to the letters
const BUMP = 1300; // stiffness of a bump, 1/s²
const BUMP_LOSS = 9; // 1/s
const TICK = 1 / 240;

/** The line of text under a point, if the point is really on text. */
export function lineAt(x: number, y: number): Line | null {
  const caret = document.caretPositionFromPoint?.(x, y);
  const node = caret?.offsetNode ?? document.caretRangeFromPoint?.(x, y)?.startContainer;
  if (node?.nodeType !== Node.TEXT_NODE) return null;
  const block = node.parentElement?.closest("p, h1, h3, h4, li, dd");
  if (!block) return null;
  const range = document.createRange();
  range.selectNodeContents(node);
  const box = [...range.getClientRects()].find(
    (r) => x >= r.left - 4 && x <= r.right + 4 && y >= r.top && y <= r.bottom,
  );
  return box ? { block, top: box.top - block.getBoundingClientRect().top } : null;
}

export const sameLine = (a: Line, b: Line) => a.block === b.block && Math.abs(a.top - b.top) < 8;

type Letter = { left: number; right: number; top: number };

/** The letters on the line at height y, with the height each one really has. */
function lettersAt(block: Element, y: number) {
  const pen = document.createElement("canvas").getContext("2d");
  const letters: Letter[] = [];
  let font = 0;
  let above = Infinity;
  let below = -Infinity;
  const range = document.createRange();
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); pen && node; node = walker.nextNode()) {
    const text = node.textContent ?? "";
    const style = getComputedStyle(node.parentElement ?? block);
    pen.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    for (let i = 0; i < text.length; i++) {
      if (/\s/.test(text[i])) continue;
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const box = range.getClientRects()[0];
      if (!box || box.width === 0 || y < box.top || y > box.bottom) continue;
      const ink = pen.measureText(style.textTransform === "uppercase" ? text[i].toUpperCase() : text[i]);
      const height = ink.fontBoundingBoxAscent + ink.fontBoundingBoxDescent;
      const baseline = box.top + (box.height - height) / 2 + ink.fontBoundingBoxAscent;
      font = Math.max(font, parseFloat(style.fontSize));
      above = Math.min(above, box.top);
      below = Math.max(below, box.bottom);
      letters.push({ left: box.left, right: box.right, top: baseline - ink.actualBoundingBoxAscent });
    }
  }
  return { letters: letters.sort((a, b) => a.left - b.left), font, above, below };
}

/** One height per pixel along the letters, rounded into a path that is pleasant to walk. */
function pathOver(letters: Letter[], soft: number): Float32Array {
  const left = letters[0].left;
  const n = Math.ceil(letters[letters.length - 1].right - left) + 1;
  const roof = new Float32Array(n);
  let k = 0;
  for (let p = 0; p < n; p++) {
    const x = left + p;
    while (k < letters.length - 1 && letters[k + 1].left <= x) k++;
    const here = letters[k];
    const next = letters[k + 1];
    // Between words, slope from one letter to the next.
    const u = next && x > here.right ? (x - here.right) / Math.max(next.left - here.right, 1) : 0;
    roof[p] = here.top + (next ? (next.top - here.top) * u : 0);
  }
  const reach = Math.ceil(soft * 2.5);
  const path = new Float32Array(n);
  for (let p = 0; p < n; p++) {
    let sum = 0;
    let weight = 0;
    for (let d = -reach; d <= reach; d++) {
      const at = clamp(p + d, 0, n - 1);
      // The higher neighbour counts, so feet do not sink into tall letters.
      const y = Math.min(roof[at], roof[Math.max(at - 2, 0)], roof[Math.min(at + 2, n - 1)]);
      const w = Math.exp((-d * d) / (2 * soft * soft));
      sum += y * w;
      weight += w;
    }
    path[p] = sum / weight;
  }
  return path;
}

/** Walk around `x`, or, if it is null, come in from the left and stop after one crossing. */
export function planParade(line: Line, x: number | null, y: number, n: number): Parade | null {
  const { block } = line;
  const { letters, font, above, below } = lettersAt(block, y);
  if (!letters.length) return null;
  const size = clamp(font / 16, 1, 1.6);
  const left = letters[0].left;
  const path = pathOver(letters, 4.5 * size);
  const length = path.length - 1;
  const touch = Math.min(TOUCH * size, (length - 24) / (n - 1));
  if (touch < 7) return null; // too short for a queue
  const speed = SPEED * Math.sqrt(size);
  const gap = Math.max(touch * 1.15, Math.min(GAP * size, length / (n - 1)));
  const late = LATE * size;

  const home = block.getBoundingClientRect();
  let dx = 0;
  let dy = 0;

  const at = new Float64Array(n); // px along the line
  const v = new Float64Array(n);
  const face = new Float64Array(n).fill(1);
  let way: 1 | -1 = 1;
  let once = x === null;
  if (x === null) {
    for (let i = 0; i < n; i++) at[i] = -(n - 1 - i) * gap - 12;
    v.fill(speed);
  } else {
    // Join the line around the pointer and leave toward the longer side.
    const half = (gap * (n - 1)) / 2;
    const middle = clamp(x - left, Math.min(half, length / 2), Math.max(length - half, length / 2));
    const step = Math.min(gap, length / (n - 1));
    for (let i = 0; i < n; i++) at[i] = middle + (i - (n - 1) / 2) * step;
    way = middle < length / 2 ? 1 : -1;
    face.fill(way);
  }

  let noticed = 0; // s since the late one could see the queue
  let bumped = false;
  let calm = 0;
  let rest = false;

  const tick = (h: number) => {
    const front = way > 0 ? n - 1 : 0;
    const back = n - 1 - front;
    const room = way * ((way > 0 ? length : 0) - at[front]); // px left for the leader
    const closing = room < gap;
    let busy = false;

    for (let i = 0; i < n; i++) {
      const pace = way * v[i];
      const space = i === front ? 0 : way * (at[i + way] - at[i]);
      let want: number;
      if (i === front) want = Math.min(speed, 4.5 * room);
      else if (i === back) {
        if (space <= touch + 0.5 && closing) bumped = true;
        if (bumped) want = clamp(5 * (space - touch), -20, speed);
        else if (noticed > 0.18) want = speed * RUN;
        else want = clamp(speed + 5 * (space - gap - late), 0, speed * 1.1);
      } else if (closing) want = clamp(5 * (space - touch), -20, speed);
      else want = clamp(speed + 12 * (space - gap), 0, speed * 1.2);
      v[i] += way * clamp((want - pace) * 8, -900, 900) * h;
      if (Math.abs(v[i]) > 4) busy = true;
    }
    for (let i = 0; i < n - 1; i++) {
      const over = touch - (at[i + 1] - at[i]);
      if (over <= 0) continue;
      const push = Math.max(0, over * BUMP - (v[i + 1] - v[i]) * BUMP_LOSS) * h;
      v[i] -= push;
      v[i + 1] += push;
    }
    for (let i = 0; i < n; i++) {
      at[i] += v[i] * h;
      // They turn their head when they really move the other way.
      if (Math.abs(v[i]) > 9 && way * v[i] > 0) face[i] += (way - face[i]) * approach(9, h);
    }

    const second = back + way;
    if (closing && room < 4 && Math.abs(v[second]) < 9) noticed += h;
    calm = bumped && !busy ? calm + h : 0;
    if (calm > 0.35) {
      if (once) rest = true;
      else way = way > 0 ? -1 : 1;
      noticed = calm = 0;
      bumped = false;
    }
  };

  return {
    size,
    line,
    finish() {
      once = true;
    },
    resting: () => rest,
    covers: (px, py) =>
      px >= left + dx - 12 && px <= left + length + dx + 12 && py >= above + dy - 3 && py <= below + dy + 3,
    step(dt) {
      if (!block.isConnected) return false;
      const box = block.getBoundingClientRect();
      dx = box.left - home.left;
      dy = box.top - home.top;
      if (!rest) for (let t = dt; t > 1e-6; t -= TICK) tick(Math.min(t, TICK));
      return true;
    },
    spot(i) {
      const s = at[i];
      const p = clamp(s, 0, length - 0.001);
      const k = Math.floor(p);
      const slope = path[Math.min(k + 1, length)] - path[k];
      const effort = clamp(Math.abs(v[i]) / speed, 0, 1.3);
      const stride = STRIDE * size;
      const before = Math.max(-s, 0); // still in the air, gliding down to the first letter
      return {
        x: left + s + dx,
        y:
          path[k] + slope * (p - k) + dy - BODY * size - before * before * 0.0022 -
          Math.sin((Math.PI * s) / stride) ** 2 * BOB * size * effort,
        tilt: Math.atan(slope) * 0.6 + Math.sin((Math.PI * s) / stride) * 0.09 * effort,
        face: face[i],
        landed: s > -3,
      };
    },
  };
}
