# Plan: Dec 6 → Dec 22, 2026 (deadline 12:00 PT)

## Now

**M6: judge-proofing.** M2–M5 finished on 2026-12-08: demo data, panel polish, the MCP bonus feature (verified from Claude Code; the bonus rules are confirmed in HACKATHON.md) and the scorecard (verified live). Open items carried forward: the MCP demo take (M7) and the scorecard demo story (M7). Next: the user decides how judges see history (A: guest access to the demo site, recommended; or B: a loader), then the production deploy and README install section.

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
- [x] User: Bitbucket workspace `pumulo-hindsight` (project `DEMO`) + Bitbucket-scoped token, ran `node scripts/seed/load.js --bitbucket-only`: public repo `acme-pay` with 10 merged PRs (#1–10) (2026-12-08)
- [x] Claude, via MCP: 10 postmortem pages in `PM` (labelled demo data) + remote links on INC-2…11: "fixed by" PR (link ids 10000–10009) and "postmortem" (10010–10019). URLs in `seed/load-state.json` (2026-12-08)
- [x] The hero panel shows Fix PR and Postmortem links on risks 1 and 2 (INC-7, INC-9); the numbers are unchanged (verifies A7 `Link`) (2026-12-08)
- [x] On the site, the hero HIND-156 shows the same 3 risks, with the same numbers, as `npm test` (2026-12-06)
- [x] All three SPEC §9 states on the live site: HIND-156 RISKS (3), HIND-157 QUIET, HIND-158 INSUFFICIENT_HISTORY (2026-12-07)
- [x] Real demo keys in the docs: hero **HIND-156**, quiet **HIND-157**, thin **HIND-158** (2026-12-06)

### M3: Panel quality (Dec 10–12) ✅ done Dec 8
- [x] Trigger verified (A2): moving the hero to In Progress caches an assessment (2026-12-08; HIND-156 moved back to To Do afterwards)
- [x] Panel design pass: heading, severity-coloured labels, card layout with an "If-then plan" label, quiet / insufficient / error / loading states, Refresh spinner, "Checked N min ago" footer. All wording is in format.js (2026-12-08). A cached load is 2 KVS reads, not timed separately.
- [x] Editable plan text before committing (SPEC §7): Edit plan → TextArea → Commit; cleaned by `normalizePlan` (2026-12-08)
- [x] Commitment shows who and when: User avatar and name + "committed just now"; unticking restores the suggestion (2026-12-08)
- [x] Add **Components** and **Original estimate** to the HIND work type layout, so the demo shows the estimate the duration risk talks about (values exist but are hidden). 2026-12-08: Estimation switched to **Time** (Space settings → Features); HIND-156 Details now shows "Original estimate 3d". This team-managed space has no Components toggle, so Components is skipped; the stored values are still read by the app (HIND-156: `payments`, 3d).

### M4: Bonus feature: Atlassian MCP tool (Dec 13–14), ADR-008
- [x] ~~Agent visible in Rovo chat~~: blocked, because Rovo can't be enabled on an org registered with a public email domain (A10). The agent stays in the manifest for judges' sites. (2026-12-08)
- [x] `rovo:mcp` module exposing `assess-risk`, plus `app.rovo` metadata (tag `hind`): lint clean, deployed, installs up to date (2026-12-08)
- [x] User: enable external MCP exposure ("Enable tools") on both Hindsight installs (admin → Apps → Sites → pumulo-hindsight → Connected apps → View app details) (2026-12-08)
- [x] User: copied the Devpost page; docs/HACKATHON.md rewritten from it. The MCP bonus test is "a Forge app exposing an MCP server", which we meet (2026-12-08)
- [x] Connect Claude Code to `https://mcp.atlassian.com/forge/f0f4b63f-36fe-45ff-9037-62c2d03181eb` (user scope, server `hindsight`); HIND-156/157/158 return the panel's numbers exactly (A4, A15) (2026-12-08)
- [ ] Demo take for the video: a fresh Claude (or other MCP client) chat, "Run a pre-mortem on HIND-156", showing the tool call and the answer

### M5: Learning loop (Dec 15–16) ✅ done Dec 8
- [x] Incident linked to an assessed issue → scorecard entry; unlinking removes it (SPEC §7). Verified live: INC-11 ↔ HIND-156 added, then removed (A16) (2026-12-08)
- [x] Scorecard line in the panel ("Hindsight flagged f of the last n incidents linked to assessed work"), shown only when entries exist (2026-12-08). The rendered line hasn't been seen on screen yet; check it during the M7 demo setup.
- [ ] Demo story for the scorecard (M7): which assessed item gets an incident in the video, without spoiling HIND-156 as the "about to start" hero

### M6: Judge-proofing (Dec 17–18)
- [x] Pre-submission edge-case review (2026-12-10): "1 day" wording; zero estimates ignored; negative durations from bad imports ignored; the plan never says "by day 0"; the Confluence fallback matches the incident key exactly (INC-1 ≠ INC-12); one unreadable incident's links or a site without Confluence no longer fails the assessment; "In progress" matched ignoring case; a bad HINDSIGHT_HISTORY_MAX falls back to 500. 8 tests in test/edge-cases.test.js (63 in total). **Needs `forge deploy -e production` to go live.**
- [x] **Judge setup guide** [docs/JUDGES.md](JUDGES.md), tested end to end on the fresh Free Jira-only site `hindsight-judge-test` (2026-12-09). Findings fixed along the way: a Jira-only install link; `seed/judge-import.csv` with INC as a plain Jira project, dates +30 days, Closed/Open statuses and links in the incident descriptions (ADR-009); public postmortems and CSV in `acme-pay`; incidents fetched by id (A17).
- [ ] Nit: the acme-pay PR descriptions say "Fixes INC-7" (demo-site keys), but on a judge's fresh site that incident is INC-6. Reword them without keys (needs a Bitbucket token, so the user runs it). Low priority.
- [x] Jira-only install link (`&product=jira`) in README and JUDGES.md; the old Jira + Confluence link is removed because it fails on Jira-only sites (2026-12-09)
- [x] `skills/hindsight-premortem/SKILL.md` (MIT): when to call `assess-risk`, and to report numbers exactly with sample sizes, respect quiet results and never blame people. Linked from README (2026-12-08)
- [x] Skill published publicly (MIT) at https://bitbucket.org/pumulo-hindsight/hindsight-skill, link it in Devpost's MCP bonus write-up (2026-12-08). The user's Git Credential Manager is outdated (Bitbucket warns it is blocked after Nov 30, 2026); update Git for Windows if pushes start failing.
- [ ] Fresh site: install from the distribution link, follow DEMO.md word for word
- [x] Errors are readable; with no history the panel shows INSUFFICIENT_HISTORY, not a crash. `loadErrorText` (SPEC §8) is used by the panel, the MCP tool and the triggers. Verified via MCP: HIND-99999 → "Hindsight can't see HIND-99999: it doesn't exist, or the app has no permission to read it." (2026-12-08)
- [x] Judge-access research recorded in HACKATHON.md (2026-12-08). Free plans have no guests and no public spaces; user limits and invite links are unverified.
- [ ] Redeploy **production** before the switch on Dec 19, if anything changed after 2026-12-09 (production 2.1.0 has the error handling and the description links)
- [x] README install section: install link, panel, MCP setup, what a site needs for Hindsight to speak, demo data, privacy (2026-12-08). Add the judge-access instructions once that is decided.
- [x] Deploy to the **production** environment: version 2.0.0, lint clean (2026-12-08)
- [x] Privacy policy and terms drafted from what the app actually stores: `PRIVACY.md`, `TERMS.md` (2026-12-08). The GitHub repo is private, so the user publishes them in a public Bitbucket repo `pumulo-hindsight/hindsight-legal` with the support contact filled in.
- [x] User: created the installation link (Distribution → "Sharing with anyone", Jira + Confluence, personal data = **Yes**, policies on Bitbucket `hindsight-legal`). It's in README (2026-12-08). Still to do: put it in Devpost (M7).
- [x] Demo site switched to `production` (Jira + Confluence), and the development installs removed (2026-12-09), so the video has no DEV badge. **From now on, deploy code changes with `forge deploy -e production`** (or reinstall development to iterate). An admin must click "Enable tools" again for the production Jira install (MCP).
- [ ] **Before Jan 5, 2027:** dev site `pumulo-hindsight` has Standard trials whose next bill date is Jan 6, 2027. Switch Jira, JSM and Confluence to **Free** via admin → Billing → Manage Plan, then re-check that the demo still works. Judging runs Jan 5 – Feb 3.

### M7: Video and submission (Dec 19–21; Dec 22 is buffer only)
- [x] Video built (2026-12-09): `D:\Camp\hindsight-video\hindsight-demo.mp4`, 3:50, 1080p, −14.8 LUFS, burned-in captions + `captions.srt`. Slides, Kokoro voice, synthesised music (copyright-free), and live clips recorded on the production demo site by scripted desktop control (`rec/ctl.ps1`). The video kit gained an opt-in `zoomInPicture` setting. The demo site was reset afterwards (HIND-156 To Do, unassigned, no link, no plan).
- [x] Video v3 (2026-12-09): 4:29, full-frame with navy caption boxes, cold open on the real ticket, all 3 tickets (risky / routine / new) each labelled and explained, narration synced sentence by sentence (no silence over 1.7 s), "blind spots" slide in plain language. Video kit gained the opt-in `fill`, `captionBox` and `absoluteStarts` settings.
- [ ] User watches the video in full; fix anything that feels off, then upload to YouTube (Public) with `captions.srt`
- [ ] Devpost: description, built-with, install link, test instructions, category "software teams", Rovo bonus
- [ ] Submit by **Dec 21**

## Parking lot (not scheduled; needs user approval to start)

- Workflows that never set a resolution date: their Done items have no `resolved` date, so the history query finds nothing and the panel stays "Not enough similar history". A fallback to the status-category change date would fix it, but needs a verified JQL field and a deploy test, so it is too risky before submission (found 2026-12-10).

- Bitbucket diffstat → `files` similarity feature
- Changelog-based cycle time (true start = first In Progress)
- Per-project history cache in KVS
- Forge LLM to extract cause themes from postmortems that have no `cause:` labels
- Monte Carlo forecast for epics
- MCP server exposure (see ADR-006)
- `jira:issueContext` glance instead of, or in addition to, the issue panel
- Marketplace bonus: **skipped**, because the Official Rules allow at most one bonus prize per submission, and MCP is already ours to compete for. Revisit only to list the app after the hackathon.
- Teamwork Graph bonus: read context through the TWG API (for example, people and decisions linked to similar past work)
