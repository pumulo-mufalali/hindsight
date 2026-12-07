// Fails if the tunables table in docs/SPEC.md §6 disagrees with src/core/config.js.
// Keeps the spec and the code from drifting apart.

import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/core/config.js';

const spec = readFileSync(new URL('../docs/SPEC.md', import.meta.url), 'utf8');
const section = spec.split('## 6.')[1]?.split('\n## ')[0];
if (!section) throw new Error('SPEC.md §6 not found');

const get = (path) => path.split('.').reduce((o, k) => o?.[k], CONFIG);
const problems = [];
let rows = 0;

for (const [, key, raw] of section.matchAll(/^\|\s*`([\w.]+)`\s*\|\s*([^|]+?)\s*\|/gm)) {
  rows++;
  const actual = get(key);
  if (actual === undefined) { problems.push(`${key}: in SPEC but not in config.js`); continue; }
  let expected;
  if (key === 'similarity.weights') expected = Object.values(actual).join(' / ');
  else if (Array.isArray(actual)) expected = JSON.stringify(actual);
  else expected = String(actual);
  const normalised = raw.replace(/`/g, '').trim();
  if (normalised !== expected) problems.push(`${key}: SPEC says ${normalised}, config.js has ${expected}`);
}

if (rows === 0) problems.push('no tunables rows parsed from SPEC §6');
if (problems.length) {
  console.error('SPEC/config drift:\n  ' + problems.join('\n  '));
  process.exit(1);
}
console.log(`docs check: ${rows} tunables match SPEC.md §6`);
