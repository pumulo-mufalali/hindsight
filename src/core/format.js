// All user-facing wording. The panel and Rovo both use this, so they say the same thing (SPEC §8).

const pct = (x) => `${Math.round(x * 100)}%`;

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

export function riskSentence(risk) {
  const e = risk.evidence;
  switch (risk.type) {
    case 'INCIDENT_RATE':
      return `${e.k} of ${e.n} similar changes (${pct(e.rate)}) caused an incident. Your team's usual rate is ${pct(e.baselineRate)}.`;
    case 'RECURRING_FAILURE':
      return `"${e.theme}" was the cause in ${e.occurrences} incidents across these ${e.n} similar changes.`;
    case 'DURATION':
      return `Similar work took ${e.p50} days on median (80% finished within ${e.p80}), across ${e.n} items. The estimate is ${e.estimateDays} days, faster than ${e.fasterThanPct}% of them.`;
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
    lines.push('', `Closest past work: ${assessment.referenceClass.map((r) => `${r.key} (${r.score})`).join(', ')}`);
  }
  return lines.join('\n');
}
