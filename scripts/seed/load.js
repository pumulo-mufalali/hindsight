// Loads what the CSV importer can't: a real public Bitbucket demo repo with one merged fix PR per
// incident, a Confluence postmortem page per incident, and remote links incident → PR and → postmortem.
// DEMO DATA ONLY (ADR-007). Safe to re-run: every step checks for what already exists.
//
// The person running it supplies their own tokens through environment variables. Never commit them.
//
//   ATLASSIAN_EMAIL    your Atlassian account email
//   JIRA_TOKEN         classic API token (no scopes): Jira + Confluence REST
//   BITBUCKET_TOKEN    Bitbucket-scoped API token: repository read/write/admin, pull request read/write
//   BB_WORKSPACE       Bitbucket workspace id, e.g. pumulo-hindsight
//   BB_REPO            repo slug (default: acme-pay)
//   BB_PROJECT_KEY     Bitbucket project to create the repo in (a new workspace needs one), e.g. DEMO
//   SITE               default: https://pumulo-hindsight.atlassian.net
//
// Usage:
//   node scripts/seed/load.js --dry-run     print the plan, no network, no tokens needed
//   node scripts/seed/load.js               do everything

import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generate } from './generate.js';

const DRY = process.argv.includes('--dry-run');
// --bitbucket-only: create the repo and PRs only. Jira keys come from seed/real-keys.json, so no
// Jira token is needed; postmortems and remote links are then created separately (ADR-007).
const BB_ONLY = process.argv.includes('--bitbucket-only');
const env = (name, fallback) => {
  const v = process.env[name] ?? fallback;
  if (v === undefined && !DRY) throw new Error(`Set the ${name} environment variable (see the top of this file).`);
  return v ?? `<${name}>`;
};
const SITE = env('SITE', 'https://pumulo-hindsight.atlassian.net').replace(/\/$/, '');
const EMAIL = env('ATLASSIAN_EMAIL');
const JIRA_TOKEN = BB_ONLY ? null : env('JIRA_TOKEN');
const KEYS_FILE = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'seed', 'real-keys.json');
const BB_TOKEN = env('BITBUCKET_TOKEN');
const WS = env('BB_WORKSPACE');
const REPO = env('BB_REPO', 'acme-pay');
const STATE_FILE = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'seed', 'load-state.json');

const basic = (user, pass) => `Basic ${Buffer.from(`${user}:${pass}`).toString('base64')}`;
const log = (...a) => console.log(...a);

// ---------- what to create (pure, also used by --dry-run) ----------

const COMPONENT_DIR = { payments: 'services/payments', checkout: 'web/checkout', auth: 'services/auth', search: 'services/search' };
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

export function buildPlan(data) {
  const byKey = new Map(data.history.map((h) => [h.key, h]));
  return data.incidents.map((inc, i) => {
    const work = byKey.get(inc.causedBy);
    const dir = COMPONENT_DIR[work.components[0]] ?? `services/${work.components[0]}`;
    return {
      seedIncident: inc.key,                       // label hindsight-seed-INC-n
      seedWork: inc.causedBy,                      // label hindsight-seed-HIND-n
      incident: inc,
      work,
      branch: `fix/${slug(inc.summary)}`,
      file: `${dir}/fixes/${slug(inc.summary)}.md`,
      prTitle: `Fix: ${inc.summary}`,
      order: i,
    };
  });
}

// ---------- tiny HTTP helpers ----------

async function http(method, url, auth, body) {
  if (DRY) { log(`  [dry-run] ${method} ${url}`); return {}; }
  const res = await fetch(url, {
    method,
    headers: { Authorization: auth, Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(60_000), // a dropped connection fails instead of hanging; re-run resumes
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${url} → ${res.status}: ${text.slice(0, 500)}`);
  return text ? JSON.parse(text) : {};
}
const jira = (method, path, body) => http(method, `${SITE}${path}`, basic(EMAIL, JIRA_TOKEN), body);
const bb = (method, path, body) => http(method, `https://api.bitbucket.org/2.0${path}`, basic(EMAIL, BB_TOKEN), body);

const loadState = () => (existsSync(STATE_FILE) ? JSON.parse(readFileSync(STATE_FILE, 'utf8')) : { prs: {}, pages: {} });
const saveState = (s) => { if (!DRY) writeFileSync(STATE_FILE, JSON.stringify(s, null, 2)); };

// ---------- step 1: Bitbucket repo + merged PRs ----------

function git(cwd, args) {
  if (DRY) { log(`  [dry-run] git ${args.filter((a) => !a.startsWith('http.extraHeader')).join(' ')}`); return ''; }
  // The token goes in a one-off header, so it is never written to the repo's config or a remote URL.
  const header = `http.extraHeader=Authorization: ${basic('x-bitbucket-api-token-auth', BB_TOKEN)}`;
  return execFileSync('git', ['-c', header, ...args], { cwd, stdio: ['ignore', 'pipe', 'pipe'] }).toString();
}

async function ensureRepo() {
  try {
    await bb('GET', `/repositories/${WS}/${REPO}`);
    if (!DRY) { log(`repo ${WS}/${REPO} already exists`); return false; }
  } catch (e) {
    if (!String(e.message).includes('→ 404')) throw e;
  }
  log(`creating public repo ${WS}/${REPO}`);
  await bb('POST', `/repositories/${WS}/${REPO}`, {
    scm: 'git', is_private: false,
    ...(process.env.BB_PROJECT_KEY ? { project: { key: process.env.BB_PROJECT_KEY } } : {}),
    description: 'DEMO DATA for the Hindsight Codegeist 2026 entry. Not a real product.',
  });
  return true;
}

async function pushBranches(plan) {
  const dir = DRY ? '<tmp>' : mkdtempSync(join(tmpdir(), 'hindsight-demo-repo-'));
  const remote = `https://bitbucket.org/${WS}/${REPO}.git`;
  const write = (rel, text) => {
    if (DRY) return;
    mkdirSync(dirname(join(dir, rel)), { recursive: true });
    writeFileSync(join(dir, rel), text);
  };
  git(dir, ['init', '-q', '-b', 'main']);
  git(dir, ['config', 'user.email', EMAIL]);
  git(dir, ['config', 'user.name', 'Hindsight demo']);
  write('README.md', '# acme-pay (demo)\n\nDEMO DATA for the Hindsight Codegeist 2026 entry. Each merged pull request is the fix for one demo incident.\n');
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-q', '-m', 'Initial demo repository']);
  git(dir, ['push', '-q', remote, 'main']);
  for (const p of plan) {
    git(dir, ['checkout', '-q', '-b', p.branch, 'main']);
    write(p.file, `# ${p.prTitle}\n\nDemo fix for incident "${p.incident.summary}".\nRoot cause theme: ${p.incident.causes.join(', ')}.\n`);
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-q', '-m', p.prTitle]);
    git(dir, ['push', '-q', remote, p.branch]);
  }
  if (!DRY) rmSync(dir, { recursive: true, force: true });
}

// PRs that already exist, by source branch. An interrupted run may have created (and merged) a PR
// without saving it to load-state.json; reusing it avoids "branch not found" on the re-run.
async function existingPullRequests() {
  if (DRY) return new Map();
  const res = await bb('GET', `/repositories/${WS}/${REPO}/pullrequests?state=OPEN&state=MERGED&pagelen=50`);
  return new Map((res.values ?? []).map((pr) => [pr.source?.branch?.name, pr]));
}

async function ensurePullRequests(plan, state, incidentKeys) {
  const existing = await existingPullRequests();
  for (const p of plan) {
    if (state.prs[p.seedIncident]) continue;
    const realInc = incidentKeys.get(p.seedIncident) ?? p.seedIncident;
    const found = existing.get(p.branch);
    if (found) {
      if (found.state === 'OPEN') await bb('POST', `/repositories/${WS}/${REPO}/pullrequests/${found.id}/merge`, { merge_strategy: 'merge_commit' });
      state.prs[p.seedIncident] = found.links.html.href;
      saveState(state);
      log(`PR for ${realInc}: ${state.prs[p.seedIncident]} (already existed)`);
      continue;
    }
    const pr = await bb('POST', `/repositories/${WS}/${REPO}/pullrequests`, {
      title: p.prTitle,
      description: `Fixes ${realInc}. Demo data for Hindsight.`,
      source: { branch: { name: p.branch } },
      destination: { branch: { name: 'main' } },
      close_source_branch: true,
    });
    if (!DRY) await bb('POST', `/repositories/${WS}/${REPO}/pullrequests/${pr.id}/merge`, { merge_strategy: 'merge_commit' });
    state.prs[p.seedIncident] = pr.links?.html?.href ?? `https://bitbucket.org/${WS}/${REPO}/pull-requests/<id>`;
    saveState(state);
    log(`PR for ${realInc}: ${state.prs[p.seedIncident]}`);
  }
}

// ---------- step 2: find the real Jira keys of seed items ----------

async function realKeys(seedKeys) {
  const map = new Map();
  for (const seedKey of seedKeys) {
    const res = await jira('POST', '/rest/api/3/search/jql', {
      jql: `labels = "hindsight-seed-${seedKey}"`, fields: ['summary'], maxResults: 2,
    });
    const key = res.issues?.[0]?.key;
    if (!DRY && !key) throw new Error(`No Jira issue has label hindsight-seed-${seedKey}. Did the CSV import run?`);
    map.set(seedKey, key ?? `<real key of ${seedKey}>`);
  }
  return map;
}

// ---------- step 3: Confluence postmortems ----------

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function postmortemHtml({ incident, work }, realInc, realWork, prUrl) {
  return [
    '<p><strong>DEMO DATA</strong>: generated for the Hindsight Codegeist 2026 demo. Not a real incident.</p>',
    '<h2>Summary</h2>', `<p>${esc(incident.summary)}.</p>`,
    '<h2>Impact</h2>', `<p>Severity ${incident.severity}. Outage of ${incident.durationMinutes} minutes.</p>`,
    '<h2>Trigger</h2>', `<p>Change <a href="${SITE}/browse/${realWork}">${realWork}</a>: ${esc(work.summary)}.</p>`,
    '<h2>Root cause theme</h2>', `<p>${esc(incident.causes.join(', '))}</p>`,
    '<h2>Fix</h2>', `<p><a href="${esc(prUrl)}">${esc(prUrl)}</a></p>`,
    '<h2>Incident</h2>', `<p><a href="${SITE}/browse/${realInc}">${realInc}</a></p>`,
  ].join('\n');
}

async function ensurePostmortems(plan, state, keys) {
  const spaces = await jira('GET', '/wiki/api/v2/spaces?keys=PM');
  const spaceId = spaces.results?.[0]?.id;
  if (!DRY && !spaceId) throw new Error('Confluence space with key PM not found.');
  for (const p of plan) {
    if (state.pages[p.seedIncident]) continue;
    const realInc = keys.get(p.seedIncident);
    const title = `Postmortem ${realInc}: ${p.incident.summary}`;
    const page = await jira('POST', '/wiki/api/v2/pages', {
      spaceId, status: 'current', title,
      body: { representation: 'storage', value: postmortemHtml(p, realInc, keys.get(p.seedWork), state.prs[p.seedIncident]) },
    });
    state.pages[p.seedIncident] = page._links?.webui ? `${SITE}/wiki${page._links.webui}` : `${SITE}/wiki/<page>`;
    saveState(state);
    log(`postmortem for ${realInc}: ${state.pages[p.seedIncident]}`);
  }
}

// ---------- step 4: remote links on incidents (globalId makes them idempotent) ----------

async function ensureRemoteLinks(plan, state, keys) {
  for (const p of plan) {
    const realInc = keys.get(p.seedIncident);
    const links = [
      { globalId: `hindsight-demo-pr-${p.seedIncident}`, url: state.prs[p.seedIncident], title: p.prTitle },
      { globalId: `hindsight-demo-pm-${p.seedIncident}`, url: state.pages[p.seedIncident], title: `Postmortem ${realInc}` },
    ];
    for (const l of links) {
      await jira('POST', `/rest/api/3/issue/${realInc}/remotelink`, { globalId: l.globalId, object: { url: l.url, title: l.title } });
    }
    log(`links on ${realInc}: PR + postmortem`);
  }
}

// ---------- main ----------

async function main() {
  const data = generate(42);
  const plan = buildPlan(data);
  const state = loadState();
  log(`${DRY ? 'DRY RUN: ' : ''}${plan.length} incidents → repo ${WS}/${REPO}, space PM, site ${SITE}`);

  const seedKeys = [...plan.map((p) => p.seedIncident), ...plan.map((p) => p.seedWork)];
  const keys = BB_ONLY
    ? new Map(Object.entries(JSON.parse(readFileSync(KEYS_FILE, 'utf8'))).filter(([k]) => !k.startsWith('_')))
    : await realKeys(seedKeys);

  if (Object.keys(state.prs).length < plan.length) {
    const created = await ensureRepo();
    if (created || DRY) await pushBranches(plan);
    await ensurePullRequests(plan, state, keys);
  }
  if (BB_ONLY) { log('done (Bitbucket only). PR links are in seed/load-state.json'); return; }
  await ensurePostmortems(plan, state, keys);
  await ensureRemoteLinks(plan, state, keys);
  log('done');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((e) => { console.error(`\nFAILED: ${e.message}`); process.exit(1); });
}
