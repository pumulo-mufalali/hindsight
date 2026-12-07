// Postmortem lookup fallback (ADR-005): a Confluence page whose title contains the incident key.

import api, { route } from '@forge/api';

export async function findPostmortemUrl(incidentKey) {
  const cql = `type = page AND title ~ "${incidentKey}"`;
  const res = await api.asApp().requestConfluence(route`/wiki/rest/api/search?cql=${cql}&limit=1`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) return null; // A missing postmortem must never break the assessment.
  const body = await res.json();
  const hit = body.results?.[0];
  if (!hit?.url) return null;
  return body._links?.base ? `${body._links.base}${hit.url}` : hit.url;
}
