// Reference-class selection (SPEC §3).

import { CONFIG } from './config.js';
import { tokenize, buildIdf, tfidfVector, cosine } from './text.js';

/** Jaccard index, or null when both sets are empty (feature unavailable). */
export function jaccard(a, b) {
  const A = new Set(a);
  const B = new Set(b);
  if (A.size === 0 && B.size === 0) return null;
  let inter = 0;
  for (const x of A) if (B.has(x)) inter++;
  return inter / (A.size + B.size - inter);
}

const isMetaLabel = (l) => l.startsWith('cause:') || l.startsWith('hindsight');
const cleanLabels = (labels) => labels.filter((l) => !isMetaLabel(l));
const parentDirs = (files) =>
  files.map((f) => f.replace(/\\/g, '/').split('/').slice(0, -1).join('/')).filter(Boolean);
const docText = (item) => `${item.summary} ${item.description ?? ''}`;

/**
 * Weighted similarity of two work items. Unavailable features are dropped and the
 * remaining weights renormalised. Returns { score, parts }.
 */
export function similarity(target, candidate, vectors, weights = CONFIG.similarity.weights) {
  const parts = {
    components: jaccard(target.components, candidate.components),
    labels: jaccard(cleanLabels(target.labels), cleanLabels(candidate.labels)),
    files: jaccard(parentDirs(target.files ?? []), parentDirs(candidate.files ?? [])),
    text: cosine(vectors.get(target.key), vectors.get(candidate.key)),
  };
  let sum = 0;
  let wsum = 0;
  for (const [feature, value] of Object.entries(parts)) {
    if (value === null) continue;
    sum += weights[feature] * value;
    wsum += weights[feature];
  }
  return { score: wsum === 0 ? 0 : sum / wsum, parts };
}

/** Builds TF-IDF vectors for the target and every history item, keyed by issue key. */
export function buildVectors(target, history) {
  const docs = [target, ...history].map((i) => ({ key: i.key, tokens: tokenize(docText(i)) }));
  const model = buildIdf(docs.map((d) => d.tokens));
  return new Map(docs.map((d) => [d.key, tfidfVector(d.tokens, model)]));
}

/** Resolved history items similar to the target, best first. */
export function findReferenceClass(target, history, config = CONFIG) {
  const candidates = history.filter((h) => h.key !== target.key && h.resolvedAt);
  const vectors = buildVectors(target, candidates);
  return candidates
    .map((item) => ({ item, ...similarity(target, item, vectors, config.similarity.weights) }))
    .filter((r) => r.score >= config.similarity.minScore)
    .sort((a, b) => b.score - a.score || a.item.key.localeCompare(b.item.key))
    .slice(0, config.similarity.maxClassSize);
}
