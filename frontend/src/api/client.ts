import type {
  Standard, Domain, Question, ApplicableQuestion,
  Session, SessionCreateRequest, SessionListItem,
  UserAnswer, AnswerSubmit,
  AssessmentResult, Recommendation, Report,
} from '../types'

const BASE = 'http://localhost:8000/api'

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${BASE}${path}`, {
      headers: { 'Content-Type': 'application/json', ...options?.headers },
      ...options,
    })
  } catch {
    throw new Error(
      'Не вдалося підключитися до сервера. Перевірте, чи запущено backend API.'
    )
  }
  if (res.status === 204) return undefined as T
  if (!res.ok) {
    const body = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(body.detail ?? `HTTP ${res.status}`)
  }
  return res.json()
}

// ── Standards ────────────────────────────────────────────────────────────────
export const getStandards = () =>
  request<Standard[]>('/standards')

// ── Domains ──────────────────────────────────────────────────────────────────
export const getDomains = () =>
  request<Domain[]>('/domains')

// ── Questions ────────────────────────────────────────────────────────────────
export const getQuestions = () =>
  request<Question[]>('/questions')

export const getApplicableQuestions = (sessionId: number) =>
  request<ApplicableQuestion[]>(`/questions/applicable?session_id=${sessionId}`)

// ── Sessions ─────────────────────────────────────────────────────────────────
export const createSession = (body: SessionCreateRequest) =>
  request<Session>('/sessions', { method: 'POST', body: JSON.stringify(body) })

export const getSessions = () =>
  request<SessionListItem[]>('/sessions')

export const getSession = (id: number) =>
  request<Session>(`/sessions/${id}`)

export const deleteSession = (id: number) =>
  request<void>(`/sessions/${id}`, { method: 'DELETE' })

// ── Answers ──────────────────────────────────────────────────────────────────
export const submitAnswers = (sessionId: number, answers: AnswerSubmit[]) =>
  request<UserAnswer[]>(`/sessions/${sessionId}/answers`, {
    method: 'POST',
    body: JSON.stringify({ answers }),
  })

export const getAnswers = (sessionId: number) =>
  request<UserAnswer[]>(`/sessions/${sessionId}/answers`)

// ── Calculate ────────────────────────────────────────────────────────────────
export const calculateResults = (sessionId: number) =>
  request<AssessmentResult>(`/sessions/${sessionId}/calculate`, { method: 'POST' })

// ── Results ──────────────────────────────────────────────────────────────────
export const getResults = (sessionId: number) =>
  request<AssessmentResult>(`/sessions/${sessionId}/results`)

export const getRecommendations = (sessionId: number) =>
  request<Recommendation[]>(`/sessions/${sessionId}/recommendations`)

// ── Report ───────────────────────────────────────────────────────────────────
export const getReport = (sessionId: number) =>
  request<Report>(`/sessions/${sessionId}/report`)
