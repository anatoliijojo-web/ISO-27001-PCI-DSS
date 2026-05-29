from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, selectinload

from ..database import get_db
from .. import models
from ..schemas import ApplicableQuestionResponse, QuestionResponse

router = APIRouter(tags=["Questions"])


@router.get("/questions", response_model=List[QuestionResponse])
def list_questions(db: Session = Depends(get_db)):
    """All active questions with their standards_mappings."""
    return (
        db.query(models.Question)
        .options(selectinload(models.Question.standards_mappings))
        .filter(models.Question.is_active == True)
        .order_by(models.Question.id)
        .all()
    )


@router.get("/questions/applicable", response_model=List[ApplicableQuestionResponse])
def list_applicable_questions(
    session_id: int = Query(..., description="Assessment session ID"),
    db: Session = Depends(get_db),
):
    """
    Returns non-N/A questions for the session, enriched with applicability metadata.
    Ordered by domain sort_order then question id.
    """
    if not db.query(models.AssessmentSession).filter_by(id=session_id).first():
        raise HTTPException(status_code=404, detail="Session not found")

    rows = (
        db.query(models.Question, models.UserAnswer)
        .join(
            models.UserAnswer,
            models.UserAnswer.question_id == models.Question.id,
        )
        .join(models.Domain, models.Question.domain_id == models.Domain.id)
        .filter(
            models.UserAnswer.session_id == session_id,
            models.Question.is_active == True,
            models.UserAnswer.applicability_status != "not_applicable",
        )
        .order_by(models.Domain.sort_order, models.Question.id)
        .all()
    )

    result = []
    for q, ua in rows:
        q_data = QuestionResponse.model_validate(q).model_dump()
        q_data["applicability_status"] = ua.applicability_status
        q_data["applicability_reason"] = ua.applicability_reason
        result.append(ApplicableQuestionResponse(**q_data))
    return result
