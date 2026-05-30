import { useState } from 'react'
import type { Recommendation } from '../types'
import { answerCodeLabel } from '../utils/formatters'
import GapBadge from './GapBadge'
import { translateSecurityTerms } from '../utils/translateTerms'

/** Question context enriched on the page before passing here. */
export interface QuestionContext {
  code: string        // e.g. "Q05"
  title: string       // question title
  domainName: string  // domain display name (with UA translation)
  standard: string    // primary_standard_code
}

interface Props {
  rec: Recommendation
  ctx?: QuestionContext
}

export default function RecommendationCard({ rec, ctx }: Props) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className={`rec-card priority-${rec.priority}`}>

      {/* ── Question context block ── */}
      {ctx && (
        <div style={{
          background: 'var(--gray-50)',
          border: '1px solid var(--gray-200)',
          borderRadius: 'var(--radius)',
          padding: '8px 12px',
          marginBottom: 10,
          fontSize: 13,
        }}>
          <div style={{ fontWeight: 600, color: 'var(--gray-900)', marginBottom: 4 }}>
            <span style={{
              fontFamily: 'monospace',
              background: 'var(--gray-200)',
              padding: '1px 6px',
              borderRadius: 4,
              marginRight: 6,
              fontSize: 12,
            }}>
              {ctx.code}
            </span>
            {translateSecurityTerms(ctx.title)}
          </div>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', color: 'var(--text-muted)' }}>
            <span>📁 {ctx.domainName}</span>
            <span>📋 {ctx.standard}</span>
            <span>
              💬 Відповідь:{' '}
              <strong style={{ color: 'var(--text)' }}>
                {answerCodeLabel(rec.trigger_answer_code)}
              </strong>
            </span>
          </div>
        </div>
      )}

      {/* ── Priority + title ── */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}>
        <GapBadge level={rec.priority} />
        <span className="rec-title" style={{ margin: 0 }}>{translateSecurityTerms(rec.title)}</span>
      </div>

      {/* ── Recommendation text ── */}
      <div className="rec-text">{translateSecurityTerms(rec.recommendation_text)}</div>

      {/* ── Remediation steps (collapsible) ── */}
      {rec.remediation_steps && rec.remediation_steps.length > 0 && (
        <div style={{ marginTop: 8 }}>
          <button
            onClick={() => setExpanded(v => !v)}
            style={{ fontSize: 12, color: 'var(--primary)', background: 'none',
              border: 'none', cursor: 'pointer', padding: 0 }}
          >
            {expanded ? '▲ Згорнути кроки' : '▼ Кроки для виправлення'}
          </button>
          {expanded && (
            <ol className="rec-steps">
              {rec.remediation_steps.map((step, i) => (
                <li key={i}>{translateSecurityTerms(step)}</li>
              ))}
            </ol>
          )}
        </div>
      )}
    </div>
  )
}
