import { useEffect, useState, useMemo } from 'react'
import { useParams, Link } from 'react-router-dom'
import type { Recommendation, ApplicableQuestion, Domain } from '../types'
import { getRecommendations, getApplicableQuestions, getDomains } from '../api/client'
import { criticalityLabel } from '../utils/formatters'
import { domainDisplayName } from '../utils/domainNames'
import RecommendationCard, { type QuestionContext } from '../components/RecommendationCard'
import GapBadge from '../components/GapBadge'

const PRIORITY_ORDER = ['critical', 'high', 'medium', 'low']

export default function RecommendationsPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const sid = Number(sessionId)

  const [recs,      setRecs]      = useState<Recommendation[]>([])
  const [questions, setQuestions] = useState<ApplicableQuestion[]>([])
  const [domains,   setDomains]   = useState<Domain[]>([])
  const [loading,   setLoading]   = useState(true)
  const [error,     setError]     = useState<string | null>(null)

  useEffect(() => {
    Promise.all([
      getRecommendations(sid),
      getApplicableQuestions(sid),
      getDomains(),
    ])
      .then(([r, q, d]) => { setRecs(r); setQuestions(q); setDomains(d) })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [sid])

  // Build lookup maps
  const qMap = useMemo(() =>
    new Map(questions.map(q => [q.id, q])),
    [questions]
  )
  const dMap = useMemo(() =>
    new Map(domains.map(d => [d.id, d])),
    [domains]
  )

  /** Build question context for a single recommendation. */
  function buildCtx(rec: Recommendation): QuestionContext | undefined {
    const q = qMap.get(rec.question_id)
    if (!q) return undefined
    const d = dMap.get(q.domain_id)
    return {
      code:       q.code,
      title:      q.title,
      domainName: d ? domainDisplayName(d.code, d.name) : String(q.domain_id),
      standard:   q.primary_standard_code,
    }
  }

  // Group by priority
  const groups = PRIORITY_ORDER
    .map(p => ({ priority: p, items: recs.filter(r => r.priority === p) }))
    .filter(g => g.items.length > 0)

  const groupIcon: Record<string, string> = {
    critical: '🔴', high: '🟠', medium: '🟡', low: '🟢',
  }

  if (loading) return <div className="loading"><div className="spinner"/><p>Завантаження...</p></div>
  if (error)   return <div className="alert alert-danger">{error}</div>

  return (
    <div>
      <div className="breadcrumb">
        <Link to="/">Головна</Link>
        <span className="breadcrumb-sep">›</span>
        <Link to={`/sessions/${sid}/results`}>Результати</Link>
        <span className="breadcrumb-sep">›</span>
        <span>Рекомендації</span>
      </div>

      <div className="page-header">
        <h1 className="page-title">Рекомендації</h1>
        <p className="page-subtitle">
          {recs.length} рекомендацій · Відсортовано за пріоритетом
        </p>
      </div>

      {recs.length === 0 && (
        <div className="empty-state">
          <h3>🎉 Рекомендацій немає</h3>
          <p>Всі відповідні питання мають статус «Впроваджено» або «Не застосовується».</p>
        </div>
      )}

      {groups.map(({ priority, items }) => (
        <div key={priority}>
          <h2 className="rec-group-title">
            {groupIcon[priority]}
            <GapBadge level={priority} />
            <span style={{ fontWeight: 400, fontSize: 14, color: 'var(--text-muted)' }}>
              — {criticalityLabel(priority)} пріоритет · {items.length}
            </span>
          </h2>
          {items.map(r => (
            <RecommendationCard
              key={r.id}
              rec={r}
              ctx={buildCtx(r)}
            />
          ))}
        </div>
      ))}

      <div className="action-bar">
        <Link to={`/sessions/${sid}/results`} className="btn btn-secondary">
          ← Результати
        </Link>
        <Link to={`/sessions/${sid}/report`} className="btn btn-outline">
          📄 Повний звіт
        </Link>
      </div>
    </div>
  )
}
