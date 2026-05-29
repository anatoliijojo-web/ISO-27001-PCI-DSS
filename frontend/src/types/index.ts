// ── Primitive types ──────────────────────────────────────────────────────────

export type YesNo        = 'yes' | 'no'
export type YesNoUnknown = 'yes' | 'no' | 'unknown'

export type AssessmentType   = 'ISO27001' | 'PCI_DSS' | 'COMBINED'
export type OrganizationType =
  | 'small_business' | 'medium_organization' | 'ecommerce'
  | 'fintech' | 'service_provider' | 'educational_demo'

export type SessionStatus     = 'draft' | 'in_progress' | 'completed'
export type Criticality       = 'critical' | 'high' | 'medium' | 'low'
export type ApplicabilityStatus = 'applicable' | 'not_applicable' | 'needs_review'
export type ReadinessLevel    = 'High' | 'Moderate' | 'Partial' | 'Low'

// ── Profile ───────────────────────────────────────────────────────────────────

export interface ProfileData {
  stores_pan:         YesNoUnknown
  processes_chd:      YesNoUnknown
  has_cde:            YesNoUnknown
  uses_tpsp:          YesNo
  cloud_environment:  YesNo
  software_development: YesNo
  ecommerce_payment:  YesNo
  physical_media:     YesNo
  remote_admin_access: YesNo
  network_segmentation: YesNoUnknown
}

// ── Reference data ────────────────────────────────────────────────────────────

export interface Standard {
  id: number
  code: string
  name: string
  version?: string
  description?: string
}

export interface Domain {
  id: number
  code: string
  name: string
  description?: string
  sort_order: number
}

export interface StandardsMapping {
  id: number
  question_id: number
  standard_code: string
  clause_or_requirement: string
  control_id?: string
  mapping_note?: string
}

// ── Questions ─────────────────────────────────────────────────────────────────

export interface Question {
  id: number
  code: string
  title: string
  question_text: string
  description?: string
  domain_id: number
  primary_standard_code: string
  criticality: Criticality
  weight: number
  role_owner?: string
  applicability_tags: string[]
  is_mandatory: boolean
  allows_not_applicable: boolean
  risk_scenario?: string
  expected_target_state?: string
  is_active: boolean
  standards_mappings: StandardsMapping[]
}

export interface ApplicableQuestion extends Question {
  applicability_status: ApplicabilityStatus
  applicability_reason?: string
}

// ── Sessions ──────────────────────────────────────────────────────────────────

export interface SessionCreateRequest {
  title: string
  assessment_type: AssessmentType
  organization_type: OrganizationType
  profile: ProfileData
}

export interface Session {
  id: number
  title: string
  assessment_type: AssessmentType
  organization_type: OrganizationType
  profile: ProfileData
  status: SessionStatus
  started_at: string
  completed_at?: string
}

export interface SessionListItem {
  id: number
  title: string
  assessment_type: AssessmentType
  organization_type: OrganizationType
  status: SessionStatus
  started_at: string
  completed_at?: string
  overall_score?: number
}

// ── Answers ───────────────────────────────────────────────────────────────────

export interface AnswerSubmit {
  question_id: number
  answer_option_code: string
}

export interface UserAnswer {
  id: number
  session_id: number
  question_id: number
  applicability_status: ApplicabilityStatus
  applicability_reason?: string
  answer_option_id?: number
  calculated_score?: number
  answered_at?: string
}

// ── Results ───────────────────────────────────────────────────────────────────

export interface DomainScoreDetail {
  score: number
  applicable: number
  answered: number
  gaps: number
  critical_gaps: number
}

export interface AssessmentResult {
  id: number
  session_id: number
  overall_score: number
  iso_score?: number
  pci_score?: number
  domain_scores: Record<string, DomainScoreDetail>
  total_applicable_questions: number
  total_answered_questions: number
  fulfilled_count: number
  partial_count: number
  gap_count: number
  critical_gap_count: number
  high_gap_count: number
  medium_gap_count: number
  low_gap_count: number
  not_applicable_count: number
  needs_review_count: number
  generated_at: string
}

export interface Recommendation {
  id: number
  question_id: number
  trigger_answer_code: string
  title: string
  recommendation_text: string
  priority: Criticality
  target_state?: string
  remediation_steps?: string[]
}

export interface CriticalGapItem {
  question_code: string
  question_title: string
  domain: string
  standard: string
  criticality: string
  answer: string
  risk_scenario?: string
}

// ── Report ────────────────────────────────────────────────────────────────────

export interface Report {
  session_id: number
  title: string
  generated_at: string
  assessment_type: string
  organization_type: string
  profile: ProfileData
  disclaimer: string
  overall_score: number
  iso_score?: number
  pci_score?: number
  readiness_level: ReadinessLevel
  domain_scores: Record<string, DomainScoreDetail>
  critical_gaps: CriticalGapItem[]
  total_gaps: number
  needs_review_count: number
  not_applicable_count: number
  recommendations: Recommendation[]
  has_critical_gap_warning: boolean
}
