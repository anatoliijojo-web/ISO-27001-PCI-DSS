from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from .database import Base, engine, get_db
from . import models  # noqa: F401 — registers all ORM models with Base.metadata


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Create all DB tables on startup if they do not exist yet."""
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="ISO 27001 & PCI DSS Self-Assessment System",
    description=(
        "Automated questionnaire-based compliance self-assessment tool "
        "for ISO/IEC 27001:2022 and PCI DSS v4.0.1"
    ),
    version="1.0.0",
    lifespan=lifespan,
)

# Allow requests from the Vite dev server (port 5173) and any local alternative
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Routers — uncomment each as it is implemented in subsequent steps
# ---------------------------------------------------------------------------
# from .routers import standards, domains, questions, sessions, results, reports
# app.include_router(standards.router, prefix="/api")
# app.include_router(domains.router,   prefix="/api")
# app.include_router(questions.router, prefix="/api")
# app.include_router(sessions.router,  prefix="/api")
# app.include_router(results.router,   prefix="/api")
# app.include_router(reports.router,   prefix="/api")


# ---------------------------------------------------------------------------
# Health endpoint
# ---------------------------------------------------------------------------

@app.get("/api/health", tags=["System"])
def health_check(db: Session = Depends(get_db)):
    """Returns API status and DB connectivity.  Used to verify the backend is running."""
    try:
        db.execute(text("SELECT 1"))
        db_status = "connected"
    except Exception:
        db_status = "error"

    return {
        "status": "ok",
        "db": db_status,
        "service": "ISO 27001 & PCI DSS Assessment API",
        "version": "1.0.0",
    }
