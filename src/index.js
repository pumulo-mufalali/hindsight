// Forge entry points. Thin wiring only: no logic here (ADR-002).

import Resolver from '@forge/resolver';
import { CONFIG, assessmentText } from './core/index.js';
import { getAssessment, getCommitments, setCommitment } from './service/assessIssue.js';

// ---- Issue panel resolver ----
const resolver = new Resolver();

resolver.define('getAssessment', async ({ payload, context }) => {
  const issueKey = context.extension.issue.key;
  const [assessment, commitments] = await Promise.all([
    getAssessment(issueKey, { force: Boolean(payload?.force) }),
    getCommitments(issueKey),
  ]);
  return { assessment, commitments };
});

resolver.define('setCommitment', async ({ payload, context }) => {
  const issueKey = context.extension.issue.key;
  return setCommitment(issueKey, payload.riskType, {
    committed: payload.committed,
    plan: payload.plan,
    accountId: context.accountId,
  });
});

export const handler = resolver.getDefinitions();

// ---- Trigger: assess when work starts (SPEC §1) ----
export async function onIssueUpdated(event) {
  const started = (event.changelog?.items ?? []).some(
    (item) => item.field === 'status' && CONFIG.startStatuses.includes(item.toString),
  );
  if (!started) return;
  await getAssessment(event.issue.key, { force: true });
}

// ---- Rovo action: assess-risk ----
export async function assessRiskAction(payload) {
  const issueKey = String(payload?.issueKey ?? '').trim().toUpperCase();
  if (!/^[A-Z][A-Z0-9_]+-\d+$/.test(issueKey)) {
    return 'Please give a Jira issue key, for example HIND-156.';
  }
  const [assessment, commitments] = await Promise.all([getAssessment(issueKey), getCommitments(issueKey)]);
  return assessmentText(assessment, commitments);
}
