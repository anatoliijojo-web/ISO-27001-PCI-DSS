import subprocess
import sys
from datetime import datetime
from pathlib import Path
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from .. import models
from ..schemas import (
    AnswerSubmitRequest,
    AssessmentResultResponse,
    SessionCreate,
    SessionListItem,
    SessionResponse,
    SessionUpdate,
    UserAnswerResponse,
)
from ..services import applicability_service, scoring_service

router = APIRouter(tags=["Sessions"])

# backend/ directory — used by POST /api/seed subprocess call
_BACKEND_DIR = Path(__file__).resolve().parent.parent.parent


# ── Session CRUD ──────────────────────────────────────────────────────────────

@router.post("/sessions", response_model=SessionResponse, status_code=201)
def create_session(body: SessionCreate, db: Session = Depends(get_db)):
    session = models.AssessmentSession(
        title=body.title,
        assessment_type=body.assessment_type.value,
        organization_type=body.organization_type.value,
        profile_json=body.profile.model_dump_json(),
        status="draft",
    )
    db.add(session)
    db.flush()
    applicability_service.initialize_session_answers(session, db)
    db.commit()
    db.refresh(session)
    return SessionResponse.model_validate(session)


@router.get("/sessions", response_model=List[SessionListItem])
def list_sessions(db: Session = Depends(get_db)):
    rows = (
        db.query(models.AssessmentSession, models.AssessmentResult.overall_score)
        .outerjoin(
            models.AssessmentResult,
            models.AssessmentSession.id == models.AssessmentResult.session_id,
        )
        .order_by(models.AssessmentSession.started_at.desc())
        .all()
    )
    return [
        SessionListItem(
            id=s.id,
            title=s.title,
            assessment_type=s.assessment_type,
            organization_type=s.organization_type,
            status=s.status,
            started_at=s.started_at,
            completed_at=s.completed_at,
            overall_score=score,
        )
        for s, score in rows
    ]


@router.get("/sessions/{session_id}", response_model=SessionResponse)
def get_session(session_id: int, db: Session = Depends(get_db)):
    session = db.query(models.AssessmentSession).filter_by(id=session_id).first()
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found")
    return SessionResponse.model_validate(session)


@router.put("/sessions/{session_id}", response_model=SessionResponse)
def update_session(
    session_id: int, body: SessionUpdate, db: Session = Depends(get_db)
):
    session = db.query(models.AssessmentSession).filter_by(id=session_id).first()
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found")
    if body.status is not None and body.status.value == "completed":
        raise HTTPException(
            status_code=400,
            detail="Use POST /api/sessions/{id}/calculate to mark a session as completed",
        )

    profile_changed = False
    if body.title is not None:
        session.title = body.title
    if body.status is not None:
        session.status = body.status.value
    if body.profile is not None:
        session.profile_json = body.profile.model_dump_json()
        profile_changed = True

    if profile_changed:
        applicability_service.re_evaluate_session_answers(session, db)

    db.commit()
    db.refresh(session)
    return SessionResponse.model_validate(session)


@router.delete("/sessions/{session_id}", status_code=204)
def delete_session(session_id: int, db: Session = Depends(get_db)):
    session = db.query(models.AssessmentSession).filter_by(id=session_id).first()
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found")
    db.delete(session)
    db.commit()


# ── Answers ───────────────────────────────────────────────────────────────────

@router.post(
    "/sessions/{session_id}/answers", response_model=List[UserAnswerResponse]
)
def submit_answers(
    session_id: int,
    body: AnswerSubmitRequest,
    db: Session = Depends(get_db),
):
    session = db.query(models.AssessmentSession).filter_by(id=session_id).first()
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found")

    ao_by_code = {ao.code: ao for ao in db.query(models.AnswerOption).all()}
    ua_by_qid = {
        ua.question_id: ua
        for ua in db.query(models.UserAnswer)
        .filter(models.UserAnswer.session_id == session_id)
        .all()
    }

    updated_ids: set[int] = set()
    for item in body.answers:
        ao = ao_by_code.get(item.answer_option_code)
        if ao is None:
            raise HTTPException(
                status_code=400,
                detail=f"Unknown answer_option_code: '{item.answer_option_code}'",
            )
        ua = ua_by_qid.get(item.question_id)
        if ua is None:
            raise HTTPException(
                status_code=400,
                detail=f"Question {item.question_id} not found in this session",
            )
        if ao.code == "not_applicable":
            q = db.query(models.Question).filter_by(id=item.question_id).first()
            if q and not q.allows_not_applicable:
                raise HTTPException(
                    status_code=400,
                    detail=f"Question {item.question_id} does not allow 'not_applicable'",
                )
        ua.answer_option_id = ao.id
        ua.answered_at = datetime.utcnow()
        updated_ids.add(item.question_id)

    if session.status == "draft" and updated_ids:
        session.status = "in_progress"

    db.commit()

    return (
        db.query(models.UserAnswer)
        .filter(
            models.UserAnswer.session_id == session_id,
            models.UserAnswer.question_id.in_(updated_ids),
        )
        .all()
    )


@router.get(
    "/sessions/{session_id}/answers", response_model=List[UserAnswerResponse]
)
def list_answers(session_id: int, db: Session = Depends(get_db)):
    if not db.query(models.AssessmentSession).filter_by(id=session_id).first():
        raise HTTPException(status_code=404, detail="Session not found")
    return (
        db.query(models.UserAnswer)
        .filter(models.UserAnswer.session_id == session_id)
        .order_by(models.UserAnswer.question_id)
        .all()
    )


# ── Calculate ─────────────────────────────────────────────────────────────────

@router.post(
    "/sessions/{session_id}/calculate", response_model=AssessmentResultResponse
)
def calculate(session_id: int, db: Session = Depends(get_db)):
    if not db.query(models.AssessmentSession).filter_by(id=session_id).first():
        raise HTTPException(status_code=404, detail="Session not found")
    try:
        result = scoring_service.calculate(session_id, db)
        db.commit()
        return AssessmentResultResponse.model_validate(result)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


# ── Utility ───────────────────────────────────────────────────────────────────

@router.post("/demo/reset")
def demo_reset(db: Session = Depends(get_db)):
    """Deletes all sessions, answers and results. Seed data is preserved."""
    count = db.query(models.AssessmentSession).count()
    # Delete in dependency order to satisfy any implicit FK constraints
    db.query(models.AssessmentResult).delete(synchronize_session=False)
    db.query(models.UserAnswer).delete(synchronize_session=False)
    db.query(models.AssessmentSession).delete(synchronize_session=False)
    db.commit()
    return {"deleted_sessions": count}


@router.post("/seed")
def run_seed():
    """Re-runs the idempotent seed script (safe to call multiple times)."""
    proc = subprocess.run(
        [sys.executable, "-m", "app.seed"],
        cwd=str(_BACKEND_DIR),
        capture_output=True,
        text=True,
        timeout=60,
    )
    if proc.returncode != 0:
        raise HTTPException(
            status_code=500,
            detail=f"Seed failed: {proc.stderr or proc.stdout}",
        )
    return {"status": "ok", "output": proc.stdout.strip()}
