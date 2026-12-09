import random
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.app.core.database import get_db
from backend.app.models.models import Handover, Transaction, Lot, Payment
from backend.app.schemas.schemas import HandoverCreate, HandoverResponse
from backend.app.api.deps import get_current_user

router = APIRouter()

@router.post("", response_model=HandoverResponse)
def create_handover(
    req: HandoverCreate,
    db: Session = Depends(get_db)
):
    txn = db.query(Transaction).filter(Transaction.id == req.transaction_id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Transaction not found.")

    # Check if handover already exists
    existing = db.query(Handover).filter(Handover.transaction_id == req.transaction_id).first()
    if existing:
        return HandoverResponse.model_validate(existing)

    ref_num = f"HND-{datetime.now(timezone.utc).year}-{random.randint(10000, 99999)}"

    # Recalculate final sale value based on confirmed physical weight on scale
    new_final_price = round(req.confirmed_weight * txn.quoted_price, 2)
    txn.final_price = new_final_price
    txn.transaction_status = "handed_over"
    if txn.lot:
        txn.lot.status = "handed_over"

    handover = Handover(
        transaction_id=txn.id,
        reference_number=ref_num,
        photograph_path=req.photograph_path,
        confirmed_weight=req.confirmed_weight,
        latitude=req.latitude or 19.0760,
        longitude=req.longitude or 72.8777,
        recycler_confirmation=False
    )
    db.add(handover)
    db.commit()
    db.refresh(handover)

    return HandoverResponse(
        id=handover.id,
        transaction_id=handover.transaction_id,
        reference_number=handover.reference_number,
        photograph_path=handover.photograph_path,
        confirmed_weight=handover.confirmed_weight,
        timestamp=handover.timestamp,
        latitude=handover.latitude,
        longitude=handover.longitude,
        recycler_confirmation=handover.recycler_confirmation
    )


@router.post("/{id}/confirm", response_model=HandoverResponse)
def confirm_handover(
    id: int,
    db: Session = Depends(get_db)
):
    handover = db.query(Handover).filter(Handover.id == id).first()
    if not handover:
        raise HTTPException(status_code=404, detail="Handover record not found.")

    handover.recycler_confirmation = True

    # Complete the transaction
    txn = handover.transaction
    if txn:
        txn.transaction_status = "completed"
        txn.payment_status = "completed"
        if txn.lot:
            txn.lot.status = "completed"

        # Record completed payment
        if not txn.payment:
            payment = Payment(
                transaction_id=txn.id,
                amount=txn.final_price,
                payment_method="cash",
                payment_status="completed",
                paid_at=datetime.now(timezone.utc)
            )
            db.add(payment)

    db.commit()
    db.refresh(handover)

    return HandoverResponse(
        id=handover.id,
        transaction_id=handover.transaction_id,
        reference_number=handover.reference_number,
        photograph_path=handover.photograph_path,
        confirmed_weight=handover.confirmed_weight,
        timestamp=handover.timestamp,
        latitude=handover.latitude,
        longitude=handover.longitude,
        recycler_confirmation=handover.recycler_confirmation
    )
