from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.app.core.database import get_db
from backend.app.models.models import Payment, Transaction, User
from backend.app.schemas.schemas import PaymentRecord, PaymentResponse
from backend.app.api.deps import get_current_user

router = APIRouter()

@router.get("", response_model=List[PaymentResponse])
def get_payments(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Payment)
    if current_user.role == "collector" and current_user.collector_profile:
        query = query.join(Transaction).join(Transaction.lot).filter(
            Transaction.lot.has(collector_id=current_user.collector_profile.id)
        )
    elif current_user.role == "recycler" and current_user.recycler_profile:
        query = query.join(Transaction).filter(
            Transaction.recycler_id == current_user.recycler_profile.id
        )

    payments = query.order_by(Payment.paid_at.desc()).all()
    return [
        PaymentResponse(
            id=p.id,
            transaction_id=p.transaction_id,
            amount=p.amount,
            payment_method=p.payment_method,
            payment_status=p.payment_status,
            paid_at=p.paid_at
        )
        for p in payments
    ]


@router.post("/record", response_model=PaymentResponse)
def record_payment(
    data: PaymentRecord,
    db: Session = Depends(get_db)
):
    txn = db.query(Transaction).filter(Transaction.id == data.transaction_id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Transaction not found.")

    payment = db.query(Payment).filter(Payment.transaction_id == data.transaction_id).first()
    if not payment:
        payment = Payment(
            transaction_id=txn.id,
            amount=data.amount,
            payment_method=data.payment_method,
            payment_status=data.payment_status,
            paid_at=datetime.now(timezone.utc)
        )
        db.add(payment)
    else:
        payment.amount = data.amount
        payment.payment_method = data.payment_method
        payment.payment_status = data.payment_status
        payment.paid_at = datetime.now(timezone.utc)

    txn.payment_status = data.payment_status
    db.commit()
    db.refresh(payment)

    return PaymentResponse(
        id=payment.id,
        transaction_id=payment.transaction_id,
        amount=payment.amount,
        payment_method=payment.payment_method,
        payment_status=payment.payment_status,
        paid_at=payment.paid_at
    )
