import os

from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

# audit_system.db lives at backend/ (one directory above app/)
_BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATABASE_URL = f"sqlite:///{os.path.join(_BACKEND_DIR, 'audit_system.db')}"

engine = create_engine(
    DATABASE_URL,
    # SQLite requires this flag when used with FastAPI's thread-per-request model
    connect_args={"check_same_thread": False},
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    """FastAPI dependency: yields a DB session and guarantees cleanup on exit."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
