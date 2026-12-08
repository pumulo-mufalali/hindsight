# Hindsight: Privacy Policy

_Last updated: December 8, 2026_

Hindsight is a Forge app for Jira. When work starts on an issue, it shows what happened the last times similar work was done, computed from your site's own Jira, Jira Service Management and Confluence data.

## What Hindsight reads
Using Atlassian's Forge APIs, on the site where it is installed, Hindsight reads:
- issues in the issue's project (summary, description, components, labels, dates, original estimate, status, issue links);
- incidents in the incident project (default `INC`) linked to those issues, and their remote links;
- Confluence page titles, to find postmortems.

It reads only what the app's granted scopes allow (`read:jira-work`, `search:confluence`).

## What Hindsight stores
In Forge storage, which Atlassian hosts on its own platform:
- **Assessments** per issue: the computed risks, plus the keys, summaries and similarity scores of similar past issues and incidents. Refreshed when work starts or when someone clicks Refresh.
- **Commitments** per issue: the if-then plan text a user committed to, **the Atlassian account ID of that user**, and the time.
- **Scorecard** per project: incident keys, issue keys, the assessment status and the time.

## What Hindsight does not do
- It sends no data outside Atlassian. The app makes no calls to external servers.
- It does not use your data to train models, and it calls no large language model.
- It does not sell or share data with third parties.

## Personal data
The only personal identifier Hindsight stores is the Atlassian account ID attached to a plan commitment. Display names and avatars are shown by Atlassian's own components at view time; they are not stored by the app.

## Retention and deletion
Stored data stays in the app's Forge storage on your site while the app is installed. A user can remove their commitment at any time by unticking it. To have stored data deleted, uninstall the app or contact us at the address below.

## Contact
Questions about this policy: **[support contact]**
