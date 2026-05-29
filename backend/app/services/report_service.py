"""
Builds the full ReportSection for a completed (or auto-calculated) session.
Saves the JSON representation to AssessmentResult.report_json.
Caller must db.commit() after this function returns.
"""

import json
from datetime import datetime

from sqlalchemy.orm import Session

from .. import models
from ..schemas import (
    CriticalGapItem,
    DomainScoreDetail,
    ProfileData,
    RecommendationResponse,
    ReportSection,
)
from . import recommendation_service, scoring_service

_CRITICAL_GAP_CODES = frozenset({
    "not_implemented", "partially_implemented", "needs_expert_review"
})


def _readiness_level(score: float) -> str:
    if score >= 80:
        return "High"
    if score >= 60:
        return "Moderate"
    if score >= 40:
        return "Partial"
    return "Low"


def build(session_id: int, db: Session) -> ReportSection:
    """
    Builds and returns the ReportSection.
    If AssessmentResult does not exist yet, scoring is run automatically.
    Saves the report JSON to result.report_json (flush only — caller commits).
    """
    session = db.query(models.AssessmentSession).filter_by(id=session_id).first()
    if session is None:
        raise ValueError(f"Session {session_id} not found")

    result = db.query(models.AssessmentResult).filter_by(session_id=session_id).first()
    if result is None:
        result = scoring_service.calculate(session_id, db)

    profile = ProfileData(**json.loads(session.profile_json))
    domain_scores = {
        k: DomainScoreDetail(**v)
        for k, v in json.loads(result.domain_scores_json or "{}").items()
    }

    domain_map = {d.id: d for d in db.query(models.Domain).all()}

    # Build critical-gap list
    critical_gaps: list[CriticalGapItem] = []
    gap_rows = (
        db.query(models.UserAnswer, models.Question, models.AnswerOption)
        .join(models.Question, models.UserAnswer.question_id == models.Question.id)
        .join(models.AnswerOption, models.UserAnswer.answer_option_id == models.AnswerOption.id)
        .filter(
            models.UserAnswer.session_id == session_id,
            models.UserAnswer.applicability_status != "not_applicable",
        )
        .all()
    )
    for ua, q, ao in gap_rows:
        if q.criticality == "critical" and ao.code in _CRITICAL_GAP_CODES:
            domain = domain_map.get(q.domain_id)
            critical_gaps.append(CriticalGapItem(
                question_code=q.code,
                question_title=q.title,
                domain=domain.name if domain else "",
                standard=q.primary_standard_code,
                criticality=q.criticality,
                answer=ao.code,
                risk_scenario=q.risk_scenario,
            ))

    recs = [
        RecommendationResponse.model_validate(r)
        for r in recommendation_service.get_for_session(session_id, db)
    ]

    total_gaps = result.gap_count + result.partial_count + result.needs_review_count

    report = ReportSection(
        session_id=session_id,
        title=session.title,
        generated_at=datetime.utcnow(),
        assessment_type=session.assessment_type,
        organization_type=session.organization_type,
        profile=profile,
        overall_score=result.overall_score,
        iso_score=result.iso_score,
        pci_score=result.pci_score,
        readiness_level=_readiness_level(result.overall_score),
        domain_scores=domain_scores,
        critical_gaps=critical_gaps,
        total_gaps=total_gaps,
        needs_review_count=result.needs_review_count,
        not_applicable_count=result.not_applicable_count,
        recommendations=recs,
        has_critical_gap_warning=result.critical_gap_count > 0,
    )

    result.report_json = report.model_dump_json()
    db.flush()
    return report
