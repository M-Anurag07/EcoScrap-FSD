import io
import os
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
            "Specific hardware name, e.g., 'Stacked PCB / Motherboard Scrap', "
            "'Wi-Fi Router', 'Hard Disk Drive (HDD)', 'USB Pendrive', 'Tablet Device'."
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
2. Accurately distinguish hardware types:
   - Stacked green/blue/brown circuit boards, motherboards, RAM sticks, IC chips
     -> category_id: 'circuit-boards', rate_per_kg: 340
   - Wi-Fi routers, modems, access points, tablets, iPads, smartphones
     -> category_id: 'smartphones', rate_per_kg: 190
   - Hard disks (HDD/SSD), pendrives/USB flash drives, laptops, monitors, keyboards
     -> category_id: 'laptops', rate_per_kg: 280 (use 95 for standalone monitors/TVs)
   - Copper cables, power adapters, wire harnesses, chargers
     -> category_id: 'cables', rate_per_kg: 340
   - Lithium-ion packs, laptop batteries, UPS/lead-acid batteries
     -> category_id: 'batteries', rate_per_kg: 150
   - Printers, electric motors, fans, irons, microwaves, small home appliances
     -> category_id: 'appliances', rate_per_kg: 115
3. Estimate approximate batch weight in kg realistically (> 0) based on visible quantity and scale.
"""


@router.post("/classify", response_model=EwasteVisionResponse)
async def classify_ewaste_image(
    file: Annotated[UploadFile, File(...)],
) -> EwasteVisionResponse:
    api_key = os.getenv("GEMINI_API_KEY")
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

    try:
        client = genai.Client(api_key=api_key)
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=[
                types.Part.from_bytes(data=jpeg_bytes, mime_type="image/jpeg"),
                "Classify this image for e-waste scrap intake and return the structured JSON.",
            ],
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_PROMPT,
                response_mime_type="application/json",
                response_schema=EwasteVisionResponse,
                temperature=0.1,
            ),
        )
        if not response.text:
            raise HTTPException(
                status_code=502, detail="Empty response from vision model."
            )

        parsed = EwasteVisionResponse.model_validate_json(response.text)
        parsed.confidence = max(0.0, min(100.0, float(parsed.confidence)))
        parsed.estimated_weight_kg = (
            float(parsed.estimated_weight_kg) if parsed.estimated_weight_kg > 0 else 0.5
        )
        parsed.rate_per_kg = (
            float(parsed.rate_per_kg)
            if parsed.rate_per_kg > 0
            else DEFAULT_RATES[parsed.category_id]
        )
        return parsed
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=502, detail=f"Vision classification error: {exc}"
        ) from exc
