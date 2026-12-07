// Tokenising and TF-IDF cosine similarity for summary + description (SPEC §3).

const STOPWORDS = new Set(
  ('a an and are as at be by for from has in is it its of on or that the this to was were will with ' +
    'add update fix new use when into after before should can not all our we')
    .split(' '),
);

export function tokenize(text) {
  return String(text ?? '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2 && !STOPWORDS.has(t));
}

/** IDF over a list of token arrays (one per document). Smoothed so unseen terms still get weight. */
export function buildIdf(docs) {
  const df = new Map();
  for (const tokens of docs) {
    for (const t of new Set(tokens)) df.set(t, (df.get(t) ?? 0) + 1);
  }
  const n = docs.length;
  const idf = new Map();
  for (const [t, d] of df) idf.set(t, Math.log((1 + n) / (1 + d)) + 1);
  return { idf, fallback: Math.log(1 + n) + 1 };
}

export function tfidfVector(tokens, { idf, fallback }) {
  const tf = new Map();
  for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
  const vec = new Map();
  for (const [t, c] of tf) vec.set(t, c * (idf.get(t) ?? fallback));
  return vec;
}

export function cosine(a, b) {
  if (a.size === 0 || b.size === 0) return 0;
  let dot = 0;
  for (const [t, w] of a) {
    const v = b.get(t);
    if (v) dot += w * v;
  }
  const norm = (m) => Math.sqrt([...m.values()].reduce((s, w) => s + w * w, 0));
  return dot / (norm(a) * norm(b));
}
