// Tunable numbers. Documented in docs/SPEC.md §6; change both together.

export const CONFIG = Object.freeze({
  similarity: Object.freeze({
    weights: Object.freeze({ components: 0.35, labels: 0.25, files: 0.25, text: 0.15 }),
    minScore: 0.35,
    maxClassSize: 30,
  }),
  minClassSize: 8,
  incidentRate: Object.freeze({ minIncidents: 2, minLift: 2 }),
  recurring: Object.freeze({ minOccurrences: 2 }),
  duration: Object.freeze({ minFasterThanPct: 80, hoursPerDay: 8 }),
  maxRisks: 3,
  startStatuses: Object.freeze(['In Progress']),
  cacheTtlMinutes: 60,
  referenceClassPreview: 5,
  planMaxLength: 280,
  scorecard: Object.freeze({ maxEntries: 200, window: 10 }),
});

// If-then plans for known cause themes (SPEC §5.2). Anything else gets the generic plan.
export const PLAN_BY_CAUSE = Object.freeze({
  'cache-migration': 'If we move cached data, then we dual-write and verify reads before cutover.',
  'friday-deploy': 'If the deploy would land on a Friday, then we hold it until Monday morning.',
  'missing-feature-flag': 'If the change is user-facing, then it ships behind a feature flag.',
  'schema-migration-lock': 'If we migrate a large table, then we run it online in batches, off-peak.',
  'third-party-timeout': 'If we call a third-party API, then we set a timeout and a fallback path.',
  'config-drift': 'If we change config, then we change it in code review, not by hand in production.',
});

export const PLANS = Object.freeze({
  INCIDENT_RATE: 'If this reaches production, then it ships behind a feature flag with a rollback plan.',
  RECURRING_FAILURE_GENERIC: (theme, storyKey) =>
    `If we touch ${theme}, then we read the postmortem of ${storyKey} before merging.`,
  DURATION: (p50) =>
    `If it isn't merged by day ${Math.max(1, p50)}, then we re-plan with the team instead of extending silently.`,
});
