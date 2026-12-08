// Commitments to if-then plans (docs/SPEC.md §7).

import { CONFIG } from './config.js';

export const RISK_TYPES = Object.freeze(['INCIDENT_RATE', 'RECURRING_FAILURE', 'DURATION']);

export const isRiskType = (type) => RISK_TYPES.includes(type);

/** Clean a user-edited plan: collapse whitespace, cap the length, fall back to the suggestion. */
export function normalizePlan(text, suggested, config = CONFIG) {
  const cleaned = String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, config.planMaxLength).trim();
  return cleaned || suggested;
}
