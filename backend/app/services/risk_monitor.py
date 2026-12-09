from typing import List
from sqlalchemy.orm import Session
from backend.app.models.models import Transaction, Lot, Handover, MaterialCategory

class RiskMonitorService:
    @staticmethod
    def audit_transactions(db: Session) -> List[dict]:
        transactions = db.query(Transaction).all()
        anomalies = []

        for txn in transactions:
            lot = txn.lot
            if not lot:
                continue

            category = lot.category
            ref_price = category.base_reference_price if category else 100.0
            lot_weight = lot.weight_kg

            # 1. Price deviation anomaly
            if txn.quoted_price > ref_price * 1.6:
                anomalies.append({
                    "transaction_ref": f"TXN-{txn.id:04d}",
                    "transaction_id": txn.id,
                    "detected_issue": "Excessively High Quoted Rate",
                    "severity": "high",
                    "explanation": f"Quoted rate ₹{txn.quoted_price:.2f}/kg is 60%+ above the reference benchmark ₹{ref_price:.2f}/kg.",
                    "recommended_action": "Request verification of grade or high precious-metal certification from recycler."
                })
            elif txn.quoted_price < ref_price * 0.45:
                anomalies.append({
                    "transaction_ref": f"TXN-{txn.id:04d}",
                    "transaction_id": txn.id,
                    "detected_issue": "Unusually Low Quoted Rate",
                    "severity": "medium",
                    "explanation": f"Quoted rate ₹{txn.quoted_price:.2f}/kg is less than 50% of reference benchmark ₹{ref_price:.2f}/kg.",
                    "recommended_action": "Ensure collector was not underpaid or lot was severely contaminated."
                })

            # 2. Handover weight discrepancy
            handover = txn.handover
            if handover:
                weight_diff = abs(handover.confirmed_weight - lot_weight)
                pct_diff = (weight_diff / lot_weight) * 100 if lot_weight > 0 else 0
                if pct_diff > 25.0:
                    anomalies.append({
                        "transaction_ref": f"TXN-{txn.id:04d}",
                        "transaction_id": txn.id,
                        "detected_issue": "Substantial Weight Discrepancy",
                        "severity": "high" if pct_diff > 40 else "medium",
                        "explanation": f"Declared weight {lot_weight:.2f} kg differs from verified handover scale reading {handover.confirmed_weight:.2f} kg ({pct_diff:.1f}% discrepancy).",
                        "recommended_action": "Check weighbridge calibration slip and handover photo."
                    })

                # 3. Missing photograph in completed handover
                if txn.transaction_status == "completed" and not handover.photograph_path:
                    anomalies.append({
                        "transaction_ref": f"TXN-{txn.id:04d}",
                        "transaction_id": txn.id,
                        "detected_issue": "Missing Handover Scale Proof Photograph",
                        "severity": "low",
                        "explanation": "Transaction is completed but digital scale receipt image is missing.",
                        "recommended_action": "Require field collection agent to upload physical voucher or weigh slip."
                    })

                # 4. Incomplete Recycler Confirmation
                if txn.transaction_status == "completed" and not handover.recycler_confirmation:
                    anomalies.append({
                        "transaction_ref": f"TXN-{txn.id:04d}",
                        "transaction_id": txn.id,
                        "detected_issue": "Incomplete Recycler Receipt Confirmation",
                        "severity": "medium",
                        "explanation": "Transaction marked complete without two-sided digital signoff from recycler facility manager.",
                        "recommended_action": "Request authorization supervisor confirmation on recycler portal."
                    })

        return anomalies
