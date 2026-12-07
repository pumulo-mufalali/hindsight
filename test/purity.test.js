// Guards the invariant from CLAUDE.md: src/core is pure (no Forge, no network, no clock).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const coreDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'core');
const FORBIDDEN = [
  [/from\s+['"]@forge\//, '@forge import'],
  [/\bfetch\s*\(/, 'network call'],
  [/Date\.now\s*\(|new Date\(\s*\)/, 'reads the clock (pass `now` in)'],
  [/Math\.random\s*\(/, 'non-deterministic randomness'],
];

for (const file of readdirSync(coreDir).filter((f) => f.endsWith('.js'))) {
  test(`core/${file} is pure`, () => {
    const src = readFileSync(join(coreDir, file), 'utf8');
    for (const [re, why] of FORBIDDEN) assert.doesNotMatch(src, re, `${file}: ${why}`);
  });
}
