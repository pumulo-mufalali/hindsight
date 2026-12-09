---
name: hindsight-premortem
description: Run a pre-mortem on a Jira issue before work starts, using the Hindsight MCP tool. Use when someone is about to start, pick up, estimate or ship a Jira issue, or asks what went wrong last time similar work was done, how risky a change is, or whether an estimate is realistic. It reports the team's own history (incident rate vs baseline, the recurring incident cause, estimate vs actual duration) with sample sizes, and an if-then plan per risk.
license: MIT
---

# Hindsight pre-mortem

Hindsight looks at a Jira issue, finds the most similar finished work in the same project, and reports what actually happened to that work: how often it caused an incident, which cause keeps repeating, and how long it really took. Every number is computed from the team's own Jira and Jira Service Management history. Nothing is estimated by a model.

## Setup (once)

1. A site admin installs the Hindsight Forge app, then enables its tools: admin.atlassian.com → **Apps** → **Sites** → *site* → **Connected apps** → Hindsight → **View app details** → **Enable tools**.
2. Add the MCP server to your agent as an HTTP server:
   `https://mcp.atlassian.com/forge/f0f4b63f-36fe-45ff-9037-62c2d03181eb`
   For example: `claude mcp add --transport http hindsight https://mcp.atlassian.com/forge/f0f4b63f-36fe-45ff-9037-62c2d03181eb`
3. Sign in when prompted and choose the Atlassian site.

The tool is called `assess-risk`. Some clients add an environment suffix, such as `assess-risk_development`. It takes one input, `issueKey`.

## When to use it

- Someone says they are starting, picking up, or about to ship an issue ("I'm starting HIND-156", "let's pick up PAY-42").
- Someone asks about risk, past incidents, or whether an estimate is realistic for an issue.
- Someone asks for a pre-mortem.

If no issue key is known, ask for one. Don't guess a key.

## How to report the result

The tool returns plain text. Relay it faithfully:

1. **Never change the numbers.** Don't round differently, estimate, or add figures the tool didn't return, and don't reword them ("faster than 100% of them" stays "100%", not "all of them"). Keep each number with its sample size ("7 of 30", "across 30 items").
2. **Keep the order and the limit.** At most 3 risks, in the order given: incident rate, recurring cause, estimate vs history.
3. **Keep the story and the plan.** For each risk, give the example incident (key, title, outage length) with its fix PR and postmortem links, then the if-then plan. Offer to adapt the plan's wording to the team, but don't drop it.
4. **Respect silence.** If the result says "No strong signals" or "Not enough similar history yet", say exactly that. Don't add generic advice to fill the gap: the quiet result is deliberate.
5. **Talk about the work, not people.** Never name or blame anyone as the cause of an incident.
6. **Pass errors through.** If the tool says it can't see the issue, tell the user and ask them to check the key or the app's access.

## Example

User: "I'm about to start HIND-156, anything I should know?"

Call `assess-risk` with `{"issueKey": "HIND-156"}`, then answer along these lines:

> Hindsight found 3 risks from 30 similar past changes:
> 1. **Incident rate:** 7 of 30 similar changes (23%) caused an incident; your team's usual rate is 7%. For example, INC-7: payment sessions dropped after a cache cutover (47 min outage). [Fix PR] [Postmortem]
>    *Plan: if this reaches production, then it ships behind a feature flag with a rollback plan.*
> 2. **Recurring cause:** "cache-migration" caused 4 incidents across these 30 changes. For example, INC-9: refunds double-processed after a cache key change (2 h outage). [Fix PR] [Postmortem]
>    *Plan: if we move cached data, then we dual-write and verify reads before cutover.*
> 3. **Estimate vs history:** similar work took 8 days on median (80% finished within 13); the estimate is 3 days, faster than 100% of them.
>    *Plan: if it isn't merged by day 8, then we re-plan with the team instead of extending silently.*
>
> Want me to adjust any of these plans for your team?

## What the tool needs on the site

At least 8 similar finished issues in the project; incidents in the incident project (default `INC`) linked to the work that caused them; `cause:<theme>` labels on incidents; fix PRs and postmortems as web links on incidents. With less history it correctly answers "Not enough similar history yet".
