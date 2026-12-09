# Testing Hindsight on your own site (judges)

Hindsight reads a team's **history**: finished Jira work, and the incidents that work caused. A brand-new site has none, so there the panel correctly says *"Not enough similar history yet"*. These steps load a small demo history (150 finished work items, 3 new ones, 10 incidents), so you can see every state. It takes about 10 minutes.

You need: a Jira Cloud site where you are a **site admin**. Jira Service Management and Confluence are **not** required.

> Tested end to end on 2026-12-09 on a fresh Free, Jira-only site: installed from the link, imported, and all three states plus the Fix PR and Postmortem links checked.

## 1. Install the app
1. Open the installation link: **[Install Hindsight](https://developer.atlassian.com/console/install/f0f4b63f-36fe-45ff-9037-62c2d03181eb?signature=AYABeA6x6UA9yCZpcLrlUdiH6NwAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBC6mjEvh%2BXFHkJ7x1IZQAzAAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDDItlZo6Ggx7Ovks%2FAIBEIA7oIxlUbWZN8K9Ip4KT1x%2B5aa3jbkkaRGKDaA9QbmFTFGfdbUMLHYV%2B2KessVzSB1ETUB%2B2wgpuBDAG6EAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgF0aqoud%2FpToBQuGhYcfC%2B3AAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMADPOPK0%2F%2F%2FwvAFGeAgEQgDva3IIQM1JfagcE9kns7JmfbWQKYd8lC%2FXGHjogliDZfy%2BfHw7ojUlgO%2BD8FwXuwIwm5UbdpsmEx4ayEAAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAYlhho6bv9X%2BWnQDRgAiFooAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAxPvcRxlraP4n8V%2F%2F0CARCAO8A3vlpecP5xMQu1jZDrBEIa4F0S46MoAeINVlsamAvRVLe43ZptR4UBy2XC9dQHbgF0iNp6TS10rS%2B2AgAAAAAMAAAQAAAAAAAAAAAAAAAAAJZ%2F3NSNsC9clvcjLg64Cyr%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADIfSfaAL2KpN1siM2lFGtjIwGdRy%2BruvAWfORBA5i%2BiEgsmZVNikhRAObXEbgWAzlzJVefvTN9AWD1yggtu%2FnllPuo%3D&product=jira)** (a Jira-only link: it works on sites without Confluence).
2. Click **Get app** and choose your site. The app installs straight away. *(Verified 2026-12-09 on a fresh Free Jira-only site.)*

## 2. Load the demo history (Jira CSV import)
1. Download **`judge-import.csv`** from https://bitbucket.org/pumulo-hindsight/acme-pay/raw/main/judges/judge-import.csv (right-click, Save link as). It creates two projects: **HIND** (work) and **INC** (incidents, as an ordinary Jira project). Every row is labelled `hindsight-seed-*`. Finished items use the status **Closed** and new ones **Open**, because projects created by the importer get Jira's classic workflow, which has no "Done".
2. Go to `https://<your-site>.atlassian.net/secure/admin/ExternalImport1.jspa` (or **Settings (⚙) → System → Import and export → External system import**) and choose **CSV**. *(Verified 2026-12-09.)*
3. **Choose file:** select `judge-import.csv` and click **Next**.
4. **Setup:** choose **Defined in CSV** (not "Select a project"). Leave the e-mail suffix empty. Replace the **date format** with `yyyy-MM-dd HH:mm` exactly. Click **Next**. *(Verified 2026-12-09.)*
5. **Fields:** the three Label columns show as one **Label** row. Map each CSV column to the Jira field below; Jira now says "work item" where it used to say "issue", so pick the closest name. **Leave every "Map field value" box unticked**, because ticking them crashes the importer.

   In the order the importer lists them (names verified 2026-12-09):

   | CSV field | Jira field |
   |---|---|
   | Component | **Components** |
   | Date Created | Date Created |
   | Date Resolved | Date Resolved |
   | Description | Description |
   | Issue Id | **Work item Id** |
   | Issue Type | **Work type** |
   | Label | **Labels** |
   | Linked Issue | **Link "Relates"** |
   | Original Estimate | Original Estimate |
   | Priority | Priority |
   | Project Key | Project key |
   | Project Name | Project name |
   | Project Type | Project type |
   | Resolution | Resolution |
   | Status | Status |
   | Summary | Summary |

6. **Values:** the page may list Status values (Closed → Closed, Open → Open). Leave them as they are and click **Begin Import**. You should see **2 projects and 163 work items imported successfully**. *(Verified 2026-12-09.)* A warning **"Component lead null not found"** may appear; it is harmless (the demo components have no lead).

## 3. See Hindsight
Open each issue below, click the **Apps** (hexagon) button, then **Hindsight**. On a fresh site, the keys are as shown. Otherwise, search for the title.

| Issue | Title | What you should see |
|---|---|---|
| HIND-151 *(verified 2026-12-09)* | Migrate payment session cache to Redis Cluster | **3 risks from 30 similar past changes**: 7 of 30 (23%) caused an incident vs a 7% baseline; "cache-migration" caused 4 incidents; similar work took 8 days on median, and the estimate is 3 |
| HIND-152 *(verified 2026-12-09)* | Update order confirmation email copy | **No strong signals**: quiet by design |
| HIND-153 *(verified 2026-12-09)* | Train first learning-to-rank model | **Not enough similar history yet**: Hindsight doesn't guess |

Then try:
- **Commit to a plan:** click **Edit plan** on a risk, change the text, and commit. Your name and the time appear.
- **Automatic assessment:** move HIND-151 to *In Progress*. The app assesses it as work starts.
- **Scorecard:** link any INC issue to HIND-151 (link type *Relates*), then click **Refresh**: *"Hindsight flagged 1 of the last 1 incident linked to assessed work."* Removing the link removes it from the score.

## 4. MCP (bonus feature)
1. Go to admin.atlassian.com → **Apps** → **Sites** → *your site* → **Connected apps** → Hindsight → **View app details** → **Enable tools**.
2. Add `https://mcp.atlassian.com/forge/f0f4b63f-36fe-45ff-9037-62c2d03181eb` as an HTTP MCP server in your client (for example `claude mcp add --transport http hindsight <url>`), and sign in to your site.
3. Ask: *"Run a pre-mortem on HIND-151."* The answer contains the same numbers as the panel.
4. Optional: add the open-source skill from https://bitbucket.org/pumulo-hindsight/hindsight-skill to your agent.

## Notes
- The demo dates are set so that all 150 items stay inside Hindsight's 400-day history window until after judging ends. The numbers are the same as in the video.
- Each demo incident's description holds its links (`Fix PR: … | Postmortem: …`): real merged pull requests and public postmortem pages in the demo repo https://bitbucket.org/pumulo-hindsight/acme-pay. Hindsight reads links from web links first, then from the description (ADR-009), so the risk stories show working **Fix PR** and **Postmortem** links on your site too. *(Verified 2026-12-09.)*
- Removing the demo data: delete the HIND and INC projects.
