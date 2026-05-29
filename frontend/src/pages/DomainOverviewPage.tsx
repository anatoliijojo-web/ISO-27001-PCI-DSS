import { useEffect, useState, useMemo } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import type { Session, Domain, ApplicableQuestion, UserAnswer } from '../types'
import { getSession, getDomains, getApplicableQuestions, getAnswers } from '../api/client'
import { assessmentTypeLabel, organizationTypeLabel, sessionStatusLabel } from '../utils/formatters'
import DomainCard from '../components/DomainCard'
import ProgressBar from '../components/ProgressBar'

export default function DomainOverviewPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const navigate = useNavigate()
  const sid = Number(sessionId)

  const [session,   setSession]   = useState<Session | null>(null)
  const [domains,   setDomains]   = useState<Domain[]>([])
  const [questions, setQuestions] = useState<ApplicableQuestion[]>([])
  const [answers,   setAnswers]   = useState<UserAnswer[]>([])
  const [loading,   setLoading]   = useState(true)
  const [error,     setError]     = useState<string | null>(null)

  useEffect(() => {
    Promise.all([
      getSession(sid),
      getDomains(),
      getApplicableQuestions(sid),
      getAnswers(sid),
    ])
      .then(([s, d, q, a]) => {
        setSession(s); setDomains(d); setQuestions(q); setAnswers(a)
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [sid])

  // Compute per-domain stats
  const domainStats = useMemo(() => {
    const answeredIds = new Set(
      answers.filter(a => a.answer_option_id != null).map(a => a.question_id)
    )
    return domains
      .map(domain => {
        const dqs = questions.filter(q => q.domain_id === domain.id)
        const answered = dqs.filter(q => answeredIds.has(q.id)).length
        return { domain, total: dqs.length, answered }
      })
      .filter(d => d.total > 0)
      .sort((a, b) => a.domain.sort_order - b.domain.sort_order)
  }, [domains, questions, answers])

  const totalApplicable = questions.length
  const totalAnswered   = answers.filter(a => a.answer_option_id != null).length
  const overallPct      = totalApplicable > 0 ? Math.round((totalAnswered / totalApplicable) * 100) : 0
  const allDone         = totalApplicable > 0 && totalAnswered === totalApplicable

  if (loading) return <div className="loading"><div className="spinner"/><p>Завантаження...</p></div>
  if (error)   return <div className="alert alert-danger">{error}</div>
  if (!session) return null

  return (
    <div>
      {/* Breadcrumb */}
      <div className="breadcrumb">
        <Link to="/">Головна</Link>
        <span className="breadcrumb-sep">›</span>
        <span>Оцінювання #{sid}</span>
      </div>

      {/* Page header */}
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="page-title">{session.title}</h1>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 6, fontSize: 14, color: 'var(--text-muted)' }}>
            <span>{assessmentTypeLabel(session.assessment_type)}</span>
            <span>·</span>
            <span>{organizationTypeLabel(session.organization_type)}</span>
            <span>·</span>
            <span className={`status-badge status-${session.status}`}>{sessionStatusLabel(session.status)}</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link
            to={`/sessions/${sid}/results`}
            className={`btn ${allDone ? 'btn-success' : 'btn-primary'}`}
          >
            {allDone ? '✅ Завершити та розрахувати' : '📊 Попередній розрахунок'}
          </Link>
        </div>
      </div>

      {/* Overall progress */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
          <span style={{ fontWeight: 600 }}>Загальний прогрес</span>
          <span className="text-muted text-sm">{totalAnswered} / {totalApplicable} питань</span>
        </div>
        <ProgressBar value={overallPct}
          label={`${overallPct}% завершено · ${totalApplicable - totalAnswered} питань без відповіді`} />
        {allDone && (
          <div className="alert alert-success" style={{ marginTop: 12, marginBottom: 0 }}>
            ✅ Всі питання відповіді. Можна розраховувати результати.
          </div>
        )}
      </div>

      {/* Domains grid */}
      <h2 className="section-title">Домени ({domainStats.length})</h2>
      <div className="domains-grid">
        {domainStats.map(({ domain, total, answered }) => (
          <DomainCard
            key={domain.id}
            domain={domain}
            total={total}
            answered={answered}
            onClick={() => navigate(`/sessions/${sid}/questionnaire?domain=${domain.code}`)}
          />
        ))}
      </div>

      {/* Actions */}
      <div className="action-bar">
        <Link
          to={`/sessions/${sid}/results`}
          className={`btn btn-lg ${allDone ? 'btn-success' : 'btn-primary'}`}
        >
          {allDone ? '✅ Завершити та розрахувати' : '📊 Попередній розрахунок'}
        </Link>
        <Link to="/history" className="btn btn-secondary">
          Всі оцінювання
        </Link>
      </div>
    </div>
  )
}
