import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizePlan, isRiskType } from '../src/core/commitment.js';
import { CONFIG } from '../src/core/config.js';
import { committedAgo } from '../src/core/format.js';

const SUGGESTED = 'If this reaches production, then it ships behind a feature flag.';

test('normalizePlan collapses whitespace and trims', () => {
  assert.equal(normalizePlan('  If X,\n then   Y.  ', SUGGESTED), 'If X, then Y.');
});

test('normalizePlan falls back to the suggested plan when empty', () => {
  assert.equal(normalizePlan('   \n ', SUGGESTED), SUGGESTED);
  assert.equal(normalizePlan(undefined, SUGGESTED), SUGGESTED);
});

test('normalizePlan caps the length at planMaxLength', () => {
  const long = 'a'.repeat(CONFIG.planMaxLength + 50);
  assert.equal(normalizePlan(long, SUGGESTED).length, CONFIG.planMaxLength);
});

test('isRiskType accepts only the three risk types', () => {
  assert.ok(isRiskType('DURATION'));
  assert.ok(!isRiskType('__proto__'));
  assert.ok(!isRiskType(undefined));
});

test('committedAgo says when', () => {
  assert.equal(committedAgo({ at: '2026-12-08T11:55:00.000Z' }, '2026-12-08T12:00:00.000Z'), 'committed 5 min ago');
});
