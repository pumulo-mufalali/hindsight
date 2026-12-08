// Glue: load from Atlassian → core.assess → cache in Forge KVS (docs/SPEC.md §1, §7).

import { kvs } from '@forge/kvs';
import {
  assess, CONFIG, incidentPair, scorecardEntry, recordOutcome, removeOutcome, scorecardSummary, projectKeyOf,
} from '../core/index.js';
import { loadIssue, loadHistory, loadIssueRef, settings } from '../adapters/jira.js';

const assessmentKey = (issueKey) => `assessment:${issueKey}`;
const commitmentsKey = (issueKey) => `commitments:${issueKey}`;
const scorecardKey = (projectKey) => `scorecard:${projectKey}`;

async function linkPair(sourceIssueId, destinationIssueId) {
  const [a, b] = await Promise.all([loadIssueRef(sourceIssueId), loadIssueRef(destinationIssueId)]);
  return incidentPair(a, b, settings().incidentProject);
}

/** SPEC §7: the link was deleted, so drop that pair's entry. */
export async function removeIncidentLink(sourceIssueId, destinationIssueId) {
  const pair = await linkPair(sourceIssueId, destinationIssueId);
  if (!pair) return null;
  const key = scorecardKey(projectKeyOf(pair.issueKey));
  const before = (await kvs.get(key)) ?? [];
  const after = removeOutcome(before, pair);
  if (after.length !== before.length) await kvs.set(key, after);
  return after.length !== before.length ? pair : null;
}

/** SPEC §7: an incident was linked to some issue. Record it if that issue was assessed. */
export async function recordIncidentLink(sourceIssueId, destinationIssueId) {
  const pair = await linkPair(sourceIssueId, destinationIssueId);
  if (!pair) return null;
  const entry = scorecardEntry(pair, await kvs.get(assessmentKey(pair.issueKey)), new Date().toISOString());
  if (!entry) return null;
  const key = scorecardKey(projectKeyOf(pair.issueKey));
  await kvs.set(key, recordOutcome(await kvs.get(key), entry));
  return entry;
}

export async function getScorecard(issueKey) {
  return scorecardSummary(await kvs.get(scorecardKey(projectKeyOf(issueKey))));
}

function isFresh(assessment, nowMs) {
  return assessment && nowMs - Date.parse(assessment.generatedAt) < CONFIG.cacheTtlMinutes * 60_000;
}

export async function getAssessment(issueKey, { force = false } = {}) {
  const nowMs = Date.now();
  if (!force) {
    const cached = await kvs.get(assessmentKey(issueKey));
    if (isFresh(cached, nowMs)) return cached;
  }
  const target = await loadIssue(issueKey);
  const history = await loadHistory(target.projectKey);
  const assessment = assess(target, history, new Date(nowMs).toISOString());
  await kvs.set(assessmentKey(issueKey), assessment);
  return assessment;
}

export async function getCommitments(issueKey) {
  return (await kvs.get(commitmentsKey(issueKey))) ?? {};
}

export async function setCommitment(issueKey, riskType, { committed, plan, accountId }) {
  const all = await getCommitments(issueKey);
  if (committed) all[riskType] = { plan, accountId, at: new Date().toISOString() };
  else delete all[riskType];
  await kvs.set(commitmentsKey(issueKey), all);
  return all;
}
