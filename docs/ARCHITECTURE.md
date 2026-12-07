# Architecture

## Shape

```
 Jira issue → In Progress ──trigger──┐
 Issue panel (UI Kit) ──resolver─────┤
 Rovo agent → action assess-risk ────┤
                                     ▼
                     src/index.js (thin wiring)
                                     ▼
              src/service/assessIssue.js ── KVS cache: assessment:<key>, commitments:<key>
                     │                     │
         src/adapters/jira.js        src/core/assess.js  (pure, tested offline)
         src/adapters/confluence.js     similarity → risks → status
         src/adapters/mapping.js (pure)  format.js (all wording)
```

**Rule:** data flows one way. Adapters fetch and map, core computes, the service caches, the entry points expose. The core never imports Forge (enforced by `test/purity.test.js`).

## Forge modules (manifest.yml)

| Module | Key | Purpose |
|---|---|---|
| `jira:issuePanel` | `hindsight-panel` | The panel (UI Kit, `render: native`) |
| `trigger` | `hindsight-on-issue-updated` | `avi:jira:updated:issue` → assess when status enters `startStatuses` |
| `rovo:agent` | `hindsight-agent` | Conversational pre-mortem (the bonus entry, ADR-006) |
| `action` | `assess-risk` | Returns `assessmentText()` for an issue key |
| `function` | `resolver-fn`, `on-issue-updated-fn`, `assess-risk-fn` | Handlers exported from `src/index.js` |

## Configuration (Forge environment variables, `forge variables set`)

| Variable | Default |
|---|---|
| `HINDSIGHT_INCIDENT_PROJECT` | `INC` |
| `HINDSIGHT_HISTORY_MAX` | `500` |
| `HINDSIGHT_HISTORY_JQL` | `project = "<target project>" AND statusCategory = Done AND resolved >= -400d ORDER BY resolved DESC` |

## Storage (Forge KVS)

| Key | Value |
|---|---|
| `assessment:<issueKey>` | Assessment (SPEC §8) |
| `commitments:<issueKey>` | `{ [riskType]: { plan, accountId, at } }` |
| `scorecard:<projectKey>` | *(M5)* list of outcomes |

## Performance budget

- History: at most 500 issues = 5 search pages, plus 1 remote-link call per linked incident (and maybe 1 Confluence search). Target under 10 s, well inside the Forge function timeout. If it's slow, cache history per project in KVS (parking lot).

## Assumptions to verify

Everything Forge-specific starts **unverified**. Update the status after `forge lint` and a real deploy. Never remove a row without verifying it.

| # | Assumption | Where | Status |
|---|---|---|---|
| A1 | Manifest keys for `jira:issuePanel` (`render: native`, `resolver.function`, `icon` URL) | manifest.yml | **verified 2026-12-06**: panel renders on HIND-2 via the issue's Apps (hexagon) button |
| A2 | `avi:jira:updated:issue` payload has `issue.key` and `changelog.items[].field/toString` | src/index.js | unverified |
| A3 | `rovo:agent` with inline `prompt`, `conversationStarters`, `actions`; `action` with `actionVerb: GET`, `inputs` | manifest.yml | **lint + deploy OK 2026-12-06**; agent not yet seen in Rovo chat |
| A4 | Action handler receives inputs as top-level `payload.issueKey` | src/index.js | unverified |
| A5 | `POST /rest/api/3/search/jql` with `nextPageToken` pagination | adapters/jira.js | **verified 2026-12-06**: all 150 history items fetched (baseline "7% of 150") |
| A6 | `@forge/kvs` exports `kvs.get/set`; keys may contain `:` | service/assessIssue.js | **verified 2026-12-06** (`assessment:HIND-2` written without error) |
| A7 | UI Kit components used (`Box, Stack, Inline, Text, Strong, Link, Button, Checkbox, Lozenge, Spinner, SectionMessage`) and their props | frontend/index.jsx | **verified 2026-12-07** except `Link`: risk cards render on HIND-156, the success SectionMessage on HIND-157. `Link` not seen yet (no PR/postmortem URLs). |
| A8 | Scopes are enough: `read:jira-work`, `storage:app`, `search:confluence` | manifest.yml | **Jira verified 2026-12-06** (full assessment on HIND-156). Confluence search not yet exercised with real pages; it fails silently to null by design. |
| A9 | Jira CSV importer keeps `Date Created`/`Date Resolved` (format `yyyy-MM-dd HH:mm`) | scripts/seed, ADR-004 | **verified 2026-12-06** on HIND-5 via REST: created, resolved, component, `timeoriginalestimate` and the cross-project link were all stored. Times are read in the importing user's timezone. |
| A10 | Rovo is available on the dev site and judges' sites | DEMO.md | **partly verified 2026-12-06**: billing on `pumulo-hindsight` lists "Rovo: Free" with included credits. The agent itself is not yet seen in chat. |
| A11 | Forge bundles ESM `import` files without `"type": "module"` in package.json | package.json | **verified 2026-12-06** (deploy bundled OK) |
| A12 | `core/format.js` can be imported by the UI Kit bundle (shared with the backend) | frontend/index.jsx | **verified 2026-12-06** (headline rendered from format.js) |
