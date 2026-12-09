import random
from typing import List, Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from backend.app.core.database import get_db
from backend.app.models.models import User, Collector, Lot, MaterialCategory
from backend.app.schemas.schemas import LotCreate, LotUpdate, LotResponse
from backend.app.services.pricing_service import PricingService
from backend.app.api.deps import get_current_user, get_optional_user

router = APIRouter()

@router.post("", response_model=LotResponse)
def create_lot(
    lot_in: LotCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    collector = current_user.collector_profile
    if not collector and current_user.role != "admin":
        # Create collector profile if missing
        collector = Collector(
            user_id=current_user.id,
            preferred_language="en",
            general_location="Mumbai, MH"
        )
        db.add(collector)
        db.commit()
        db.refresh(collector)

    collector_id = collector.id if collector else 1

    # Verify category
    category = db.query(MaterialCategory).filter(MaterialCategory.id == lot_in.category_id).first()
    if not category:
        raise HTTPException(status_code=400, detail="Invalid material category ID.")

    # Calculate valuation using PricingService
    pricing_data = PricingService.calculate_lot_value(db, lot_in.category_id, lot_in.weight_kg)
    estimated_value = pricing_data["estimated_value"]

    # Generate unique Lot Reference
    random_suffix = random.randint(1000, 9999)
    lot_ref = f"LOT-{datetime.now(timezone.utc).year}-{random_suffix}"

    new_lot = Lot(
        lot_ref=lot_ref,
        collector_id=collector_id,
        category_id=lot_in.category_id,
        weight_kg=lot_in.weight_kg,
        condition=lot_in.condition or "fair",
        description=lot_in.description,
        latitude=lot_in.latitude or 19.0760,
        longitude=lot_in.longitude or 72.8777,
        estimated_value=estimated_value,
        status="available",
        image_path=lot_in.image_path,
        ai_classification=lot_in.ai_classification
    )
    db.add(new_lot)
    db.commit()
    db.refresh(new_lot)

    return LotResponse(
        id=new_lot.id,
        lot_ref=new_lot.lot_ref,
        collector_id=new_lot.collector_id,
        category_id=new_lot.category_id,
        category_name=category.name,
        hazard_level=category.hazard_level,
        description=new_lot.description,
        image_path=new_lot.image_path,
        weight_kg=new_lot.weight_kg,
        condition=new_lot.condition,
        latitude=new_lot.latitude,
        longitude=new_lot.longitude,
        estimated_value=new_lot.estimated_value,
        status=new_lot.status,
        ai_classification=new_lot.ai_classification,
        created_at=new_lot.created_at,
        collector_name=current_user.name,
        collector_location=collector.general_location if collector else "Mumbai"
    )


@router.get("", response_model=List[LotResponse])
def get_lots(
    status: Optional[str] = None,
    category_id: Optional[int] = None,
    collector_only: bool = False,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    query = db.query(Lot)

    if collector_only and current_user and current_user.collector_profile:
        query = query.filter(Lot.collector_id == current_user.collector_profile.id)

    if status:
        query = query.filter(Lot.status == status)

    if category_id:
        query = query.filter(Lot.category_id == category_id)

    lots = query.order_by(Lot.created_at.desc()).all()

    result = []
    for l in lots:
        cname = l.collector.user.name if l.collector and l.collector.user else "Collector"
        cloc = l.collector.general_location if l.collector else "Mumbai, MH"
        result.append(
            LotResponse(
                id=l.id,
                lot_ref=l.lot_ref,
                collector_id=l.collector_id,
                category_id=l.category_id,
                category_name=l.category.name if l.category else "E-Waste",
                hazard_level=l.category.hazard_level if l.category else "low",
                description=l.description,
                image_path=l.image_path,
                weight_kg=l.weight_kg,
                condition=l.condition,
                latitude=l.latitude,
                longitude=l.longitude,
                estimated_value=l.estimated_value,
                status=l.status,
                ai_classification=l.ai_classification,
                created_at=l.created_at,
                collector_name=cname,
                collector_location=cloc
            )
        )
    return result


@router.get("/{id}", response_model=LotResponse)
def get_lot(id: int, db: Session = Depends(get_db)):
    lot = db.query(Lot).filter(Lot.id == id).first()
    if not lot:
        raise HTTPException(status_code=404, detail="Scrap lot not found.")
    
    cname = lot.collector.user.name if lot.collector and lot.collector.user else "Collector"
    cloc = lot.collector.general_location if lot.collector else "Mumbai, MH"

    return LotResponse(
        id=lot.id,
        lot_ref=lot.lot_ref,
        collector_id=lot.collector_id,
        category_id=lot.category_id,
        category_name=lot.category.name if lot.category else "E-Waste",
        hazard_level=lot.category.hazard_level if lot.category else "low",
        description=lot.description,
        image_path=lot.image_path,
        weight_kg=lot.weight_kg,
        condition=lot.condition,
        latitude=lot.latitude,
        longitude=lot.longitude,
        estimated_value=lot.estimated_value,
        status=lot.status,
        ai_classification=lot.ai_classification,
        created_at=lot.created_at,
        collector_name=cname,
        collector_location=cloc
    )


@router.put("/{id}", response_model=LotResponse)
def update_lot(
    id: int,
    lot_update: LotUpdate,
    db: Session = Depends(get_db)
):
    lot = db.query(Lot).filter(Lot.id == id).first()
    if not lot:
        raise HTTPException(status_code=404, detail="Scrap lot not found.")

    if lot_update.category_id is not None:
        lot.category_id = lot_update.category_id
    if lot_update.weight_kg is not None:
        lot.weight_kg = lot_update.weight_kg
        pricing = PricingService.calculate_lot_value(db, lot.category_id, lot.weight_kg)
        lot.estimated_value = pricing["estimated_value"]
    if lot_update.condition is not None:
        lot.condition = lot_update.condition
    if lot_update.description is not None:
        lot.description = lot_update.description
    if lot_update.status is not None:
        lot.status = lot_update.status

    db.commit()
    db.refresh(lot)

    return get_lot(id, db)


@router.delete("/{id}")
def delete_lot(id: int, db: Session = Depends(get_db)):
    lot = db.query(Lot).filter(Lot.id == id).first()
    if not lot:
        raise HTTPException(status_code=404, detail="Scrap lot not found.")
    db.delete(lot)
    db.commit()
    return {"message": f"Lot {lot.lot_ref} deleted successfully."}
