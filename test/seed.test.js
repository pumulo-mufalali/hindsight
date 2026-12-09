// The judges' demo data (docs/JUDGES.md) must give exactly the numbers the video shows.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate, shiftDataset, importCsv, JUDGE_OPTIONS, fixPrUrls, postmortemUrl } from '../scripts/seed/generate.js';
import { descriptionUrls, classifyUrls } from '../src/adapters/mapping.js';
import { assess } from '../src/core/index.js';

const data = generate(42);
const judge = shiftDataset(data, JUDGE_OPTIONS.shiftDays);
// Timestamps move with the shift by design; every count, rate, duration and key must not.
const strip = (a) => ({
  ...a,
  generatedAt: undefined,
  risks: a.risks.map((r) => ({ ...r, story: r.story && { ...r.story, startedAt: undefined } })),
});

test('shifting every date leaves every assessment unchanged', () => {
  for (const name of Object.keys(data.targets)) {
    assert.deepEqual(
      strip(assess(judge.targets[name], judge.history, judge.now)),
      strip(assess(data.targets[name], data.history, data.now)),
      name,
    );
  }
});

test('judge data stays inside the 400-day window for the whole judging period', () => {
  const judgingEnds = Date.parse('2027-02-03T23:59:00Z');
  const oldest = Math.min(...judge.history.map((h) => Date.parse(h.resolvedAt)));
  assert.ok(judgingEnds - oldest < 400 * 864e5, `oldest resolved ${new Date(oldest).toISOString()}`);
});

test('judge data has no dates after the submission deadline (judges may import any day after it)', () => {
  const deadline = Date.parse('2026-12-22T20:00:00Z');
  const all = [
    ...judge.history.flatMap((h) => [h.createdAt, h.resolvedAt]),
    ...Object.values(judge.targets).map((t) => t.createdAt),
    ...judge.incidents.map((i) => i.startedAt),
  ].filter(Boolean).map(Date.parse);
  assert.ok(Math.max(...all) < deadline, `latest ${new Date(Math.max(...all)).toISOString()}`);
});

test('judge CSV puts incidents in an ordinary Jira project', () => {
  const csv = importCsv(data, JUDGE_OPTIONS);
  assert.ok(!csv.includes('service_desk') && !csv.includes('[System] Incident'));
  assert.match(csv, /"Incidents","INC","software"/);
});

test('judge CSV uses only statuses of the classic workflow the importer creates', () => {
  const csv = importCsv(data, JUDGE_OPTIONS);
  const statusCol = 13;
  const statuses = new Set(csv.trim().split('\n').slice(1).map((line) => JSON.parse(`[${line}]`)[statusCol]));
  assert.deepEqual([...statuses].sort(), ['Closed', 'Open']);
});

test('the demo-site CSV is unchanged by the judge options', () => {
  const csv = importCsv(data);
  assert.match(csv, /"Done","Done"/);
  assert.match(csv, /"\[System\] Incident"/);
});

test('every judge incident carries a fix PR and a postmortem link that Hindsight recognises (ADR-009)', () => {
  const prs = fixPrUrls();
  assert.equal(Object.keys(prs).length, 10, 'seed/load-state.json has the 10 merged PRs');
  const rows = importCsv(data, { ...JUDGE_OPTIONS, incidentLinks: prs }).trim().split('\n').slice(1)
    .map((line) => JSON.parse(`[${line}]`)).filter((r) => r[2] === 'INC');
  assert.equal(rows.length, 10);
  for (const r of rows) {
    const seedKey = r.find((cell) => cell.startsWith('hindsight-seed-')).replace('hindsight-seed-', '');
    const links = classifyUrls(descriptionUrls(r[6]));
    assert.equal(links.fixPrUrl, prs[seedKey], seedKey);
    assert.equal(links.postmortemUrl, postmortemUrl(seedKey), seedKey);
  }
});
