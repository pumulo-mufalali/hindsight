// Public Markdown postmortems for judges' sites (ADR-009). The Confluence postmortems on the demo site are
// private, so judges get these pages in the public demo repo instead, at postmortems/INC-n.md.
// Keys are the seed keys, which are also the keys on a fresh site after importing seed/judge-import.csv.
//
//   node scripts/seed/postmortems.js <output-dir>     # writes <output-dir>/postmortems/INC-n.md

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generate, fixPrUrls } from './generate.js';

export function postmortemMarkdown(incident, work, prUrl) {
  return [
    `# Postmortem ${incident.key}: ${incident.summary}`,
    '',
    '> **DEMO DATA**, generated for the Hindsight Codegeist 2026 demo. Not a real incident.',
    '',
    '## Summary',
    `${incident.summary}.`,
    '',
    '## Impact',
    `Severity ${incident.severity}. Outage of ${incident.durationMinutes} minutes.`,
    '',
    '## Trigger',
    `Change ${work.key}: ${work.summary}.`,
    '',
    '## Root cause theme',
    incident.causes.join(', '),
    '',
    '## Fix',
    prUrl ?? '(no fix PR recorded)',
    '',
  ].join('\n');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const out = process.argv[2];
  if (!out) throw new Error('usage: node scripts/seed/postmortems.js <output-dir>');
  const data = generate(42);
  const works = new Map(data.history.map((h) => [h.key, h]));
  const prs = fixPrUrls();
  mkdirSync(join(out, 'postmortems'), { recursive: true });
  for (const inc of data.incidents) {
    writeFileSync(join(out, 'postmortems', `${inc.key}.md`), postmortemMarkdown(inc, works.get(inc.causedBy), prs[inc.key]));
  }
  console.log(`wrote ${data.incidents.length} postmortems to ${join(out, 'postmortems')}`);
}
