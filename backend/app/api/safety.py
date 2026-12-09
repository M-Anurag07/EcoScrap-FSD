from typing import List, Optional
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.app.core.database import get_db
from backend.app.models.models import SafetyDocument

router = APIRouter()

@router.get("")
def get_safety_documents(
    material: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(SafetyDocument)
    if material:
        query = query.filter(SafetyDocument.material_category.ilike(f"%{material}%"))

    docs = query.all()
    return [
        {
            "id": d.id,
            "title": d.title,
            "material_category": d.material_category,
            "hazard_level": d.hazard_level,
            "content": d.content,
            "source": d.source,
            "updated_at": d.updated_at
        }
        for d in docs
    ]
