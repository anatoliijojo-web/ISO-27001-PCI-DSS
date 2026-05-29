import { useState } from 'react'
import type { Recommendation } from '../types'
import GapBadge from './GapBadge'

interface Props {
  rec: Recommendation
  questionTitle?: string
}

export default function RecommendationCard({ rec, questionTitle }: Props) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className={`rec-card priority-${rec.priority}`}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginBottom: 6 }}>
        <GapBadge level={rec.priority} />
        {questionTitle && (
          <span className="text-sm text-muted">
            {questionTitle}
          </span>
        )}
      </div>

      <div className="rec-title">{rec.title}</div>
      <div className="rec-text">{rec.recommendation_text}</div>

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
                <li key={i}>{step}</li>
              ))}
            </ol>
          )}
        </div>
      )}
    </div>
  )
}
