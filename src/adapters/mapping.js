// Pure mapping from Jira REST v3 JSON to the core data model (docs/SPEC.md §2, ADR-005).
// No @forge imports here, so it's unit-tested offline in test/mapping.test.js.

import { CONFIG } from '../core/config.js';

export const ISSUE_FIELDS = [
  'summary', 'description', 'issuetype', 'components', 'labels', 'created',
  'resolutiondate', 'timeoriginalestimate', 'issuelinks', 'project', 'status',
];
export const INCIDENT_FIELDS = ['summary', 'description', 'priority', 'labels', 'created', 'resolutiondate'];

/** Flattens Atlassian Document Format (or a plain string) to text. */
export function adfToText(node) {
  if (node == null) return '';
  if (typeof node === 'string') return node;
  if (node.type === 'text') return node.text ?? '';
  const parts = (node.content ?? []).map(adfToText);
  return parts.join(node.type === 'doc' ? '\n' : ' ').trim();
}

const SEVERITY_BY_PRIORITY = { Highest: 1, High: 2, Medium: 3, Low: 4, Lowest: 4 };
export const prioritySeverity = (priority) => SEVERITY_BY_PRIORITY[priority?.name] ?? 3;

/** Linked issues that belong to the incident project, as { key, id }. */
export function linkedIncidents(issue, incidentProject) {
  const prefix = `${incidentProject}-`;
  return (issue.fields.issuelinks ?? [])
    .map((l) => l.inwardIssue ?? l.outwardIssue)
    .filter((i) => i?.key && i.key.startsWith(prefix))
    .map((i) => ({ key: i.key, id: i.id }));
}

/** Keys of linked issues that belong to the incident project. */
export function linkedIncidentKeys(issue, incidentProject) {
  return linkedIncidents(issue, incidentProject).map((i) => i.key);
}

// Negative or unparseable durations (resolved before created, from bad imports) are unknown (SPEC §2).
const minutesBetween = (a, b) => {
  const m = a && b ? Math.round((Date.parse(b) - Date.parse(a)) / 60000) : NaN;
  return Number.isFinite(m) && m >= 0 ? m : null;
};

/** Original estimate in seconds → days, to 0.1. Zero means no estimate; tiny estimates count as 0.1 (SPEC §2). */
export function estimateToDays(seconds, hoursPerDay = CONFIG.duration.hoursPerDay) {
  if (!(seconds > 0)) return null;
  return Math.max(0.1, Math.round((seconds / 3600 / hoursPerDay) * 10) / 10);
}

/** True when a page title contains the incident key as a whole word: "INC-1" is not in "INC-12". */
export function titleHasKey(title, key) {
  const escaped = String(key).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^A-Za-z0-9-])${escaped}(?![0-9A-Za-z])`, 'i').test(String(title ?? ''));
}

const URL_IN_TEXT = /https?:\/\/[^\s<>"')\]]+/g;
// A URL that ends a sentence keeps its full stop in the match; drop trailing punctuation.
const textUrls = (text) => (String(text ?? '').match(URL_IN_TEXT) ?? []).map((u) => u.replace(/[.,;:!?]+$/, ''));

/** Every URL in a description: plain text, link marks and smart-link cards (ADF), or a plain string. */
export function descriptionUrls(node) {
  const urls = [];
  const walk = (n) => {
    if (n == null) return;
    if (typeof n === 'string') { urls.push(...textUrls(n)); return; }
    if (n.type === 'text') {
      for (const mark of n.marks ?? []) if (mark.type === 'link' && mark.attrs?.href) urls.push(mark.attrs.href);
      urls.push(...textUrls(n.text));
    }
    if (n.attrs?.url) urls.push(n.attrs.url); // inlineCard / blockCard / embedCard
    (n.content ?? []).forEach(walk);
  };
  walk(node);
  return [...new Set(urls)];
}

const isFixPr = (u) => u.includes('/pull-requests/') || u.includes('/pull/');
const isPostmortem = (u) => u.includes('/wiki/') || /postmortem/i.test(u);

/** URLs → fix PR and postmortem (SPEC §2, ADR-005, ADR-009). Earlier URLs win. */
export function classifyUrls(urls) {
  return {
    fixPrUrl: urls.find(isFixPr) ?? null,
    postmortemUrl: urls.find((u) => !isFixPr(u) && isPostmortem(u)) ?? null,
  };
}

/** Remote links → fix PR and postmortem URLs (ADR-005). */
export function classifyRemoteLinks(remoteLinks) {
  return classifyUrls((remoteLinks ?? []).map((r) => r.object?.url).filter(Boolean));
}

export function mapIncident(issue, remoteLinks) {
  const f = issue.fields;
  const remoteUrls = (remoteLinks ?? []).map((r) => r.object?.url).filter(Boolean);
  return {
    key: issue.key,
    summary: f.summary ?? '',
    severity: prioritySeverity(f.priority),
    startedAt: f.created,
    durationMinutes: minutesBetween(f.created, f.resolutiondate),
    causes: (f.labels ?? []).filter((l) => l.startsWith('cause:')).map((l) => l.slice('cause:'.length)),
    ...classifyUrls([...remoteUrls, ...descriptionUrls(f.description)]), // remote links first (ADR-009)
  };
}

/** @param incidentsByKey Map<string, Incident> */
export function mapWorkItem(issue, incidentsByKey, incidentProject, hoursPerDay = CONFIG.duration.hoursPerDay) {
  const f = issue.fields;
  return {
    key: issue.key,
    projectKey: f.project?.key ?? issue.key.split('-')[0],
    summary: f.summary ?? '',
    description: adfToText(f.description),
    type: f.issuetype?.name ?? '',
    components: (f.components ?? []).map((c) => c.name),
    labels: f.labels ?? [],
    files: [],
    createdAt: f.created,
    resolvedAt: f.resolutiondate ?? null,
    estimateDays: estimateToDays(f.timeoriginalestimate, hoursPerDay),
    incidents: linkedIncidentKeys(issue, incidentProject).map((k) => incidentsByKey.get(k)).filter(Boolean),
  };
}
