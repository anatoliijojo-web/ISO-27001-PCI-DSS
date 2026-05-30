import { useEffect, useState, useMemo } from 'react'
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom'
import type { Domain, ApplicableQuestion, UserAnswer } from '../types'
import { getDomains, getApplicableQuestions, getAnswers, submitAnswers } from '../api/client'
import { getAnswerCodeById } from '../constants/answerOptions'
import { domainDisplayName } from '../utils/domainNames'
import QuestionCard from '../components/QuestionCard'
import ProgressBar from '../components/ProgressBar'

export default function QuestionnairePage() {
  const { sessionId }   = useParams<{ sessionId: string }>()
  const [searchParams]  = useSearchParams()
  const navigate        = useNavigate()
  const sid = Number(sessionId)
  const domainCode = searchParams.get('domain') ?? ''

  const [domains,   setDomains]   = useState<Domain[]>([])
  const [questions, setQuestions] = useState<ApplicableQuestion[]>([])
  const [answers,   setAnswers]   = useState<UserAnswer[]>([])
  const [localAns,  setLocalAns]  = useState<Record<number, string>>({})
  const [saving,    setSaving]    = useState(false)
  const [saved,     setSaved]     = useState(false)
  const [error,     setError]     = useState<string | null>(null)
  const [loading,   setLoading]   = useState(true)

  useEffect(() => {
    Promise.all([getDomains(), getApplicableQuestions(sid), getAnswers(sid)])
      .then(([d, q, a]) => {
        setDomains(d); setQuestions(q); setAnswers(a)
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [sid])

  // Initialise local state from backend answers
  useEffect(() => {
    if (!questions.length || !answers.length) return
    const init: Record<number, string> = {}
    for (const ua of answers) {
      if (ua.answer_option_id != null) {
        const code = getAnswerCodeById(ua.answer_option_id)
        if (code) init[ua.question_id] = code
      }
    }
    setLocalAns(init)
  }, [questions, answers])

  const currentDomain = useMemo(
    () => domains.find(d => d.code === domainCode),
    [domains, domainCode]
  )

  const domainQuestions = useMemo(
    () => questions.filter(q => {
      const d = domains.find(dd => dd.id === q.domain_id)
      return d?.code === domainCode
    }),
    [questions, domains, domainCode]
  )

  // Adjacent domains for navigation
  const activeDomainCodes = useMemo(() => {
    const used = new Set(questions.map(q => {
      const d = domains.find(dd => dd.id === q.domain_id)
      return d?.code
    }).filter(Boolean))
    return domains
      .filter(d => used.has(d.code))
      .sort((a, b) => a.sort_order - b.sort_order)
      .map(d => d.code)
  }, [domains, questions])

  const currentIdx  = activeDomainCodes.indexOf(domainCode)
  const prevDomain  = currentIdx > 0 ? activeDomainCodes[currentIdx - 1] : null
  const nextDomain  = currentIdx < activeDomainCodes.length - 1 ? activeDomainCodes[currentIdx + 1] : null

  const answeredCount = domainQuestions.filter(q => localAns[q.id]).length
  const pct           = domainQuestions.length > 0
    ? Math.round((answeredCount / domainQuestions.length) * 100) : 0

  const handleChange = (qid: number, code: string) => {
    setSaved(false)
    setLocalAns(prev => ({ ...prev, [qid]: code }))
  }

  const handleSave = async (thenNavigate?: string) => {
    const payload = Object.entries(localAns)
      .filter(([, code]) => code)
      .map(([qid, code]) => ({ question_id: Number(qid), answer_option_code: code }))

    if (payload.length === 0) {
      if (thenNavigate) navigate(thenNavigate)
      return
    }
    setSaving(true)
    setError(null)
    try {
      await submitAnswers(sid, payload)
      setSaved(true)
      if (thenNavigate) navigate(thenNavigate)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Помилка збереження')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="loading"><div className="spinner"/><p>Завантаження...</p></div>
  if (!domainCode) { navigate(`/sessions/${sid}/domains`); return null }

  return (
    <div>
      {/* Breadcrumb */}
      <div className="breadcrumb">
        <Link to="/">Головна</Link>
        <span className="breadcrumb-sep">›</span>
        <Link to={`/sessions/${sid}/domains`}>Домени</Link>
        <span className="breadcrumb-sep">›</span>
        <span>
          {currentDomain
            ? domainDisplayName(currentDomain.code, currentDomain.name)
            : domainCode}
        </span>
      </div>

      {/* Header */}
      <div className="page-header">
        <h1 className="page-title">
          {currentDomain
            ? domainDisplayName(currentDomain.code, currentDomain.name)
            : domainCode}
        </h1>
        <p className="page-subtitle">
          {domainQuestions.length} питань · {answeredCount} відповідей
        </p>
      </div>

      {/* Progress */}
      <div className="card" style={{ marginBottom: 24 }}>
        <ProgressBar value={pct} label={`${answeredCount} з ${domainQuestions.length} відповідей`} />
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {saved && <div className="alert alert-success">✅ Відповіді збережено</div>}

      {/* Questions */}
      {domainQuestions.length === 0 && (
        <div className="empty-state">
          <h3>Немає питань для цього домену</h3>
          <p>Всі питання цього домену позначені як «не застосовні» для вашого профілю.</p>
        </div>
      )}

      {domainQuestions.map(q => (
        <QuestionCard
          key={q.id}
          question={q}
          selectedCode={localAns[q.id]}
          onChange={code => handleChange(q.id, code)}
        />
      ))}

      {/* Navigation */}
      <div className="action-bar">
        {prevDomain && (
          <button className="btn btn-secondary"
            onClick={() => handleSave(`/sessions/${sid}/questionnaire?domain=${prevDomain}`)}>
            ← Попередній домен
          </button>
        )}

        <button className="btn btn-primary" onClick={() => handleSave()} disabled={saving}>
          {saving ? '⏳ Збереження…' : '💾 Зберегти відповіді'}
        </button>

        {nextDomain ? (
          <button className="btn btn-outline"
            onClick={() => handleSave(`/sessions/${sid}/questionnaire?domain=${nextDomain}`)}>
            Наступний домен →
          </button>
        ) : (
          <button className="btn btn-success"
            onClick={() => handleSave(`/sessions/${sid}/results`)}>
            ✅ Завершити і розрахувати →
          </button>
        )}

        <div className="action-bar-right">
          <Link to={`/sessions/${sid}/domains`} className="btn btn-secondary">
            ← До всіх доменів
          </Link>
        </div>
      </div>
    </div>
  )
}
