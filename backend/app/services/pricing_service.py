from datetime import datetime, timezone
from sqlalchemy.orm import Session
from backend.app.models.models import MaterialCategory, PriceHistory

class PricingService:
    @staticmethod
    def calculate_lot_value(db: Session, category_id: int, weight_kg: float) -> dict:
        category = db.query(MaterialCategory).filter(MaterialCategory.id == category_id).first()
        base_rate = category.base_reference_price if category else 100.0
        category_name = category.name if category else "Electronic Waste"

        # Check most recent reference price in price_history if available
        recent_price = (
            db.query(PriceHistory)
            .filter(PriceHistory.category_id == category_id)
            .order_by(PriceHistory.date.desc())
            .first()
        )
        if recent_price:
            base_rate = recent_price.buying_price

        estimated_val = round(weight_kg * base_rate, 2)
        min_indicative = round(estimated_val * 0.92, 2)
        max_indicative = round(estimated_val * 1.08, 2)

        explanation = (
            f"Estimated Value of ₹{estimated_val:,.2f} calculated using current reference rate "
            f"of ₹{base_rate:.2f}/kg for {category_name} across a declared weight of {weight_kg:.2f} kg. "
            f"Indicative market spread ranges from ₹{min_indicative:,.2f} to ₹{max_indicative:,.2f}."
        )

        return {
            "category_name": category_name,
            "weight_kg": weight_kg,
            "reference_price_per_kg": base_rate,
            "estimated_value": estimated_val,
            "min_indicative_value": min_indicative,
            "max_indicative_value": max_indicative,
            "location": "Mumbai & MMR Hub, India",
            "last_updated": datetime.now(timezone.utc),
            "data_source": "EcoScrap AI Verified Benchmark Index (Sample Data)",
            "calculation_explanation": explanation
        }
