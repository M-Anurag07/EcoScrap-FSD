import base64
import concurrent.futures
import json
from typing import Any

from backend.app.core.config import settings


def _detect_mime_type(image_bytes: bytes, filename: str = "") -> str:
    if image_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if image_bytes.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if image_bytes.startswith(b"RIFF") and b"WEBP" in image_bytes[:16]:
        return "image/webp"
    fname = filename.lower()
    if fname.endswith(".png"):
        return "image/png"
    if fname.endswith(".webp"):
        return "image/webp"
    return "image/jpeg"


class AIProvider:
    """
    Real-time Computer Vision provider using Google Gemini Vision.
    Automatically discovers active generateContent models for the configured API key,
    classifies valid e-waste materials, and rejects non-e-waste images.
    """

    def __init__(self) -> None:
        self.api_key = (settings.GEMINI_API_KEY or "").strip()
        self.is_live = len(self.api_key) > 10 and "your_" not in self.api_key.lower()

    def _get_candidate_models(self, genai: Any) -> list[str]:
        preferred = [
            "gemini-2.5-flash",
            "gemini-2.5-flash-lite",
            "gemini-2.0-flash",
            "gemini-flash-latest",
            "gemini-2.5-pro",
        ]
        try:
            available = []
            for m in genai.list_models():
                methods = getattr(m, "supported_generation_methods", []) or []
                if "generateContent" in methods:
                    name = getattr(m, "name", "").replace("models/", "")
                    if "gemini" in name and "embedding" not in name:
                        available.append(name)
            if available:
                # Prioritize preferred flash models first, then any other active gemini model
                ordered = [m for m in preferred if m in available]
                for m in available:
                    if m not in ordered:
                        ordered.append(m)
                return ordered[:5]
        except Exception:  # noqa: BLE001
            pass
        return preferred

    def _call_gemini_sync(self, image_bytes: bytes, mime_type: str) -> dict[str, Any]:
        import google.generativeai as genai  # type: ignore[import-untyped]

        genai.configure(api_key=self.api_key)
        prompt = (
            "You are an expert computer-vision inspector and e-waste metallurgist for EcoScrap AI in India.\n"
            "Step 1: Examine the uploaded image carefully and identify what is actually in the photo.\n"
            "Step 2: Determine if the image shows electronic waste / electrical equipment / computer hardware / batteries / cables / appliances.\n"
            "- If the image is NOT electronic waste (for example: an animal like a lion, a human, food, plants, vehicles, furniture, clothing, scenery, or non-hardware screenshots), "
            'you MUST set "is_ewaste": false, "predicted_category": "Not Electronic Waste", "subcategory": "Non-E-Waste Object Detected", '
            "\"visual_description\": a clear 1-sentence description of what the image actually depicts (e.g., 'Photograph of a male lion resting outdoors'), "
            '"confidence_score": 0.98, "potentially_hazardous": false, "hazard_level": "low", '
            '"suggested_precautions": ["This item is not electronic waste and cannot be listed on EcoScrap AI."], '
            '"recommended_next_steps": ["Please upload a clear photo of actual electronic waste such as circuit boards, phones, laptops, cables, monitors, or batteries."].\n'
            '- If the image IS electronic waste, set "is_ewaste": true and classify it into the closest valid category from:\n'
            "  1. Printed Circuit Boards (PCBs)\n"
            "  2. Copper Cables\n"
            "  3. Lithium-ion Batteries\n"
            "  4. CRT Monitors and Televisions\n"
            "  5. LCD Panels\n"
            "  6. Electric Motors\n"
            "  7. Magnet-bearing Assemblies\n"
            "  8. Mixed Electronic Plastics\n"
            "  9. Computer Components\n"
            "  10. Other Electronic Waste\n"
            "Return ONLY valid raw JSON with keys: is_ewaste (bool), predicted_category (string), subcategory (string), "
            "visual_description (string), confidence_score (float 0.0-1.0), potentially_hazardous (bool), "
            "hazard_level ('low'|'medium'|'high'|'critical'), suggested_precautions (array of strings), recommended_next_steps (array of strings)."
        )

        b64_data = base64.b64encode(image_bytes).decode("utf-8")
        image_part = {"mime_type": mime_type, "data": b64_data}

        candidates = self._get_candidate_models(genai)
        last_err: Exception | None = None

        for model_name in candidates:
            try:
                model = genai.GenerativeModel(model_name)
                response = model.generate_content([prompt, image_part])
                text = response.text.strip()
                if "```json" in text:
                    text = text.split("```json")[1].split("```")[0].strip()
                elif "```" in text:
                    text = text.split("```")[1].split("```")[0].strip()

                result: dict[str, Any] = json.loads(text)
                result.setdefault(
                    "is_ewaste",
                    result.get("predicted_category") != "Not Electronic Waste",
                )
                result["is_demo_classification"] = False
                return result
            except Exception as exc:  # noqa: BLE001
                last_err = exc
                continue

        raise RuntimeError(f"Gemini vision failed across {candidates}: {last_err}")

    def analyze_image(self, image_bytes: bytes, filename: str = "") -> dict[str, Any]:
        mime_type = _detect_mime_type(image_bytes, filename)

        if self.is_live:
            try:
                with concurrent.futures.ThreadPoolExecutor(max_workers=1) as executor:
                    future = executor.submit(
                        self._call_gemini_sync, image_bytes, mime_type
                    )
                    return future.result(timeout=15.0)
            except Exception as exc:  # noqa: BLE001
                return {
                    "is_ewaste": False,
                    "predicted_category": "Vision API Error",
                    "subcategory": "Unable to verify image",
                    "visual_description": f"Live Gemini Vision could not process the image ({exc}). Please check your GEMINI_API_KEY or retry.",
                    "confidence_score": 0.0,
                    "potentially_hazardous": False,
                    "hazard_level": "low",
                    "suggested_precautions": [
                        "Verify internet connectivity and GEMINI_API_KEY in backend/.env."
                    ],
                    "recommended_next_steps": [
                        "Retry uploading the e-waste photograph."
                    ],
                    "is_demo_classification": True,
                }

        return {
            "is_ewaste": False,
            "predicted_category": "AI Vision Key Missing",
            "subcategory": "Configure GEMINI_API_KEY in backend/.env",
            "visual_description": (
                "Live image recognition is currently offline because GEMINI_API_KEY is not set in backend/.env. "
                "Add your Gemini API key and restart the backend to identify any uploaded photo accurately."
            ),
            "confidence_score": 0.0,
            "potentially_hazardous": False,
            "hazard_level": "low",
            "suggested_precautions": [
                "Add GEMINI_API_KEY=your_key to backend/.env and restart Uvicorn.",
            ],
            "recommended_next_steps": [
                "Select the material category manually from the dropdown on the right, or enable Gemini Vision.",
            ],
            "is_demo_classification": True,
        }


ai_provider = AIProvider()
