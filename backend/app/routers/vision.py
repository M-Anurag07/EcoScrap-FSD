import io
import json
import os
import re
from typing import Annotated, Literal

from fastapi import APIRouter, File, HTTPException, UploadFile
from google import genai
from google.genai import types
from PIL import Image
from pydantic import BaseModel, Field

router = APIRouter(prefix="/vision", tags=["Vision AI"])

CategoryId = Literal[
    "smartphones",
    "laptops",
    "cables",
    "circuit-boards",
    "appliances",
    "batteries",
]

DEFAULT_RATES: dict[CategoryId, float] = {
    "circuit-boards": 340.0,
    "cables": 340.0,
    "laptops": 280.0,
    "smartphones": 190.0,
    "batteries": 150.0,
    "appliances": 115.0,
}

DEFAULT_WEIGHTS_KG: dict[CategoryId, float] = {
    "circuit-boards": 0.6,
    "cables": 0.8,
    "laptops": 1.8,
    "smartphones": 0.35,
    "batteries": 0.75,
    "appliances": 2.5,
}


class EwasteVisionResponse(BaseModel):
    is_ewaste: bool = Field(
        description=(
            "True ONLY if the image shows actual physical electronic or electrical "
            "hardware/scrap. False for screenshots, memes, animals, food, or documents."
        )
    )
    category_id: CategoryId = Field(
        description="Closest matching EcoScrap category ID."
    )
    detected_item: str = Field(
        description=(
            "Specific hardware name, e.g., 'RAM Sticks / Memory Modules', "
            "'Stacked PCB / Motherboard Scrap', 'Wi-Fi Router', "
            "'Hard Disk Drive (HDD)', 'USB Pendrive', 'Tablet Device'."
        )
    )
    confidence: float = Field(description="Confidence percentage 0-100.")
    estimated_weight_kg: float = Field(description="Indicative batch weight in kg.")
    rate_per_kg: float = Field(
        description=(
            "Benchmark INR/kg: circuit-boards=340, cables=340, laptops=280, "
            "smartphones=190, batteries=150, appliances=115."
        )
    )
    rejection_reason: str | None = Field(
        default=None, description="Explanation if is_ewaste is False."
    )


SYSTEM_PROMPT = """
You are an industrial e-waste sorting and valuation vision system for EcoScrap AI in India.
Inspect the uploaded photograph carefully and classify it into structured JSON:
1. Reject non-e-waste images (is_ewaste = false): phone screenshots, social media memes,
   animals, people, vehicles, paper, or furniture.
2. Accurately distinguish hardware types and name RAM sticks explicitly as
   'RAM Sticks / Memory Modules' (never just 'Printed Circuit Boards'):
   - RAM sticks / DIMM / SO-DIMM memory modules -> category_id: 'circuit-boards',
     detected_item: 'RAM Sticks / Memory Modules', rate_per_kg: 340
   - Stacked green/blue/brown circuit boards, motherboards, IC chips
     -> category_id: 'circuit-boards', rate_per_kg: 340
   - Wi-Fi routers, modems, access points, tablets, iPads, smartphones
     -> category_id: 'smartphones', rate_per_kg: 190
   - Hard disks (HDD/SSD), pendrives/USB flash drives, laptops, keyboards
     -> category_id: 'laptops', rate_per_kg: 280
   - Copper cables, power adapters, wire harnesses, chargers
     -> category_id: 'cables', rate_per_kg: 340
   - Lithium-ion packs, laptop batteries, UPS/lead-acid batteries
     -> category_id: 'batteries', rate_per_kg: 150
   - Printers, electric motors, fans, irons, microwaves, small home appliances
     -> category_id: 'appliances', rate_per_kg: 115
3. Estimate approximate batch weight in kg realistically (> 0) based on visible quantity and scale.
4. Set rejection_reason to null when is_ewaste is true, or a short reason when false.
"""


def _extract_json_text(raw_text: str) -> str:
    cleaned = raw_text.strip()
    fenced = re.search(r"```(?:json)?\s*([\s\S]*?)\s*```", cleaned, re.IGNORECASE)
    if fenced:
        cleaned = fenced.group(1).strip()
    return cleaned


def _normalize_response(payload: dict[str, object]) -> EwasteVisionResponse:
    raw_category = str(payload.get("category_id") or "").strip().lower()
    valid_categories = set(DEFAULT_RATES.keys())
    category_id: CategoryId = (
        raw_category if raw_category in valid_categories else "circuit-boards"  # type: ignore[assignment]
    )

    is_ewaste = bool(payload.get("is_ewaste", True))
    detected_item = str(payload.get("detected_item") or "Electronic Hardware").strip()

    lowered_item = detected_item.lower()
    if (
        "ram" in lowered_item
        or "dimm" in lowered_item
        or "memory module" in lowered_item
    ) and "ram sticks" not in lowered_item:
        detected_item = "RAM Sticks / Memory Modules"

    try:
        confidence = float(payload.get("confidence", 85.0))  # type: ignore[arg-type]
    except (TypeError, ValueError):
        confidence = 85.0
    confidence = max(0.0, min(100.0, confidence))

    try:
        weight_kg = float(
            payload.get("estimated_weight_kg", DEFAULT_WEIGHTS_KG[category_id])  # type: ignore[arg-type]
        )
    except (TypeError, ValueError):
        weight_kg = DEFAULT_WEIGHTS_KG[category_id]
    if weight_kg <= 0:
        weight_kg = DEFAULT_WEIGHTS_KG[category_id]

    try:
        rate_per_kg = float(
            payload.get("rate_per_kg", DEFAULT_RATES[category_id])  # type: ignore[arg-type]
        )
    except (TypeError, ValueError):
        rate_per_kg = DEFAULT_RATES[category_id]
    if rate_per_kg <= 0:
        rate_per_kg = DEFAULT_RATES[category_id]

    rejection_reason_raw = payload.get("rejection_reason")
    if is_ewaste:
        rejection_reason = None
    elif rejection_reason_raw is not None:
        rejection_reason = (
            str(rejection_reason_raw).strip() or "Not an e-waste photograph."
        )
    else:
        rejection_reason = None

    return EwasteVisionResponse(
        is_ewaste=is_ewaste,
        category_id=category_id,
        detected_item=detected_item,
        confidence=confidence,
        estimated_weight_kg=round(weight_kg, 3),
        rate_per_kg=round(rate_per_kg, 2),
        rejection_reason=rejection_reason,
    )


@router.post("/classify")
async def classify_ewaste_image(
    file: Annotated[UploadFile, File(...)],
) -> EwasteVisionResponse:
    api_key = (os.getenv("GEMINI_API_KEY") or "").strip()
    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="GEMINI_API_KEY is not configured on the backend server.",
        )

    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Uploaded image file is empty.")

    try:
        img = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
        img.thumbnail((1024, 1024))
        buf = io.BytesIO()
        img.save(buf, format="JPEG", quality=85)
        jpeg_bytes = buf.getvalue()
    except Exception as exc:
        raise HTTPException(
            status_code=400, detail=f"Invalid image file: {exc}"
        ) from exc

    configured_model = (
        os.getenv("GEMINI_VISION_MODEL") or "gemini-3.5-flash-lite"
    ).strip()
    models_to_try = tuple(
        dict.fromkeys(
            [
                model_name
                for model_name in (
                    configured_model,
                    "gemini-3.5-flash-lite",
                    "gemini-2.5-flash-lite",
                )
                if model_name
            ]
        )
    )

    client = genai.Client(api_key=api_key)
    last_err: Exception | None = None

    for model_name in models_to_try:
        for use_schema in (True, False):
            try:
                config = types.GenerateContentConfig(
                    system_instruction=SYSTEM_PROMPT,
                    response_mime_type="application/json",
                    temperature=0.1,
                )
                if use_schema:
                    config.response_schema = EwasteVisionResponse

                response = client.models.generate_content(
                    model=model_name,
                    contents=[
                        types.Part.from_bytes(data=jpeg_bytes, mime_type="image/jpeg"),
                        (
                            "Classify this image for e-waste scrap intake and return JSON "
                            "with keys: is_ewaste, category_id, detected_item, confidence, "
                            "estimated_weight_kg, rate_per_kg, rejection_reason."
                        ),
                    ],
                    config=config,
                )

                if not response.text:
                    raise RuntimeError("Empty response from vision model.")

                json_text = _extract_json_text(response.text)
                payload = json.loads(json_text)
                if not isinstance(payload, dict):
                    raise TypeError("Vision model did not return a JSON object.")

                return _normalize_response(payload)
            except Exception as exc:  # noqa: BLE001
                last_err = exc
                continue

    raise HTTPException(
        status_code=502,
        detail=f"Vision classification error: {last_err or 'Unknown error'}",
    )
