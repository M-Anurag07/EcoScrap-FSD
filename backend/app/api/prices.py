from typing import List, Optional
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from backend.app.core.database import get_db
from backend.app.models.models import MaterialCategory, PriceHistory

router = APIRouter()

@router.get("")
def get_current_prices(db: Session = Depends(get_db)):
    categories = db.query(MaterialCategory).all()
    results = []

    for cat in categories:
        # Check latest historical entry
        latest = (
            db.query(PriceHistory)
            .filter(PriceHistory.category_id == cat.id)
            .order_by(PriceHistory.date.desc())
            .first()
        )
        base_rate = latest.buying_price if latest else cat.base_reference_price
        results.append({
            "category_id": cat.id,
            "category_name": cat.name,
            "subcategory": cat.subcategory,
            "current_reference_price": base_rate,
            "indicative_min": round(base_rate * 0.92, 2),
            "indicative_max": round(base_rate * 1.08, 2),
            "unit": "kg",
            "hazard_level": cat.hazard_level,
            "location": "Mumbai MMR, India",
            "last_updated": latest.date if latest else datetime.now(timezone.utc),
            "data_source": "EcoScrap AI Certified Benchmark Index (Sample Data)"
        })

    return results


@router.get("/history")
def get_price_history(
    category_id: Optional[int] = None,
    db: Session = Depends(get_db)
):
    query = db.query(PriceHistory)
    if category_id:
        query = query.filter(PriceHistory.category_id == category_id)

    records = query.order_by(PriceHistory.date.asc()).all()

    # If no records exist yet, generate dynamic demonstration trends
    if not records:
        cats = db.query(MaterialCategory).all()
        trend_data = []
        now = datetime.now(timezone.utc)
        for i in range(6, -1, -1):
            date_label = (now - timedelta(days=i * 15)).strftime("%d %b")
            for c in cats:
                fluctuation = 1.0 + ((i % 3 - 1) * 0.04)
                price = round(c.base_reference_price * fluctuation, 2)
                trend_data.append({
                    "category_id": c.id,
                    "category_name": c.name,
                    "date": date_label,
                    "price_per_kg": price,
                    "unit": "kg"
                })
        return trend_data

    return [
        {
            "category_id": r.category_id,
            "category_name": r.category.name if r.category else "Category",
            "date": r.date.strftime("%d %b %Y"),
            "price_per_kg": r.buying_price,
            "source_type": r.source_type,
            "location": r.location
        }
        for r in records
    ]
