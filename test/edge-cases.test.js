// Edge cases found in the pre-submission review (2026-12-10). See docs/SPEC.md §1, §2, §5.3.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { titleHasKey } from '../src/adapters/mapping.js';

const item = (key, over = {}) => ({
  key, summary: '', description: '', type: 'Story', components: [], labels: [], files: [],
  createdAt: '2026-01-01T00:00:00Z', resolvedAt: '2026-01-05T00:00:00Z', estimateDays: null, incidents: [], ...over,
});
const fourDayClass = () => Array.from({ length: 10 }, (_, i) => item(`K${i}`));

test('a postmortem title must contain the incident key as a whole word', () => {
  assert.equal(titleHasKey('Postmortem: INC-12 payment sessions dropped', 'INC-12'), true);
  assert.equal(titleHasKey('INC-12: payment sessions dropped', 'INC-1'), false);
  assert.equal(titleHasKey('Postmortem (inc-7)', 'INC-7'), true);
  assert.equal(titleHasKey('XINC-7 notes', 'INC-7'), false);
  assert.equal(titleHasKey(undefined, 'INC-7'), false);
});
