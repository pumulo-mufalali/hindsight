// Deterministic demo dataset for the "Acme Pay" demo site and the acceptance tests.
// DEMO DATA ONLY: never used by the product at runtime.
//
// Usage: node scripts/seed/generate.js   → writes seed/dataset.json and seed/jira-import.csv
//
// Planted story (see docs/SPEC.md §9): payment/cache work fails far more often than the rest,
// and the recurring cause is "cache-migration". Notifications work is safe and fast.

import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CLUSTERS = [
  {
    name: 'payments-cache', count: 20, components: ['payments'], labels: [['cache', 'backend']],
    cycle: [5, 16],
    summaries: [
      'Migrate payment token cache to Redis', 'Move payment session cache to new Redis cluster',
      'Cache payment provider responses in Redis', 'Invalidate payment session cache on refund',
      'Shard payment session cache by merchant', 'Upgrade Redis client for payment cache',
      'Warm payment cache after deploy', 'Migrate fraud score cache to Redis cluster',
      'Add TTL to payment session cache', 'Replace in-memory payment cache with Redis',
    ],
    // index within cluster → incident
    incidents: {
      2: { summary: 'Stale card tokens served after Redis migration', severity: 2, minutes: 95, causes: ['cache-migration'], pr: 214 },
      5: { summary: 'Checkout 500s after Friday cache deploy', severity: 2, minutes: 38, causes: ['friday-deploy'], pr: 239 },
      8: { summary: 'Refunds double-processed after cache key change', severity: 2, minutes: 120, causes: ['cache-migration'], pr: 262 },
      11: { summary: 'Payment latency spike after Friday release', severity: 3, minutes: 25, causes: ['friday-deploy'], pr: 280 },
      14: { summary: 'Payment sessions dropped after cache cutover', severity: 1, minutes: 47, causes: ['cache-migration'], pr: 311 },
      17: { summary: 'Merchant sessions lost during cache resharding', severity: 2, minutes: 64, causes: ['cache-migration'], pr: 337 },
    },
  },
  {
    name: 'payments-other', count: 15, components: ['payments'], labels: [['backend'], ['refunds']],
    cycle: [3.5, 8],
    summaries: [
      'Add partial refund support', 'Support Apple Pay for EU merchants', 'Retry failed payouts nightly',
      'Show payment method on receipts', 'Validate IBAN format on payouts', 'Upgrade Stripe SDK',
      'Log provider decline codes', 'Add currency rounding rules for JPY',
    ],
    incidents: {
      6: { summary: 'Payouts stalled on provider timeout', severity: 3, minutes: 140, causes: ['third-party-timeout'], pr: 251 },
    },
  },
  {
    name: 'checkout', count: 25, components: ['checkout'], labels: [['frontend']], cycle: [2, 6],
    summaries: [
      'Redesign checkout address form', 'Add promo code field to checkout', 'Persist checkout step on reload',
      'Show delivery estimate at checkout', 'Improve checkout error messages', 'Add guest checkout',
    ],
    incidents: {
      9: { summary: 'Guest checkout shown to all users before launch', severity: 3, minutes: 30, causes: ['missing-feature-flag'], pr: 245 },
    },
  },
  {
    name: 'auth', count: 20, components: ['auth'], labels: [['security', 'backend']], cycle: [2, 7],
    summaries: [
      'Rotate JWT signing keys', 'Add SSO login for enterprise', 'Rate-limit password reset',
      'Enforce MFA for admins', 'Expire idle sessions after 30 minutes',
    ],
    incidents: {
      12: { summary: 'Logins failing after manual config change', severity: 2, minutes: 52, causes: ['config-drift'], pr: 298 },
    },
  },
  {
    name: 'search', count: 20, components: ['search'], labels: [['backend']], cycle: [2, 7],
    summaries: [
      'Add typo tolerance to product search', 'Index product reviews', 'Boost in-stock items in results',
      'Add search filters for brand', 'Reindex catalog nightly',
    ],
    incidents: {
      4: { summary: 'Search down during products table migration', severity: 2, minutes: 75, causes: ['schema-migration-lock'], pr: 228 },
    },
  },
  {
    name: 'notifications', count: 25, components: ['notifications'], labels: [['email'], ['frontend']],
    cycle: [0.5, 3.5],
    summaries: [
      'Update shipping email template', 'Add unsubscribe link to promo emails', 'Fix typo in password reset email',
      'Localise order emails to German', 'Change sender name on receipts', 'Add order number to SMS',
    ],
    incidents: {},
  },
  {
    name: 'cart', count: 25, components: ['cart'], labels: [['frontend']], cycle: [1, 5],
    summaries: [
      'Show item count badge on cart', 'Save cart for logged-in users', 'Add remove-all button to cart',
      'Show low-stock warning in cart', 'Animate add-to-cart',
    ],
    incidents: {},
  },
];

// The three demo targets (SPEC §9). They are created as open issues after the history.
export const DEMO_TARGETS = {
  hero: {
    summary: 'Migrate payment session cache to Redis Cluster',
    description: 'Move payment session storage from the single Redis node to Redis Cluster before peak season.',
    type: 'Story', components: ['payments'], labels: ['cache'], estimateDays: 3,
  },
  quiet: {
    summary: 'Update order confirmation email copy',
    description: 'Marketing asked for friendlier wording in the order confirmation email.',
    type: 'Task', components: ['notifications'], labels: ['email'], estimateDays: 2,
  },
  thin: {
    summary: 'Train first learning-to-rank model',
    description: 'Prototype a learning-to-rank model for product results.',
    type: 'Story', components: ['ml-ranking'], labels: ['ml'], estimateDays: 5,
  },
};

const DAY = 24 * 60 * 60 * 1000;
const START = Date.parse('2025-12-01T09:00:00Z');
const SPAN_DAYS = 340;

export function generate(seed = 42) {
  const rand = mulberry32(seed);
  const between = ([lo, hi]) => lo + rand() * (hi - lo);

  // Interleave clusters over time so history looks like real life.
  const slots = CLUSTERS.flatMap((c) => Array.from({ length: c.count }, (_, i) => ({ cluster: c, i })));
  for (let j = slots.length - 1; j > 0; j--) {
    const r = Math.floor(rand() * (j + 1));
    [slots[j], slots[r]] = [slots[r], slots[j]];
  }

  const history = [];
  const incidents = [];
  const postmortems = [];
  slots.forEach(({ cluster, i }, n) => {
    const key = `HIND-${n + 1}`;
    const created = START + (n / slots.length) * SPAN_DAYS * DAY + rand() * DAY;
    const resolved = created + between(cluster.cycle) * DAY;
    const item = {
      key,
      summary: cluster.summaries[i % cluster.summaries.length],
      description: '',
      type: rand() < 0.2 ? 'Bug' : 'Story',
      components: cluster.components,
      labels: cluster.labels[i % cluster.labels.length],
      files: [],
      createdAt: new Date(created).toISOString(),
      resolvedAt: new Date(resolved).toISOString(),
      estimateDays: Math.max(1, Math.round(between(cluster.cycle) * 0.6)),
      incidents: [],
    };
    const spec = cluster.incidents[i];
    if (spec) {
      const incKey = `INC-${incidents.length + 1}`;
      const startedAt = new Date(resolved + between([1, 10]) * DAY).toISOString();
      const incident = {
        key: incKey,
        summary: spec.summary,
        severity: spec.severity,
        startedAt,
        durationMinutes: spec.minutes,
        causes: spec.causes,
        postmortemUrl: null, // set by the loader once the Confluence page exists
        fixPrUrl: `https://bitbucket.org/acme-pay-demo/pay/pull-requests/${spec.pr}`,
      };
      item.incidents.push(incident);
      incidents.push({ ...incident, causedBy: key });
      postmortems.push({
        incidentKey: incKey,
        title: `Postmortem ${incKey}: ${spec.summary}`,
        body: `Impact: ${spec.minutes} minutes, severity ${spec.severity}. Trigger: ${key} (${item.summary}). ` +
          `Root cause theme: ${spec.causes.join(', ')}. Fixed in PR #${spec.pr}.`,
      });
    }
    history.push(item);
  });

  const now = new Date(START + (SPAN_DAYS + 6) * DAY).toISOString();
  const targets = Object.fromEntries(
    Object.entries(DEMO_TARGETS).map(([name, t], idx) => [name, {
      key: `HIND-${history.length + idx + 1}`, files: [], createdAt: now, resolvedAt: null, incidents: [], ...t,
    }]),
  );
  return { seed, now, history, incidents, postmortems, targets };
}

// ---------- CSV for the Jira CSV importer (keeps Created/Resolved dates; see ADR-004) ----------

const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const jiraDate = (iso) => (iso ? iso.slice(0, 16).replace('T', ' ') : ''); // importer format: yyyy-MM-dd HH:mm

function toCsv(header, rows) {
  return [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\n') + '\n';
}

// One file for both projects, in the format proven by seed/import-test-2.csv on 2026-12-06:
// "Defined in CSV" projects, dates as yyyy-MM-dd HH:mm, incidents end in status "Closed" (the JSM
// incident workflow has no "Done"), and links reference "Issue Id" values in the same file.
// Map field value boxes must stay unticked: the importer crashes on that page for multi-project files.
const HIND = ['Hindsight', 'HIND', 'software'];
const INC_JSM = ['Incidents', 'INC', 'service_desk'];
const PRIORITY_BY_SEVERITY = ['Highest', 'High', 'Medium', 'Low'];

export const IMPORT_HEADER = ['Issue Id', 'Project Name', 'Project Key', 'Project Type', 'Summary', 'Issue Type',
  'Description', 'Component', 'Label', 'Label', 'Label', 'Date Created', 'Date Resolved', 'Status', 'Resolution',
  'Original Estimate', 'Priority', 'Linked Issue'];

// Judges' variant (docs/JUDGES.md): judges' sites may have no Jira Service Management, and judging runs
// until 2027-02-03, past the 400-day history window for the oldest items. So INC becomes an ordinary Jira
// project (issue type Bug, status Done), and every date moves later by `shiftDays`. Durations don't change,
// so the assessment numbers don't either (test/seed.test.js).
// Projects the importer *creates* get Jira's classic workflow (Open, In Progress, Resolved, Reopened,
// Closed): there is no "Done" or "To Do" (verified on a fresh site 2026-12-09), so judges' data uses
// Closed (status category Done) and Open.
export const JUDGE_OPTIONS = Object.freeze({
  shiftDays: 30, incidentsAsJira: true, doneStatus: 'Closed', openStatus: 'Open',
});

// Public links for judges' incidents (ADR-009): real merged PRs from load.js, and public Markdown
// postmortems (scripts/seed/postmortems.js) in the public demo repo.
export const DEMO_REPO = 'https://bitbucket.org/pumulo-hindsight/acme-pay';
export const postmortemUrl = (incidentKey) => `${DEMO_REPO}/src/main/postmortems/${incidentKey}.md`;
const STATE_FILE = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'seed', 'load-state.json');

/** Seed incident key → merged fix PR URL, as recorded by load.js (Bitbucket numbers its own PRs). */
export function fixPrUrls() {
  return existsSync(STATE_FILE) ? JSON.parse(readFileSync(STATE_FILE, 'utf8')).prs ?? {} : {};
}

/** Incident description carrying its links, which Hindsight reads (ADR-009). */
export function incidentLinksText(incidentKey, prs) {
  return [prs[incidentKey] && `Fix PR: ${prs[incidentKey]}`, `Postmortem: ${postmortemUrl(incidentKey)}`]
    .filter(Boolean).join(' | '); // one line: no line breaks inside a CSV cell
}

const shiftIso = (iso, days) => (iso ? new Date(Date.parse(iso) + days * 864e5).toISOString() : iso);

/** Pure: the same dataset with every timestamp moved by `days`. */
export function shiftDataset(data, days) {
  if (!days) return data;
  const s = (iso) => shiftIso(iso, days);
  const item = (it) => ({
    ...it, createdAt: s(it.createdAt), resolvedAt: s(it.resolvedAt),
    incidents: (it.incidents ?? []).map((inc) => ({ ...inc, startedAt: s(inc.startedAt) })),
  });
  return {
    ...data,
    now: s(data.now),
    history: data.history.map(item),
    targets: Object.fromEntries(Object.entries(data.targets).map(([k, t]) => [k, item(t)])),
    incidents: data.incidents.map((inc) => ({ ...inc, startedAt: s(inc.startedAt) })),
  };
}

export function importCsv(rawData, {
  shiftDays = 0, incidentsAsJira = false, doneStatus = 'Done', openStatus = 'To Do', incidentLinks = null,
} = {}) {
  const data = shiftDataset(rawData, shiftDays);
  const INC = incidentsAsJira ? ['Incidents', 'INC', 'software'] : INC_JSM;
  const incidentType = incidentsAsJira ? 'Bug' : '[System] Incident';
  const incidentStatus = incidentsAsJira ? doneStatus : 'Closed'; // the JSM incident workflow ends in Closed
  const ids = new Map(); // seed key → CSV "Issue Id"
  data.history.forEach((item, i) => ids.set(item.key, String(i + 1)));
  Object.values(data.targets).forEach((t, i) => ids.set(t.key, String(1001 + i)));
  data.incidents.forEach((inc, i) => ids.set(inc.key, String(2001 + i)));

  const workRow = (item) => {
    const done = Boolean(item.resolvedAt);
    return [
      ids.get(item.key), ...HIND, item.summary, item.type, item.description, item.components[0],
      item.labels[0], item.labels[1] ?? '', `hindsight-seed-${item.key}`,
      jiraDate(item.createdAt), done ? jiraDate(item.resolvedAt) : '', done ? doneStatus : openStatus, done ? 'Done' : '',
      item.estimateDays ? item.estimateDays * 8 * 3600 : '', 'Medium',
      item.incidents[0] ? ids.get(item.incidents[0].key) : '',
    ];
  };
  const incidentRow = (inc) => [
    ids.get(inc.key), ...INC, inc.summary, incidentType, incidentLinks ? incidentLinksText(inc.key, incidentLinks) : '', '',
    `cause:${inc.causes[0]}`, `hindsight-seed-${inc.key}`, '',
    jiraDate(inc.startedAt), jiraDate(new Date(Date.parse(inc.startedAt) + inc.durationMinutes * 60000).toISOString()),
    incidentStatus, 'Done', '', PRIORITY_BY_SEVERITY[inc.severity - 1], '',
  ];
  return toCsv(IMPORT_HEADER, [
    ...data.history.map(workRow),
    ...Object.values(data.targets).map(workRow),
    ...data.incidents.map(incidentRow),
  ]);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const out = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'seed');
  mkdirSync(out, { recursive: true });
  const data = generate(42);
  writeFileSync(join(out, 'dataset.json'), JSON.stringify(data, null, 2));
  writeFileSync(join(out, 'jira-import.csv'), importCsv(data));
  writeFileSync(join(out, 'judge-import.csv'), importCsv(data, { ...JUDGE_OPTIONS, incidentLinks: fixPrUrls() }));
  console.log(`seed: ${data.history.length} history items, ${data.incidents.length} incidents → ${out}`);
}
