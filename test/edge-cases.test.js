// Edge cases found in the pre-submission review (2026-12-10). See docs/SPEC.md §1, §2, §5.3.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { durationRisk } from '../src/core/risks.js';
import { riskSentence, ago, days } from '../src/core/format.js';
import { PLANS } from '../src/core/config.js';
import { estimateToDays, titleHasKey, mapIncident } from '../src/adapters/mapping.js';

const item = (key, over = {}) => ({
  key, summary: '', description: '', type: 'Story', components: [], labels: [], files: [],
  createdAt: '2026-01-01T00:00:00Z', resolvedAt: '2026-01-05T00:00:00Z', estimateDays: null, incidents: [], ...over,
});
const fourDayClass = () => Array.from({ length: 10 }, (_, i) => item(`K${i}`));

test('an estimate of zero, or a negative one, is no estimate', () => {
  assert.equal(durationRisk(item('T', { estimateDays: 0 }), fourDayClass()), null);
  assert.equal(durationRisk(item('T', { estimateDays: -2 }), fourDayClass()), null);
});

test('cycle times that come out negative are left out, not counted as fast work', () => {
  const bad = Array.from({ length: 5 }, (_, i) => item(`B${i}`, { createdAt: '2026-01-10T00:00:00Z' }));
  // 5 good items (4 days) + 5 resolved before created: too few valid cycles for the minimum class size
  assert.equal(durationRisk(item('T', { estimateDays: 1 }), [...fourDayClass().slice(0, 5), ...bad]), null);
});

test('durations read "1 day", not "1 days"', () => {
  const s = riskSentence({ type: 'DURATION', evidence: { p50: 1, p80: 2, n: 9, estimateDays: 1, fasterThanPct: 89 } });
  assert.match(s, /took 1 day on median/);
  assert.match(s, /The estimate is 1 day,/);
  assert.equal(days(3), '3 days');
});

test('the duration plan never says "by day 0"', () => {
  assert.match(PLANS.DURATION(0), /by day 1,/);
  assert.match(PLANS.DURATION(8), /by day 8,/);
});

test('"ago" never prints NaN for a missing date', () => {
  assert.equal(ago(undefined, '2026-12-10T00:00:00Z'), 'just now');
});

test('estimates: zero is none, tiny ones count as 0.1 days', () => {
  assert.equal(estimateToDays(0), null);
  assert.equal(estimateToDays(null), null);
  assert.equal(estimateToDays(600), 0.1); // 10 minutes
  assert.equal(estimateToDays(3 * 8 * 3600), 3);
});

test('a postmortem title must contain the incident key as a whole word', () => {
  assert.equal(titleHasKey('Postmortem: INC-12 payment sessions dropped', 'INC-12'), true);
  assert.equal(titleHasKey('INC-12: payment sessions dropped', 'INC-1'), false);
  assert.equal(titleHasKey('Postmortem (inc-7)', 'INC-7'), true);
  assert.equal(titleHasKey('XINC-7 notes', 'INC-7'), false);
  assert.equal(titleHasKey(undefined, 'INC-7'), false);
});

test('an incident resolved before it was created has an unknown outage, not a negative one', () => {
  const incident = mapIncident({ key: 'INC-3', fields: { summary: 's', created: '2026-01-02T00:00:00Z', resolutiondate: '2026-01-01T00:00:00Z' } }, []);
  assert.equal(incident.durationMinutes, null);
});
