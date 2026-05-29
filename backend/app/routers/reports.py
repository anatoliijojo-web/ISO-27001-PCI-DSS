from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from .. import models
from ..schemas import ReportSection
from ..services import report_service

router = APIRouter(tags=["Reports"])


@router.get("/sessions/{session_id}/report", response_model=ReportSection)
def get_report(session_id: int, db: Session = Depends(get_db)):
    if not db.query(models.AssessmentSession).filter_by(id=session_id).first():
        raise HTTPException(status_code=404, detail="Session not found")
    try:
        report = report_service.build(session_id, db)
        db.commit()
        return report
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
