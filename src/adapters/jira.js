// Jira and JSM access via @forge/api. Fetch only: mapping lives in mapping.js.
// Endpoints and payload shapes: see docs/ARCHITECTURE.md "Assumptions to verify".

import api, { route } from '@forge/api';
import { ISSUE_FIELDS, INCIDENT_FIELDS, mapIncident, mapWorkItem, linkedIncidents } from './mapping.js';
import { findPostmortemUrl } from './confluence.js';

export const settings = () => ({
  incidentProject: process.env.HINDSIGHT_INCIDENT_PROJECT || 'INC',
  historyMax: Number(process.env.HINDSIGHT_HISTORY_MAX) > 0 ? Number(process.env.HINDSIGHT_HISTORY_MAX) : 500,
  historyJql: (projectKey) =>
    process.env.HINDSIGHT_HISTORY_JQL ||
    `project = "${projectKey}" AND statusCategory = Done AND resolved >= -400d ORDER BY resolved DESC`,
});

async function jiraJson(res, what) {
  if (!res.ok) {
    const error = new Error(`${what} failed: ${res.status} ${await res.text()}`);
    error.status = res.status; // format.loadErrorText turns this into a readable sentence
    throw error;
  }
  return res.json();
}

/** POST /rest/api/3/search/jql with nextPageToken pagination. */
export async function searchJql(jql, fields, max) {
  const issues = [];
  let nextPageToken;
  do {
    const res = await api.asApp().requestJira(route`/rest/api/3/search/jql`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ jql, fields, maxResults: Math.min(100, max - issues.length), nextPageToken }),
    });
    const page = await jiraJson(res, 'Jira search');
    issues.push(...(page.issues ?? []));
    nextPageToken = page.nextPageToken;
  } while (nextPageToken && issues.length < max);
  return issues;
}

// One unreadable incident's web links must not fail the whole assessment (SPEC §2).
async function remoteLinks(issueKey) {
  try {
    const res = await api.asApp().requestJira(route`/rest/api/3/issue/${issueKey}/remotelink`, {
      headers: { Accept: 'application/json' },
    });
    return await jiraJson(res, `Remote links for ${issueKey}`);
  } catch (e) {
    console.warn(`hindsight: ${e.message}`);
    return [];
  }
}

// Search by issue id, not key: a key can be renamed, moved, or reused after a project is deleted and
// re-created, and `key in (...)` then silently matches nothing (seen on the judge test site 2026-12-09).
async function loadIncidents(ids) {
  if (ids.length === 0) return new Map();
  const jql = `id in (${ids.join(',')})`;
  const issues = await searchJql(jql, INCIDENT_FIELDS, ids.length);
  const incidents = await Promise.all(
    issues.map(async (issue) => {
      const incident = mapIncident(issue, await remoteLinks(issue.key));
      if (!incident.postmortemUrl) incident.postmortemUrl = await findPostmortemUrl(issue.key);
      return incident;
    }),
  );
  return new Map(incidents.map((i) => [i.key, i]));
}

export async function loadIssue(issueKey) {
  const { incidentProject } = settings();
  const res = await api.asApp().requestJira(route`/rest/api/3/issue/${issueKey}?fields=${ISSUE_FIELDS.join(',')}`, {
    headers: { Accept: 'application/json' },
  });
  const issue = await jiraJson(res, `Issue ${issueKey}`);
  return mapWorkItem(issue, new Map(), incidentProject);
}

/** { key, projectKey } for an issue id (issue link events carry ids, not keys). */
export async function loadIssueRef(issueId) {
  const res = await api.asApp().requestJira(route`/rest/api/3/issue/${issueId}?fields=project`, {
    headers: { Accept: 'application/json' },
  });
  const issue = await jiraJson(res, `Issue ${issueId}`);
  return { key: issue.key, projectKey: issue.fields?.project?.key };
}

export async function loadHistory(projectKey) {
  const { incidentProject, historyMax, historyJql } = settings();
  const raw = await searchJql(historyJql(projectKey), ISSUE_FIELDS, historyMax);
  const incidentIds = [...new Set(raw.flatMap((i) => linkedIncidents(i, incidentProject).map((l) => l.id)))];
  const incidents = await loadIncidents(incidentIds);
  if (incidents.size < incidentIds.length) {
    console.warn(`hindsight: loaded ${incidents.size} of ${incidentIds.length} linked incidents for ${projectKey}`);
  }
  return raw.map((i) => mapWorkItem(i, incidents, incidentProject));
}
