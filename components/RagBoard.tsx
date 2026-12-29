"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import {
  effectOf,
  LAYERS,
  METRICS,
  NONE,
  resultOf,
  scoreOf,
  searchMs,
  STEPS,
  TOTAL,
  TUNED,
  withLayer,
  type Layer,
  type Layers,
  type Metric,
  type Step,
} from "@/content/rag";
import { useCount } from "@/components/use-count";

/**
 * One strip of 99 bars, one per real test question, best result first. A bar
 * is filled by what the question earns, so a score is literally how much of
 * the strip is filled: pick another benchmark and the same results reshape.
 * For speed, a bar is one millisecond.
 */
/** The opening plays the layers in the order they were built. */
const OPENING: Layers[] = [NONE, { ...NONE, names: true }, { ...TUNED, acronyms: false }, TUNED];

function Value({ value, speed }: { value: number; speed: boolean }) {
  const shown = useCount(value);
  return <span className="board__value">{speed ? `${shown} ms` : (shown / 100).toFixed(2)}</span>;
}

type Hint = { row: "steps" | "layers" | "metrics"; id: string; x: number };

/** One cloud per row. It glides to the item being pointed at. */
function Cloud({ id, open, x, title, text }: { id: string; open: boolean; x: number; title: string; text: string }) {
  return (
    <div
      id={id}
      role="tooltip"
      className="board__cloud"
      data-open={open}
      style={{ "--x": `${x}px` } as CSSProperties}
    >
      <strong>{title}</strong> {text}
    </div>
  );
}

export function RagBoard() {
  const [layers, setLayers] = useState<Layers>(TUNED);
  const [picked, setPicked] = useState<Metric>("recall");
  const [hint, setHint] = useState<Hint | null>(null);
  const [last, setLast] = useState<Record<Hint["row"], Hint>>({
    steps: { row: "steps", id: "files", x: 0 },
    layers: { row: "layers", id: "names", x: 0 },
    metrics: { row: "metrics", id: "recall", x: 0 },
  });
  const [opening, setOpening] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const stop = useRef<() => void>(() => undefined);
  const cloud = useId();

  useEffect(() => {
    const element = root.current;
    if (!element || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer: ReturnType<typeof setTimeout>;
    const advance = (step: number) => {
      setLayers(OPENING[step]);
      if (step < OPENING.length - 1) timer = setTimeout(() => advance(step + 1), 1050);
      else setOpening(false);
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        setOpening(true);
        advance(0);
      },
      { threshold: 0.9 },
    );
    observer.observe(element);
    stop.current = () => {
      observer.disconnect();
      clearTimeout(timer);
    };
    return () => stop.current();
  }, []);

  // A tap elsewhere or Escape closes the cloud.
  useEffect(() => {
    if (!hint) return;
    const away = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setHint(null);
    };
    const escape = (event: KeyboardEvent) => event.key === "Escape" && setHint(null);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", escape);
    };
  }, [hint]);

  const show = (row: Hint["row"], id: string, button: HTMLElement) => {
    const next = { row, id, x: button.offsetLeft + button.offsetWidth / 2 };
    setHint(next);
    setLast((all) => ({ ...all, [row]: next }));
  };

  /** Hover, focus and tap all open the cloud of an item. */
  const pointing = (row: Hint["row"], id: string) => ({
    "aria-describedby": hint?.row === row && hint.id === id ? `${cloud}${row}` : undefined,
    onPointerEnter: (event: React.PointerEvent<HTMLElement>) => {
      if (event.pointerType === "mouse") show(row, id, event.currentTarget);
    },
    onPointerLeave: (event: React.PointerEvent<HTMLElement>) => {
      if (event.pointerType === "mouse") setHint(null);
    },
    onFocus: (event: React.FocusEvent<HTMLElement>) => {
      if (event.currentTarget.matches(":focus-visible")) show(row, id, event.currentTarget);
    },
    onBlur: () => setHint(null),
  });

  const { ranks, build, found } = resultOf(layers);
  const ms = searchMs(layers);
  const metric = hint?.row === "metrics" ? (hint.id as Metric) : picked;
  const shownFound = useCount(found);

  const fill = (rank: number, i: number) => {
    if (metric === "speed") return i < ms ? 1 : 0;
    return rank ? METRICS[metric].credit(rank) : 0;
  };

  const stepHint = last.steps.id as Step;
  const layerHint = last.layers.id as Layer;
  const metricHint = last.metrics.id as Metric;

  return (
    <div className="board" ref={root}>
      <div className="board__row board__steps" role="group" aria-label="From code to answer">
        {(Object.keys(STEPS) as Step[]).map((id) => (
          <button
            key={id}
            type="button"
            {...pointing("steps", id)}
            onClick={(event) => show("steps", id, event.currentTarget)}
          >
            {STEPS[id].label}
          </button>
        ))}
        <Cloud
          id={`${cloud}steps`}
          open={hint?.row === "steps"}
          x={last.steps.x}
          title={STEPS[stepHint].does}
          text={STEPS[stepHint].how}
        />
      </div>

      <div className="board__row board__layers" role="group" aria-label="Layers of the search">
        {(Object.keys(LAYERS) as Layer[]).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={layers[id]}
            {...pointing("layers", id)}
            onClick={(event) => {
              stop.current();
              setOpening(false);
              setLayers(withLayer(layers, id, !layers[id]));
              show("layers", id, event.currentTarget);
            }}
          >
            {LAYERS[id].label}
          </button>
        ))}
        <Cloud
          id={`${cloud}layers`}
          open={hint?.row === "layers"}
          x={last.layers.x}
          title={effectOf(layers, layerHint)}
          text={LAYERS[layerHint].does}
        />
      </div>

      <p className="board__title" aria-live={opening ? "off" : "polite"}>
        {metric === "speed" ? (
          <>
            Each bar is a millisecond. One search takes <mark>{ms} ms</mark>
          </>
        ) : (
          <>
            Each bar is a question. The right code is found for{" "}
            <mark>
              {opening ? shownFound : found} of {TOTAL}
            </mark>
          </>
        )}
      </p>

      <div className="board__strip" aria-hidden="true">
        {ranks.map((rank, i) => (
          <span key={i}>
            <span
              style={{
                transform: `scaleY(${fill(rank, i)})`,
                opacity: metric === "speed" ? 1 : 1 - Math.max(rank - 1, 0) * 0.13,
                transitionDelay: `${i * 3}ms`,
              }}
            />
          </span>
        ))}
      </div>

      <div className="board__row board__metrics" role="group" aria-label="Benchmarks">
        {([...Object.keys(METRICS), "speed"] as Metric[]).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === picked}
            data-shown={id === metric}
            {...pointing("metrics", id)}
            onClick={(event) => {
              setPicked(id);
              show("metrics", id, event.currentTarget);
            }}
          >
            <Value
              speed={id === "speed"}
              value={id === "speed" ? ms : Math.round(scoreOf(ranks, id) * 100)}
            />
            <span>{id === "speed" ? "Speed" : METRICS[id].label}</span>
          </button>
        ))}
        <Cloud
          id={`${cloud}metrics`}
          open={hint?.row === "metrics"}
          x={last.metrics.x}
          title={metricHint === "speed" ? "Speed." : `${METRICS[metricHint].label}.`}
          text={
            metricHint === "speed"
              ? `A repeated question takes 1\u00a0ms. Indexing all the files takes ${build}\u00a0s, once.`
              : METRICS[metricHint].says
          }
        />
      </div>
    </div>
  );
}
