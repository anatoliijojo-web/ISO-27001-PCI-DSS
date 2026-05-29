"""
Determines question applicability for an assessment session.

Resolution order:
  1. assessment_type vs primary_standard_code (coarse ISO/PCI filter)
  2. allows_not_applicable=False  → always 'applicable'
  3. empty applicability_tags     → always 'applicable'
  4. tag evaluation against ProfileData fields
       True  → 'applicable'
       None  → 'needs_review'  (YesNoUnknown field is 'unknown')
       False → 'not_applicable'
"""

import json
from typing import Optional, Tuple

from sqlalchemy.orm import Session

from .. import models
from ..schemas import ProfileData

_ISO_CODES = frozenset({"ISO27001", "ISO27002", "ISO27005"})
_PCI_CODES = frozenset({"PCIDSS"})

# Tags that are always applicable regardless of profile content
_ALWAYS_APPLICABLE = frozenset({
    "all_organizations",
    "iso_required",
    "pci_required",
    "pci_governance",
    "service_accounts",
    "vulnerability_scans",
    "vulnerability_management",
    "audit_logging",
    "log_protection",
    "log_review",
    "incident_response",
    "incident_investigation",
    "risk_analysis",
    "evidence_collection",
    "change_management",
    "malware_protection",
    "secure_configuration",
    "authentication",
    "identity_management",
    "access_control",
    "mfa",
    "penetration_testing_governance",
    "security_testing_governance",
    "intrusion_detection",
    "cryptographic_key_management",
    "organizations_with_business_continuity_requirements",
})


def _eval_tag(tag: str, profile: ProfileData) -> Optional[bool]:
    """
    Returns True (applicable), False (not applicable), or None (needs_review).
    Unrecognised tags default to True (conservative — do not incorrectly exclude).
    """
    if tag in _ALWAYS_APPLICABLE:
        return True

    # ── YesNo profile fields (binary, no 'unknown') ──────────────────────────
    if tag in ("organizations_with_suppliers", "organizations_with_ict_supply_chain",
               "tpsp_where_applicable"):
        return profile.uses_tpsp == "yes"

    if tag == "organizations_using_cloud_services":
        return profile.cloud_environment == "yes"

    if tag == "remote_work_organizations":
        return profile.remote_admin_access == "yes"

    if tag in ("organizations_with_development", "custom_software_development"):
        return profile.software_development == "yes"

    if tag in ("payment_pages", "payment_pages_where_applicable",
               "public_facing_web_applications"):
        return profile.ecommerce_payment == "yes"

    # ── YesNoUnknown: has_cde ─────────────────────────────────────────────────
    if tag in ("physical_access_cde", "access_control_systems",
               "organizations_with_cde_wireless", "wireless_environment",
               "cde_network_boundary", "cde_network_controls"):
        if profile.has_cde == "yes":
            return True
        if profile.has_cde == "no":
            return False
        return None

    # ── YesNoUnknown: stores_pan ──────────────────────────────────────────────
    if tag in ("stored_pan", "account_data_storage"):
        if profile.stores_pan == "yes":
            return True
        if profile.stores_pan == "no":
            return False
        return None

    # ── YesNoUnknown: processes_chd ───────────────────────────────────────────
    if tag in ("chd_transmission", "public_network_transmission"):
        if profile.processes_chd == "yes":
            return True
        if profile.processes_chd == "no":
            return False
        return None

    # ── Mixed: has_cde (YesNoUnknown) OR physical_media (YesNo) ──────────────
    if tag == "chd_media_protection":
        if profile.physical_media == "yes" or profile.has_cde == "yes":
            return True
        if profile.physical_media == "no" and profile.has_cde == "no":
            return False
        return None

    # ── Mixed: stores_pan OR processes_chd (both YesNoUnknown) ───────────────
    if tag == "sad_handling":
        if profile.stores_pan == "yes" or profile.processes_chd == "yes":
            return True
        if profile.stores_pan == "no" and profile.processes_chd == "no":
            return False
        return None

    # ── Mixed: any CDE-related field ─────────────────────────────────────────
    if tag == "all_pci_entities":
        if (profile.stores_pan == "yes"
                or profile.processes_chd == "yes"
                or profile.has_cde == "yes"):
            return True
        if (profile.stores_pan == "no"
                and profile.processes_chd == "no"
                and profile.has_cde == "no"):
            return False
        return None

    # Unknown tag: include conservatively
    return True


def resolve_applicability(
    question: models.Question,
    profile: ProfileData,
    assessment_type: str,
) -> Tuple[str, Optional[str]]:
    """Returns (applicability_status, applicability_reason)."""
    std = question.primary_standard_code

    # Step 1: coarse assessment-type filter
    if assessment_type == "ISO27001" and std in _PCI_CODES:
        return "not_applicable", "Питання виходить за межі оцінювання ISO 27001"
    if assessment_type == "PCI_DSS" and std in _ISO_CODES:
        return "not_applicable", "Питання виходить за межі оцінювання PCI DSS"

    # Step 2: mandatory — never N/A
    if not question.allows_not_applicable:
        return "applicable", None

    # Step 3: no tags → always applicable
    tags: list = json.loads(question.applicability_tags or "[]")
    if not tags:
        return "applicable", None

    # Step 4: evaluate each tag
    results = [_eval_tag(t, profile) for t in tags]
    if any(r is True for r in results):
        return "applicable", None
    if any(r is None for r in results):
        return "needs_review", (
            "Наявні теги з невизначеними полями профілю; рекомендується перевірка"
        )
    return "not_applicable", (
        "Питання не застосовується до зазначеного профілю організації"
    )


def initialize_session_answers(
    session: models.AssessmentSession, db: Session
) -> int:
    """
    Creates UserAnswer rows (one per active question) for a new session.
    Idempotent: skips question_ids that already have a row.
    Returns the number of rows created.
    """
    profile = ProfileData(**json.loads(session.profile_json))
    questions = (
        db.query(models.Question)
        .filter(models.Question.is_active == True)
        .all()
    )

    existing = {
        row.question_id
        for row in db.query(models.UserAnswer.question_id)
        .filter(models.UserAnswer.session_id == session.id)
        .all()
    }

    count = 0
    for q in questions:
        if q.id in existing:
            continue
        status, reason = resolve_applicability(q, profile, session.assessment_type)
        db.add(models.UserAnswer(
            session_id=session.id,
            question_id=q.id,
            applicability_status=status,
            applicability_reason=reason,
        ))
        count += 1

    db.flush()
    return count


def re_evaluate_session_answers(
    session: models.AssessmentSession, db: Session
) -> None:
    """
    Re-evaluates applicability for all UserAnswer rows.
    Called when profile or assessment_type changes via PUT /sessions/{id}.
    Existing answer_option_id values are preserved.
    """
    profile = ProfileData(**json.loads(session.profile_json))

    rows = (
        db.query(models.UserAnswer, models.Question)
        .join(models.Question, models.UserAnswer.question_id == models.Question.id)
        .filter(models.UserAnswer.session_id == session.id)
        .all()
    )

    for ua, q in rows:
        status, reason = resolve_applicability(q, profile, session.assessment_type)
        ua.applicability_status = status
        ua.applicability_reason = reason

    db.flush()
