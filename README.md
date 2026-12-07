# Hindsight

**Hindsight, before you need it.** When a Jira issue moves to *In Progress*, Hindsight checks your team's own history and shows up to three risks:

1. **Incident rate:** "6 of 23 similar changes caused an incident; your usual rate is 6%."
2. **Recurring cause:** the failure theme that keeps coming back, with a real past incident, its fix PR, and its postmortem.
3. **Estimate vs history:** "Similar work took 9 days on median; the estimate is 3."

Each risk ends in an if-then plan the assignee can commit to. When nothing stands out, Hindsight stays quiet.

Built on Atlassian Forge for Codegeist 2026: Jira and JSM (work and incidents), Confluence (postmortems), Bitbucket (fix PRs via links), and a Rovo agent.

## Docs
- [CLAUDE.md](CLAUDE.md): how to work on this repo (start here)
- [Product](docs/PRODUCT.md) · [Spec](docs/SPEC.md) · [Architecture](docs/ARCHITECTURE.md) · [Plan](docs/PLAN.md) · [Decisions](docs/DECISIONS.md) · [Demo](docs/DEMO.md) · [Hackathon rules](docs/HACKATHON.md)

## Develop
```bash
npm install
npm run check          # core tests + spec/config drift check (no Atlassian site needed)
npm run seed:generate  # demo data → seed/
forge lint && forge deploy && forge install   (install for both Jira and Confluence)
```
Requires Node ≥ 22.23.4 and `@forge/cli`.
