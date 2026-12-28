/**
 * What the RAG board shows. All 12 combinations of layers were run for real on
 * 99 test questions; nothing is estimated.
 *
 * Keys in rag-results.json are three digits: names (0 whole, 1 split, 2 split
 * with acronyms), file path (0/1), embeddings (0/1). `ranks` has one digit per
 * question: the place of the right code in the top 5, or 0 if it was missed.
 */
import results from "./rag-results.json";

export type Layers = { names: boolean; path: boolean; acronyms: boolean; embeddings: boolean };
export type Layer = keyof Layers;

export const TOTAL = 99;
export const TUNED: Layers = { names: true, path: true, acronyms: true, embeddings: false };
export const NONE: Layers = { names: false, path: false, acronyms: false, embeddings: false };

/** The path from code to answer: what is built at each step. */
export const STEPS = {
  files: {
    label: "1,969 files",
    does: "Indexed once.",
    how: "After that, only new or changed files are processed again.",
  },
  pieces: {
    label: "13,245 pieces",
    does: "Cut at functions and headings.",
    how: "Each piece remembers its exact position in its file.",
  },
  matches: {
    label: "5 matches",
    does: "Ranked by shared words.",
    how: "Rare words count more (BM25). The switches below tune this step.",
  },
  answer: {
    label: "1 answer",
    does: "Written by a small local model.",
    how: "It reads only those matches, and its sources come with it.",
  },
};
export type Step = keyof typeof STEPS;

export const LAYERS: Record<Layer, { label: string; does: string }> = {
  names: { label: "Split names", does: "Reads BlockPool as “block” and “pool”." },
  path: { label: "File path", does: "Searches the file’s name, not only its code." },
  acronyms: { label: "Acronyms", does: "Reads LLMEngine as “llm” and “engine”." },
  embeddings: { label: "Embeddings", does: "An AI model matches by meaning, not by words." },
};

export const METRICS = {
  recall: {
    label: "Recall",
    says: "Is the right code in the top 5? Any place earns the full bar.",
    credit: () => 1,
  },
  precision: {
    label: "Precision",
    says: "Is the very first result right? Only 1st place earns.",
    credit: (rank: number) => (rank === 1 ? 1 : 0),
  },
  mrr: {
    label: "MRR",
    says: "How high does it land? 1st earns a full bar, 2nd half, 3rd a third.",
    credit: (rank: number) => 1 / rank,
  },
  ndcg: {
    label: "nDCG",
    says: "Is the order good? Like MRR, but gentler on lower places.",
    credit: (rank: number) => 1 / Math.log2(rank + 1),
  },
};
export type Metric = keyof typeof METRICS | "speed";

export function resultOf(layers: Layers) {
  const names = layers.acronyms ? 2 : layers.names ? 1 : 0;
  const key = `${names}${+layers.path}${+layers.embeddings}` as keyof typeof results;
  const ranks = [...results[key].ranks].map(Number).sort((a, b) => (a || 9) - (b || 9));
  return { ranks, build: Math.round(results[key].buildSeconds), found: ranks.filter(Boolean).length };
}

/** Measured over HTTP: the word layers don't change it, embeddings do. */
export const searchMs = (layers: Layers) => (layers.embeddings ? 88 : 20);

export function withLayer(layers: Layers, id: Layer, on: boolean): Layers {
  const next = { ...layers, [id]: on };
  // Acronyms are a finer way of splitting names, so they need it on.
  if (id === "acronyms" && on) next.names = true;
  if (id === "names" && !on) next.acronyms = false;
  return next;
}

/** What this layer changes, given the others that are on now. */
export function effectOf(layers: Layers, id: Layer) {
  const on = withLayer(layers, id, true);
  const change = resultOf(on).found - resultOf(withLayer(on, id, false)).found;
  const slower = id === "embeddings" ? ", and searches 4× slower" : "";
  if (change === 0) return `Changes nothing here${slower}.`;
  return `${change > 0 ? "Finds" : "Loses"} ${Math.abs(change)}${change > 0 ? " more" : ""} here${slower}.`;
}

export const scoreOf = (ranks: number[], metric: keyof typeof METRICS) =>
  ranks.reduce((sum, rank) => sum + (rank ? METRICS[metric].credit(rank) : 0), 0) / TOTAL;
