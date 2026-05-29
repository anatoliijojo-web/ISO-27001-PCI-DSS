"""
Scoring logic for assessment sessions.

Rules:
  - not_applicable (applicability_status)  → excluded from denominator entirely
  - not_applicable (answer code)           → same exclusion (user-selected N/A)
  - needs_expert_review                    → score forced to 0.0; counted in needs_review_count
  - unanswered applicable questions        → 0 in numerator, full weight in denominator
  - overall_score = Σ(eff_score × weight) / Σ(applicable_weight) × 100
  - iso_score / pci_score filter by primary_standard_code
  - critical_gap: criticality=critical AND answer in {not_implemented, partially_implemented, needs_expert_review}
  - high_gap:     criticality=high     AND answer in {not_implemented, needs_expert_review}
"""

import json
from datetime import datetime
from typing import Optional

from sqlalchemy.orm import Session

from .. import models

_NA_STATUS = "not_applicable"
_NA_CODE = "not_applicable"
_NER_CODE = "needs_expert_review"

_ISO_CODES = frozenset({"ISO27001", "ISO27002", "ISO27005"})
_PCI_CODES = frozenset({"PCIDSS"})

_CRITICAL_GAP_CODES = frozenset({"not_implemented", "partially_implemented", "needs_expert_review"})
_HIGH_GAP_CODES = frozenset({"not_implemented", "needs_expert_review"})


def _eff(answer_code: str, score_value: Optional[float]) -> float:
    """Effective score: needs_expert_review is always 0.0."""
    if answer_code == _NER_CODE:
        return 0.0
    return score_value if score_value is not None else 0.0


def _weighted_score(rows, std_filter=None):
    """
    rows: list of (UserAnswer, Question, AnswerOption | None)
    Returns (score 0–100 or None, denominator_weight_sum).
    """
    num = 0.0
    denom = 0.0
    for ua, q, ao in rows:
        if ua.applicability_status == _NA_STATUS:
            continue
        if std_filter and q.primary_standard_code not in std_filter:
            continue
        denom += q.weight
        if ao is not None and ao.code != _NA_CODE:
            num += _eff(ao.code, ao.score_value) * q.weight
    if denom == 0:
        return None, 0.0
    return (num / denom) * 100, denom


def calculate(session_id: int, db: Session) -> models.AssessmentResult:
    """
    Computes all scores and counters for the session.
    Creates or updates AssessmentResult (upsert).
    Sets session.status = 'completed'.
    Calls db.flush() — caller must db.commit().
    """
    session = db.query(models.AssessmentSession).filter_by(id=session_id).first()
    if session is None:
        raise ValueError(f"Session {session_id} not found")

    rows = (
        db.query(models.UserAnswer, models.Question, models.AnswerOption)
        .join(models.Question, models.UserAnswer.question_id == models.Question.id)
        .outerjoin(
            models.AnswerOption,
            models.UserAnswer.answer_option_id == models.AnswerOption.id,
        )
        .filter(models.UserAnswer.session_id == session_id)
        .all()
    )

    overall_score, _ = _weighted_score(rows)
    iso_score, iso_denom = _weighted_score(rows, std_filter=_ISO_CODES)
    pci_score, pci_denom = _weighted_score(rows, std_filter=_PCI_CODES)

    # Per-domain scores
    domain_objs = {d.id: d for d in db.query(models.Domain).all()}
    domain_data: dict = {}

    for ua, q, ao in rows:
        if ua.applicability_status == _NA_STATUS:
            continue
        dcode = (domain_objs[q.domain_id].code
                 if q.domain_id in domain_objs else str(q.domain_id))
        if dcode not in domain_data:
            domain_data[dcode] = {
                "ws": 0.0, "wt": 0.0,
                "applicable": 0, "answered": 0,
                "gaps": 0, "critical_gaps": 0,
            }
        d = domain_data[dcode]
        d["applicable"] += 1
        d["wt"] += q.weight
        if ao is not None and ao.code != _NA_CODE:
            d["answered"] += 1
            d["ws"] += _eff(ao.code, ao.score_value) * q.weight
            if ao.code == "not_implemented":
                d["gaps"] += 1
            if ao.code in _CRITICAL_GAP_CODES and q.criticality == "critical":
                d["critical_gaps"] += 1

    domain_scores = {
        code: {
            "score": round((d["ws"] / d["wt"] * 100) if d["wt"] > 0 else 0.0, 2),
            "applicable": d["applicable"],
            "answered": d["answered"],
            "gaps": d["gaps"],
            "critical_gaps": d["critical_gaps"],
        }
        for code, d in domain_data.items()
    }

    # Counters
    na_rows = [ua for ua, _, _ in rows if ua.applicability_status == _NA_STATUS]
    app_rows = [
        (ua, q, ao) for ua, q, ao in rows
        if ua.applicability_status != _NA_STATUS
    ]

    total_applicable = len(app_rows)
    not_applicable_count = len(na_rows)
    total_answered = sum(
        1 for _, _, ao in app_rows
        if ao is not None and ao.code != _NA_CODE
    )
    fulfilled = sum(1 for _, _, ao in app_rows if ao and ao.code == "implemented")
    partial = sum(1 for _, _, ao in app_rows if ao and ao.code == "partially_implemented")
    gap = sum(1 for _, _, ao in app_rows if ao and ao.code == "not_implemented")
    needs_review = sum(1 for _, _, ao in app_rows if ao and ao.code == _NER_CODE)

    critical_gaps = sum(
        1 for _, q, ao in app_rows
        if ao and ao.code in _CRITICAL_GAP_CODES and q.criticality == "critical"
    )
    high_gaps = sum(
        1 for _, q, ao in app_rows
        if ao and ao.code in _HIGH_GAP_CODES and q.criticality == "high"
    )
    medium_gaps = sum(
        1 for _, q, ao in app_rows
        if ao and ao.code == "not_implemented" and q.criticality == "medium"
    )
    low_gaps = sum(
        1 for _, q, ao in app_rows
        if ao and ao.code == "not_implemented" and q.criticality == "low"
    )

    # Update calculated_score on each UserAnswer row
    for ua, q, ao in rows:
        if ua.applicability_status == _NA_STATUS or ao is None or ao.code == _NA_CODE:
            ua.calculated_score = None
        else:
            ua.calculated_score = _eff(ao.code, ao.score_value) * q.weight

    # Upsert AssessmentResult
    result = db.query(models.AssessmentResult).filter_by(session_id=session_id).first()
    if result is None:
        result = models.AssessmentResult(session_id=session_id)
        db.add(result)

    result.overall_score = round(overall_score if overall_score is not None else 0.0, 2)
    result.iso_score = round(iso_score, 2) if iso_denom > 0 else None
    result.pci_score = round(pci_score, 2) if pci_denom > 0 else None
    result.domain_scores_json = json.dumps(domain_scores, ensure_ascii=False)
    result.total_applicable_questions = total_applicable
    result.total_answered_questions = total_answered
    result.fulfilled_count = fulfilled
    result.partial_count = partial
    result.gap_count = gap
    result.critical_gap_count = critical_gaps
    result.high_gap_count = high_gaps
    result.medium_gap_count = medium_gaps
    result.low_gap_count = low_gaps
    result.not_applicable_count = not_applicable_count
    result.needs_review_count = needs_review
    result.generated_at = datetime.utcnow()

    # Only mark completed when every applicable question has been answered
    if total_answered >= total_applicable > 0:
        session.status = "completed"
        session.completed_at = datetime.utcnow()
    else:
        session.status = "in_progress"
        session.completed_at = None

    db.flush()
    return result
