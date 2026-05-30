// ── Security term in-text translation ────────────────────────────────────────
// Single source: GLOSSARY in constants/securityTerms.ts
// Two passes:
//   1. Case-insensitive — for phrases and common words
//   2. Case-sensitive   — for uppercase acronyms (PAN, CDE, MFA, …)
//      Prevents false matches: "sad" → SAD, "pin" → PIN, etc.

import { GLOSSARY } from '../constants/securityTerms'

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// Extract translation entries, sorted longest-first so the combined regex
// always prefers the longest match (JS alternation picks first alternative).
const ciTerms = GLOSSARY
  .filter(e => e.translateInText === true && !e.caseExact)
  .map(e => ({ term: e.term, uk: e.uk }))
  .sort((a, b) => b.term.length - a.term.length)

const csTerms = GLOSSARY
  .filter(e => e.translateInText === true && e.caseExact === true)
  .map(e => ({ term: e.term, uk: e.uk }))
  .sort((a, b) => b.term.length - a.term.length)

const ciMap  = new Map(ciTerms.map(e => [e.term.toLowerCase(), e.uk]))
const csMap  = new Map(csTerms.map(e => [e.term, e.uk]))

// Pre-compiled idempotency patterns: skip if term is already followed by (uk)
const ciIdp = new Map(ciTerms.map(e => [
  e.term.toLowerCase(),
  new RegExp(`^\\s*\\(${escapeRegExp(e.uk)}\\)`),
]))
const csIdp = new Map(csTerms.map(e => [
  e.term,
  new RegExp(`^\\s*\\(${escapeRegExp(e.uk)}\\)`),
]))

const CI_PATTERN = new RegExp(
  ciTerms.map(e => `\\b${escapeRegExp(e.term)}\\b`).join('|'),
  'gi',
)
const CS_PATTERN = new RegExp(
  csTerms.map(e => `\\b${escapeRegExp(e.term)}\\b`).join('|'),
  'g',
)

/**
 * Appends a Ukrainian translation in parentheses after each recognised English
 * security/compliance term in the given text. Idempotent — calling this
 * function multiple times on the same string does not accumulate duplicates.
 *
 * Apply ONLY to user-visible text fields:
 *   question_text, risk_scenario, applicability_reason,
 *   recommendation title/text, remediation_steps, report disclaimer,
 *   question_title in gap tables.
 *
 * Never apply to: API paths, enum codes, standard codes, variable names,
 *   TypeScript types, CSS classes, import paths, or package names.
 */
export function translateSecurityTerms(text: string): string {
  if (!text) return text

  // Pass 1 — case-insensitive phrases and words
  let result = text.replace(CI_PATTERN, (match, offset, str) => {
    const key = match.toLowerCase()
    const tr  = ciMap.get(key)
    if (!tr) return match
    const after = (str as string).slice((offset as number) + match.length)
    if (ciIdp.get(key)!.test(after)) return match
    return `${match} (${tr})`
  })

  // Pass 2 — case-sensitive acronyms
  result = result.replace(CS_PATTERN, (match, offset, str) => {
    const tr = csMap.get(match)
    if (!tr) return match
    const after = (str as string).slice((offset as number) + match.length)
    if (csIdp.get(match)!.test(after)) return match
    return `${match} (${tr})`
  })

  return result
}
