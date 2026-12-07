# Demo: video script and judge instructions

## Video (< 5 min, public YouTube)

| Time | Shot | Words (gist) |
|---|---|---|
| 0:00–0:30 | Black screen, then a postmortem page | "Every team has this page. *'We had this exact outage in March.'* The fix existed. Nobody looked at it in time." |
| 0:30–1:00 | Problem framing | "The planning fallacy: we judge work from the inside. Kahneman's fix is the outside view: how did similar work actually go?" |
| 1:00–2:30 | Jira: drag HIND-156 *Migrate payment session cache to Redis Cluster* to In Progress, open the Hindsight panel | Walk through the 3 risks: base rate vs baseline, recurring cause with the INC story, PR and postmortem, estimate vs history. Tick an if-then plan. |
| 2:30–3:00 | HIND-157 (email copy) | "Most of the time Hindsight stays quiet. That's deliberate: alarm fatigue kills tools like this." |
| 3:00–3:40 | Rovo chat: "Run a pre-mortem on HIND-156" | Same numbers, conversational. The agent never invents numbers (ADR-003). |
| 3:40–4:20 | "Why these 30?" + architecture slide | Pure, tested core; Jira + JSM + Confluence + Bitbucket links; Forge KVS; no ML guesses. |
| 4:20–4:50 | Learning loop / close | "Hindsight, before you need it." |

## Judge test instructions (paste into Devpost)

1. Install from the distribution link: *(add in M6)*.
2. Open the demo site *(or the seeded project, if judges get access to ours)*.
3. Open **HIND-156**, move it to **In Progress**, and open the **Hindsight** panel. Expect 3 risks.
4. Open **HIND-157**. Expect "No strong signals".
5. Open **HIND-158**. Expect "Not enough similar history yet".
6. In Rovo chat, select the Hindsight agent and ask "Run a pre-mortem on HIND-156".
