// Postmortem lookup fallback (ADR-005): a Confluence page whose title contains the incident key.

import api, { route } from '@forge/api';
import { titleHasKey } from './mapping.js';

export async function findPostmortemUrl(incidentKey) {
  // A missing postmortem must never break the assessment, including on sites without Confluence.
  try {
    const cql = `type = page AND title ~ "${incidentKey}"`;
    const res = await api.asApp().requestConfluence(route`/wiki/rest/api/search?cql=${cql}&limit=5`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const body = await res.json();
    // CQL "~" is a fuzzy text search, so INC-1 can return INC-12's page: keep exact key matches only.
    const hit = (body.results ?? []).find((r) => r?.url && titleHasKey(r.title ?? r.content?.title, incidentKey));
    if (!hit) return null;
    return body._links?.base ? `${body._links.base}${hit.url}` : hit.url;
  } catch (e) {
    console.warn(`hindsight: postmortem search skipped for ${incidentKey}: ${e.message}`);
    return null;
  }
}
