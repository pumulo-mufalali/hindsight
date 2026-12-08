import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jaccard, similarity, buildVectors } from '../src/core/similarity.js';
import { quantile, pctGreaterThan } from '../src/core/stats.js';
import { incidentRateRisk, recurringFailureRisk, durationRisk } from '../src/core/risks.js';
import { formatDuration, checkedAgo, baselineLine, insufficientMessage, referenceLine } from '../src/core/format.js';

const item = (key, over = {}) => ({
  key, summary: '', description: '', type: 'Story', components: [], labels: [], files: [],
  createdAt: '2026-01-01T00:00:00Z', resolvedAt: '2026-01-05T00:00:00Z', estimateDays: null, incidents: [], ...over,
});
const inc = (key, over = {}) => ({
  key, summary: key, severity: 2, startedAt: '2026-02-01T00:00:00Z', durationMinutes: 30,
  causes: [], postmortemUrl: null, fixPrUrl: null, ...over,
});

test('jaccard: null when both empty, otherwise |A∩B|/|A∪B|', () => {
  assert.equal(jaccard([], []), null);
  assert.equal(jaccard(['a'], []), 0);
  assert.equal(jaccard(['a', 'b'], ['b', 'c']), 1 / 3);
});

test('similarity renormalises over available features and ignores meta labels', () => {
  const a = item('A', { components: ['x'], labels: ['cause:foo'] });
  const b = item('B', { components: ['x'], labels: ['hindsight-seed-1'] });
  const { score, parts } = similarity(a, b, buildVectors(a, [b]));
  assert.equal(parts.labels, null);
  assert.equal(parts.files, null);
  // components (1.0, w .35) + text (0, w .15) → .35 / .5
  assert.ok(Math.abs(score - 0.7) < 1e-9);
});

test('quantile is nearest-rank; pctGreaterThan is strict', () => {
  assert.equal(quantile([5, 1, 3, 2, 4], 0.5), 3);
  assert.equal(quantile([1, 2, 3, 4, 5], 0.8), 4);
  assert.equal(pctGreaterThan([1, 2, 3, 4], 2), 50);
});

test('incident rate: needs min incidents and 2× lift', () => {
  const cls = [item('A', { incidents: [inc('I1')] }), item('B', { incidents: [inc('I2')] }), ...Array.from({ length: 6 }, (_, i) => item(`C${i}`))];
  assert.equal(incidentRateRisk(cls, 0.2), null); // 25% < 2 × 20%
  const r = incidentRateRisk(cls, 0.05);
  assert.equal(r.evidence.k, 2);
  assert.equal(r.evidence.n, 8);
});

test('incident rate story is the worst incident, then most recent', () => {
  const cls = [
    item('A', { incidents: [inc('I1', { severity: 2, startedAt: '2026-03-01T00:00:00Z' })] }),
    item('B', { incidents: [inc('I2', { severity: 1, startedAt: '2026-01-01T00:00:00Z' })] }),
  ];
  assert.equal(incidentRateRisk(cls, 0).story.incidentKey, 'I2');
});

test('recurring failure avoids a story already used', () => {
  const cls = [
    item('A', { incidents: [inc('I1', { causes: ['t'], startedAt: '2026-03-01T00:00:00Z' })] }),
    item('B', { incidents: [inc('I2', { causes: ['t'], startedAt: '2026-02-01T00:00:00Z' })] }),
  ];
  assert.equal(recurringFailureRisk(cls, new Set()).story.incidentKey, 'I1');
  assert.equal(recurringFailureRisk(cls, new Set(['I1'])).story.incidentKey, 'I2');
  assert.match(recurringFailureRisk(cls, new Set()).plan, /^If we touch t, then/);
});

test('duration: silent without an estimate, fires when estimate beats ≥80% of class', () => {
  const cls = Array.from({ length: 10 }, (_, i) => item(`K${i}`)); // all 4 days
  assert.equal(durationRisk(item('T'), cls), null);
  assert.equal(durationRisk(item('T', { estimateDays: 5 }), cls), null);
  const r = durationRisk(item('T', { estimateDays: 2 }), cls);
  assert.equal(r.evidence.fasterThanPct, 100);
  assert.equal(r.evidence.p50, 4);
});

test('formatDuration', () => {
  assert.equal(formatDuration(47), '47 min');
  assert.equal(formatDuration(120), '2 h');
  assert.equal(formatDuration(95), '1 h 35 min');
});

test('panel wording shows n and uses the passed-in clock', () => {
  const now = '2026-12-08T12:00:00.000Z';
  assert.equal(checkedAgo('2026-12-08T11:59:40.000Z', now), 'Checked just now');
  assert.equal(checkedAgo('2026-12-08T11:55:00.000Z', now), 'Checked 5 min ago');
  assert.equal(checkedAgo('2026-12-08T09:00:00.000Z', now), 'Checked 3 h ago');
  assert.equal(
    baselineLine({ baseline: { incidentRate: 0.0667, historySize: 150 } }),
    'Team baseline: 7% of 150 past items caused an incident.',
  );
  assert.match(insufficientMessage({ classSize: 0, needed: 8 }), /needs 8 similar finished items and found 0/);
  assert.equal(referenceLine({ summary: 'Move cache', score: 0.62 }), 'Move cache (62% match)');
});

test('loadErrorText is readable and never leaks a raw response', async () => {
  const { loadErrorText } = await import('../src/core/format.js');
  assert.equal(loadErrorText('HIND-9', 404), "Hindsight can't see HIND-9: it doesn't exist, or the app has no permission to read it.");
  assert.match(loadErrorText('HIND-9', 403), /can't see HIND-9/);
  assert.match(loadErrorText('HIND-9', 429), /Try again in a minute/);
  assert.match(loadErrorText('HIND-9', 500), /Jira returned 500/);
  assert.equal(loadErrorText('HIND-9'), "Hindsight couldn't read the history for HIND-9. Try again in a moment.");
});
