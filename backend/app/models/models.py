from datetime import datetime, timezone
from sqlalchemy import (
    Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text, Enum
)
from sqlalchemy.orm import relationship
from backend.app.core.database import Base

def utc_now():
    return datetime.now(timezone.utc)

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(50), nullable=False, default="collector")  # 'collector', 'recycler', 'admin'
    created_at = Column(DateTime, default=utc_now)

    # Relationships
    collector_profile = relationship("Collector", back_populates="user", uselist=False, cascade="all, delete-orphan")
    recycler_profile = relationship("Recycler", back_populates="user", uselist=False, cascade="all, delete-orphan")


class Collector(Base):
    __tablename__ = "collectors"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True)
    preferred_language = Column(String(10), default="en")  # 'en', 'hi', 'mr'
    general_location = Column(String(255), nullable=True)
    pin_hash = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=utc_now)

    # Relationships
    user = relationship("User", back_populates="collector_profile")
    lots = relationship("Lot", back_populates="collector", cascade="all, delete-orphan")


class Recycler(Base):
    __tablename__ = "recyclers"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True)
    facility_name = Column(String(255), nullable=False)
    address = Column(String(500), nullable=False)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    authorization_number = Column(String(100), nullable=True)
    authorization_status = Column(String(50), default="pending")  # 'pending', 'verified', 'rejected'
    phone = Column(String(50), nullable=True)
    pickup_available = Column(Boolean, default=True)
    service_radius_km = Column(Float, default=25.0)
    created_at = Column(DateTime, default=utc_now)

    # Relationships
    user = relationship("User", back_populates="recycler_profile")
    rates = relationship("RecyclerRate", back_populates="recycler", cascade="all, delete-orphan")
    transactions = relationship("Transaction", back_populates="recycler")


class MaterialCategory(Base):
    __tablename__ = "material_categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), unique=True, nullable=False)
    subcategory = Column(String(255), nullable=True)
    hazard_level = Column(String(50), default="low")  # 'low', 'medium', 'high', 'critical'
    description = Column(Text, nullable=True)
    base_reference_price = Column(Float, default=100.0)

    # Relationships
    rates = relationship("RecyclerRate", back_populates="category")
    lots = relationship("Lot", back_populates="category")
    price_histories = relationship("PriceHistory", back_populates="category")


class RecyclerRate(Base):
    __tablename__ = "recycler_rates"

    id = Column(Integer, primary_key=True, index=True)
    recycler_id = Column(Integer, ForeignKey("recyclers.id", ondelete="CASCADE"), nullable=False)
    category_id = Column(Integer, ForeignKey("material_categories.id", ondelete="CASCADE"), nullable=False)
    rate_per_kg = Column(Float, nullable=False)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

    # Relationships
    recycler = relationship("Recycler", back_populates="rates")
    category = relationship("MaterialCategory", back_populates="rates")


class Lot(Base):
    __tablename__ = "lots"

    id = Column(Integer, primary_key=True, index=True)
    lot_ref = Column(String(50), unique=True, index=True, nullable=False)
    collector_id = Column(Integer, ForeignKey("collectors.id", ondelete="CASCADE"), nullable=False)
    category_id = Column(Integer, ForeignKey("material_categories.id"), nullable=False)
    description = Column(Text, nullable=True)
    image_path = Column(String(500), nullable=True)
    weight_kg = Column(Float, nullable=False)
    condition = Column(String(50), default="fair")  # 'good', 'fair', 'mixed', 'damaged'
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    estimated_value = Column(Float, default=0.0)
    status = Column(String(50), default="available")  
    # 'draft', 'available', 'offers_received', 'accepted', 'pickup_scheduled', 'handed_over', 'completed', 'cancelled'
    ai_classification = Column(Text, nullable=True)  # JSON formatted data from AI
    created_at = Column(DateTime, default=utc_now)

    # Relationships
    collector = relationship("Collector", back_populates="lots")
    category = relationship("MaterialCategory", back_populates="lots")
    transactions = relationship("Transaction", back_populates="lot", cascade="all, delete-orphan")


class PriceHistory(Base):
    __tablename__ = "price_history"

    id = Column(Integer, primary_key=True, index=True)
    category_id = Column(Integer, ForeignKey("material_categories.id"), nullable=False)
    location = Column(String(100), default="Mumbai, India")
    date = Column(DateTime, default=utc_now)
    buying_price = Column(Float, nullable=False)
    quoted_price = Column(Float, nullable=True)
    unit = Column(String(20), default="kg")
    recycler_id = Column(Integer, ForeignKey("recyclers.id"), nullable=True)
    source_type = Column(String(50), default="reference_market")  # 'reference_market', 'recycler_offer', 'completed_transaction'

    # Relationships
    category = relationship("MaterialCategory", back_populates="price_histories")


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    lot_id = Column(Integer, ForeignKey("lots.id", ondelete="CASCADE"), nullable=False)
    recycler_id = Column(Integer, ForeignKey("recyclers.id"), nullable=False)
    quoted_price = Column(Float, nullable=False)  # Quoted rate per kg
    final_price = Column(Float, nullable=False)   # Total sale value
    payment_status = Column(String(50), default="pending")  # 'pending', 'completed'
    transaction_status = Column(String(50), default="quotation_submitted")
    # 'quotation_submitted', 'accepted', 'pickup_scheduled', 'handed_over', 'completed', 'cancelled'
    created_at = Column(DateTime, default=utc_now)

    # Relationships
    lot = relationship("Lot", back_populates="transactions")
    recycler = relationship("Recycler", back_populates="transactions")
    handover = relationship("Handover", back_populates="transaction", uselist=False, cascade="all, delete-orphan")
    payment = relationship("Payment", back_populates="transaction", uselist=False, cascade="all, delete-orphan")


class Handover(Base):
    __tablename__ = "handovers"

    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(Integer, ForeignKey("transactions.id", ondelete="CASCADE"), nullable=False, unique=True)
    reference_number = Column(String(100), unique=True, index=True, nullable=False)
    photograph_path = Column(String(500), nullable=True)
    confirmed_weight = Column(Float, nullable=False)
    timestamp = Column(DateTime, default=utc_now)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    recycler_confirmation = Column(Boolean, default=False)

    # Relationships
    transaction = relationship("Transaction", back_populates="handover")


class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(Integer, ForeignKey("transactions.id", ondelete="CASCADE"), nullable=False, unique=True)
    amount = Column(Float, nullable=False)
    payment_method = Column(String(50), default="cash")  # 'cash', 'upi', 'bank_transfer'
    payment_status = Column(String(50), default="pending")  # 'pending', 'completed'
    paid_at = Column(DateTime, nullable=True)

    # Relationships
    transaction = relationship("Transaction", back_populates="payment")


class SafetyDocument(Base):
    __tablename__ = "safety_documents"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    material_category = Column(String(255), nullable=False)
    content = Column(Text, nullable=False)
    source = Column(String(255), default="Central Pollution Control Board (CPCB) Guidelines")
    hazard_level = Column(String(50), default="medium")
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)
