// Glue: load from Atlassian → core.assess → cache in Forge KVS (docs/SPEC.md §1, §7).

import { kvs } from '@forge/kvs';
import { assess, CONFIG } from '../core/index.js';
import { loadIssue, loadHistory } from '../adapters/jira.js';

const assessmentKey = (issueKey) => `assessment:${issueKey}`;
const commitmentsKey = (issueKey) => `commitments:${issueKey}`;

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
