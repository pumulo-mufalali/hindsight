# SPEC: Hindsight behaviour

This is the source of truth for behaviour. Code in `src/core/` implements §3–§6 exactly. If code and spec disagree, one of them is a bug.

## 1. Triggers: when an assessment runs

| Trigger | Action |
|---|---|
| Issue transitions into a status in `startStatuses` (default: `In Progress`; matched ignoring case) | Compute the assessment and cache it in KVS (`assessment:<issueKey>`). |
| Panel opened, cache missing or older than `cacheTtlMinutes` | Compute, cache, return. |
| Panel "Refresh" button | Recompute, ignoring the cache. |
| Rovo action `assess-risk` | Return the cached assessment if it is fresh, else compute. |
| A new incident issue is linked to an assessed issue | Record a scorecard outcome (§7). *(milestone M5)* |

## 2. Data model (core input)

The adapters map Atlassian data into these plain objects. The core never sees raw API responses.

```ts
WorkItem {
  key: string                 // "HIND-12"
  summary: string
  description: string         // plain text; may be ""
  type: string                // "Story" | "Task" | "Bug" | ...
  components: string[]
  labels: string[]
  files: string[]             // paths touched by linked PRs; [] when unknown
  createdAt: string           // ISO date: treated as work start (ADR-004)
  resolvedAt: string | null   // null = not finished
  estimateDays: number | null // original estimate ÷ hoursPerDay
  incidents: Incident[]       // incidents caused by this work (linked, see adapters)
}

Incident {
  key: string                 // "INC-12"
  summary: string
  severity: number            // 1 = worst … 4
  startedAt: string           // incident created
  durationMinutes: number | null  // resolved − created
  causes: string[]            // from labels "cause:<theme>" (prefix stripped)
  postmortemUrl: string | null
  fixPrUrl: string | null
}
```

**Incident links (ADR-005, ADR-009).** URLs come first from the incident's web (remote) links, then from URLs in its description: plain text, link marks, or smart-link cards. A **fix PR** is a URL containing `/pull-requests/` (Bitbucket) or `/pull/` (GitHub). A **postmortem** is a URL containing `/wiki/` (Confluence) or the word `postmortem` (any case). If neither source has one, the postmortem falls back to a Confluence title search for the incident key; a page counts only if its title contains the key as a whole word (`INC-1` doesn't match `INC-12`). An incident whose web links or Confluence search can't be read keeps whatever links it has; it never fails the assessment.

**Data hygiene.** An outage duration or cycle time that comes out negative (resolved before created, which bad imports can produce) is treated as unknown and left out. An original estimate of zero counts as no estimate; a positive estimate shorter than 0.1 days counts as 0.1 days.

## 3. Reference class (similar past work)

The **history** is the resolved work items returned by the history query (default JQL in ARCHITECTURE.md), excluding the target itself.

Similarity between target `t` and candidate `c` is a weighted sum of available features:

| Feature | Measure | Weight |
|---|---|---|
| components | Jaccard(t.components, c.components) | 0.35 |
| labels | Jaccard(t.labels, c.labels), ignoring labels starting with `cause:` or `hindsight` | 0.25 |
| files | Jaccard of the parent directories of t.files and c.files | 0.25 |
| text | cosine of TF-IDF vectors of `summary + description` (IDF over history + target) | 0.15 |

- A set feature is **unavailable** when both sides are empty. Unavailable features are dropped and the remaining weights are renormalised to sum to 1. Text is always available.
- The **reference class** is the candidates with score ≥ `minScore` (0.35), sorted by score descending (ties broken by key), truncated to `maxClassSize` (30).

## 4. Assessment status

| Status | Condition |
|---|---|
| `INSUFFICIENT_HISTORY` | Reference class size < `minClassSize` (8). No risks are shown. |
| `QUIET` | Class is big enough, but no risk passes its threshold. |
| `RISKS` | At least one risk passes. |

**Baseline incident rate** = (history items with ≥ 1 incident) ÷ (history size). It is reported with every assessment.

## 5. Risks

Risks are evaluated in this fixed order, and at most `maxRisks` (3) are shown:
**1. INCIDENT_RATE → 2. RECURRING_FAILURE → 3. DURATION.**

Every risk has: `type`, `evidence` (counts, always including n), `story` (one incident, or null for DURATION), `plan` (an if-then string).

### 5.1 INCIDENT_RATE
- `k` = class items with ≥ 1 incident, `n` = class size, `rate = k / n`.
- Shown when `k ≥ incidentRate.minIncidents` (2) **and** `rate ≥ incidentRate.minLift × baseline` (2×). If the baseline is 0, require only `k ≥ minIncidents`.
- Story: the worst incident in the class (lowest severity number, then most recent).
- Plan: `If this reaches production, then it ships behind a feature flag with a rollback plan.`

### 5.2 RECURRING_FAILURE
- Count the causes across all incidents of the class. Pick the most frequent theme (ties: most recent occurrence, then alphabetical).
- Shown when its count ≥ `recurring.minOccurrences` (2).
- Story: the most recent incident with that cause that is **not** already used as a story by a higher risk; if none, the most recent one with that cause.
- Plan: from `PLAN_BY_CAUSE` in config.js if the theme is listed, otherwise `If we touch <theme>, then we read the postmortem of <story key> before merging.`

### 5.3 DURATION
- Needs `target.estimateDays` greater than 0 and ≥ `minClassSize` class items that have a `resolvedAt`.
- `cycleDays = (resolvedAt − createdAt)` in days (see ADR-004).
- `fasterThanPct` = % of class items whose cycleDays > estimate, rounded.
- Shown when `fasterThanPct ≥ duration.minFasterThanPct` (80), meaning the estimate is more optimistic than at least 80% of similar work.
- Evidence: median (p50) and p80 by nearest rank, rounded to whole days.
- Wording: "1 day", "2 days" (singular when the number is 1).
- Plan: `If it isn't merged by day <p50>, then we re-plan with the team instead of extending silently.` The day in the plan is at least 1.

## 6. Tunables (`src/core/config.js`)

| Key | Default | Meaning |
|---|---|---|
| `similarity.weights` | 0.35 / 0.25 / 0.25 / 0.15 | components / labels / files / text |
| `similarity.minScore` | 0.35 | minimum similarity to join the class |
| `similarity.maxClassSize` | 30 | class size cap |
| `minClassSize` | 8 | below this: `INSUFFICIENT_HISTORY` |
| `incidentRate.minIncidents` | 2 | |
| `incidentRate.minLift` | 2 | class rate ÷ baseline |
| `recurring.minOccurrences` | 2 | |
| `duration.minFasterThanPct` | 80 | |
| `duration.hoursPerDay` | 8 | estimate seconds → days |
| `maxRisks` | 3 | |
| `startStatuses` | `["In Progress"]` | statuses that trigger an assessment |
| `cacheTtlMinutes` | 60 | |
| `referenceClassPreview` | 5 | items listed under "Why these N?" |
| `planMaxLength` | 280 | characters kept from an edited plan (§7) |
| `scorecard.maxEntries` | 200 | entries kept per project (§7) |
| `scorecard.window` | 10 | newest entries summarised in the panel line (§7) |

## 7. Commitments and scorecard

- **Commit:** the user ticks a risk's plan (optionally editing the text). It is stored at `commitments:<issueKey>` as `{ [riskType]: { plan, accountId, at } }`. Unticking removes the entry.
- **Editing:** "Edit plan" opens the suggested plan as text. The user's text is cleaned by `normalizePlan`: whitespace is collapsed and trimmed, and the text is cut to `planMaxLength` characters. If nothing is left, the suggested plan is used. `riskType` must be one of the three risk types, or the commit is refused.
- **Shown:** a committed plan shows who committed (their Atlassian user) and when ("committed 5 min ago").
- **Scorecard** *(M5)*: when an incident gets linked to an issue with a stored assessment, append `{ incidentKey, issueKey, flagged: assessment.status === "RISKS", status, at }` to `scorecard:<projectKey>`.
  - Trigger: `avi:jira:created:issuelink`. The payload gives `sourceIssueId` and `destinationIssueId`; exactly one side must be in the incident project and the other must have a stored assessment, otherwise nothing is recorded.
  - One entry per (incident, issue) pair: linking the same pair again does not add a second entry. Deleting the link (`avi:jira:deleted:issuelink`) removes that pair's entry, so a mistaken link doesn't stay on the record. The list keeps the newest `scorecard.maxEntries`.
  - Panel line, shown only when at least one entry exists: "Hindsight flagged *f* of the last *n* incidents linked to assessed work", over the newest `scorecard.window` entries. An assessment that was QUIET or INSUFFICIENT_HISTORY counts as not flagged: the scorecard never flatters the tool.

## 8. Output: the Assessment object

```ts
Assessment {
  issueKey: string
  generatedAt: string
  status: "RISKS" | "QUIET" | "INSUFFICIENT_HISTORY"
  classSize: number
  needed: number                      // minClassSize
  baseline: { incidentRate: number, historySize: number }
  risks: Risk[]                       // 0–3, in §5 order
  referenceClass: { key, summary, score }[]   // top 5, for "Why these?"
}
```

User-facing wording is produced only by `src/core/format.js`, so the panel, Rovo and the MCP tool say the same thing.

**Errors.** A failed load is never shown as a raw API response. `loadErrorText(issueKey, status)` gives one readable sentence: 404/403 means "can't see the issue (doesn't exist or no permission)"; 401 means "not authorised, reinstall"; 429 means "try again in a minute"; anything else means "couldn't read the history, try again". The panel shows it in its error state; the MCP tool and Rovo action return it as their text result.

## 9. Acceptance criteria (encoded in test/acceptance.test.js)

On the seed dataset (`scripts/seed/generate.js`, seed 42):

1. **Hero** (`Migrate payment session cache to Redis Cluster`, components `payments`, labels `cache`, estimate 3d) → status `RISKS` with exactly 3 risks in the order INCIDENT_RATE, RECURRING_FAILURE, DURATION. The recurring theme is `cache-migration`.
2. **Quiet** (`Update order confirmation email copy`, component `notifications`) → status `QUIET`.
3. **Thin** (component `ml-ranking`, which has no history) → status `INSUFFICIENT_HISTORY`.
4. No two risks in one assessment share the same story incident.
5. Every rendered risk sentence contains the class size n.
