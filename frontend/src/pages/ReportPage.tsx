import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import type { Report, Domain, ApplicableQuestion } from '../types'
import { getReport, getDomains, getApplicableQuestions } from '../api/client'
import {
  formatScore, scoreClass, assessmentTypeLabel,
  organizationTypeLabel, readinessLabel, answerCodeLabel,
  formatDateTime,
} from '../utils/formatters'
import { translateSecurityTerms } from '../utils/translateTerms'
import { domainDisplayName } from '../utils/domainNames'
import ScoreCard from '../components/ScoreCard'
import ReportSection from '../components/ReportSection'
import RecommendationCard, { type QuestionContext } from '../components/RecommendationCard'
import GapBadge from '../components/GapBadge'
import ProgressBar from '../components/ProgressBar'

export default function ReportPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const sid = Number(sessionId)

  const [report,    setReport]    = useState<Report | null>(null)
  const [domains,   setDomains]   = useState<Domain[]>([])
  const [questions, setQuestions] = useState<ApplicableQuestion[]>([])
  const [loading,   setLoading]   = useState(true)
  const [error,     setError]     = useState<string | null>(null)

  useEffect(() => {
    Promise.all([getReport(sid), getDomains(), getApplicableQuestions(sid)])
      .then(([r, d, q]) => { setReport(r); setDomains(d); setQuestions(q) })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [sid])

  if (loading) return <div className="loading"><div className="spinner"/><p>Формування звіту...</p></div>
  if (error)   return <div className="alert alert-danger">{error}</div>
  if (!report) return null

  const domainMap   = Object.fromEntries(domains.map(d => [d.code, d]))
  const domainIdMap = new Map(domains.map(d => [d.id, d]))
  const qMap        = new Map(questions.map(q => [q.id, q]))
  const qCodeMap    = new Map(questions.map(q => [q.code, q]))

  const domainEntries = Object.entries(report.domain_scores)
    .sort((a, b) => (domainMap[a[0]]?.sort_order ?? 99) - (domainMap[b[0]]?.sort_order ?? 99))

  function buildCtx(questionId: number): QuestionContext | undefined {
    const q = qMap.get(questionId)
    if (!q) return undefined
    const d = domainIdMap.get(q.domain_id)
    return {
      code:       q.code,
      title:      q.title,
      domainName: d ? domainDisplayName(d.code, d.name) : String(q.domain_id),
      standard:   q.primary_standard_code,
    }
  }

  const PRIORITY_ORDER = ['critical', 'high', 'medium', 'low']
  const recGroups = PRIORITY_ORDER
    .map(p => ({ p, items: report.recommendations.filter(r => r.priority === p) }))
    .filter(g => g.items.length > 0)

  return (
    <div>
      <div className="breadcrumb">
        <Link to="/">Головна</Link>
        <span className="breadcrumb-sep">›</span>
        <Link to={`/sessions/${sid}/results`}>Результати</Link>
        <span className="breadcrumb-sep">›</span>
        <span>Звіт</span>
      </div>

      {/* Report header */}
      <div className="page-header">
        <h1 className="page-title">{report.title}</h1>
        <div className="report-meta">
          <span>📅 {formatDateTime(report.generated_at)}</span>
          <span>📋 {assessmentTypeLabel(report.assessment_type)}</span>
          <span>🏢 {organizationTypeLabel(report.organization_type)}</span>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="disclaimer">
        <div className="disclaimer-title">⚠️ Методологічне застереження</div>
        {translateSecurityTerms(report.disclaimer)}
      </div>

      {report.has_critical_gap_warning && (
        <div className="alert alert-danger">
          🚨 Виявлено критичні прогалини відповідності! Рекомендується негайне усунення незалежно від загального балу.
        </div>
      )}

      {/* 1. Score Summary */}
      <ReportSection title="Загальна оцінка" icon="📊">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', marginBottom: 20 }}>
          <div className={`readiness-badge readiness-${report.readiness_level}`}>
            {readinessLabel(report.readiness_level)}
          </div>
          <span style={{ fontSize: 14, color: 'var(--text-muted)' }}>
            Загальний бал: <strong className={scoreClass(report.overall_score)}>
              {formatScore(report.overall_score)}
            </strong>
          </span>
        </div>

        <div className="scores-summary">
          <ScoreCard score={report.overall_score} label="Загальний бал" />
          <ScoreCard score={report.iso_score}     label="ISO 27001/27002" />
          <ScoreCard score={report.pci_score}     label="PCI DSS v4.0.1" />
        </div>

        <div className="stats-row">
          {[
            { v: report.total_gaps,          l: 'Всього прогалин' },
            { v: report.critical_gaps.length,l: 'Критичних прогалин' },
            { v: report.needs_review_count,  l: 'На перевірку' },
            { v: report.not_applicable_count,l: 'Не застосовно' },
          ].map(s => (
            <div key={s.l} className="stat-item">
              <div className="stat-value">{s.v}</div>
              <div className="stat-label">{s.l}</div>
            </div>
          ))}
        </div>
      </ReportSection>

      {/* 2. Critical Gaps */}
      {report.critical_gaps.length > 0 && (
        <ReportSection title={`Критичні прогалини (${report.critical_gaps.length})`} icon="🔴">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Код</th>
                  <th>Питання</th>
                  <th>Домен</th>
                  <th>Стандарт</th>
                  <th>Відповідь</th>
                </tr>
              </thead>
              <tbody>
                {report.critical_gaps.map(g => {
                  const gq = qCodeMap.get(g.question_code)
                  const gd = gq ? domainIdMap.get(gq.domain_id) : undefined
                  const domainLabel = gd
                    ? domainDisplayName(gd.code, gd.name)
                    : translateSecurityTerms(g.domain)
                  return (
                    <tr key={g.question_code}>
                      <td><code>{g.question_code}</code></td>
                      <td>{translateSecurityTerms(g.question_title)}</td>
                      <td>{domainLabel}</td>
                      <td><span className="badge badge-info">{g.standard}</span></td>
                      <td>
                        <span className="badge badge-critical">
                          {answerCodeLabel(g.answer)}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </ReportSection>
      )}

      {/* 3. Domain Scores */}
      <ReportSection title="Бали по доменах" icon="📁">
        <div className="card" style={{ padding: '4px 0' }}>
          {domainEntries.map(([code, ds]) => {
            const d = domainMap[code]
            return (
              <div key={code} style={{ padding: '12px 20px', borderBottom: '1px solid var(--gray-100)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, flexWrap: 'wrap', gap: 8 }}>
                  <span style={{ fontWeight: 600 }}>
                    {d ? domainDisplayName(d.code, d.name) : code}
                  </span>
                  <div style={{ display: 'flex', gap: 12, fontSize: 13 }}>
                    {ds.critical_gaps > 0 && (
                      <span style={{ color: 'var(--danger)' }}>⚠️ {ds.critical_gaps} крит.</span>
                    )}
                    <span className="text-muted">{ds.gaps} прогалин</span>
                    <span className="text-muted">{ds.answered}/{ds.applicable}</span>
                    <strong className={scoreClass(ds.score)}>{formatScore(ds.score)}</strong>
                  </div>
                </div>
                <ProgressBar value={ds.score} />
              </div>
            )
          })}
        </div>
      </ReportSection>

      {/* 4. Recommendations */}
      {report.recommendations.length > 0 && (
        <ReportSection title={`Рекомендації (${report.recommendations.length})`} icon="💡">
          {recGroups.map(({ p, items }) => (
            <div key={p}>
              <h3 style={{ fontSize: 15, fontWeight: 600, margin: '16px 0 8px', display: 'flex', gap: 8, alignItems: 'center' }}>
                <GapBadge level={p} />
                <span style={{ fontWeight: 400, color: 'var(--text-muted)', fontSize: 13 }}>{items.length} рек.</span>
              </h3>
              {items.map(r => <RecommendationCard key={r.id} rec={r} ctx={buildCtx(r.question_id)} />)}
            </div>
          ))}
        </ReportSection>
      )}

      {/* Actions */}
      <div className="action-bar">
        <button className="btn btn-primary" onClick={() => window.print()}>
          🖨️ Друк / Зберегти PDF
        </button>
        <Link to={`/sessions/${sid}/results`} className="btn btn-secondary">
          ← Результати
        </Link>
        <Link to="/history" className="btn btn-secondary">
          Всі оцінювання
        </Link>
      </div>
    </div>
  )
}
