# Plan: Dec 6 → Dec 22, 2026 (deadline 12:00 PT)

## Now

**M2: demo data on the site.** CSV import done and verified. Remaining: the user runs `scripts/seed/load.js --bitbucket-only`; then Claude creates the postmortems and remote links through the Atlassian MCP.

## Workflow for every task

1. Pick the top unchecked item of the current milestone. Update **Now**.
2. If it changes behaviour: SPEC.md first, then a test, then code.
3. `npm run check` is green, and for Forge work, `forge lint` too.
4. Tick the box and add the date. Record any new decision in DECISIONS.md and any verified assumption in ARCHITECTURE.md.
5. An idea outside the current task goes to the **Parking lot**, not into the code.

## Milestones

### M0: Scaffold and core (Dec 6) ✅
- [x] Product, spec, architecture, decisions, plan docs (2026-12-06)
- [x] Pure core: similarity, stats, risks, assess, format (2026-12-06)
- [x] Seed generator + acceptance tests passing (2026-12-06)
- [x] Forge shell: manifest, resolver, trigger, Rovo action, adapters, panel (unverified) (2026-12-06)

### M1: Real deploy (Dec 7–8) ✅ done Dec 6
- [x] Node 22.23.5 (nvm), `@forge/cli` 16.0.0, `forge login` (2026-12-06)
- [x] Dev site `pumulo-hindsight.atlassian.net`: Jira, JSM, Confluence (Standard trial) and Rovo (Free) (2026-12-06)
- [x] Projects `HIND` (Scrum) and `INC` (JSM "Basic IT service management"); Confluence space `PM`. HIND-1 was used for a test item. (2026-12-06)
- [x] `forge register` (Developer Space created), `forge lint` clean (2026-12-06)
- [x] `forge deploy -e development` + `forge install` in Jira **and Confluence** (2026-12-06)
- [x] Panel renders on HIND-2: "Not enough similar history yet (0 of the 8 needed)." (2026-12-06)
- [x] A1, A6, A11, A12 verified; A5, A7, A8 partly (2026-12-06). The rest are verified in M2–M4.

### M2: Demo data on the site (Dec 8–9)
- [x] Importer test (`seed/import-test-2.csv`): dates, component, estimate, labels, the cross-project link and incident status `Closed` all work (A9) (2026-12-06)
- [x] Deleted test items HIND-2…5, INC-1 (2026-12-06)
- [x] (2026-12-06, 163 items: history HIND-6…155, demo targets HIND-156/157/158, incidents INC-2…11) Import `seed/jira-import.csv`: admin → External system import → CSV, "Defined in CSV", date format `yyyy-MM-dd HH:mm`, **all "Map field value" boxes unticked** (ticking crashes the importer)
- [x] `scripts/seed/load.js` written: Bitbucket repo + merged PRs, postmortems in `PM`, remote links on incidents; dry-run passes (2026-12-07). The HIND→INC links already come from the CSV.
- [x] Decided: real public Bitbucket demo repo (ADR-007) (2026-12-07)
- [x] Atlassian MCP connected in Claude Code (user scope, OAuth by the user). Claude can read and write the site directly; real keys saved in `seed/real-keys.json` (2026-12-07)
- [ ] User: Bitbucket workspace + Bitbucket-scoped token, then runs `node scripts/seed/load.js --bitbucket-only` (no Jira token needed)
- [ ] Claude, via MCP: postmortem pages in `PM` + remote links incident → PR and → postmortem, using the PR URLs in `seed/load-state.json`
- [ ] Check that the hero panel shows working Fix PR and Postmortem links (verifies A7 `Link`, A8 Confluence)
- [x] On the site, the hero HIND-156 shows the same 3 risks, with the same numbers, as `npm test` (2026-12-06)
- [x] All three SPEC §9 states on the live site: HIND-156 RISKS (3), HIND-157 QUIET, HIND-158 INSUFFICIENT_HISTORY (2026-12-07)
- [x] Real demo keys in the docs: hero **HIND-156**, quiet **HIND-157**, thin **HIND-158** (2026-12-06)

### M3: Panel quality (Dec 10–12)
- [ ] Trigger verified (A2): moving the hero to In Progress caches an assessment
- [ ] Panel design pass: hierarchy, spacing, empty and error states, loading under 3 s on a cached assessment
- [ ] Editable plan text before committing (SPEC §7)
- [ ] Commitment shows who and when
- [ ] Add **Components** and **Original estimate** to the HIND work type layout, so the demo shows the estimate the duration risk talks about (values exist but are hidden)

### M4: Rovo agent (Dec 13–14)
- [ ] Agent visible in Rovo chat; "Run a pre-mortem on HIND-151" works (A3, A4)
- [ ] Agent reports numbers exactly as the action returns them (check 5 prompts)
- [ ] Only if done and cheap: MCP tool, after its module syntax is verified (ADR-006)

### M5: Learning loop (Dec 15–16)
- [ ] Incident linked to an assessed issue → scorecard entry (SPEC §7)
- [ ] Scorecard line in the panel ("Hindsight flagged 4 of the last 5 incidents")

### M6: Judge-proofing (Dec 17–18)
- [ ] Fresh site: install from the distribution link, follow DEMO.md word for word
- [ ] Errors are readable; with no history the panel shows INSUFFICIENT_HISTORY, not a crash
- [ ] README install section final
- [ ] Deploy to the **production** environment and install that on the demo site and for judges (we've been using `development`)
- [ ] **Before Jan 5, 2027:** dev site `pumulo-hindsight` has Standard trials whose next bill date is Jan 6, 2027. Switch Jira, JSM and Confluence to **Free** via admin → Billing → Manage Plan, then re-check that the demo still works. Judging runs Jan 5 – Feb 3.

### M7: Video and submission (Dec 19–21; Dec 22 is buffer only)
- [ ] Record the video per DEMO.md (< 5 min)
- [ ] Devpost: description, built-with, install link, test instructions, category "software teams", Rovo bonus
- [ ] Submit by **Dec 21**

## Parking lot (not scheduled; needs user approval to start)

- Bitbucket diffstat → `files` similarity feature
- Changelog-based cycle time (true start = first In Progress)
- Per-project history cache in KVS
- Forge LLM to extract cause themes from postmortems that have no `cause:` labels
- Monte Carlo forecast for epics
- MCP server exposure (see ADR-006)
- `jira:issueContext` glance instead of, or in addition to, the issue panel
