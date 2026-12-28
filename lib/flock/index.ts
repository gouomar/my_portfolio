/**
 * Twelve dots that follow the mouse. What they do depends on what it finds:
 *
 * - an empty spot: they ring it, cross through its center all at once
 *   (crossing.ts), then draw one figure after another (figures.ts)
 * - a link or a button: they frame it (outline.ts)
 * - a line of text: they walk on the letters as ducks (ducks.ts)
 *
 * Two dots never touch, except the ducks, who bump into each other on purpose.
 * Nothing is drawn while nothing moves.
 */
import { crossingAt, planCrossing, type Crossing } from "./crossing";
import { createPainter, leaveTrail, TRAIL, type Dot } from "./draw";
import { lineAt, planParade, sameLine, type Line, type Parade } from "./ducks";
import { FIGURES, figureAt, pair } from "./figures";
import { approach, clamp, DOTS, ease, MIN_GAP, rotate, STEP, type Point } from "./math";
import { outline, targetAt, type Target } from "./outline";

export type Flock = {
  setActive(active: boolean): void;
  destroy(): void;
};

// Distances are px, times s, speeds px/s, forces px/s².

// Following
const POINTER: Point = [4, 7]; // from the tip of the arrow to its middle
const SPEED = 210;
const FORCE = 560; // limits every start, stop and turn: this is what makes it smooth
const BRAKE_AT = 130;
const PERSONAL_SPACE = 15;
const PUSH = 2600;
const PACE = [1, 0.92, 1.08, 0.96, 1.04, 0.9, 1.02, 0.94, 1.06, 0.98, 0.91, 1.05];

// The ring
const RING = 34; // radius
const JOIN_AT = RING + 18; // the flock's middle is this close: make a ring
const LEAVE_AT = 130; // and this far: follow again
const ORBIT = 0.55; // rad/s
const ORBIT_FOR = 2.4;
const DRIFT = 0.12; // rad/s
const REST_AFTER = 45; // a mouse left alone: everything comes to a stop
const EARNED_AFTER = 1; // following this long earns a crossing

// Figures
const FIGURE_FOR = 3.2;
const MORPH_FOR = 1.5;

// Framing
const DWELL = 0.08; // so that sweeping past links stays calm
const FRAME_SPEED = 900;
const FRAME_FORCE = 10000;
const FRAME_WALK = 7;

// Walking on text
const LOOK_EVERY = 0.08; // two looks in a row at the same line, and they go
const LEAVE_AFTER = 0.3; // more than it takes to cross the space between two lines
const JOIN_SPEED = 620;
const JOIN_FORCE = 3000;
const GREET_AFTER = 400; // ms

type Agent = Dot & {
  vx: number;
  vy: number;
  pace: number;
  /** Its place in the ring, figure, frame or line. */
  place: number;
  /** Its place in the next figure. */
  next: number;
  /** How far it still is from its place, and how fast that changes. */
  dx: number;
  dy: number;
  dvx: number;
  dvy: number;
};

type Mode = "follow" | "ring" | "crossing" | "figure" | "frame" | "parade";

/** Never more than `limit` long. */
function limited(x: number, y: number, limit: number): Point {
  const length = Math.hypot(x, y);
  return length > limit ? [(x * limit) / length, (y * limit) / length] : [x, y];
}

function shuffled<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** `greet` is text the ducks cross once on arrival, before the mouse moves. */
export function createFlock(canvas: HTMLCanvasElement, greet: Element | null): Flock {
  const ctx = canvas.getContext("2d");
  if (!ctx) return { setActive() {}, destroy() {} };
  const painter = createPainter(canvas, ctx);

  // They wait just outside the page, on the right.
  const agents: Agent[] = PACE.map((pace, i) => ({
    x: window.innerWidth + 24 + (i % 4) * 16,
    y: window.innerHeight * 0.66 + Math.floor(i / 4) * 16 + (i % 4) * 5,
    vx: 0,
    vy: 0,
    pace,
    place: i,
    next: i,
    dx: 0,
    dy: 0,
    dvx: 0,
    dvy: 0,
    grown: 0,
    tilt: 0,
    face: 1,
    trail: [],
  }));

  let mode: Mode = "follow";
  let active = true;
  let raf = 0;
  let last = 0; // ms, the previous frame
  let now = 0; // s of animation so far
  let lastMotion = 0;

  // The mouse
  const mouse = { x: 0, y: 0 };
  let seen = false;
  let moved = false; // since the last frame
  let still = 0; // s since it moved

  // The ring
  let turn = 0;
  let spin = 0;
  let following = 0;
  let earned = false;

  // The crossing and the figures happen around a fixed point
  let crossing: Crossing | null = null;
  let middle: Point = [0, 0];
  let since = 0; // s since the crossing, or the current figure or change, began
  let figure = "ring";
  let nextFigure: string | null = null;
  let upcoming: string[] = [];
  let figureClock = 0;

  // The frame
  let target: Target | null = null;
  let aimed = 0; // s
  let walked = 0;
  let walkSpeed = 0;
  let tint = 0;

  // The ducks
  let parade: Parade | null = null;
  let greeting = false;
  let glimpse: Line | null = null; // text seen once under the mouse
  let looks = 0; // since the mouse moved
  let sinceLook = 0;
  let offLine = 0;
  let duckSize = 1;
  let maxPush = Infinity; // ducks stand close, so they spread out gently when they leave

  const place = (agent: Agent, x: number, y: number, dt: number) => {
    // The speed is kept up to date, so that whatever comes next starts smoothly.
    agent.vx = (x - agent.x) / dt;
    agent.vy = (y - agent.y) / dt;
    agent.x = x;
    agent.y = y;
  };

  const follow = () => {
    mode = "follow";
    following = 0;
  };

  // ── Taking places ─────────────────────────────────────────────────────

  /** Go around a point in the order they already stand; the ring turns to meet them. */
  const joinRing = () => {
    mode = "ring";
    const angle = (a: Agent) => Math.atan2(a.y - mouse.y, a.x - mouse.x);
    let x = 0;
    let y = 0;
    [...agents]
      .sort((a, b) => angle(a) - angle(b))
      .forEach((agent, k) => {
        agent.place = k;
        x += Math.cos(angle(agent) - k * STEP);
        y += Math.sin(angle(agent) - k * STEP);
      });
    turn = Math.atan2(y, x);
  };

  const joinFrame = (spots: Point[]) => {
    mode = "frame";
    const goal = pair(agents.map((a): Point => [a.x, a.y]), spots);
    agents.forEach((agent, k) => (agent.place = goal[k]));
  };

  const joinLine = (line: Line, x: number | null, y: number): boolean => {
    const planned = planParade(line, x, y, DOTS);
    if (!planned) return false;
    parade = planned;
    mode = "parade";
    offLine = 0;
    duckSize = planned.size;
    [...agents]
      .sort((a, b) => a.x - b.x)
      .forEach((agent, i) => {
        const spot = planned.spot(i);
        agent.place = i;
        agent.dx = agent.x - spot.x;
        agent.dy = agent.y - spot.y;
        agent.dvx = agent.vx;
        agent.dvy = agent.vy;
      });
    return true;
  };

  const startCrossing = () => {
    mode = "crossing";
    middle = [mouse.x, mouse.y];
    since = 0;
    spin = 0;
    earned = false;
  };

  const startFigures = () => {
    mode = "figure";
    middle = [mouse.x, mouse.y];
    figure = "ring";
    nextFigure = null;
    since = FIGURE_FOR - 0.4; // the ring has been there long enough
    for (const agent of agents) {
      const [x, y] = figurePlaces("ring")[agent.place];
      agent.dx = agent.x - x;
      agent.dy = agent.y - y;
    }
  };

  const ringPlaces = (): Point[] =>
    agents.map((_, k) => [Math.cos(turn + k * STEP) * RING, Math.sin(turn + k * STEP) * RING]);

  const figurePlaces = (name: string): Point[] =>
    (name === "ring" ? ringPlaces() : figureAt(FIGURES[name], figureClock)).map(([x, y]) => [
      middle[0] + x,
      middle[1] + y,
    ]);

  const pickFigure = (): string | null => {
    if (still > REST_AFTER) return figure === "ring" ? null : "ring";
    // All of them once, before any comes back.
    if (!upcoming.length) upcoming = shuffled(Object.keys(FIGURES).filter((name) => name !== figure));
    return upcoming.pop() ?? null;
  };

  // ── Deciding what to do ───────────────────────────────────────────────

  const decideFrame = (dt: number): Point[] | null => {
    aimed += dt;
    const walkTo = target && still < REST_AFTER ? FRAME_WALK : 0;
    walkSpeed += (walkTo - walkSpeed) * approach(2, dt);
    if (!walkTo && walkSpeed < 0.05) walkSpeed = 0;
    walked += walkSpeed * dt;

    const spots = target && aimed > DWELL ? outline(target, walked) : null;
    if (spots && mode !== "frame") joinFrame(spots);
    else if (!spots && mode === "frame") follow();

    const goal = spots ? 1 : 0;
    tint += (goal - tint) * approach(7, dt);
    if (Math.abs(goal - tint) < 0.01) tint = goal;
    return spots;
  };

  const decideParade = (dt: number) => {
    if (mode !== "parade") parade = null;
    sinceLook += dt;
    if (seen) {
      const x = mouse.x - POINTER[0];
      const y = mouse.y - POINTER[1];
      const on = parade?.covers(x, y) ?? false;
      offLine = on ? 0 : offLine + dt;
      if (on) {
        greeting = false;
        if (still > REST_AFTER) parade?.finish();
      } else if (!target && looks < 3 && sinceLook > LOOK_EVERY) {
        const line = lineAt(x, y);
        if (line && glimpse && sameLine(line, glimpse)) joinLine(line, x, y);
        glimpse = line;
        looks++;
        sinceLook = 0;
      }
      if (offLine > LEAVE_AFTER && (!greeting || parade?.resting())) parade = null;
    }
    if (parade && !parade.step(dt)) parade = null;
    if (!parade) greeting = false;
    if (!parade && mode === "parade") {
      follow();
      maxPush = 0.1;
    }
  };

  const decideRing = (dt: number) => {
    const x = agents.reduce((sum, a) => sum + a.x, 0) / DOTS;
    const y = agents.reduce((sum, a) => sum + a.y, 0) / DOTS;
    const away = Math.hypot(mouse.x - x, mouse.y - y);
    if (mode === "follow") {
      following += dt;
      if (following > EARNED_AFTER) earned = true;
      if (away < JOIN_AT) {
        still = 0;
        joinRing();
      }
    } else if (mode === "ring" && away > LEAVE_AT) follow();
    else if (mode === "crossing" && Math.hypot(mouse.x - middle[0], mouse.y - middle[1]) > LEAVE_AT) follow();
    else if (mode === "figure" && moved) joinRing();

    // A lively orbit, then a slow drift, then nothing. Always eased, never cut.
    let goal = 0;
    if (mode === "ring" && still < ORBIT_FOR) goal = ORBIT;
    else if ((mode === "ring" || mode === "figure") && still < REST_AFTER) goal = DRIFT;
    spin += (goal - spin) * approach(goal > spin ? 3 : 1.1, dt);
    if (!goal && spin < 0.003) spin = 0;
    turn += spin * dt;

    if (mode === "ring" && still > ORBIT_FOR && still < REST_AFTER && Math.abs(spin - DRIFT) < 0.02) {
      if (earned && crossing) startCrossing();
      else startFigures();
    }
  };

  // ── Moving ────────────────────────────────────────────────────────────

  const moveCrossing = (plan: Crossing, dt: number) => {
    since += dt;
    for (const agent of agents) {
      const [x, y] = rotate(crossingAt(plan, agent.place, Math.min(since, plan.duration), RING), turn);
      place(agent, middle[0] + x, middle[1] + y, dt);
    }
    if (since < plan.duration) return;
    for (const agent of agents) agent.place = (agent.place + DOTS / 2) % DOTS;
    startFigures();
  };

  const moveFigure = (dt: number) => {
    figureClock += dt;
    since += dt;
    if (!nextFigure && since > FIGURE_FOR) {
      nextFigure = pickFigure();
      if (nextFigure) {
        const goal = pair(figurePlaces(figure), figurePlaces(nextFigure));
        for (const agent of agents) agent.next = goal[agent.place];
        since = 0;
      }
    } else if (nextFigure && since > MORPH_FOR) {
      for (const agent of agents) agent.place = agent.next;
      figure = nextFigure;
      nextFigure = null;
      since = 0;
    }

    const from = figurePlaces(figure);
    const to = nextFigure ? figurePlaces(nextFigure) : from;
    const u = nextFigure ? ease(since / MORPH_FOR) : 0;
    for (const agent of agents) {
      const [ax, ay] = from[agent.place];
      const [bx, by] = to[nextFigure ? agent.next : agent.place];
      // What was left from the ring fades out.
      agent.dx -= agent.dx * approach(8, dt);
      agent.dy -= agent.dy * approach(8, dt);
      place(agent, ax + (bx - ax) * u + agent.dx, ay + (by - ay) * u + agent.dy, dt);
    }
  };

  const moveParade = (line: Parade, dt: number) => {
    for (const agent of agents) {
      const spot = line.spot(agent.place);
      // Arrive at its place: speed up gently, brake early.
      const away = Math.hypot(agent.dx, agent.dy) || 1;
      const speed = Math.min(6 * away, JOIN_SPEED, Math.sqrt(JOIN_FORCE * away));
      const blend = Math.min(16 * dt, 1);
      const [ax, ay] = limited(
        ((-agent.dx / away) * speed - agent.dvx) * blend,
        ((-agent.dy / away) * speed - agent.dvy) * blend,
        JOIN_FORCE * dt,
      );
      agent.dvx += ax;
      agent.dvy += ay;
      agent.dx += agent.dvx * dt;
      agent.dy += agent.dvy * dt;
      agent.tilt = spot.tilt;
      agent.face = spot.face;
      place(agent, spot.x + agent.dx, spot.y + agent.dy, dt);
    }
  };

  /** Following, ringing and framing: everyone steers for itself. */
  const steer = (spots: Point[] | null, dt: number) => {
    for (const agent of agents) {
      let want: Point;
      if (spots) {
        const [x, y] = spots[agent.place];
        want = [(x - agent.x) * 10, (y - agent.y) * 10];
      } else if (mode === "follow") {
        const dx = mouse.x - agent.x;
        const dy = mouse.y - agent.y;
        const away = Math.hypot(dx, dy) || 1;
        const speed = SPEED * agent.pace * clamp((away - RING / 2) / BRAKE_AT, 0, 1);
        want = [(dx / away) * speed, (dy / away) * speed];
      } else {
        // Its place in the ring, plus the speed at which the ring turns.
        const angle = turn + agent.place * STEP;
        const [x, y] = [Math.cos(angle) * RING, Math.sin(angle) * RING];
        want = [(mouse.x + x - agent.x) * 4 - y * spin, (mouse.y + y - agent.y) * 4 + x * spin];
      }

      if (!spots) {
        for (const other of agents) {
          const dx = agent.x - other.x;
          const dy = agent.y - other.y;
          const away = Math.hypot(dx, dy);
          if (away === 0 || away > PERSONAL_SPACE) continue;
          const push = PUSH * (1 / away - 1 / PERSONAL_SPACE);
          want[0] += (dx / away) * push;
          want[1] += (dy / away) * push;
        }
      }

      const [ax, ay] = limited(want[0] - agent.vx, want[1] - agent.vy, (spots ? FRAME_FORCE : FORCE) * dt);
      const speed = Math.hypot(agent.vx + ax, agent.vy + ay);
      // Leaving a frame, the extra speed fades.
      const top = spots ? FRAME_SPEED : Math.max(SPEED * agent.pace * 1.15, speed * Math.exp(-6 * dt));
      [agent.vx, agent.vy] = limited(agent.vx + ax, agent.vy + ay, top);
    }
    for (const agent of agents) {
      agent.x += agent.vx * dt;
      agent.y += agent.vy * dt;
    }
  };

  /** The rule behind everything: no two dots closer than MIN_GAP. */
  const keepApart = () => {
    maxPush = maxPush < MIN_GAP ? maxPush * 1.12 : Infinity;
    for (let pass = 0, clear = false; pass < 8 && !clear; pass++) {
      clear = true;
      for (let i = 0; i < DOTS; i++) {
        for (let j = i + 1; j < DOTS; j++) {
          const [a, b] = [agents[i], agents[j]];
          if (parade && a.grown > 0 && b.grown > 0) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const away = Math.hypot(dx, dy) || 1e-6;
          if (away >= MIN_GAP) continue;
          clear = false;
          const push = Math.min((MIN_GAP - away) / 2, maxPush) / away;
          a.x -= dx * push;
          a.y -= dy * push;
          b.x += dx * push;
          b.y += dy * push;
        }
      }
    }
  };

  /** A dot becomes a duck as it touches the letters, and a dot again as it leaves. */
  const growDucks = (dt: number) => {
    for (const agent of agents) {
      const spot = parade?.spot(agent.place);
      if (spot) {
        // Whoever was pushed aside in the air carries on from there.
        agent.dx = agent.x - spot.x;
        agent.dy = agent.y - spot.y;
      }
      const goal = spot?.landed && Math.hypot(agent.dx, agent.dy) < 12 ? 1 : 0;
      agent.grown += (goal - agent.grown) * approach(goal ? 8 : 10, dt);
      if (Math.abs(goal - agent.grown) < 0.01) agent.grown = goal;
    }
  };

  const frame = (time: number) => {
    const dt = clamp((time - last) / 1000, 0.001, 1 / 30);
    last = time;
    now += dt;
    still += dt;

    const spots = decideFrame(dt);
    decideParade(dt);
    decideRing(dt);
    moved = false;

    if (mode === "crossing" && crossing) moveCrossing(crossing, dt);
    else if (mode === "figure") moveFigure(dt);
    else if (mode === "parade" && parade) moveParade(parade, dt);
    else steer(spots, dt);
    keepApart();
    growDucks(dt);

    for (const agent of agents) leaveTrail(agent, now);
    painter.paint(agents, now, tint, duckSize);

    if (agents.some((a) => Math.hypot(a.vx, a.vy) > 0.4)) lastMotion = now;
    const busy =
      spin > 0 ||
      walkSpeed > 0 ||
      (tint > 0 && tint < 1) ||
      mode === "crossing" ||
      (parade !== null && !parade.resting()) ||
      agents.some((a) => a.grown !== (parade ? 1 : 0)) ||
      now - lastMotion < TRAIL + 0.05;
    // Before the first mouse move there is nowhere to go.
    raf = busy && (seen || parade) ? requestAnimationFrame(frame) : 0;
  };

  const wake = () => {
    if (raf || !active) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };

  // ── Listening ─────────────────────────────────────────────────────────

  const aim = (under: Element | null, x: number, y: number) => {
    looks = 0;
    const found = targetAt(under, x, y);
    if (found?.element === target?.element && found?.line === target?.line) return;
    if (!target || !found) aimed = 0;
    else if (mode === "frame") mode = "follow"; // straight to the next one
    target = found;
  };

  const onMove = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    mouse.x = event.clientX + POINTER[0];
    mouse.y = event.clientY + POINTER[1];
    seen = moved = true;
    still = 0;
    aim(event.target instanceof Element ? event.target : null, event.clientX, event.clientY);
    wake();
  };

  // The page moves under a still mouse, and whoever stands on it moves along.
  const onScroll = () => {
    if (seen) {
      const x = mouse.x - POINTER[0];
      const y = mouse.y - POINTER[1];
      aim(document.elementFromPoint(x, y), x, y);
    }
    if (seen || parade) wake();
  };

  const onLeave = () => {
    target = null;
    offLine = LEAVE_AFTER;
    looks = 3;
    wake();
  };

  const onResize = () => {
    painter.resize();
    painter.paint(agents, now, tint, duckSize);
  };

  const sayHello = () => {
    const box = greet?.getBoundingClientRect();
    if (!greet || !box || seen || !active || box.top < 24 || box.bottom > window.innerHeight) return;
    const height = Math.min(parseFloat(getComputedStyle(greet).lineHeight) || box.height, box.height);
    if (!joinLine({ block: greet, top: 0 }, null, box.top + height / 2) || !parade) return;
    greeting = true;
    for (const agent of agents) {
      // From beyond the left edge.
      const spot = parade.spot(agent.place);
      agent.dx = -box.left * 0.7;
      agent.dy = -24;
      agent.dvx = agent.dvy = 0;
      agent.x = spot.x + agent.dx;
      agent.y = spot.y + agent.dy;
      agent.trail = [];
    }
    wake();
  };

  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onResize, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);
  onResize();
  const helloTimer = window.setTimeout(sayHello, GREET_AFTER);
  // Safari has no requestIdleCallback.
  const planTimer = window.setTimeout(() => (crossing = planCrossing()), GREET_AFTER / 2);

  return {
    setActive(value) {
      active = value;
      cancelAnimationFrame(raf);
      raf = 0;
      if (active && (seen || parade)) wake();
    },
    destroy() {
      active = false;
      cancelAnimationFrame(raf);
      window.clearTimeout(helloTimer);
      window.clearTimeout(planTimer);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    },
  };
}
