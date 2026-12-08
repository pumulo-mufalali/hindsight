# Codegeist 2026: the rules

> Copied by the user from the Devpost overview page on 2026-12-08 (the page is https://codegeist2026.devpost.com; Devpost blocks automated reading). Quotes are verbatim. The full legal rules ("View full rules") have not been read. Check them before submitting for anything not covered here, such as stacking bonuses or eligibility.

## Deadline
- **Dec 22, 2026 @ 10:00pm GMT+2** (= 12:00 PT). **Our internal deadline: Dec 21.**

## What to build
- "Build an app using Atlassian's Forge platform and integrate with at least one Atlassian product or platform capability (Jira, Confluence, Jira Service Management, Bitbucket, Teamwork Graph, Rovo)". We use Jira, JSM and Confluence.
- Theme: "Build an app on Atlassian's Forge platform that uses that context to help teams ship with confidence – whether that's surfacing the right knowledge at the right moment, connecting work across silos, or turning organizational data into a decision that actually moves work forward."
- **Category: Apps for Software Teams**: "Give dev teams the context to ship with confidence. Think smarter code reviews, deployment awareness, issue triage that actually understands what matters." Prizes: 1st $15,000 (3 winners), 2nd $8,000 (3), 3rd $5,000 (3).

## Bonus prizes ($1,500 each, 6 winners each)
| Bonus | Official test | Us |
|---|---|---|
| Best Agents: Rovo/Assignable agents | "use a Forge app including the rovo:agent module, the rovo:agentConnector module, or apps with reusable rovo:skill and rovo:action modules that other agents can invoke as tools" | We ship `rovo:agent` + `action`, but Rovo can't be enabled on our demo org (A10), so we can't demo it. |
| **Best app with Atlassian MCP** | "use a Forge app exposing an MCP server" | **Our target (ADR-008).** `rovo:mcp` exposes `assess-risk`; verified from Claude Code on 2026-12-08 (A15). |
| Best apps with Teamwork Graph integration | "connects data into the graph and/or consumes data from the TWG API" | Not used. |
| Best Marketplace published app | "must be published to the Marketplace or submitted for listing. Provide either the link to the listing or link to the Marketplace review ticket." | Not planned (parking lot). |

- The page says to "Identify which category and bonus prizes you are submitting to", in the plural. It does not say whether one submission can win more than one bonus. The full rules may.

## What to submit
- **Access:** "Provide access and include all necessary instructions to an installation link for the judges and review team to test your application." (Forge: "Start sharing your app".)
- **Demo video:** "under 5 minutes", "demonstrates your project and any relevant bonus prize specifics", on YouTube, public.
- **Category and bonuses**, with "any necessary materials for the bonus prizes".
- **Explanation:** "Describe how your project meets the main technology requirement."
- Complete the whole Devpost form before the deadline.

## Judging (20% each)
- **Technological Implementation:** "Does the app feel like a genuine, working, non-trivial implementation when tested, not just a shallow wrapper or a single hardcoded demo path?"
- **Design:** "Does the project deliver a complete, coherent product experience — not just a technical proof of concept?"
- **Potential Impact:** "Does the project make a credible, specific case for solving a real problem for a real audience — and does the solution actually address that problem based on what's demonstrated?"
- **Innovation/Idea:** "How creative and novel is the concept and does the project differ from existing concepts?"
- **Presentation:** "Does the video clearly demonstrate the project working end-to-end? Does the pitch communicate what problem is solved, who it's for, and why it matters? Is the overall presentation easy to follow?"

## Judge access: facts gathered 2026-12-08 (for the M6 decision)
Verified on support.atlassian.com (jira-cloud-administration pages):
- **Guest access is paid-only:** "Guest access is only available in Standard, Premium, and Enterprise plans." Guests are invited by **email**, need an Atlassian account, and are limited to one Jira space.
- **No public Jira spaces on Free:** "Spaces from Free Jira sites can't be opened to the public." On paid plans, the Browse permission can be set to Public.
- **Free permissions are fixed:** "Space permissions, roles, and work-level security aren't customizable in Jira Free." Moving to Free removes anonymous access.
- **Free sites can be deactivated:** "Atlassian reserves the right to deactivate Free Jira Cloud sites due to inactivity."
- **Access requests:** "Site admins can also approve site access requests" (Settings → User management → Approve requests). How an outsider submits one, and whether this works on Free, is not documented on the pages read.

Not verified (the pages 404'd or rendered empty): whether **invite links** exist and their scope, and the **Free user limits**. These are commonly quoted as 10 users for Jira and Confluence and 3 agents for JSM. Check them in admin.atlassian.com → Billing before deciding.

**Consequence:** option A (judges use our site) fits poorly with switching to Free before Jan 5. On Free, every judge would need a full user seat (count-limited), there are no guests and no public access. Keeping a paid plan through Feb 3 costs money. Option B (judges import the demo CSV into their own site) avoids this but asks more of the judges.

## Implications for us
1. **Judges need history to see anything.** On a judge's own fresh site, Hindsight correctly shows INSUFFICIENT_HISTORY. That is honest, but it shows nothing of the product. Judges need a site that has history: our demo site (guest access), or a one-command way to load the demo data into their site. To be decided in M6.
2. **"Not a single hardcoded demo path"**: say clearly in the submission that every number is computed live from whatever Jira/JSM history the site has; nothing about HIND-156 is special-cased. Show HIND-157 (quiet) and HIND-158 (insufficient) as proof.
3. **The MCP bonus test is simply "a Forge app exposing an MCP server"**, which we meet. The video must show it ("bonus prize specifics").
