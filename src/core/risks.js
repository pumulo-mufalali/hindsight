// The three risk detectors (SPEC §5). Each returns a Risk or null.

import { CONFIG, PLANS, PLAN_BY_CAUSE } from './config.js';
import { daysBetween, quantile, pctGreaterThan } from './stats.js';

/** All incidents caused by items in the class, with the work item that caused each. */
export function classIncidents(classItems) {
  return classItems.flatMap((item) => item.incidents.map((incident) => ({ incident, workItemKey: item.key })));
}

const recentFirst = (a, b) => Date.parse(b.incident.startedAt) - Date.parse(a.incident.startedAt);
const worstFirst = (a, b) => a.incident.severity - b.incident.severity || recentFirst(a, b);

function toStory({ incident, workItemKey }) {
  return {
    incidentKey: incident.key,
    summary: incident.summary,
    severity: incident.severity,
    startedAt: incident.startedAt,
    durationMinutes: incident.durationMinutes,
    postmortemUrl: incident.postmortemUrl,
    fixPrUrl: incident.fixPrUrl,
    workItemKey,
  };
}

// 5.1
export function incidentRateRisk(classItems, baselineRate, config = CONFIG) {
  const n = classItems.length;
  const k = classItems.filter((i) => i.incidents.length > 0).length;
  const rate = n === 0 ? 0 : k / n;
  const { minIncidents, minLift } = config.incidentRate;
  if (k < minIncidents) return null;
  if (baselineRate > 0 && rate < minLift * baselineRate) return null;
  const story = classIncidents(classItems).sort(worstFirst)[0];
  return {
    type: 'INCIDENT_RATE',
    evidence: { k, n, rate, baselineRate },
    story: toStory(story),
    plan: PLANS.INCIDENT_RATE,
  };
}

// 5.2
export function recurringFailureRisk(classItems, usedIncidentKeys, config = CONFIG) {
  const all = classIncidents(classItems);
  const byCause = new Map();
  for (const entry of all) {
    for (const cause of entry.incident.causes) {
      if (!byCause.has(cause)) byCause.set(cause, []);
      byCause.get(cause).push(entry);
    }
  }
  if (byCause.size === 0) return null;

  const latest = (entries) => Math.max(...entries.map((e) => Date.parse(e.incident.startedAt)));
  const [theme, entries] = [...byCause.entries()].sort(
    ([ca, ea], [cb, eb]) => eb.length - ea.length || latest(eb) - latest(ea) || ca.localeCompare(cb),
  )[0];
  if (entries.length < config.recurring.minOccurrences) return null;

  const sorted = [...entries].sort(recentFirst);
  const story = sorted.find((e) => !usedIncidentKeys.has(e.incident.key)) ?? sorted[0];
  return {
    type: 'RECURRING_FAILURE',
    evidence: { theme, occurrences: entries.length, n: classItems.length },
    story: toStory(story),
    plan: PLAN_BY_CAUSE[theme] ?? PLANS.RECURRING_FAILURE_GENERIC(theme, story.incident.key),
  };
}

// 5.3
export function durationRisk(target, classItems, config = CONFIG) {
  if (!(target.estimateDays > 0)) return null; // null, 0 or invalid: no estimate (SPEC §5.3)
  const cycles = classItems
    .filter((i) => i.resolvedAt)
    .map((i) => daysBetween(i.createdAt, i.resolvedAt))
    .filter((d) => Number.isFinite(d) && d >= 0); // bad imports: resolved before created (SPEC §2)
  if (cycles.length < config.minClassSize) return null;
  const fasterThanPct = pctGreaterThan(cycles, target.estimateDays);
  if (fasterThanPct < config.duration.minFasterThanPct) return null;
  const p50 = Math.round(quantile(cycles, 0.5));
  const p80 = Math.round(quantile(cycles, 0.8));
  return {
    type: 'DURATION',
    evidence: { estimateDays: target.estimateDays, p50, p80, fasterThanPct, n: cycles.length },
    story: null,
    plan: PLANS.DURATION(p50),
  };
}
