// All user-facing wording. The panel and Rovo both use this, so they say the same thing (SPEC §8).

const pct = (x) => `${Math.round(x * 100)}%`;
export const days = (n) => `${n} day${n === 1 ? '' : 's'}`;

export function formatDuration(minutes) {
  if (minutes == null) return null;
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function headline(assessment) {
  const { status, classSize, needed } = assessment;
  if (status === 'INSUFFICIENT_HISTORY') {
    return `Not enough similar history yet (${classSize} of the ${needed} needed).`;
  }
  if (status === 'QUIET') return `No strong signals from ${classSize} similar past changes.`;
  return `${assessment.risks.length} risk${assessment.risks.length > 1 ? 's' : ''} from ${classSize} similar past changes`;
}

export const RISK_LABEL = {
  INCIDENT_RATE: 'Incident rate',
  RECURRING_FAILURE: 'Recurring cause',
  DURATION: 'Estimate vs history',
};

/** Body of the QUIET state: silence is deliberate, not a failure (SPEC §4). */
export function quietMessage() {
  return 'None of the warning signs passed the evidence bar for this work, so there is nothing to flag.';
}

/** Body of the INSUFFICIENT_HISTORY state: what is missing and how to get there. */
export function insufficientMessage(assessment) {
  const { classSize, needed } = assessment;
  return `Hindsight compares new work with finished work in this project. It needs ${needed} similar finished items and found ${classSize}. Components and labels on issues help it find matches.`;
}

export function baselineLine(assessment) {
  const { incidentRate, historySize } = assessment.baseline;
  return `Team baseline: ${pct(incidentRate)} of ${historySize} past items caused an incident.`;
}

export function referenceLine(ref) {
  return `${ref.summary} (${pct(ref.score)} match)`;
}

/** "just now", "5 min ago". `now` is passed in: the core has no clock. */
export function ago(at, now) {
  const minutes = Math.max(0, Math.round((Date.parse(now) - Date.parse(at)) / 60_000));
  if (!Number.isFinite(minutes) || minutes < 1) return 'just now'; // a missing date must not print "NaN"
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
}

export const checkedAgo = (generatedAt, now) => `Checked ${ago(generatedAt, now)}`;

export const committedAgo = (commitment, now) => `committed ${ago(commitment.at, now)}`;

/** A readable sentence for a failed load, from the HTTP status Jira returned (SPEC §8). */
export function loadErrorText(issueKey, status) {
  if (status === 404 || status === 403) {
    return `Hindsight can't see ${issueKey}: it doesn't exist, or the app has no permission to read it.`;
  }
  if (status === 401) return 'Hindsight is not authorised on this site. Ask an admin to reinstall or re-consent the app.';
  if (status === 429) return 'Jira is limiting requests right now. Try again in a minute.';
  return `Hindsight couldn't read the history for ${issueKey}${status ? ` (Jira returned ${status})` : ''}. Try again in a moment.`;
}

/** Panel line for the scorecard (SPEC §7). null when there is nothing to report. */
export function scorecardLine({ flagged, total }) {
  if (!total) return null;
  return `Hindsight flagged ${flagged} of the last ${total} incident${total > 1 ? 's' : ''} linked to assessed work.`;
}

export function riskSentence(risk) {
  const e = risk.evidence;
  switch (risk.type) {
    case 'INCIDENT_RATE':
      return `${e.k} of ${e.n} similar changes (${pct(e.rate)}) caused an incident. Your team's usual rate is ${pct(e.baselineRate)}.`;
    case 'RECURRING_FAILURE':
      return `"${e.theme}" was the cause in ${e.occurrences} incidents across these ${e.n} similar changes.`;
    case 'DURATION':
      return `Similar work took ${days(e.p50)} on median (80% finished within ${e.p80}), across ${e.n} items. The estimate is ${days(e.estimateDays)}, faster than ${e.fasterThanPct}% of them.`;
    default:
      throw new Error(`Unknown risk type ${risk.type}`);
  }
}

export function storyLine(story) {
  if (!story) return null;
  const outage = formatDuration(story.durationMinutes);
  return `e.g. ${story.incidentKey}: ${story.summary}${outage ? ` (${outage} outage)` : ''}, caused by ${story.workItemKey}`;
}

/** Plain-text rendering for Rovo and comments. */
export function assessmentText(assessment, commitments = {}) {
  const lines = [`Hindsight for ${assessment.issueKey}: ${headline(assessment)}`];
  assessment.risks.forEach((risk, i) => {
    lines.push('', `${i + 1}. ${riskSentence(risk)}`);
    const story = storyLine(risk.story);
    if (story) lines.push(`   ${story}`);
    if (risk.story?.fixPrUrl) lines.push(`   Fix: ${risk.story.fixPrUrl}`);
    if (risk.story?.postmortemUrl) lines.push(`   Postmortem: ${risk.story.postmortemUrl}`);
    const committed = commitments[risk.type];
    lines.push(`   Plan${committed ? ' (committed)' : ''}: ${committed?.plan ?? risk.plan}`);
  });
  if (assessment.referenceClass.length) {
    lines.push('', `Closest past work: ${assessment.referenceClass.map((r) => `${r.key} (${pct(r.score)} match)`).join(', ')}`);
  }
  return lines.join('\n');
}
