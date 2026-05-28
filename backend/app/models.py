from datetime import datetime

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from .database import Base


class Standard(Base):
    __tablename__ = "standards"

    id = Column(Integer, primary_key=True, autoincrement=True)
    code = Column(Text, unique=True, nullable=False)      # 'ISO27001','ISO27002','ISO27005','PCIDSS'
    name = Column(Text, nullable=False)
    version = Column(Text)                                # '2022', 'v4.0.1'
    description = Column(Text)


class Domain(Base):
    __tablename__ = "domains"

    id = Column(Integer, primary_key=True, autoincrement=True)
    code = Column(Text, unique=True, nullable=False)      # 'GOV','RISK','ACCESS', ...
    name = Column(Text, nullable=False)
    description = Column(Text)
    sort_order = Column(Integer, nullable=False, default=0)

    questions = relationship("Question", back_populates="domain")


class AnswerOption(Base):
    __tablename__ = "answer_options"

    id = Column(Integer, primary_key=True, autoincrement=True)
    code = Column(Text, unique=True, nullable=False)
    label = Column(Text, nullable=False)
    score_value = Column(Float, nullable=True)            # NULL only for not_applicable
    status = Column(Text, nullable=False)
    sort_order = Column(Integer, nullable=False, default=0)

    user_answers = relationship("UserAnswer", back_populates="answer_option")


class Question(Base):
    __tablename__ = "questions"
    __table_args__ = (
        CheckConstraint(
            "criticality IN ('critical','high','medium','low')",
            name="ck_question_criticality",
        ),
        # weight: 1=basic, 2=important, 3=critical — matches chapter 2 methodology
        CheckConstraint(
            "weight IN (1, 2, 3)",
            name="ck_question_weight",
        ),
    )

    id = Column(Integer, primary_key=True, autoincrement=True)
    code = Column(Text, unique=True, nullable=False)      # e.g. 'ISO-GOV-001', 'PCI-NET-002'
    title = Column(Text, nullable=False)
    question_text = Column(Text, nullable=False)
    description = Column(Text)
    domain_id = Column(Integer, ForeignKey("domains.id"), nullable=False)
    primary_standard_code = Column(Text, nullable=False)  # main standard; full mapping in standards_mapping
    criticality = Column(Text, nullable=False)
    weight = Column(Integer, nullable=False, default=1)
    role_owner = Column(Text)
    applicability_tags = Column(Text, nullable=False, default="[]")  # JSON array stored as text
    is_mandatory = Column(Boolean, nullable=False, default=False)     # True → N/A option hidden
    allows_not_applicable = Column(Boolean, nullable=False, default=True)
    risk_scenario = Column(Text)
    expected_target_state = Column(Text)
    is_active = Column(Boolean, nullable=False, default=True)         # soft delete
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    domain = relationship("Domain", back_populates="questions")
    standards_mappings = relationship(
        "StandardsMapping", back_populates="question", cascade="all, delete-orphan"
    )
    recommendations = relationship(
        "Recommendation", back_populates="question", cascade="all, delete-orphan"
    )
    user_answers = relationship("UserAnswer", back_populates="question")


class StandardsMapping(Base):
    __tablename__ = "standards_mapping"
    __table_args__ = (
        # Uniqueness on (question, standard, clause); control_id is additional metadata
        UniqueConstraint(
            "question_id", "standard_code", "clause_or_requirement",
            name="uq_standards_mapping",
        ),
    )

    id = Column(Integer, primary_key=True, autoincrement=True)
    question_id = Column(Integer, ForeignKey("questions.id"), nullable=False)
    standard_code = Column(Text, nullable=False)          # 'ISO27001','ISO27002','ISO27005','PCIDSS'
    clause_or_requirement = Column(Text, nullable=False)  # 'Clause 4.1', 'Requirement 8.4.2'
    control_id = Column(Text)                             # '5.17' (ISO 27002), '8.4.2' (PCI DSS), or NULL
    mapping_note = Column(Text)                           # interpretation note or 'needs_review'

    question = relationship("Question", back_populates="standards_mappings")


class Recommendation(Base):
    __tablename__ = "recommendations"
    __table_args__ = (
        # One recommendation per (question, trigger answer)
        UniqueConstraint(
            "question_id", "trigger_answer_code",
            name="uq_recommendation_trigger",
        ),
        CheckConstraint(
            "trigger_answer_code IN ('partially_implemented','not_implemented','needs_expert_review')",
            name="ck_recommendation_trigger",
        ),
        CheckConstraint(
            "priority IN ('critical','high','medium','low')",
            name="ck_recommendation_priority",
        ),
    )

    id = Column(Integer, primary_key=True, autoincrement=True)
    question_id = Column(Integer, ForeignKey("questions.id"), nullable=False)
    trigger_answer_code = Column(Text, nullable=False)
    title = Column(Text, nullable=False)
    recommendation_text = Column(Text, nullable=False)
    priority = Column(Text, nullable=False)
    target_state = Column(Text)
    remediation_steps = Column(Text)                      # JSON array: ["Step 1", "Step 2", ...]

    question = relationship("Question", back_populates="recommendations")


class AssessmentSession(Base):
    __tablename__ = "assessment_sessions"
    __table_args__ = (
        CheckConstraint(
            "assessment_type IN ('ISO27001','PCI_DSS','COMBINED')",
            name="ck_session_type",
        ),
        CheckConstraint(
            "organization_type IN ('small_business','medium_organization',"
            "'ecommerce','fintech','service_provider','educational_demo')",
            name="ck_session_org_type",
        ),
        CheckConstraint(
            "status IN ('draft','in_progress','completed')",
            name="ck_session_status",
        ),
    )

    id = Column(Integer, primary_key=True, autoincrement=True)
    title = Column(Text, nullable=False)
    assessment_type = Column(Text, nullable=False)        # separate column, not in profile_json
    organization_type = Column(Text, nullable=False)      # separate column, not in profile_json
    profile_json = Column(Text, nullable=False, default="{}")  # 10 context fields as JSON
    status = Column(Text, nullable=False, default="draft")
    started_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    completed_at = Column(DateTime)                       # NULL until POST /sessions/{id}/calculate

    user_answers = relationship(
        "UserAnswer", back_populates="session", cascade="all, delete-orphan"
    )
    result = relationship(
        "AssessmentResult", back_populates="session", uselist=False, cascade="all, delete-orphan"
    )


class UserAnswer(Base):
    __tablename__ = "user_answers"
    __table_args__ = (
        UniqueConstraint("session_id", "question_id", name="uq_user_answers"),
        CheckConstraint(
            "applicability_status IN ('applicable','not_applicable','needs_review')",
            name="ck_user_answer_applicability",
        ),
    )

    id = Column(Integer, primary_key=True, autoincrement=True)
    session_id = Column(Integer, ForeignKey("assessment_sessions.id"), nullable=False)
    question_id = Column(Integer, ForeignKey("questions.id"), nullable=False)

    # Determined by applicability_service based on profile_json + question tags
    applicability_status = Column(Text, nullable=False)
    applicability_reason = Column(Text)                   # NULL if 'applicable'; explanation if not

    # NULL while session is draft/in_progress (question not yet answered)
    answer_option_id = Column(Integer, ForeignKey("answer_options.id"), nullable=True)

    # NULL if not_applicable or unanswered; else answer_option.score_value × question.weight
    # Scoring includes applicability_status IN ('applicable','needs_review')
    calculated_score = Column(Float, nullable=True)

    answered_at = Column(DateTime, nullable=True)         # NULL until the user submits an answer

    session = relationship("AssessmentSession", back_populates="user_answers")
    question = relationship("Question", back_populates="user_answers")
    answer_option = relationship("AnswerOption", back_populates="user_answers")


class AssessmentResult(Base):
    __tablename__ = "assessment_results"

    id = Column(Integer, primary_key=True, autoincrement=True)
    # One result per session; recalculation overwrites via UPDATE
    session_id = Column(Integer, ForeignKey("assessment_sessions.id"), nullable=False, unique=True)

    overall_score = Column(Float, nullable=False)         # 0.0 – 100.0
    iso_score = Column(Float)                             # NULL if PCI_DSS-only assessment
    pci_score = Column(Float)                             # NULL if ISO27001-only assessment

    # JSON: {"GOV": {"score":85.5,"applicable":8,"answered":8,"gaps":1,"critical_gaps":0}, ...}
    domain_scores_json = Column(Text, nullable=False, default="{}")

    total_applicable_questions = Column(Integer, nullable=False, default=0)
    total_answered_questions = Column(Integer, nullable=False, default=0)
    fulfilled_count = Column(Integer, nullable=False, default=0)   # implemented_reviewed + implemented_documented
    partial_count = Column(Integer, nullable=False, default=0)     # partially_implemented
    gap_count = Column(Integer, nullable=False, default=0)         # not_implemented (all criticality levels)
    critical_gap_count = Column(Integer, nullable=False, default=0)  # criticality=critical + not_impl/partial/review
    high_gap_count = Column(Integer, nullable=False, default=0)
    medium_gap_count = Column(Integer, nullable=False, default=0)
    low_gap_count = Column(Integer, nullable=False, default=0)
    not_applicable_count = Column(Integer, nullable=False, default=0)  # excluded from denominator
    needs_review_count = Column(Integer, nullable=False, default=0)    # answer = needs_expert_review

    generated_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    report_json = Column(Text)                            # full report JSON; NULL until report is generated

    session = relationship("AssessmentSession", back_populates="result")
