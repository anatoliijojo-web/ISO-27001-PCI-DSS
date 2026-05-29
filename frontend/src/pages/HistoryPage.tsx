import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { SessionListItem } from '../types'
import { getSessions, deleteSession } from '../api/client'
import {
  formatScore, scoreClass, assessmentTypeLabel,
  organizationTypeLabel, sessionStatusLabel, formatDateTime,
} from '../utils/formatters'

export default function HistoryPage() {
  const [sessions, setSessions] = useState<SessionListItem[]>([])
  const [loading,  setLoading]  = useState(true)
  const [error,    setError]    = useState<string | null>(null)
  const [deleting, setDeleting] = useState<number | null>(null)

  useEffect(() => {
    getSessions()
      .then(setSessions)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const handleDelete = async (id: number, title: string) => {
    if (!window.confirm(`Видалити оцінювання «${title}»?\nВсі відповіді та результати будуть втрачені.`)) return
    setDeleting(id)
    try {
      await deleteSession(id)
      setSessions(prev => prev.filter(s => s.id !== id))
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Помилка видалення')
    } finally {
      setDeleting(null)
    }
  }

  if (loading) return <div className="loading"><div className="spinner"/><p>Завантаження...</p></div>
  if (error)   return <div className="alert alert-danger">{error}</div>

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="page-title">Історія оцінювань</h1>
          <p className="page-subtitle">{sessions.length} збережених сесій</p>
        </div>
        <Link to="/setup" className="btn btn-primary">
          ➕ Нове оцінювання
        </Link>
      </div>

      {sessions.length === 0 && (
        <div className="empty-state">
          <h3>Оцінювань ще немає</h3>
          <p>Розпочніть перше оцінювання, щоб побачити його тут.</p>
          <div style={{ marginTop: 20 }}>
            <Link to="/setup" className="btn btn-primary">Розпочати</Link>
          </div>
        </div>
      )}

      {sessions.length > 0 && (
        <div className="card" style={{ padding: 0 }}>
          {sessions.map(s => (
            <div key={s.id} className="history-row">
              {/* Info */}
              <div className="history-info">
                <div className="history-title">{s.title}</div>
                <div className="history-meta">
                  <span>{assessmentTypeLabel(s.assessment_type)}</span>
                  <span>·</span>
                  <span>{organizationTypeLabel(s.organization_type)}</span>
                  <span>·</span>
                  <span className={`status-badge status-${s.status}`}>
                    {sessionStatusLabel(s.status)}
                  </span>
                  <span>·</span>
                  <span>{formatDateTime(s.started_at)}</span>
                </div>
              </div>

              {/* Score */}
              <div className="history-score">
                {s.overall_score != null ? (
                  <span className={scoreClass(s.overall_score)}>
                    {formatScore(s.overall_score)}
                  </span>
                ) : (
                  <span style={{ color: 'var(--gray-300)' }}>—</span>
                )}
              </div>

              {/* Actions */}
              <div className="history-actions">
                <Link to={`/sessions/${s.id}/domains`} className="btn btn-secondary btn-sm">
                  Домени
                </Link>
                {s.status === 'completed' && (
                  <>
                    <Link to={`/sessions/${s.id}/results`} className="btn btn-outline btn-sm">
                      Результати
                    </Link>
                    <Link to={`/sessions/${s.id}/report`} className="btn btn-outline btn-sm">
                      Звіт
                    </Link>
                  </>
                )}
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => handleDelete(s.id, s.title)}
                  disabled={deleting === s.id}
                >
                  {deleting === s.id ? '⏳' : '🗑️'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
