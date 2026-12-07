// Small, explicit statistics (SPEC §5.3). No interpolation: nearest-rank, so every number maps to a real past item.

const DAY_MS = 24 * 60 * 60 * 1000;

export function daysBetween(fromIso, toIso) {
  return (Date.parse(toIso) - Date.parse(fromIso)) / DAY_MS;
}

/** Nearest-rank quantile, p in (0, 1]. */
export function quantile(values, p) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.max(1, Math.ceil(p * sorted.length));
  return sorted[rank - 1];
}

/** Percentage (0–100, rounded) of values strictly greater than x. */
export function pctGreaterThan(values, x) {
  if (values.length === 0) return null;
  return Math.round((100 * values.filter((v) => v > x).length) / values.length);
}
