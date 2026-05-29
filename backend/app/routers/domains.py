from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from .. import models
from ..schemas import DomainResponse

router = APIRouter(tags=["Domains"])


@router.get("/domains", response_model=List[DomainResponse])
def list_domains(db: Session = Depends(get_db)):
    return db.query(models.Domain).order_by(models.Domain.sort_order).all()
