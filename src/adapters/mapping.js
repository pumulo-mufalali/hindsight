// Pure mapping from Jira REST v3 JSON to the core data model (docs/SPEC.md §2, ADR-005).
// No @forge imports here, so it's unit-tested offline in test/mapping.test.js.

import { CONFIG } from '../core/config.js';

export const ISSUE_FIELDS = [
  'summary', 'description', 'issuetype', 'components', 'labels', 'created',
  'resolutiondate', 'timeoriginalestimate', 'issuelinks', 'project', 'status',
];
export const INCIDENT_FIELDS = ['summary', 'priority', 'labels', 'created', 'resolutiondate'];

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

/** Keys of linked issues that belong to the incident project. */
export function linkedIncidentKeys(issue, incidentProject) {
  const prefix = `${incidentProject}-`;
  return (issue.fields.issuelinks ?? [])
    .map((l) => (l.inwardIssue ?? l.outwardIssue)?.key)
    .filter((k) => k && k.startsWith(prefix));
}

const minutesBetween = (a, b) => (a && b ? Math.round((Date.parse(b) - Date.parse(a)) / 60000) : null);

/** Remote links → fix PR and postmortem URLs (ADR-005). */
export function classifyRemoteLinks(remoteLinks) {
  const urls = (remoteLinks ?? []).map((r) => r.object?.url).filter(Boolean);
  return {
    fixPrUrl: urls.find((u) => u.includes('/pull-requests/')) ?? null,
    postmortemUrl: urls.find((u) => u.includes('/wiki/')) ?? null,
  };
}

export function mapIncident(issue, remoteLinks) {
  const f = issue.fields;
  return {
    key: issue.key,
    summary: f.summary ?? '',
    severity: prioritySeverity(f.priority),
    startedAt: f.created,
    durationMinutes: minutesBetween(f.created, f.resolutiondate),
    causes: (f.labels ?? []).filter((l) => l.startsWith('cause:')).map((l) => l.slice('cause:'.length)),
    ...classifyRemoteLinks(remoteLinks),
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
    estimateDays: f.timeoriginalestimate ? Math.round((f.timeoriginalestimate / 3600 / hoursPerDay) * 10) / 10 : null,
    incidents: linkedIncidentKeys(issue, incidentProject).map((k) => incidentsByKey.get(k)).filter(Boolean),
  };
}
