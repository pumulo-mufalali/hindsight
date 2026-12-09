import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adfToText, mapWorkItem, mapIncident, classifyRemoteLinks, descriptionUrls, classifyUrls, linkedIncidents } from '../src/adapters/mapping.js';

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

// ADR-009: links pasted in the incident description
const PR = 'https://bitbucket.org/pumulo-hindsight/acme-pay/pull-requests/6';
const PM = 'https://bitbucket.org/pumulo-hindsight/acme-pay/src/main/postmortems/INC-6.md';
const incidentWith = (description) => ({ key: 'INC-6', fields: {
  summary: 'Sessions dropped', priority: { name: 'High' }, labels: [], description,
  created: '2026-03-01T10:00:00.000+0000', resolutiondate: '2026-03-01T10:47:00.000+0000',
} });

test('descriptionUrls finds URLs in text, link marks and smart-link cards', () => {
  const adf = { type: 'doc', content: [
    { type: 'paragraph', content: [{ type: 'text', text: `Fix PR: ${PR}` }] },
    { type: 'paragraph', content: [{ type: 'text', text: 'Postmortem', marks: [{ type: 'link', attrs: { href: PM } }] }] },
    { type: 'paragraph', content: [{ type: 'inlineCard', attrs: { url: 'https://x.atlassian.net/wiki/spaces/PM/pages/9' } }] },
  ] };
  assert.deepEqual(descriptionUrls(adf), [PR, PM, 'https://x.atlassian.net/wiki/spaces/PM/pages/9']);
  assert.deepEqual(descriptionUrls(`see ${PR}.`), [PR]);
  assert.deepEqual(descriptionUrls(null), []);
});

test('mapIncident takes fix PR and postmortem from the description when there are no web links', () => {
  const adf = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: `Fix PR: ${PR}\nPostmortem: ${PM}` }] }] };
  const inc = mapIncident(incidentWith(adf), []);
  assert.equal(inc.fixPrUrl, PR);
  assert.equal(inc.postmortemUrl, PM);
});

test('web links win over the description', () => {
  const remote = [{ object: { url: 'https://bitbucket.org/a/b/pull-requests/1' } }];
  const inc = mapIncident(incidentWith(`Fix PR: ${PR}`), remote);
  assert.equal(inc.fixPrUrl, 'https://bitbucket.org/a/b/pull-requests/1');
});

test('classifyUrls: GitHub PRs count, and a PR URL is never taken as the postmortem', () => {
  assert.deepEqual(
    classifyUrls(['https://github.com/o/r/pull/12', 'https://example.com/postmortem-q3']),
    { fixPrUrl: 'https://github.com/o/r/pull/12', postmortemUrl: 'https://example.com/postmortem-q3' },
  );
  assert.equal(classifyUrls(['https://bitbucket.org/o/postmortem-fixes/pull-requests/3']).postmortemUrl, null);
});

test('linkedIncidents returns key and id of incident-project links (ids survive key reuse)', () => {
  const issue = { fields: { issuelinks: [
    { outwardIssue: { id: '10023', key: 'INC-6' } },
    { inwardIssue: { id: '10002', key: 'HIND-2' } },
    { inwardIssue: { id: '10031', key: 'INC-9' } },
  ] } };
  assert.deepEqual(linkedIncidents(issue, 'INC'), [{ key: 'INC-6', id: '10023' }, { key: 'INC-9', id: '10031' }]);
  assert.deepEqual(linkedIncidents({ fields: {} }, 'INC'), []);
});
