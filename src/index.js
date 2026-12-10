// Forge entry points. Thin wiring only: no logic here (ADR-002).

import Resolver from '@forge/resolver';
import { CONFIG, assessmentText, isRiskType, normalizePlan, loadErrorText } from './core/index.js';
import {
  getAssessment, getCommitments, setCommitment, getScorecard, recordIncidentLink, removeIncidentLink,
} from './service/assessIssue.js';

// ---- Issue panel resolver ----
const resolver = new Resolver();

resolver.define('getAssessment', async ({ payload, context }) => {
  const issueKey = context.extension.issue.key;
  try {
    const [assessment, commitments, scorecard] = await Promise.all([
      getAssessment(issueKey, { force: Boolean(payload?.force) }),
      getCommitments(issueKey),
      getScorecard(issueKey),
    ]);
    return { assessment, commitments, scorecard };
  } catch (e) {
    console.warn(`hindsight: panel load failed for ${issueKey}: ${e.message}`);
    throw new Error(loadErrorText(issueKey, e.status));
  }
});

resolver.define('setCommitment', async ({ payload, context }) => {
  const issueKey = context.extension.issue.key;
  if (!isRiskType(payload?.riskType)) throw new Error(`Unknown risk type: ${payload?.riskType}`);
  return setCommitment(issueKey, payload.riskType, {
    committed: Boolean(payload.committed),
    plan: normalizePlan(payload.plan, payload.suggestedPlan),
    accountId: context.accountId,
  });
});

export const handler = resolver.getDefinitions();

// ---- Trigger: assess when work starts (SPEC §1) ----
export async function onIssueUpdated(event) {
  // Matched ignoring case: some workflows name it "In progress" (SPEC §1).
  const starts = CONFIG.startStatuses.map((s) => s.toLowerCase());
  const started = (event.changelog?.items ?? []).some(
    (item) => item.field === 'status' && typeof item.toString === 'string' && starts.includes(item.toString.toLowerCase()),
  );
  if (!started) return;
  try {
    const assessment = await getAssessment(event.issue.key, { force: true });
    console.log(`hindsight: assessed ${event.issue.key} on start: ${assessment?.status}, ${assessment?.risks?.length ?? 0} risks`);
  } catch (e) {
    console.warn(`hindsight: assessment on start failed for ${event.issue?.key}: ${e.message}`);
  }
}

// ---- Trigger: scorecard when an incident gets linked (SPEC §7) ----
export async function onIssueLinkCreated(event) {
  try {
    const entry = await recordIncidentLink(event.sourceIssueId, event.destinationIssueId);
    if (entry) console.log(`hindsight: scorecard + ${entry.incidentKey} → ${entry.issueKey}: ${entry.status}, flagged=${entry.flagged}`);
  } catch (e) {
    console.warn(`hindsight: scorecard skipped link ${event.id}: ${e.message}`);
  }
}

export async function onIssueLinkDeleted(event) {
  try {
    const pair = await removeIncidentLink(event.sourceIssueId, event.destinationIssueId);
    if (pair) console.log(`hindsight: scorecard - ${pair.incidentKey} → ${pair.issueKey}`);
  } catch (e) {
    // e.g. one side was deleted with its issue; nothing reliable to remove
    console.warn(`hindsight: scorecard removal skipped for link ${event.id}: ${e.message}`);
  }
}

// ---- Rovo action: assess-risk ----
export async function assessRiskAction(payload) {
  const issueKey = String(payload?.issueKey ?? '').trim().toUpperCase();
  if (!/^[A-Z][A-Z0-9_]+-\d+$/.test(issueKey)) {
    return 'Please give a Jira issue key, for example HIND-156.';
  }
  try {
    const [assessment, commitments] = await Promise.all([getAssessment(issueKey), getCommitments(issueKey)]);
    return assessmentText(assessment, commitments);
  } catch (e) {
    console.warn(`hindsight: assess-risk failed for ${issueKey}: ${e.message}`);
    return loadErrorText(issueKey, e.status);
  }
}
