# Decisions (ADRs)

Settled choices. Do not reopen one without the user's say-so. To change a decision, add a new ADR that supersedes it.

---

## ADR-001: Reframe Déjà Vu as a pre-mortem at work start (2026-12-06)
**Context.** The original idea, "find similar past incidents when a new incident arrives", overlaps with Rovo search and JSM similar requests, and acts after the damage is done.
**Decision.** Run at the transition into *In Progress* and present a risk assessment (base rate, recurring cause, duration) with stories and if-then plans. Finding precedents on incident creation survives only as the scorecard learning loop.
**Consequence.** The originality and "Ship with Confidence" fit are stronger. The core is statistics over history, not search.

## ADR-002: Pure core, thin Forge shell (2026-12-06)
**Context.** We have 16 days, Forge deploys are slow to iterate on, and judges value correctness.
**Decision.** All logic lives in `src/core/` as pure functions tested with `node --test`. The Forge code (`src/index.js`, adapters, service, frontend) only fetches, maps, caches and renders.
**Consequence.** Most of the work is testable offline with no Atlassian site. A purity test blocks `@forge/*` imports in the core.

## ADR-003: Counts, not models (2026-12-06)
**Context.** The product's persuasive power depends on trust. LLM-generated numbers can't be audited.
**Decision.** Every number is a count or percentile from the team's history, shown with n. An LLM (via Rovo) may phrase or explain, never compute.
**Consequence.** Thresholds (§6 of SPEC) do the filtering. "Why these 23?" makes the reference class inspectable.

## ADR-004: Cycle time = resolved − created (2026-12-06)
**Context.** True cycle time needs status changelogs (an extra API call per issue). Also, issues created through the REST API can't have back-dated timestamps.
**Decision.** v1 uses `resolutiondate − created`. Demo history is loaded with the Jira **CSV importer**, which can set Created and Resolved dates (verified 2026-12-06, A9).
**Consequence.** It overstates cycle time when issues wait in the backlog. That's acceptable for the demo; a changelog-based start date is in the parking lot.

## ADR-005: Incident links and causes via plain Jira features (2026-12-06)
**Context.** We need "work item → incident it caused", "incident → cause theme", "incident → fix PR", and "incident → postmortem", without depending on a specific JSM configuration.
**Decision.**
- Work item ↔ incident: any issue link to an issue in the incident project (`INCIDENT_PROJECT`, default `INC`).
- Causes: incident labels `cause:<theme>`.
- Fix PR: a remote link on the incident whose URL contains `/pull-requests/`.
- Postmortem: a remote link whose URL contains `/wiki/`, otherwise a Confluence CQL search for the incident key in the title.
**Consequence.** It works on any site. Bitbucket file-level similarity (`files`) is optional (parking lot), so the `files` feature is usually unavailable and its weight is renormalised away.

## ADR-006: Target the Rovo agent bonus; build the MCP tool only if it's cheap (2026-12-06)
**Context.** Third-party summaries say a submission can win only one bonus. A Rovo agent is the most demoable.
**Decision.** Ship the `rovo:agent` with the `assess-risk` action as the bonus entry. Add an MCP tool only after its module syntax is verified against the docs and M4 is done.

## ADR-007: A real public Bitbucket demo repo for fix PRs (2026-12-07)
**Context.** The demo's "Fix PR" links pointed at a made-up Bitbucket URL, so a judge who clicked got a 404. The user chose a real repo over placeholder or no links.
**Decision.** `scripts/seed/load.js` creates a **public** repo (`<workspace>/acme-pay`), labelled DEMO DATA, with one merged pull request per incident. It also creates a Confluence postmortem page per incident in `PM`, titled with the real incident key, and adds remote links incident → PR and → postmortem. The user runs it with their own tokens in environment variables. Re-running is safe; progress is kept in `seed/load-state.json`.
**Consequence.** Every link in the panel works without a login. PR numbers are Bitbucket's own (1–10), not the generator's cosmetic numbers. The app doesn't call Bitbucket's API, so Bitbucket appears through links, and that's how the submission should describe it.

## ADR-008: Target the Atlassian MCP bonus instead of Rovo (2026-12-08). Supersedes the bonus choice in ADR-006
**Context.** Rovo can't be turned on for the demo site. Atlassian's what-is-rovo page says: "We can't enable Rovo on sites where the organization is registered with a generic email domain such as gmail.com". The demo org was registered with a public email address, and the user chose not to buy a domain. The Rovo agent bonus needs the agent shown working in the video. Forge's `rovo:mcp` module (Preview) exposes existing `action` modules as MCP tools at `https://mcp.atlassian.com/forge/<appId>`.
**Decision.** Add a `rovo:mcp` module that exposes the existing `assess-risk` action, and target the **Atlassian MCP** bonus. Demo it from an external MCP client (Claude Code): "Run a pre-mortem on HIND-156" returns the same text as the panel. The `rovo:agent` stays in the manifest, because judges' sites may have Rovo, but it is not the bonus claim.
**Consequence.** No new logic: the tool returns `assessmentText()`, so the numbers match the panel by construction. Unknowns: external MCP exposure is "disabled by default" and an admin enables it per installation (Apps → Sites → site → Connected apps); and whether external clients need Rovo activated on the site is not documented. From 2027-01-05, apps defining `rovo:mcp` must also define `app.rovo` metadata, or later deploys are blocked. The bonus's exact test is unconfirmed because Devpost blocks automated reading, so the user should copy the bonus rules from the Devpost page.

## ADR-009: Also read fix-PR and postmortem links from the incident description (2026-12-09). Extends ADR-005
**Context.** Judges test in their own site, loaded with Jira's CSV importer, which can't create web (remote) links. So on judges' sites the risk stories had no Fix PR or Postmortem links. Many real teams also paste these links into the incident's description rather than adding web links.
**Decision.** After remote links, take URLs from the incident description (text, link marks, smart-link cards). A fix PR is a URL with `/pull-requests/` or `/pull/`; a postmortem is a URL with `/wiki/` or the word "postmortem". Remote links win. The judges' CSV puts the real merged PR URLs (public `acme-pay` repo) and public postmortem pages (`acme-pay/postmortems/INC-n.md`) in each incident's description.
**Consequence.** One more field (`description`) is fetched per incident. The rule is a heuristic: a description that mentions some other PR first would be picked up. That is acceptable, because the link is shown as context, never counted.
