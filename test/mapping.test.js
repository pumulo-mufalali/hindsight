import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adfToText, mapWorkItem, mapIncident, classifyRemoteLinks } from '../src/adapters/mapping.js';

test('adfToText flattens paragraphs', () => {
  const adf = { type: 'doc', content: [
    { type: 'paragraph', content: [{ type: 'text', text: 'Move cache' }, { type: 'text', text: 'to Redis' }] },
    { type: 'paragraph', content: [{ type: 'text', text: 'before peak' }] },
  ] };
  assert.equal(adfToText(adf), 'Move cache to Redis\nbefore peak');
  assert.equal(adfToText(null), '');
});

test('mapIncident reads severity, causes, duration and links', () => {
  const inc = mapIncident(
    { key: 'INC-6', fields: { summary: 'Sessions dropped', priority: { name: 'Highest' }, labels: ['cause:cache-migration', 'x'],
      created: '2026-03-01T10:00:00.000+0000', resolutiondate: '2026-03-01T10:47:00.000+0000' } },
    [{ object: { url: 'https://bitbucket.org/a/b/pull-requests/311' } }, { object: { url: 'https://s.atlassian.net/wiki/spaces/PM/pages/1' } }],
  );
  assert.equal(inc.severity, 1);
  assert.deepEqual(inc.causes, ['cache-migration']);
  assert.equal(inc.durationMinutes, 47);
  assert.match(inc.fixPrUrl, /pull-requests\/311$/);
  assert.match(inc.postmortemUrl, /\/wiki\//);
});

test('classifyRemoteLinks tolerates missing data', () => {
  assert.deepEqual(classifyRemoteLinks(undefined), { fixPrUrl: null, postmortemUrl: null });
});

test('mapWorkItem keeps only incident-project links and converts estimate to days', () => {
  const incident = { key: 'INC-6' };
  const item = mapWorkItem(
    { key: 'HIND-79', fields: {
      summary: 'Cache', components: [{ name: 'payments' }], labels: ['cache'], project: { key: 'HIND' },
      created: '2026-01-01T00:00:00Z', resolutiondate: '2026-01-09T00:00:00Z', timeoriginalestimate: 3 * 8 * 3600,
      issuelinks: [{ outwardIssue: { key: 'INC-6' } }, { inwardIssue: { key: 'HIND-2' } }],
    } },
    new Map([['INC-6', incident]]),
    'INC',
  );
  assert.deepEqual(item.incidents, [incident]);
  assert.equal(item.estimateDays, 3);
  assert.deepEqual(item.components, ['payments']);
  assert.equal(item.projectKey, 'HIND');
});
