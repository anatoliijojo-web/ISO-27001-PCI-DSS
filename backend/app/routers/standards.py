from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from .. import models
from ..schemas import StandardResponse

router = APIRouter(tags=["Standards"])


@router.get("/standards", response_model=List[StandardResponse])
def list_standards(db: Session = Depends(get_db)):
    return db.query(models.Standard).order_by(models.Standard.id).all()
