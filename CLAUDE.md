# CLAUDE.md: operating manual for Hindsight

Read this before you change anything. It applies to every session, human or AI.

## What Hindsight is (the one sentence)

**When someone starts a piece of work, Hindsight shows them what happened the last times similar work was done: how often it caused an incident, how long it really took, and the failure that keeps repeating. Then it asks them to commit to one if-then plan.**

Everything in this repo serves that sentence. If a change does not, it does not belong here.

## Read order at the start of a session

1. This file.
2. [docs/PLAN.md](docs/PLAN.md), the **Now** section: what we are doing today.
3. [docs/SPEC.md](docs/SPEC.md): the exact behaviour. It wins over any memory or guess.
4. [docs/DECISIONS.md](docs/DECISIONS.md): settled choices. Do not reopen them unless the user asks.
5. Only when needed: [docs/PRODUCT.md](docs/PRODUCT.md) (why), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) (where), [docs/DEMO.md](docs/DEMO.md) (video and judge instructions), [docs/HACKATHON.md](docs/HACKATHON.md) (rules).

## The scope test (apply to every feature idea)

A feature is in scope only if all three answers are yes:

1. Does it help **the person about to start or ship work** see **what happened with similar past work**?
2. Is every number it shows **computed from the team's own Jira, JSM, Confluence or Bitbucket history**, with the sample size shown?
3. Does it fit the deadline (**Dec 22, 2026, 12:00 PT**) without displacing an unfinished item in docs/PLAN.md?

If any answer is no, write it under "Parking lot" in docs/PLAN.md and move on. Do not build it.
The explicit non-goals are in [docs/PRODUCT.md](docs/PRODUCT.md#non-goals). Re-read them before adding a feature.

## Change protocol

1. **Spec first.** If behaviour changes, edit docs/SPEC.md in the same change. Code that disagrees with SPEC.md is a bug in one of them; fix it, don't leave both.
2. **Test the core.** Logic in `src/core/` gets a test in `test/`. The acceptance tests in `test/acceptance.test.js` encode the product promise; never weaken them to make code pass.
3. **New decision → ADR.** Any choice a future session might second-guess goes in docs/DECISIONS.md (context, decision, consequence).
4. **Update PLAN.md** checkboxes and the Now section when a task finishes.
5. **Run `npm run check`** before calling anything done.

## Hard rules (invariants)

- `src/core/` is pure JavaScript: no `@forge/*` imports, no network, no clock (pass `now` in). A test enforces this.
- Never show a number without its sample size ("6 of 23"). Never show a risk when the reference class has fewer than `minClassSize` items. Show the quiet state instead.
- At most 3 risks per issue. Silence is a feature (alarm fatigue).
- Every risk carries one concrete story (a real past incident with its key) and one if-then plan.
- No invented data in the product. Seed data exists only for the demo site and tests, and is labelled as such.
- Tunable numbers live only in `src/core/config.js` and are documented in SPEC.md §6.

## Do not hallucinate Forge APIs

Forge changes often. For any manifest key, module, event name, scope, or `@forge/*` function:

- Check https://developer.atlassian.com/platform/forge/ (or `forge lint`, which reports wrong keys and missing scopes).
- Anything not yet confirmed against a real deploy is listed in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#assumptions-to-verify) with status **unverified**. Mark it **verified** (with date) once a deploy proves it.
- If you cannot verify something, say so and keep it in that table. Do not guess silently.

## Commands

```bash
npm install          # once
npm test             # core unit and acceptance tests (Node's built-in runner, no Forge needed)
npm run check        # tests + core purity check: run before saying "done"
npm run seed:generate  # writes seed/dataset.json and seed/jira-import.csv (demo data)
forge lint           # validates manifest.yml and scopes (needs @forge/cli, Node >= 22.23.4)
forge deploy && forge install   # deploy to the dev site
forge tunnel         # live reload against the dev site
```

### Windows: run `forge` from PowerShell or Command Prompt, never Git Bash

Forge CLI 16 checks the credentials file's permissions with `whoami.exe /user`. In Git Bash, `whoami.exe` is Git's GNU version, so the check fails and **Forge deletes the saved login** (`%LOCALAPPDATA%\Atlassian\Forge\credentials.json`). This happened on 2026-12-06. Use PowerShell or Command Prompt for every `forge` command. Plain `npm`/`node` in Git Bash is fine.

## Repo map

```
manifest.yml            Forge modules, functions, scopes
src/index.js            Forge entry points (resolver, trigger, Rovo action): thin wiring only
src/core/               Pure logic: similarity, stats, risks, assess, format, config
src/adapters/           Talk to Jira, JSM, Confluence via @forge/api; map to the core data model
src/service/            Glue: load history → core.assess → cache in KVS
src/frontend/           UI Kit issue panel
scripts/seed/           Deterministic demo-data generator and site loader
test/                   node:test suites
docs/                   Product, spec, architecture, plan, decisions, demo, hackathon rules
```
