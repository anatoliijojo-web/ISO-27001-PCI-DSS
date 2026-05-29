"""
Returns triggered recommendations for a session.
A recommendation fires when:
  - the user's answer_option.code == recommendation.trigger_answer_code
  - the question is applicable (not 'not_applicable')
"""

from sqlalchemy.orm import Session

from .. import models

_PRIORITY_ORDER = {"critical": 0, "high": 1, "medium": 2, "low": 3}


def get_for_session(
    session_id: int, db: Session
) -> list[models.Recommendation]:
    """
    Returns recommendations sorted by priority (critical first).
    Only includes answered, applicable questions whose answer code
    matches a recommendation trigger.
    """
    rows = (
        db.query(models.Recommendation)
        .join(models.Question, models.Recommendation.question_id == models.Question.id)
        .join(models.UserAnswer, models.UserAnswer.question_id == models.Question.id)
        .join(models.AnswerOption, models.UserAnswer.answer_option_id == models.AnswerOption.id)
        .filter(
            models.UserAnswer.session_id == session_id,
            models.UserAnswer.applicability_status != "not_applicable",
            models.AnswerOption.code == models.Recommendation.trigger_answer_code,
        )
        .all()
    )
    return sorted(rows, key=lambda r: _PRIORITY_ORDER.get(r.priority, 99))
