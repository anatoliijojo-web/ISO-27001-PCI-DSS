import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import type { Session, AssessmentResult, Domain } from '../types'
import { getSession, calculateResults, getResults, getDomains } from '../api/client'
import {
  formatScore, scoreClass, assessmentTypeLabel,
  organizationTypeLabel, formatDateTime,
} from '../utils/formatters'
import { domainDisplayName } from '../utils/domainNames'
import ScoreCard from '../components/ScoreCard'
import ProgressBar from '../components/ProgressBar'

export default function ResultsPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const sid = Number(sessionId)

  const [session, setSession]   = useState<Session | null>(null)
  const [result,  setResult]    = useState<AssessmentResult | null>(null)
  const [domains, setDomains]   = useState<Domain[]>([])
  const [loading, setLoading]   = useState(true)
  const [error,   setError]     = useState<string | null>(null)
  const [calcMsg, setCalcMsg]   = useState<string>('')

  useEffect(() => {
    const run = async () => {
      try {
        const [s, d] = await Promise.all([getSession(sid), getDomains()])
        setSession(s); setDomains(d)

        if (s.status !== 'completed') {
          setCalcMsg('Розраховуємо результати…')
          try {
            const r = await calculateResults(sid)
            setResult(r)
          } catch (calcErr) {
            // Calculation may have completed server-side despite a network hiccup;
            // try fetching the already-stored result before surfacing the error.
            try {
              const r = await getResults(sid)
              setResult(r)
            } catch {
              throw calcErr
            }
          }
        } else {
          const r = await getResults(sid)
          setResult(r)
        }
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'Помилка завантаження')
      } finally {
        setLoading(false)
        setCalcMsg('')
      }
    }
    run()
  }, [sid])

  if (loading) return (
    <div className="loading">
      <div className="spinner"/>
      <p>{calcMsg || 'Завантаження...'}</p>
    </div>
  )
  if (error)   return <div className="alert alert-danger">{error}</div>
  if (!result || !session) return null

  const domainMap = Object.fromEntries(domains.map(d => [d.code, d]))

  // Sort domain scores by domain sort_order
  const domainEntries = Object.entries(result.domain_scores)
    .sort((a, b) => (domainMap[a[0]]?.sort_order ?? 99) - (domainMap[b[0]]?.sort_order ?? 99))

  return (
    <div>
      {/* Breadcrumb */}
      <div className="breadcrumb">
        <Link to="/">Головна</Link>
        <span className="breadcrumb-sep">›</span>
        <Link to={`/sessions/${sid}/domains`}>{session.title}</Link>
        <span className="breadcrumb-sep">›</span>
        <span>Результати</span>
      </div>

      <div className="page-header">
        <h1 className="page-title">Результати оцінювання</h1>
        <p className="page-subtitle">
          {assessmentTypeLabel(session.assessment_type)} ·{' '}
          {organizationTypeLabel(session.organization_type)} ·{' '}
          {formatDateTime(result.generated_at)}
        </p>
      </div>

      {result.total_answered_questions < result.total_applicable_questions && (
        <div className="alert alert-warning">
          ⚠️ <strong>Попередній розрахунок:</strong> оцінювання не завершене —
          надано {result.total_answered_questions} з {result.total_applicable_questions} відповідей.
          Результати можуть змінитися після надання всіх відповідей.
        </div>
      )}

      {result.critical_gap_count > 0 && (
        <div className="alert alert-danger">
          ⚠️ Виявлено <strong>{result.critical_gap_count} критичн{result.critical_gap_count === 1 ? 'у прогалину' : 'і прогалини'}</strong>.
          Рекомендується негайне усунення.
        </div>
      )}

      {/* Score cards */}
      <div className="scores-summary">
        <ScoreCard score={result.overall_score} label="Загальний бал" subtitle="Всі стандарти" />
        <ScoreCard score={result.iso_score}     label="ISO 27001 / 27002" subtitle="ISO-питання" />
        <ScoreCard score={result.pci_score}     label="PCI DSS v4.0.1"   subtitle="PCI DSS питання" />
      </div>

      {/* Stats */}
      <div className="stats-row">
        {[
          { v: result.total_applicable_questions, l: 'Застосовних' },
          { v: result.total_answered_questions,   l: 'Відповідей' },
          { v: result.fulfilled_count,             l: 'Впроваджено' },
          { v: result.partial_count,               l: 'Частково' },
          { v: result.gap_count,                   l: 'Не впроваджено' },
          { v: result.critical_gap_count,          l: 'Критичних' },
          { v: result.needs_review_count,          l: 'На перевірку' },
          { v: result.not_applicable_count,        l: 'Не застосовно' },
        ].map(s => (
          <div key={s.l} className="stat-item">
            <div className="stat-value">{s.v}</div>
            <div className="stat-label">{s.l}</div>
          </div>
        ))}
      </div>

      {/* Domain scores */}
      <h2 className="section-title">Бали по доменах</h2>
      <div className="card" style={{ padding: '8px 0' }}>
        {domainEntries.map(([code, ds]) => {
          const d = domainMap[code]
          return (
            <div key={code} style={{ padding: '12px 20px', borderBottom: '1px solid var(--gray-100)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <span style={{ fontWeight: 600 }}>
                    {d ? domainDisplayName(d.code, d.name) : code}
                  </span>
                  {' '}
                  <span className="domain-code" style={{ fontSize: 11 }}>{code}</span>
                </div>
                <div style={{ display: 'flex', gap: 16, fontSize: 13, color: 'var(--text-muted)' }}>
                  {ds.critical_gaps > 0 && (
                    <span style={{ color: 'var(--danger)', fontWeight: 600 }}>
                      ⚠️ {ds.critical_gaps} крит.
                    </span>
                  )}
                  <span>{ds.answered}/{ds.applicable} відп.</span>
                  <span className={`${scoreClass(ds.score)}`} style={{ fontWeight: 700, minWidth: 52, textAlign: 'right' }}>
                    {formatScore(ds.score)}
                  </span>
                </div>
              </div>
              <ProgressBar value={ds.score} />
            </div>
          )
        })}
      </div>

      {/* Actions */}
      <div className="action-bar">
        <Link to={`/sessions/${sid}/recommendations`} className="btn btn-primary">
          💡 Рекомендації
        </Link>
        <Link to={`/sessions/${sid}/report`} className="btn btn-outline">
          📄 Повний звіт
        </Link>
        <Link to={`/sessions/${sid}/domains`} className="btn btn-secondary">
          ← Домени
        </Link>
      </div>
    </div>
  )
}
