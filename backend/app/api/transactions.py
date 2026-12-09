from typing import List, Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from backend.app.core.database import get_db
from backend.app.models.models import (
    Transaction, Lot, Recycler, User, Handover, Payment
)
from backend.app.schemas.schemas import (
    QuotationCreate, TransactionResponse, TransactionStatusUpdate
)
from backend.app.api.deps import get_current_user

router = APIRouter()

@router.post("", response_model=TransactionResponse)
def create_transaction_quotation(
    req: QuotationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    lot = db.query(Lot).filter(Lot.id == req.lot_id).first()
    if not lot:
        raise HTTPException(status_code=404, detail="Scrap lot not found.")

    # Determine recycler_id: either current user is recycler, or pick from payload
    recycler_id = None
    if current_user.recycler_profile:
        recycler_id = current_user.recycler_profile.id
    else:
        # If collector is accepting a recycler offer directly
        first_recycler = db.query(Recycler).first()
        recycler_id = first_recycler.id if first_recycler else 1

    total_final = round(req.quoted_price * lot.weight_kg, 2)

    new_txn = Transaction(
        lot_id=lot.id,
        recycler_id=recycler_id,
        quoted_price=req.quoted_price,
        final_price=total_final,
        payment_status="pending",
        transaction_status="quotation_submitted"
    )
    db.add(new_txn)
    
    # Update lot status
    lot.status = "offers_received"
    db.commit()
    db.refresh(new_txn)

    return get_transaction(new_txn.id, db)


@router.get("", response_model=List[TransactionResponse])
def get_transactions(
    status: Optional[str] = None,
    recycler_id: Optional[int] = None,
    collector_id: Optional[int] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Transaction)

    # Filter based on current user role unless admin
    if current_user.role == "collector" and current_user.collector_profile:
        query = query.join(Lot).filter(Lot.collector_id == current_user.collector_profile.id)
    elif current_user.role == "recycler" and current_user.recycler_profile:
        query = query.filter(Transaction.recycler_id == current_user.recycler_profile.id)

    if status:
        query = query.filter(Transaction.transaction_status == status)
    if recycler_id:
        query = query.filter(Transaction.recycler_id == recycler_id)
    if collector_id:
        query = query.join(Lot).filter(Lot.collector_id == collector_id)

    txns = query.order_by(Transaction.created_at.desc()).all()

    results = []
    for t in txns:
        handover_ref = t.handover.reference_number if t.handover else None
        handover_confirmed = t.handover.recycler_confirmation if t.handover else False
        results.append(
            TransactionResponse(
                id=t.id,
                lot_id=t.lot_id,
                lot_ref=t.lot.lot_ref if t.lot else "LOT",
                category_name=t.lot.category.name if t.lot and t.lot.category else "E-Waste",
                weight_kg=t.lot.weight_kg if t.lot else 0.0,
                recycler_id=t.recycler_id,
                recycler_name=t.recycler.facility_name if t.recycler else "Recycler",
                collector_name=t.lot.collector.user.name if t.lot and t.lot.collector and t.lot.collector.user else "Collector",
                collector_id=t.lot.collector_id if t.lot else None,
                quoted_price=t.quoted_price,
                final_price=t.final_price,
                payment_status=t.payment_status,
                transaction_status=t.transaction_status,
                created_at=t.created_at,
                handover_ref=handover_ref,
                handover_confirmed=handover_confirmed
            )
        )
    return results


@router.get("/{id}", response_model=TransactionResponse)
def get_transaction(id: int, db: Session = Depends(get_db)):
    t = db.query(Transaction).filter(Transaction.id == id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Transaction not found.")

    handover_ref = t.handover.reference_number if t.handover else None
    handover_confirmed = t.handover.recycler_confirmation if t.handover else False

    return TransactionResponse(
        id=t.id,
        lot_id=t.lot_id,
        lot_ref=t.lot.lot_ref if t.lot else "LOT",
        category_name=t.lot.category.name if t.lot and t.lot.category else "E-Waste",
        weight_kg=t.lot.weight_kg if t.lot else 0.0,
        recycler_id=t.recycler_id,
        recycler_name=t.recycler.facility_name if t.recycler else "Recycler",
        collector_name=t.lot.collector.user.name if t.lot and t.lot.collector and t.lot.collector.user else "Collector",
        collector_id=t.lot.collector_id if t.lot else None,
        quoted_price=t.quoted_price,
        final_price=t.final_price,
        payment_status=t.payment_status,
        transaction_status=t.transaction_status,
        created_at=t.created_at,
        handover_ref=handover_ref,
        handover_confirmed=handover_confirmed
    )


@router.put("/{id}/status")
def update_transaction_status(
    id: int,
    status_update: TransactionStatusUpdate,
    db: Session = Depends(get_db)
):
    t = db.query(Transaction).filter(Transaction.id == id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Transaction not found.")

    valid_statuses = [
        "quotation_submitted", "accepted", "pickup_scheduled",
        "handed_over", "completed", "cancelled"
    ]
    if status_update.status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid transaction status: {status_update.status}")

    t.transaction_status = status_update.status
    if t.lot:
        t.lot.status = status_update.status

    # If completed, also check if payment is completed
    if status_update.status == "completed":
        t.payment_status = "completed"
        if not t.payment:
            pay = Payment(
                transaction_id=t.id,
                amount=t.final_price,
                payment_method="cash",
                payment_status="completed",
                paid_at=datetime.now(timezone.utc)
            )
            db.add(pay)

    db.commit()
    db.refresh(t)

    return get_transaction(id, db)
