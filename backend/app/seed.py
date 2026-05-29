"""
Idempotent seed for ISO 27001 + PCI DSS Self-Assessment System.
Source: backend/seed_data/NORMALIZED_FAST_MVP_SEED_SPEC_APPROVED.json

Run from backend/:
    python -m app.seed
"""
import json
import sys
from pathlib import Path

# Support both `python app/seed.py` and `python -m app.seed` from backend/
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.database import Base, SessionLocal, engine  # noqa: E402
from app import models  # noqa: E402

SEED_FILE = (
    Path(__file__).resolve().parent.parent
    / "seed_data"
    / "NORMALIZED_FAST_MVP_SEED_SPEC_APPROVED.json"
)

_NER_TEXT = (
    "Провести експертну перевірку відповіді за цим питанням; підтвердити фактичний "
    "стан контролю або вимоги, визначити додаткові джерела перевірки та після "
    "уточнення обрати одну з фіксованих відповідей."
)

# Sort domains: ISO27001 first, then ISO27002, then PCIDSS, alpha within each
_SCOPE_ORDER = {"ISO27001": 0, "ISO27002": 1, "PCIDSS": 2}


# ---------------------------------------------------------------------------
# Upsert helpers
# ---------------------------------------------------------------------------

def _upsert_standard(db, code: str, name: str, version: str, description: str) -> None:
    obj = db.query(models.Standard).filter_by(code=code).first()
    if obj is None:
        obj = models.Standard(code=code)
        db.add(obj)
    obj.name = name
    obj.version = version
    obj.description = description


def _upsert_domain(db, code: str, name: str, description: str, sort_order: int) -> None:
    obj = db.query(models.Domain).filter_by(code=code).first()
    if obj is None:
        obj = models.Domain(code=code)
        db.add(obj)
    obj.name = name
    obj.description = description
    obj.sort_order = sort_order


def _upsert_answer_option(db, code: str, label: str, score_value, sort_order: int) -> None:
    obj = db.query(models.AnswerOption).filter_by(code=code).first()
    if obj is None:
        obj = models.AnswerOption(code=code)
        db.add(obj)
    obj.label = label
    obj.score_value = score_value
    obj.status = "active"
    obj.sort_order = sort_order


def _upsert_question(db, q: dict, domain_id: int) -> None:
    obj = db.query(models.Question).filter_by(code=q["code"]).first()
    if obj is None:
        obj = models.Question(code=q["code"])
        db.add(obj)
    obj.title = q["title"]
    obj.question_text = q["question_text"]
    obj.domain_id = domain_id
    obj.primary_standard_code = q["primary_standard"]
    obj.criticality = q["criticality"]
    obj.weight = q["weight"]
    obj.applicability_tags = json.dumps(q["applicability_tags"], ensure_ascii=False)
    obj.allows_not_applicable = q["allows_not_applicable"]
    obj.is_mandatory = not q["allows_not_applicable"]
    obj.risk_scenario = q.get("risk_scenario")
    obj.expected_target_state = q.get("expected_target_state")
    obj.description = None
    obj.role_owner = None
    obj.is_active = True


def _upsert_standards_mapping(
    db, question_id: int, standard_code: str, clause: str, control_id, note: str
) -> None:
    obj = (
        db.query(models.StandardsMapping)
        .filter_by(
            question_id=question_id,
            standard_code=standard_code,
            clause_or_requirement=clause,
        )
        .first()
    )
    if obj is None:
        obj = models.StandardsMapping(
            question_id=question_id,
            standard_code=standard_code,
            clause_or_requirement=clause,
        )
        db.add(obj)
    obj.control_id = control_id
    obj.mapping_note = note


def _upsert_recommendation(
    db, question_id: int, trigger: str, title: str, text: str, priority: str
) -> None:
    obj = (
        db.query(models.Recommendation)
        .filter_by(question_id=question_id, trigger_answer_code=trigger)
        .first()
    )
    if obj is None:
        obj = models.Recommendation(
            question_id=question_id,
            trigger_answer_code=trigger,
        )
        db.add(obj)
    obj.title = title
    obj.recommendation_text = text
    obj.priority = priority
    obj.target_state = None
    obj.remediation_steps = None


# ---------------------------------------------------------------------------
# Main seed function
# ---------------------------------------------------------------------------

def seed() -> None:
    if not SEED_FILE.exists():
        sys.exit(f"Seed file not found: {SEED_FILE}")

    Base.metadata.create_all(bind=engine)

    with open(SEED_FILE, encoding="utf-8") as f:
        data = json.load(f)

    db = SessionLocal()
    try:
        # ── Standards ──────────────────────────────────────────────────────────
        _VERSION = {"ISO27001": "2022", "ISO27002": "2022", "PCIDSS": "v4.0.1"}
        for s in data["standards"]:
            _upsert_standard(
                db,
                code=s["standard_key"],
                name=s["standard_name"],
                version=_VERSION.get(s["standard_key"], ""),
                description=s.get("scope"),
            )
        db.flush()

        # ── Domains ────────────────────────────────────────────────────────────
        sorted_domains = sorted(
            data["domains"],
            key=lambda d: (
                _SCOPE_ORDER.get(d["primary_standard_scope"].split(",")[0].strip(), 9),
                d["domain_key"],
            ),
        )
        for i, dom in enumerate(sorted_domains, start=1):
            _upsert_domain(
                db,
                code=dom["domain_key"],
                name=dom["domain_name"],
                description=dom.get("description"),
                sort_order=i,
            )
        db.flush()

        domain_map: dict[str, int] = {
            obj.code: obj.id for obj in db.query(models.Domain).all()
        }

        # ── Answer Options ─────────────────────────────────────────────────────
        for i, ao in enumerate(data["answer_options"], start=1):
            _upsert_answer_option(
                db,
                code=ao["code"],
                label=ao["label_ua"],
                score_value=ao["score_value"],
                sort_order=i,
            )
        db.flush()

        # ── Questions ──────────────────────────────────────────────────────────
        for q in data["questions"]:
            domain_id = domain_map[q["domain_key"]]
            _upsert_question(db, q, domain_id)
        db.flush()

        question_map: dict[str, int] = {
            obj.code: obj.id for obj in db.query(models.Question).all()
        }

        # ── Standards Mapping ──────────────────────────────────────────────────
        for m in data["standards_mapping"]:
            _upsert_standards_mapping(
                db,
                question_id=question_map[m["question_code"]],
                standard_code=m["standard_key"],
                clause=m["clause_or_requirement"],
                control_id=m.get("control_or_requirement_id"),
                note=m.get("mapping_note"),
            )
        db.flush()

        # ── Recommendations ────────────────────────────────────────────────────
        q_meta = {q["code"]: q for q in data["questions"]}

        for q in data["questions"]:
            qcode = q["code"]
            qid = question_map[qcode]
            priority = q["criticality"]

            _upsert_recommendation(
                db, qid, "partially_implemented",
                title="Рекомендації щодо покращення",
                text=q["recommendation_if_partial"],
                priority=priority,
            )
            _upsert_recommendation(
                db, qid, "not_implemented",
                title="Рекомендації щодо впровадження",
                text=q["recommendation_if_not_implemented"],
                priority=priority,
            )
            _upsert_recommendation(
                db, qid, "needs_expert_review",
                title="Рекомендації щодо перевірки",
                text=_NER_TEXT,
                priority=priority,
            )
        db.flush()

        db.commit()
        print("Seed completed successfully.\n")

        # ── Count verification ─────────────────────────────────────────────────
        needs_review_count = sum(
            1 for q in data["questions"] if q.get("needs_review", False)
        )
        print(f"standards       = {db.query(models.Standard).count()}")
        print(f"domains         = {db.query(models.Domain).count()}")
        print(f"answer_options  = {db.query(models.AnswerOption).count()}")
        print(f"questions       = {db.query(models.Question).count()}")
        print(f"std_mappings    = {db.query(models.StandardsMapping).count()}")
        print(f"recommendations = {db.query(models.Recommendation).count()}")
        print(f"needs_review    = {needs_review_count}")

    except Exception as exc:
        db.rollback()
        print(f"Seed FAILED: {exc}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
