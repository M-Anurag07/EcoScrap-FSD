from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.app.core.database import get_db
from backend.app.models.models import Recycler, RecyclerRate, MaterialCategory, User
from backend.app.schemas.schemas import RecyclerResponse, RecyclerRateUpdate, RecyclerRateItem
from backend.app.api.deps import get_current_user

router = APIRouter()

@router.get("", response_model=List[RecyclerResponse])
def get_recyclers(
    status: Optional[str] = None,
    pickup_only: bool = False,
    db: Session = Depends(get_db)
):
    query = db.query(Recycler)
    if status:
        query = query.filter(Recycler.authorization_status == status)
    if pickup_only:
        query = query.filter(Recycler.pickup_available == True)

    recyclers = query.all()
    results = []
    for r in recyclers:
        rates = []
        for rate in r.rates:
            rates.append(RecyclerRateItem(
                category_id=rate.category_id,
                category_name=rate.category.name if rate.category else "Category",
                rate_per_kg=rate.rate_per_kg
            ))
        results.append(RecyclerResponse(
            id=r.id,
            user_id=r.user_id,
            facility_name=r.facility_name,
            address=r.address,
            latitude=r.latitude,
            longitude=r.longitude,
            authorization_number=r.authorization_number,
            authorization_status=r.authorization_status,
            phone=r.phone,
            pickup_available=r.pickup_available,
            service_radius_km=r.service_radius_km,
            created_at=r.created_at,
            rates=rates
        ))
    return results


@router.get("/{id}", response_model=RecyclerResponse)
def get_recycler(id: int, db: Session = Depends(get_db)):
    r = db.query(Recycler).filter(Recycler.id == id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Recycler facility not found.")

    rates = []
    for rate in r.rates:
        rates.append(RecyclerRateItem(
            category_id=rate.category_id,
            category_name=rate.category.name if rate.category else "Category",
            rate_per_kg=rate.rate_per_kg
        ))

    return RecyclerResponse(
        id=r.id,
        user_id=r.user_id,
        facility_name=r.facility_name,
        address=r.address,
        latitude=r.latitude,
        longitude=r.longitude,
        authorization_number=r.authorization_number,
        authorization_status=r.authorization_status,
        phone=r.phone,
        pickup_available=r.pickup_available,
        service_radius_km=r.service_radius_km,
        created_at=r.created_at,
        rates=rates
    )


@router.put("/{id}")
def update_recycler(
    id: int,
    data: dict,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    r = db.query(Recycler).filter(Recycler.id == id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Recycler facility not found.")

    # Check permission
    if current_user.role != "admin" and r.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to edit this facility.")

    if "facility_name" in data:
        r.facility_name = data["facility_name"]
    if "address" in data:
        r.address = data["address"]
    if "phone" in data:
        r.phone = data["phone"]
    if "pickup_available" in data:
        r.pickup_available = bool(data["pickup_available"])
    if "service_radius_km" in data:
        r.service_radius_km = float(data["service_radius_km"])

    db.commit()
    return {"message": "Recycler profile updated successfully."}


@router.post("/rates")
def update_rates(
    rate_update: RecyclerRateUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    recycler = current_user.recycler_profile
    if not recycler:
        raise HTTPException(status_code=400, detail="User is not a recycler.")

    for item in rate_update.rates:
        existing = (
            db.query(RecyclerRate)
            .filter(
                RecyclerRate.recycler_id == recycler.id,
                RecyclerRate.category_id == item.category_id
            )
            .first()
        )
        if existing:
            existing.rate_per_kg = item.rate_per_kg
        else:
            new_rate = RecyclerRate(
                recycler_id=recycler.id,
                category_id=item.category_id,
                rate_per_kg=item.rate_per_kg
            )
            db.add(new_rate)
            
    db.commit()
    return {"message": "Recycler rates updated successfully."}
