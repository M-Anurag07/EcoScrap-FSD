import math
from typing import List
from sqlalchemy.orm import Session
from backend.app.models.models import Recycler, RecyclerRate, MaterialCategory

def haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    # Earth radius in kilometers
    R = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (math.sin(dlat / 2) ** 2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2) ** 2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(R * c, 2)

class MatchingService:
    @staticmethod
    def get_recommendations(
        db: Session,
        category_id: int,
        weight_kg: float,
        collector_lat: float = 19.0760,  # Default Mumbai
        collector_lon: float = 72.8777
    ) -> List[dict]:
        # Filter strictly verified recyclers (Section 7: Only recyclers with verified authorization status)
        verified_recyclers = (
            db.query(Recycler)
            .filter(Recycler.authorization_status == "verified")
            .all()
        )

        category = db.query(MaterialCategory).filter(MaterialCategory.id == category_id).first()
        category_name = category.name if category else "Material"

        results = []

        for recycler in verified_recyclers:
            # Check if recycler accepts this category
            rate_obj = (
                db.query(RecyclerRate)
                .filter(
                    RecyclerRate.recycler_id == recycler.id,
                    RecyclerRate.category_id == category_id
                )
                .first()
            )
            if not rate_obj:
                continue

            rate = rate_obj.rate_per_kg
            r_lat = recycler.latitude if recycler.latitude is not None else 19.0760
            r_lon = recycler.longitude if recycler.longitude is not None else 72.8777
            dist = haversine_distance(collector_lat, collector_lon, r_lat, r_lon)

            # Check service radius
            is_within_radius = dist <= recycler.service_radius_km
            total_quoted = round(rate * weight_kg, 2)

            # Score for ranking: higher rate is prioritized, distance penalized slightly, pickup bonus
            score = (rate * 10) - (dist * 1.5) + (15.0 if recycler.pickup_available else 0.0)

            reasons = []
            reasons.append(f"accepts {category_name}")
            reasons.append(f"offers competitive rate of ₹{rate:.2f}/kg")
            if recycler.pickup_available:
                reasons.append("supports doorstep pickup")
            if is_within_radius:
                reasons.append(f"within {recycler.service_radius_km:.0f}km service coverage ({dist:.1f}km away)")
            else:
                reasons.append(f"{dist:.1f}km away (out of standard service radius)")

            recommendation_reason = (
                f"Recommended because this verified facility " + ", ".join(reasons) + "."
            )

            results.append({
                "recycler_id": recycler.id,
                "facility_name": recycler.facility_name,
                "authorization_status": recycler.authorization_status,
                "address": recycler.address,
                "distance_km": dist,
                "rate_per_kg": rate,
                "total_quoted_value": total_quoted,
                "pickup_available": recycler.pickup_available,
                "recommendation_reason": recommendation_reason,
                "score": score
            })

        # Sort by highest score (rate and proximity balance)
        results.sort(key=lambda x: x["score"], reverse=True)

        # Assign ranks
        for idx, item in enumerate(results, start=1):
            item["rank"] = idx

        return results
