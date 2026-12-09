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
| A2 | `avi:jira:updated:issue` payload has `issue.key` and `changelog.items[].field/toString` | src/index.js | **verified 2026-12-08**: moving HIND-156 to In Progress logged "hindsight: assessed HIND-156 on start: RISKS, 3 risks" (`forge logs`) |
| A3 | `rovo:agent` with inline `prompt`, `conversationStarters`, `actions`; `action` with `actionVerb: GET`, `inputs` | manifest.yml | **lint + deploy OK 2026-12-06**; agent not yet seen in Rovo chat |
| A4 | Action handler receives inputs as top-level `payload.issueKey` | src/index.js | **verified 2026-12-08** via the MCP tool (the HIND-156 call returned that issue's assessment) |
| A5 | `POST /rest/api/3/search/jql` with `nextPageToken` pagination | adapters/jira.js | **verified 2026-12-06**: all 150 history items fetched (baseline "7% of 150") |
| A6 | `@forge/kvs` exports `kvs.get/set`; keys may contain `:` | service/assessIssue.js | **verified 2026-12-06** (`assessment:HIND-2` written without error) |
| A7 | UI Kit components used (`Box, Stack, Inline, Text, Strong, Link, Button, Checkbox, Lozenge, Spinner, SectionMessage`) and their props | frontend/index.jsx | **verified 2026-12-08**: risk cards render on HIND-156, the success SectionMessage on HIND-157, and `Link` renders Fix PR and Postmortem on HIND-156. |
| A15 | `rovo:mcp` (Preview) with `tools: [assess-risk]` exposes the action at `https://mcp.atlassian.com/forge/<appId>`, and works on a site without Rovo once the admin enables external MCP exposure | manifest.yml, ADR-008 | **verified 2026-12-08**: after the admin clicked "Enable tools" (admin → Apps → Sites → site → Connected apps → Hindsight → Tools), Claude Code connected over OAuth and called `assess-risk_development` for HIND-156/157/158. The output matches the panel. **Rovo is not needed.** |
| A16 | `avi:jira:created:issuelink` / `deleted:issuelink` payload has top-level `sourceIssueId` and `destinationIssueId` (ids, not keys), needs only `read:jira-work`, and fires for links created through the REST API | src/index.js, SPEC §7 | **created verified 2026-12-08**: an MCP-created link INC-11 ↔ HIND-156 logged "scorecard + INC-11 → HIND-156: RISKS, flagged=true". **Deleted verified 2026-12-08**: the user removed the link in the Jira UI and the app logged "scorecard - INC-11 → HIND-156" |
| A17 | Linked incidents are fetched with JQL `id in (...)`, using ids from `issuelinks`. `key in (...)` silently matched nothing after the INC project was deleted and re-created with the same keys. | adapters/jira.js | **verified 2026-12-09** on the judge test site: 0 → 10 incidents loaded, baseline 7% |
| A13 | Design-pass additions: `Heading size`, `LoadingButton isLoading`, `Box xcss={xcss({ borderRadius })}`, `Text size/color`, `Lozenge danger/warning`, `Spinner size`. Props checked against the installed `@atlaskit/forge-react-types` | frontend/index.jsx | **verified 2026-12-08** (screenshots of HIND-156/157/158): Heading, LoadingButton, small subtle Text, danger/warning Lozenges and the info/success SectionMessages render. `color.background.neutral.subtle` is transparent, so cards use `elevation.surface.sunken`. Spinner and the error state not yet seen. |
| A14 | Editable plan: `TextArea` (`value`, `maxLength`, `minimumRows`, `onChange` → `event.target.value`), `User accountId`, `Checkbox isDisabled`, `Button isDisabled`, `context.accountId` in the resolver | frontend/index.jsx, src/index.js | **verified 2026-12-08** on HIND-156: edited text committed, User shows the name and avatar, and unticking restores the suggested plan |
| A8 | Scopes are enough: `read:jira-work`, `storage:app`, `search:confluence` | manifest.yml | **Jira verified 2026-12-06** (full assessment on HIND-156). Postmortem URLs come from remote links (verified 2026-12-08), so the Confluence CQL fallback has still not been exercised; it fails silently to null by design. |
| A9 | Jira CSV importer keeps `Date Created`/`Date Resolved` (format `yyyy-MM-dd HH:mm`) | scripts/seed, ADR-004 | **verified 2026-12-06** on HIND-5 via REST: created, resolved, component, `timeoriginalestimate` and the cross-project link were all stored. Times are read in the importing user's timezone. |
| A10 | Rovo is available on the dev site and judges' sites | DEMO.md | **BLOCKED 2026-12-08** on `pumulo-hindsight`: there is no "Ask Rovo"/Chat button and admin → AI and Rovo → Agents shows "No agents". Atlassian's what-is-rovo page says: "We can't enable Rovo on sites where the organization is registered with a generic email domain such as gmail.com". The org was registered with a public email address. The app install itself is up to date in Jira and Confluence. |
| A11 | Forge bundles ESM `import` files without `"type": "module"` in package.json | package.json | **verified 2026-12-06** (deploy bundled OK) |
| A12 | `core/format.js` can be imported by the UI Kit bundle (shared with the backend) | frontend/index.jsx | **verified 2026-12-06** (headline rendered from format.js) |
