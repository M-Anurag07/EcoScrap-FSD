from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.app.core.database import get_db
from backend.app.models.models import Recycler, User
from backend.app.services.risk_monitor import RiskMonitorService
from backend.app.api.deps import require_role

router = APIRouter()

@router.get("/dashboard")
def get_admin_dashboard(
    current_user: User = Depends(require_role(["admin"])),
    db: Session = Depends(get_db)
):
    from backend.app.api.analytics import get_analytics_overview
    overview = get_analytics_overview(db)
    anomalies = RiskMonitorService.audit_transactions(db)
    
    pending_recyclers = (
        db.query(Recycler)
        .filter(Recycler.authorization_status == "pending")
        .all()
    )

    return {
        "overview": overview,
        "anomalies": anomalies,
        "pending_recyclers": [
            {
                "id": r.id,
                "facility_name": r.facility_name,
                "address": r.address,
                "phone": r.phone,
                "authorization_number": r.authorization_number,
                "service_radius_km": r.service_radius_km,
                "created_at": r.created_at
            }
            for r in pending_recyclers
        ]
    }


@router.get("/recyclers/pending")
def get_pending_recyclers(
    current_user: User = Depends(require_role(["admin"])),
    db: Session = Depends(get_db)
):
    pending = db.query(Recycler).filter(Recycler.authorization_status == "pending").all()
    return [
        {
            "id": r.id,
            "facility_name": r.facility_name,
            "address": r.address,
            "phone": r.phone,
            "authorization_number": r.authorization_number,
            "authorization_status": r.authorization_status,
            "created_at": r.created_at
        }
        for r in pending
    ]


@router.put("/recyclers/{id}/verify")
def verify_recycler(
    id: int,
    data: dict,
    current_user: User = Depends(require_role(["admin"])),
    db: Session = Depends(get_db)
):
    r = db.query(Recycler).filter(Recycler.id == id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Recycler not found.")

    status = data.get("status", "verified")  # 'verified' or 'rejected'
    if status not in ["verified", "rejected", "pending"]:
        raise HTTPException(status_code=400, detail="Invalid status value.")

    r.authorization_status = status
    db.commit()
    return {"message": f"Recycler {r.facility_name} status updated to {status}."}


@router.get("/anomalies")
def get_transaction_anomalies(
    current_user: User = Depends(require_role(["admin"])),
    db: Session = Depends(get_db)
):
    anomalies = RiskMonitorService.audit_transactions(db)
    return {"anomalies": anomalies, "count": len(anomalies)}
