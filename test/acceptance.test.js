// The product promise (docs/SPEC.md §9). Do not weaken these to make code pass.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate } from '../scripts/seed/generate.js';
import { assess, riskSentence } from '../src/core/index.js';

const data = generate(42);
const run = (name) => assess(data.targets[name], data.history, data.now);

test('hero issue: three risks in order, recurring theme is cache-migration', () => {
  const a = run('hero');
  assert.equal(a.status, 'RISKS');
  assert.deepEqual(a.risks.map((r) => r.type), ['INCIDENT_RATE', 'RECURRING_FAILURE', 'DURATION']);
  assert.equal(a.risks[1].evidence.theme, 'cache-migration');
});

test('low-risk issue stays quiet', () => {
  assert.equal(run('quiet').status, 'QUIET');
});

test('issue with no similar history says so instead of guessing', () => {
  const a = run('thin');
  assert.equal(a.status, 'INSUFFICIENT_HISTORY');
  assert.equal(a.risks.length, 0);
});

test('no two risks share a story incident', () => {
  for (const name of Object.keys(data.targets)) {
    const keys = run(name).risks.map((r) => r.story?.incidentKey).filter(Boolean);
    assert.equal(new Set(keys).size, keys.length, name);
  }
});

test('every risk sentence states the sample size n', () => {
  for (const name of Object.keys(data.targets)) {
    for (const risk of run(name).risks) {
      const n = risk.evidence.n;
      assert.match(riskSentence(risk), new RegExp(`\\b${n}\\b`), `${risk.type}: ${riskSentence(risk)}`);
    }
  }
});

test('at most maxRisks risks', () => {
  for (const name of Object.keys(data.targets)) assert.ok(run(name).risks.length <= 3);
});
