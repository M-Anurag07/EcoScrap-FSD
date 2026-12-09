import os
import shutil
import uuid
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from backend.app.core.config import settings
from backend.app.core.database import get_db
from backend.app.models.models import MaterialCategory
from backend.app.schemas.schemas import (
    AIClassifyResponse, AIEstimatePriceRequest, AIEstimatePriceResponse,
    AIChatRequest, AIChatResponse
)
from backend.app.ai.provider import ai_provider
from backend.app.ai.assistant import MultilingualAssistant
from backend.app.services.pricing_service import PricingService
from backend.app.services.risk_monitor import RiskMonitorService

router = APIRouter()

@router.post("/classify-material", response_model=AIClassifyResponse)
async def classify_material(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    # Validate mime type
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Uploaded file must be a valid image.")

    # Read bytes
    content = await file.read()
    if len(content) > 15 * 1024 * 1024:  # 15 MB limit
        raise HTTPException(status_code=400, detail="Image size exceeds 15MB limit.")

    # Save to disk
    ext = Path(file.filename).suffix or ".jpg"
    unique_filename = f"{uuid.uuid4().hex}{ext}"
    file_path = settings.UPLOAD_DIR / unique_filename
    with open(file_path, "wb") as f:
        f.write(content)

    # Call AI Provider (real Gemini or high-fidelity deterministic demonstration classifier)
    raw_ai = ai_provider.analyze_image(content, filename=file.filename)

    # Match with registered MaterialCategory
    cat_name = raw_ai.get("predicted_category", "Printed Circuit Boards (PCBs)")
    category = db.query(MaterialCategory).filter(MaterialCategory.name.ilike(f"%{cat_name[:8]}%")).first()
    if not category:
        category = db.query(MaterialCategory).first()

    category_id = category.id if category else 1

    return AIClassifyResponse(
        predicted_category=category.name if category else cat_name,
        category_id=category_id,
        subcategory=raw_ai.get("subcategory", "General E-Waste"),
        visual_description=raw_ai.get("visual_description", "Electronic scrap detected."),
        confidence_score=raw_ai.get("confidence_score", 0.92),
        potentially_hazardous=raw_ai.get("potentially_hazardous", False),
        hazard_level=raw_ai.get("hazard_level", "low"),
        suggested_precautions=raw_ai.get("suggested_precautions", []),
        recommended_next_steps=raw_ai.get("recommended_next_steps", []),
        is_demo_classification=raw_ai.get("is_demo_classification", True)
    )


@router.post("/estimate-price", response_model=AIEstimatePriceResponse)
def estimate_price(
    req: AIEstimatePriceRequest,
    db: Session = Depends(get_db)
):
    result = PricingService.calculate_lot_value(db, req.category_id, req.weight_kg)
    return AIEstimatePriceResponse(
        category_name=result["category_name"],
        weight_kg=result["weight_kg"],
        reference_price_per_kg=result["reference_price_per_kg"],
        estimated_value=result["estimated_value"],
        min_indicative_value=result["min_indicative_value"],
        max_indicative_value=result["max_indicative_value"],
        location=result["location"],
        last_updated=result["last_updated"],
        data_source=result["data_source"],
        calculation_explanation=result["calculation_explanation"]
    )


@router.post("/chat", response_model=AIChatResponse)
def chat_assistant(
    req: AIChatRequest,
    db: Session = Depends(get_db)
):
    res = MultilingualAssistant.answer_query(
        db=db,
        message=req.message,
        language=req.language,
        collector_id=req.collector_id,
        lot_id=req.lot_id
    )
    return AIChatResponse(
        reply=res["reply"],
        language=res["language"],
        suggested_actions=res.get("suggested_actions", []),
        relevant_links=res.get("relevant_links", [])
    )


@router.post("/analyze-transaction")
def analyze_transaction(db: Session = Depends(get_db)):
    anomalies = RiskMonitorService.audit_transactions(db)
    return {"anomalies": anomalies, "total_flags": len(anomalies)}
