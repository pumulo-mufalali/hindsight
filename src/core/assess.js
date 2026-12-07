// The one entry point the rest of the app calls (SPEC §4, §5, §8).

import { CONFIG } from './config.js';
import { findReferenceClass } from './similarity.js';
import { incidentRateRisk, recurringFailureRisk, durationRisk } from './risks.js';

export function baselineIncidentRate(history) {
  const resolved = history.filter((h) => h.resolvedAt);
  if (resolved.length === 0) return 0;
  return resolved.filter((h) => h.incidents.length > 0).length / resolved.length;
}

/**
 * @param target  WorkItem being started
 * @param history WorkItem[] (past work; the target is ignored if present)
 * @param now     ISO timestamp. The core never reads the clock itself.
 */
export function assess(target, history, now, config = CONFIG) {
  const past = history.filter((h) => h.key !== target.key);
  const ranked = findReferenceClass(target, past, config);
  const classItems = ranked.map((r) => r.item);
  const baselineRate = baselineIncidentRate(past);

  const base = {
    issueKey: target.key,
    generatedAt: now,
    classSize: classItems.length,
    needed: config.minClassSize,
    baseline: { incidentRate: baselineRate, historySize: past.filter((h) => h.resolvedAt).length },
    referenceClass: ranked.slice(0, config.referenceClassPreview).map((r) => ({
      key: r.item.key,
      summary: r.item.summary,
      score: Math.round(r.score * 100) / 100,
    })),
  };

  if (classItems.length < config.minClassSize) {
    return { ...base, status: 'INSUFFICIENT_HISTORY', risks: [] };
  }

  const risks = [];
  const used = new Set();
  const push = (risk) => {
    if (!risk) return;
    risks.push(risk);
    if (risk.story) used.add(risk.story.incidentKey);
  };
  push(incidentRateRisk(classItems, baselineRate, config));
  push(recurringFailureRisk(classItems, used, config));
  push(durationRisk(target, classItems, config));

  const shown = risks.slice(0, config.maxRisks);
  return { ...base, status: shown.length ? 'RISKS' : 'QUIET', risks: shown };
}
