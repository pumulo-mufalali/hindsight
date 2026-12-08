import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  incidentPair, scorecardEntry, recordOutcome, removeOutcome, scorecardSummary, projectKeyOf,
} from '../src/core/scorecard.js';
import { scorecardLine } from '../src/core/format.js';

const cfg = { scorecard: { maxEntries: 3, window: 2 } };
const AT = '2026-12-08T12:00:00.000Z';
const inc = { key: 'INC-12', projectKey: 'INC' };
const work = { key: 'HIND-156', projectKey: 'HIND' };

test('incidentPair finds the incident on either side of the link', () => {
  assert.deepEqual(incidentPair(inc, work, 'INC'), { incidentKey: 'INC-12', issueKey: 'HIND-156' });
  assert.deepEqual(incidentPair(work, inc, 'INC'), { incidentKey: 'INC-12', issueKey: 'HIND-156' });
});

test('incidentPair ignores links between two incidents or two work items', () => {
  assert.equal(incidentPair(inc, { key: 'INC-3', projectKey: 'INC' }, 'INC'), null);
  assert.equal(incidentPair(work, { key: 'HIND-7', projectKey: 'HIND' }, 'INC'), null);
});

test('scorecardEntry: flagged only when the stored assessment had risks', () => {
  const pair = { incidentKey: 'INC-12', issueKey: 'HIND-156' };
  assert.equal(scorecardEntry(pair, { status: 'RISKS' }, AT).flagged, true);
  assert.equal(scorecardEntry(pair, { status: 'QUIET' }, AT).flagged, false);
  assert.equal(scorecardEntry(pair, { status: 'INSUFFICIENT_HISTORY' }, AT).flagged, false);
  assert.equal(scorecardEntry(pair, null, AT), null, 'never assessed: not recorded');
});

test('recordOutcome keeps one entry per pair and caps the list', () => {
  const e = (i, flagged = true) => ({ incidentKey: `INC-${i}`, issueKey: 'HIND-1', flagged, at: AT });
  let list = recordOutcome([], e(1));
  list = recordOutcome(list, e(1)); // same pair again
  assert.equal(list.length, 1);
  list = [2, 3, 4].reduce((l, i) => recordOutcome(l, e(i), cfg), list);
  assert.deepEqual(list.map((x) => x.incidentKey), ['INC-2', 'INC-3', 'INC-4']);
  assert.deepEqual(recordOutcome(list, null), list);
});

test('scorecardSummary counts the newest window', () => {
  const list = [{ flagged: false }, { flagged: true }, { flagged: false }];
  assert.deepEqual(scorecardSummary(list, cfg), { flagged: 1, total: 2 });
  assert.deepEqual(scorecardSummary([], cfg), { flagged: 0, total: 0 });
});

test('scorecardLine shows n and stays silent when empty', () => {
  assert.equal(scorecardLine({ flagged: 0, total: 0 }), null);
  assert.equal(scorecardLine({ flagged: 1, total: 1 }), 'Hindsight flagged 1 of the last 1 incident linked to assessed work.');
  assert.equal(scorecardLine({ flagged: 4, total: 5 }), 'Hindsight flagged 4 of the last 5 incidents linked to assessed work.');
});

test('projectKeyOf', () => assert.equal(projectKeyOf('HIND-156'), 'HIND'));

test('removeOutcome deletes only that pair', () => {
  const list = [
    { incidentKey: 'INC-1', issueKey: 'HIND-1' },
    { incidentKey: 'INC-2', issueKey: 'HIND-1' },
  ];
  assert.deepEqual(removeOutcome(list, { incidentKey: 'INC-1', issueKey: 'HIND-1' }), [list[1]]);
  assert.deepEqual(removeOutcome(list, null), list);
});
