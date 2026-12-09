from datetime import datetime
from typing import List, Optional, Any, Dict
from pydantic import BaseModel, Field

# ----------------- Auth & Users -----------------
class UserBase(BaseModel):
    name: str
    email: str
    role: str = "collector"  # 'collector', 'recycler', 'admin'

class UserCreate(UserBase):
    password: str
    preferred_language: Optional[str] = "en"
    general_location: Optional[str] = "Mumbai, MH"
    facility_name: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    service_radius_km: Optional[float] = 25.0
    authorization_number: Optional[str] = None

class UserLogin(BaseModel):
    email: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: Dict[str, Any]

class UserResponse(UserBase):
    id: int
    created_at: datetime
    collector_id: Optional[int] = None
    recycler_id: Optional[int] = None
    authorization_status: Optional[str] = None

    class Config:
        from_attributes = True


# ----------------- Material Categories -----------------
class CategoryBase(BaseModel):
    name: str
    subcategory: Optional[str] = None
    hazard_level: str = "low"
    description: Optional[str] = None
    base_reference_price: float = 100.0

class CategoryResponse(CategoryBase):
    id: int

    class Config:
        from_attributes = True


# ----------------- Recycler & Rates -----------------
class RecyclerRateItem(BaseModel):
    category_id: int
    category_name: Optional[str] = None
    rate_per_kg: float

class RecyclerRateUpdate(BaseModel):
    rates: List[RecyclerRateItem]

class RecyclerResponse(BaseModel):
    id: int
    user_id: int
    facility_name: str
    address: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    authorization_number: Optional[str] = None
    authorization_status: str
    phone: Optional[str] = None
    pickup_available: bool
    service_radius_km: float
    created_at: datetime
    rates: List[RecyclerRateItem] = []

    class Config:
        from_attributes = True


# ----------------- Scrap Lots -----------------
class LotCreate(BaseModel):
    category_id: int
    weight_kg: float
    condition: str = "fair"
    description: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    image_path: Optional[str] = None
    ai_classification: Optional[str] = None

class LotUpdate(BaseModel):
    category_id: Optional[int] = None
    weight_kg: Optional[float] = None
    condition: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None

class LotResponse(BaseModel):
    id: int
    lot_ref: str
    collector_id: int
    category_id: int
    category_name: Optional[str] = None
    hazard_level: Optional[str] = "low"
    description: Optional[str] = None
    image_path: Optional[str] = None
    weight_kg: float
    condition: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    estimated_value: float
    status: str
    ai_classification: Optional[str] = None
    created_at: datetime
    collector_name: Optional[str] = None
    collector_location: Optional[str] = None

    class Config:
        from_attributes = True


# ----------------- Matching & Recommendations -----------------
class MatchingRequest(BaseModel):
    lot_id: Optional[int] = None
    category_id: int
    weight_kg: float
    collector_latitude: Optional[float] = 19.0760
    collector_longitude: Optional[float] = 72.8777

class RecyclerMatchItem(BaseModel):
    recycler_id: int
    facility_name: str
    authorization_status: str
    address: str
    distance_km: float
    rate_per_kg: float
    total_quoted_value: float
    pickup_available: bool
    recommendation_reason: str
    rank: int


# ----------------- Transactions -----------------
class QuotationCreate(BaseModel):
    lot_id: int
    quoted_price: float  # rate per kg

class TransactionStatusUpdate(BaseModel):
    status: str

class TransactionResponse(BaseModel):
    id: int
    lot_id: int
    lot_ref: Optional[str] = None
    category_name: Optional[str] = None
    weight_kg: Optional[float] = None
    recycler_id: int
    recycler_name: Optional[str] = None
    collector_name: Optional[str] = None
    collector_id: Optional[int] = None
    quoted_price: float
    final_price: float
    payment_status: str
    transaction_status: str
    created_at: datetime
    handover_ref: Optional[str] = None
    handover_confirmed: Optional[bool] = False

    class Config:
        from_attributes = True


# ----------------- Handover & Traceability -----------------
class HandoverCreate(BaseModel):
    transaction_id: int
    confirmed_weight: float
    photograph_path: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None

class HandoverResponse(BaseModel):
    id: int
    transaction_id: int
    reference_number: str
    photograph_path: Optional[str] = None
    confirmed_weight: float
    timestamp: datetime
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    recycler_confirmation: bool

    class Config:
        from_attributes = True


# ----------------- Payments -----------------
class PaymentRecord(BaseModel):
    transaction_id: int
    amount: float
    payment_method: str = "cash"  # 'cash', 'upi', 'bank_transfer'
    payment_status: str = "completed"

class PaymentResponse(BaseModel):
    id: int
    transaction_id: int
    amount: float
    payment_method: str
    payment_status: str
    paid_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ----------------- AI Schemas -----------------
class AIClassifyResponse(BaseModel):
    predicted_category: str
    category_id: int
    subcategory: str
    visual_description: str
    confidence_score: float
    potentially_hazardous: bool
    hazard_level: str
    suggested_precautions: List[str]
    recommended_next_steps: List[str]
    is_demo_classification: bool = True

class AIEstimatePriceRequest(BaseModel):
    category_id: int
    weight_kg: float

class AIEstimatePriceResponse(BaseModel):
    category_name: str
    weight_kg: float
    reference_price_per_kg: float
    estimated_value: float
    min_indicative_value: float
    max_indicative_value: float
    location: str
    last_updated: datetime
    data_source: str
    calculation_explanation: str

class AIChatRequest(BaseModel):
    message: str
    language: str = "en"  # 'en', 'hi', 'mr'
    collector_id: Optional[int] = None
    lot_id: Optional[int] = None

class AIChatResponse(BaseModel):
    reply: str
    language: str
    suggested_actions: List[str] = []
    relevant_links: List[str] = []

class AnomalyItem(BaseModel):
    transaction_ref: str
    transaction_id: int
    detected_issue: str
    severity: str  # 'low', 'medium', 'high', 'critical'
    explanation: str
    recommended_action: str
