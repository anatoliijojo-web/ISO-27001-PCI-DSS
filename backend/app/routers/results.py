from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from .. import models
from ..schemas import AssessmentResultResponse, RecommendationResponse
from ..services import recommendation_service

router = APIRouter(tags=["Results"])


@router.get("/sessions/{session_id}/results", response_model=AssessmentResultResponse)
def get_results(session_id: int, db: Session = Depends(get_db)):
    if not db.query(models.AssessmentSession).filter_by(id=session_id).first():
        raise HTTPException(status_code=404, detail="Session not found")
    result = db.query(models.AssessmentResult).filter_by(session_id=session_id).first()
    if result is None:
        raise HTTPException(
            status_code=404,
            detail="Results not yet calculated. Call POST /api/sessions/{id}/calculate first",
        )
    return AssessmentResultResponse.model_validate(result)


@router.get(
    "/sessions/{session_id}/recommendations",
    response_model=List[RecommendationResponse],
)
def get_recommendations(session_id: int, db: Session = Depends(get_db)):
    if not db.query(models.AssessmentSession).filter_by(id=session_id).first():
        raise HTTPException(status_code=404, detail="Session not found")
    return recommendation_service.get_for_session(session_id, db)
