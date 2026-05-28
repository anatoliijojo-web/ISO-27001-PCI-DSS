import json
from datetime import datetime
from enum import Enum
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, ConfigDict, field_validator, model_validator


# ---------------------------------------------------------------------------
# Enums — mirror the CHECK constraints defined in models.py
# ---------------------------------------------------------------------------

class AssessmentType(str, Enum):
    ISO27001 = "ISO27001"
    PCI_DSS = "PCI_DSS"
    COMBINED = "COMBINED"


class OrganizationType(str, Enum):
    small_business = "small_business"
    medium_organization = "medium_organization"
    ecommerce = "ecommerce"
    fintech = "fintech"
    service_provider = "service_provider"
    educational_demo = "educational_demo"


class Criticality(str, Enum):
    critical = "critical"
    high = "high"
    medium = "medium"
    low = "low"


class SessionStatus(str, Enum):
    draft = "draft"
    in_progress = "in_progress"
    completed = "completed"


class ApplicabilityStatus(str, Enum):
    applicable = "applicable"
    not_applicable = "not_applicable"
    needs_review = "needs_review"


class TriggerAnswerCode(str, Enum):
    partially_implemented = "partially_implemented"
    not_implemented = "not_implemented"
    needs_expert_review = "needs_expert_review"


class Priority(str, Enum):
    critical = "critical"
    high = "high"
    medium = "medium"
    low = "low"


# ---------------------------------------------------------------------------
# Profile — 10 context fields stored as JSON in assessment_sessions.profile_json
# ---------------------------------------------------------------------------

class YesNoUnknown(str, Enum):
    yes = "yes"
    no = "no"
    unknown = "unknown"


class YesNo(str, Enum):
    yes = "yes"
    no = "no"


class ProfileData(BaseModel):
    stores_pan: YesNoUnknown
    processes_chd: YesNoUnknown
    has_cde: YesNoUnknown
    uses_tpsp: YesNo
    cloud_environment: YesNo
    software_development: YesNo
    ecommerce_payment: YesNo
    physical_media: YesNo
    remote_admin_access: YesNo
    network_segmentation: YesNoUnknown


# ---------------------------------------------------------------------------
# Standard
# ---------------------------------------------------------------------------

class StandardResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    name: str
    version: Optional[str] = None
    description: Optional[str] = None


# ---------------------------------------------------------------------------
# Domain
# ---------------------------------------------------------------------------

class DomainResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    name: str
    description: Optional[str] = None
    sort_order: int


class DomainScoreDetail(BaseModel):
    """Per-domain score block inside assessment_results.domain_scores_json."""
    score: float
    applicable: int
    answered: int
    gaps: int
    critical_gaps: int


# ---------------------------------------------------------------------------
# AnswerOption
# ---------------------------------------------------------------------------

class AnswerOptionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    label: str
    score_value: Optional[float] = None   # None for not_applicable
    status: str
    sort_order: int


# ---------------------------------------------------------------------------
# StandardsMapping
# ---------------------------------------------------------------------------

class StandardsMappingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    question_id: int
    standard_code: str
    clause_or_requirement: str
    control_id: Optional[str] = None
    mapping_note: Optional[str] = None


# ---------------------------------------------------------------------------
# Question
# ---------------------------------------------------------------------------

class QuestionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    title: str
    question_text: str
    description: Optional[str] = None
    domain_id: int
    primary_standard_code: str
    criticality: str
    weight: int
    role_owner: Optional[str] = None
    applicability_tags: List[str] = []
    is_mandatory: bool
    allows_not_applicable: bool
    risk_scenario: Optional[str] = None
    expected_target_state: Optional[str] = None
    is_active: bool
    standards_mappings: List[StandardsMappingResponse] = []

    @field_validator("applicability_tags", mode="before")
    @classmethod
    def parse_tags(cls, v: Any) -> List[str]:
        if isinstance(v, str):
            return json.loads(v)
        return v or []


class ApplicableQuestionResponse(QuestionResponse):
    """Question enriched with applicability info for a specific session."""
    applicability_status: ApplicabilityStatus
    applicability_reason: Optional[str] = None


# ---------------------------------------------------------------------------
# Recommendation
# ---------------------------------------------------------------------------

class RecommendationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    question_id: int
    trigger_answer_code: str
    title: str
    recommendation_text: str
    priority: str
    target_state: Optional[str] = None
    remediation_steps: Optional[List[str]] = None

    @field_validator("remediation_steps", mode="before")
    @classmethod
    def parse_steps(cls, v: Any) -> Optional[List[str]]:
        if isinstance(v, str):
            return json.loads(v)
        return v


# ---------------------------------------------------------------------------
# Assessment Session
# ---------------------------------------------------------------------------

class SessionCreate(BaseModel):
    title: str
    assessment_type: AssessmentType
    organization_type: OrganizationType
    profile: ProfileData


class SessionUpdate(BaseModel):
    title: Optional[str] = None
    status: Optional[SessionStatus] = None
    profile: Optional[ProfileData] = None


class SessionResponse(BaseModel):
    """Full session response with profile deserialized from profile_json."""
    id: int
    title: str
    assessment_type: AssessmentType
    organization_type: OrganizationType
    profile: ProfileData
    status: SessionStatus
    started_at: datetime
    completed_at: Optional[datetime] = None

    @model_validator(mode="before")
    @classmethod
    def extract_profile(cls, data: Any) -> Any:
        # ORM object: read profile_json and map to 'profile'
        if hasattr(data, "profile_json"):
            return {
                "id": data.id,
                "title": data.title,
                "assessment_type": data.assessment_type,
                "organization_type": data.organization_type,
                "profile": json.loads(data.profile_json or "{}"),
                "status": data.status,
                "started_at": data.started_at,
                "completed_at": data.completed_at,
            }
        # Dict input: normalize profile_json → profile if needed
        if isinstance(data, dict) and "profile_json" in data and "profile" not in data:
            data = dict(data)
            data["profile"] = json.loads(data.pop("profile_json", "{}"))
        return data


class SessionListItem(BaseModel):
    """Summary row for the Assessment History page."""
    id: int
    title: str
    assessment_type: AssessmentType
    organization_type: OrganizationType
    status: SessionStatus
    started_at: datetime
    completed_at: Optional[datetime] = None
    overall_score: Optional[float] = None   # from assessment_results if available


# ---------------------------------------------------------------------------
# User Answer
# ---------------------------------------------------------------------------

class AnswerSubmitItem(BaseModel):
    """Single answer submitted by the user for one question."""
    question_id: int
    answer_option_code: str


class AnswerSubmitRequest(BaseModel):
    """Bulk answer submission (one domain at a time or all at once)."""
    answers: List[AnswerSubmitItem]


class UserAnswerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    session_id: int
    question_id: int
    applicability_status: ApplicabilityStatus
    applicability_reason: Optional[str] = None
    answer_option_id: Optional[int] = None
    calculated_score: Optional[float] = None
    answered_at: Optional[datetime] = None


# ---------------------------------------------------------------------------
# Assessment Result
# ---------------------------------------------------------------------------

class AssessmentResultResponse(BaseModel):
    """Calculated result for a completed session."""
    id: int
    session_id: int
    overall_score: float
    iso_score: Optional[float] = None
    pci_score: Optional[float] = None
    domain_scores: Dict[str, DomainScoreDetail] = {}
    total_applicable_questions: int
    total_answered_questions: int
    fulfilled_count: int
    partial_count: int
    gap_count: int
    critical_gap_count: int
    high_gap_count: int
    medium_gap_count: int
    low_gap_count: int
    not_applicable_count: int
    needs_review_count: int
    generated_at: datetime

    @model_validator(mode="before")
    @classmethod
    def extract_domain_scores(cls, data: Any) -> Any:
        if hasattr(data, "domain_scores_json"):
            return {
                "id": data.id,
                "session_id": data.session_id,
                "overall_score": data.overall_score,
                "iso_score": data.iso_score,
                "pci_score": data.pci_score,
                "domain_scores": json.loads(data.domain_scores_json or "{}"),
                "total_applicable_questions": data.total_applicable_questions,
                "total_answered_questions": data.total_answered_questions,
                "fulfilled_count": data.fulfilled_count,
                "partial_count": data.partial_count,
                "gap_count": data.gap_count,
                "critical_gap_count": data.critical_gap_count,
                "high_gap_count": data.high_gap_count,
                "medium_gap_count": data.medium_gap_count,
                "low_gap_count": data.low_gap_count,
                "not_applicable_count": data.not_applicable_count,
                "needs_review_count": data.needs_review_count,
                "generated_at": data.generated_at,
            }
        if isinstance(data, dict) and "domain_scores_json" in data and "domain_scores" not in data:
            data = dict(data)
            data["domain_scores"] = json.loads(data.pop("domain_scores_json", "{}"))
        return data


# ---------------------------------------------------------------------------
# Report
# ---------------------------------------------------------------------------

class CriticalGapItem(BaseModel):
    question_code: str
    question_title: str
    domain: str
    standard: str
    criticality: str
    answer: str
    risk_scenario: Optional[str] = None


class ReportSection(BaseModel):
    """Structured report returned by GET /api/sessions/{id}/report."""
    session_id: int
    title: str
    generated_at: datetime
    assessment_type: str
    organization_type: str
    profile: ProfileData

    # Methodological disclaimer — included in every report
    disclaimer: str = (
        "Результати цього звіту сформовано на основі декларативних відповідей користувача "
        "в межах анкетного самооцінювання. Звіт не є офіційним підтвердженням відповідності "
        "ISO/IEC 27001:2022 або PCI DSS v4.0.1 та не замінює сертифікаційний аудит, "
        "QSA-оцінювання або інструментальну технічну перевірку."
    )

    overall_score: float
    iso_score: Optional[float] = None
    pci_score: Optional[float] = None
    readiness_level: str              # 'High' | 'Moderate' | 'Partial' | 'Low'

    domain_scores: Dict[str, DomainScoreDetail]
    critical_gaps: List[CriticalGapItem]
    total_gaps: int
    needs_review_count: int
    not_applicable_count: int

    recommendations: List[RecommendationResponse]
    has_critical_gap_warning: bool    # True if any critical gap exists regardless of overall_score


# ---------------------------------------------------------------------------
# Health
# ---------------------------------------------------------------------------

class HealthResponse(BaseModel):
    status: str
    db: str
    service: str
    version: str
