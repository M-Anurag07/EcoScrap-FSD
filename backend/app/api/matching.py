from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.app.core.database import get_db
from backend.app.models.models import Lot
from backend.app.schemas.schemas import MatchingRequest, RecyclerMatchItem
from backend.app.services.matching_service import MatchingService

router = APIRouter()

@router.post("/recommendations", response_model=List[RecyclerMatchItem])
def get_recommendations(
    req: MatchingRequest,
    db: Session = Depends(get_db)
):
    category_id = req.category_id
    weight_kg = req.weight_kg
    lat = req.collector_latitude or 19.0760
    lon = req.collector_longitude or 72.8777

    # If lot_id passed, pull lot properties
    if req.lot_id:
        lot = db.query(Lot).filter(Lot.id == req.lot_id).first()
        if lot:
            category_id = lot.category_id
            weight_kg = lot.weight_kg
            if lot.latitude:
                lat = lot.latitude
            if lot.longitude:
                lon = lot.longitude

    recommendations = MatchingService.get_recommendations(
        db=db,
        category_id=category_id,
        weight_kg=weight_kg,
        collector_lat=lat,
        collector_lon=lon
    )

    return [
        RecyclerMatchItem(
            recycler_id=r["recycler_id"],
            facility_name=r["facility_name"],
            authorization_status=r["authorization_status"],
            address=r["address"],
            distance_km=r["distance_km"],
            rate_per_kg=r["rate_per_kg"],
            total_quoted_value=r["total_quoted_value"],
            pickup_available=r["pickup_available"],
            recommendation_reason=r["recommendation_reason"],
            rank=r["rank"]
        )
        for r in recommendations
    ]
