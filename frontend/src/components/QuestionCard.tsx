import { useState } from 'react'
import type { ApplicableQuestion } from '../types'
import { ANSWER_OPTIONS } from '../constants/answerOptions'
import GapBadge from './GapBadge'
import { translateSecurityTerms } from '../utils/translateTerms'

interface Props {
  question: ApplicableQuestion
  selectedCode?: string
  onChange: (code: string) => void
}

export default function QuestionCard({ question, selectedCode, onChange }: Props) {
  const [showRisk, setShowRisk] = useState(false)

  const isAnswered = Boolean(selectedCode)
  const isNeedsReview = question.applicability_status === 'needs_review'

  const cardCls = [
    'question-card',
    isAnswered && selectedCode !== 'not_applicable' ? 'answered' : '',
    isNeedsReview ? 'needs-review-card' : '',
  ].filter(Boolean).join(' ')

  // Build visible answer options: exclude not_applicable if not allowed
  const visibleOptions = ANSWER_OPTIONS.filter(o =>
    o.code !== 'not_applicable' || question.allows_not_applicable
  )

  return (
    <div className={cardCls}>
      {/* Header */}
      <div className="question-header">
        <span className="question-code">{question.code}</span>
        <GapBadge level={question.criticality} />
        <span className="badge badge-gray">{question.primary_standard_code}</span>
        {question.weight === 3 && <span className="badge badge-info">Вага: критична</span>}
      </div>

      {/* Needs review notice */}
      {isNeedsReview && (
        <div className="needs-review-notice">
          ⚠️ Система не змогла однозначно визначити застосовність:{' '}
          {translateSecurityTerms(question.applicability_reason ?? '')}
        </div>
      )}

      {/* Question text */}
      <div className="question-text">{translateSecurityTerms(question.question_text)}</div>

      {/* Risk scenario (collapsible) */}
      {question.risk_scenario && (
        <div>
          <button
            onClick={() => setShowRisk(v => !v)}
            style={{ fontSize: 12, color: 'var(--text-muted)', background: 'none', border: 'none',
              cursor: 'pointer', padding: 0, marginBottom: 4 }}
          >
            {showRisk ? '▲' : '▼'} Ризиковий сценарій
          </button>
          {showRisk && (
            <div className="risk-scenario">
              <div className="risk-title">Ризиковий сценарій</div>
              <div className="risk-text">{translateSecurityTerms(question.risk_scenario)}</div>
            </div>
          )}
        </div>
      )}

      {/* Answer options */}
      <div className="answer-options">
        {visibleOptions.map(opt => {
          const isSelected = selectedCode === opt.code
          return (
            <label
              key={opt.code}
              className={`answer-option ${isSelected ? `ao-${opt.code}` : ''}`}
            >
              <input
                type="radio"
                name={`q-${question.id}`}
                value={opt.code}
                checked={isSelected}
                onChange={() => onChange(opt.code)}
              />
              <div className="answer-option-body">
                <div className="answer-option-label">{opt.label}</div>
                <div className="answer-option-desc">{opt.description}</div>
              </div>
            </label>
          )
        })}
      </div>

      {/* Warning about needs_expert_review */}
      {selectedCode === 'needs_expert_review' && (
        <div className="ner-notice">
          ℹ️ «Потребує перевірки експертом» не є підтвердженням відповідності.
          Оцінка рахується як 0 до проведення перевірки. Питання враховується в лічильнику needs_review.
        </div>
      )}
    </div>
  )
}
