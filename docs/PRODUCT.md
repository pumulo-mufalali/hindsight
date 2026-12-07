# Product: Hindsight

> *Hindsight, before you need it.*

## Problem

Teams repeat their own failures. The evidence is already in their tools: the incident in Jira Service Management (JSM), the fix in a Bitbucket pull request, the postmortem in Confluence. Nobody looks it up at the moment it would help, which is when the next similar piece of work starts.

Two well-documented human tendencies cause this:

- **Planning fallacy, or the inside view** (Kahneman and Tversky; Flyvbjerg). People estimate from the specifics of their own task ("this one is simple") and ignore how similar tasks actually went. The fix is **reference-class forecasting**: look at how the class of similar work turned out.
- **Base-rate neglect.** A generic warning ("be careful with cache changes") changes nothing. A base rate with a comparison ("6 of 23 similar changes caused an incident; your usual rate is 6%") does.

## User and moment

- **Primary user:** the engineer or tech lead who just moved a Jira issue to *In Progress*, or is about to ship it.
- **Moment:** the transition into active work. That is the last cheap point to change the plan.
- **Secondary:** anyone asking Rovo "what should I worry about on PROJ-120?"

## What the user sees

A Jira issue panel, **Hindsight**, with at most three risks, each with evidence, one story and one plan:

```
Hindsight · 23 similar past changes
1. 6 of 23 (26%) caused an incident; your team's usual rate is 6%.
   e.g. INC-12 · Payment sessions dropped after cache cutover · 47 min outage
   Fixed in PR #311 · Postmortem
   ☐ If this reaches production, then it ships behind a feature flag with a rollback plan.
2. "cache-migration" was the cause in 4 past incidents on similar work.
   ...
3. Similar work took 9 days on median (80% finished within 16). The estimate is 3 days,
   faster than 91% of them.
   ...
Why these 23? → shows the closest past issues and their similarity scores
```

When nothing stands out: **"No strong signals from 23 similar changes."** When history is too thin: **"Not enough similar history yet (4 of the 8 needed)."**

## Design principles → product rules

| Principle | Source | Rule in the product |
|---|---|---|
| Outside view | Kahneman and Lovallo (1993); Flyvbjerg (2006) | The reference class is built automatically from similar past issues. The user does no extra work. |
| Base-rate neglect | Kahneman and Tversky | Each rate is shown against the team's baseline, always with *n*. |
| Prospective hindsight (pre-mortem) | Mitchell, Russo and Pennington (1989); Klein (2007) | The panel is framed as "how this went wrong before", not "be careful". |
| Concrete stories beat statistics | availability heuristic; identifiable-victim effect | Each risk shows one real incident: key, title, outage length, fix PR, postmortem. |
| If-then plans | Gollwitzer (1999) | Each risk ends in an editable *If …, then …* plan the assignee can commit to. |
| Commitment and consistency | Cialdini | Commitments are recorded on the issue (who, when). |
| Alarm fatigue | clinical alarm research | Show at most 3 risks, with minimum evidence thresholds. A quiet result is shown as a deliberate state. |
| Explainability builds trust | | "Why these 23?" shows the reference class and its similarity scores. |

## Learning loop

When a new incident is later linked to an issue Hindsight assessed, the app records whether the assessment had flagged a risk. Over time this produces a **Hindsight scorecard** (flagged vs not flagged incidents). The tool's claims can be checked against outcomes.

## Non-goals

Do not build these, even if they seem helpful:

- A general search engine, chatbot or "similar tickets" list. Rovo already does that. The value is the **risk assessment at the start of work**.
- Blame or performance metrics about people. Assessments describe the *work*, never individuals.
- Predicting with ML models or LLM-generated numbers. Every number is a count from history (see ADR-003).
- Auto-changing estimates, blocking transitions, or gating deploys. Hindsight informs; humans decide.
- Dashboards across projects or portfolio analytics (beyond the small scorecard).
- Supporting every Atlassian product. Jira, JSM, Confluence, and Bitbucket links are enough.

## Success for the hackathon

1. On the demo site, moving the hero issue to In Progress shows 3 correct risks within seconds.
2. A low-risk issue shows the quiet state, which proves restraint.
3. Rovo agent answers "run a pre-mortem on HIND-156" with the same assessment.
4. A judge can install and reproduce this from DEMO.md on a clean site.
