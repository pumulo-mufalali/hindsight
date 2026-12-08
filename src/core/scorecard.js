// Scorecard: did Hindsight flag the work that later caused an incident? (docs/SPEC.md §7)

import { CONFIG } from './config.js';

/**
 * Decide which side of a new issue link is the incident and which is the assessed work.
 * `a` and `b` are { key, projectKey }. Returns { incidentKey, issueKey } or null.
 */
export function incidentPair(a, b, incidentProject) {
  const aInc = a?.projectKey === incidentProject;
  const bInc = b?.projectKey === incidentProject;
  if (aInc === bInc) return null; // both or neither are incidents
  return aInc ? { incidentKey: a.key, issueKey: b.key } : { incidentKey: b.key, issueKey: a.key };
}

/** The scorecard entry for a pair, or null when the work was never assessed. */
export function scorecardEntry(pair, assessment, at) {
  if (!pair || !assessment) return null;
  return {
    incidentKey: pair.incidentKey,
    issueKey: pair.issueKey,
    flagged: assessment.status === 'RISKS',
    status: assessment.status,
    at,
  };
}

/** Append an entry: one per (incident, issue) pair, newest last, capped. Pure: returns a new list. */
export function recordOutcome(entries, entry, config = CONFIG) {
  if (!entry) return entries ?? [];
  const list = (entries ?? []).filter(
    (e) => !(e.incidentKey === entry.incidentKey && e.issueKey === entry.issueKey),
  );
  list.push(entry);
  return list.slice(-config.scorecard.maxEntries);
}

/** Remove a pair's entry (the link was deleted). Pure. */
export function removeOutcome(entries, pair) {
  if (!pair) return entries ?? [];
  return (entries ?? []).filter((e) => !(e.incidentKey === pair.incidentKey && e.issueKey === pair.issueKey));
}

/** { flagged, total } over the newest `window` entries. */
export function scorecardSummary(entries, config = CONFIG) {
  const recent = (entries ?? []).slice(-config.scorecard.window);
  return { flagged: recent.filter((e) => e.flagged).length, total: recent.length };
}

export const projectKeyOf = (issueKey) => String(issueKey).split('-')[0];
