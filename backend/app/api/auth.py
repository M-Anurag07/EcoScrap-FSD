from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from backend.app.core.database import get_db
from backend.app.core.security import verify_password, get_password_hash, create_access_token
from backend.app.models.models import User, Collector, Recycler, MaterialCategory, RecyclerRate
from backend.app.schemas.schemas import UserCreate, UserLogin, Token, UserResponse
from backend.app.api.deps import get_current_user

router = APIRouter()

@router.post("/register", response_model=Token)
def register(user_in: UserCreate, db: Session = Depends(get_db)):
    # Check if email exists
    existing = db.query(User).filter(User.email == user_in.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email already exists."
        )

    # Create base user
    new_user = User(
        name=user_in.name,
        email=user_in.email,
        password_hash=get_password_hash(user_in.password),
        role=user_in.role
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    # Role specific creation
    if user_in.role == "collector":
        collector = Collector(
            user_id=new_user.id,
            preferred_language=user_in.preferred_language or "en",
            general_location=user_in.general_location or "Mumbai, MH"
        )
        db.add(collector)
        db.commit()
    elif user_in.role == "recycler":
        # Recycler registration starts as 'pending' verification (Section 3)
        recycler = Recycler(
            user_id=new_user.id,
            facility_name=user_in.facility_name or f"{user_in.name}'s Recycling Hub",
            address=user_in.address or user_in.general_location or "Industrial Estate, Mumbai",
            phone=user_in.phone or "+91 98765 43210",
            authorization_number=user_in.authorization_number or "CPCB-REG-APPL-DEMO",
            authorization_status="pending",
            pickup_available=True,
            service_radius_km=user_in.service_radius_km or 25.0,
            latitude=19.0760,
            longitude=72.8777
        )
        db.add(recycler)
        db.commit()
        db.refresh(recycler)

        # Initialize default rates based on existing material categories
        categories = db.query(MaterialCategory).all()
        for cat in categories:
            rate = RecyclerRate(
                recycler_id=recycler.id,
                category_id=cat.id,
                rate_per_kg=cat.base_reference_price
            )
            db.add(rate)
        db.commit()

    token = create_access_token(subject=str(new_user.id))
    
    collector_id = new_user.collector_profile.id if new_user.collector_profile else None
    recycler_id = new_user.recycler_profile.id if new_user.recycler_profile else None
    auth_status = new_user.recycler_profile.authorization_status if new_user.recycler_profile else None

    user_data = {
        "id": new_user.id,
        "name": new_user.name,
        "email": new_user.email,
        "role": new_user.role,
        "collector_id": collector_id,
        "recycler_id": recycler_id,
        "authorization_status": auth_status,
        "created_at": new_user.created_at.isoformat()
    }

    return {"access_token": token, "token_type": "bearer", "user": user_data}


@router.post("/login", response_model=Token)
def login(login_data: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == login_data.email).first()
    if not user or not verify_password(login_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password."
        )

    token = create_access_token(subject=str(user.id))
    
    collector_id = user.collector_profile.id if user.collector_profile else None
    recycler_id = user.recycler_profile.id if user.recycler_profile else None
    auth_status = user.recycler_profile.authorization_status if user.recycler_profile else None

    user_data = {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": user.role,
        "collector_id": collector_id,
        "recycler_id": recycler_id,
        "authorization_status": auth_status,
        "created_at": user.created_at.isoformat()
    }

    return {"access_token": token, "token_type": "bearer", "user": user_data}


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    collector_id = current_user.collector_profile.id if current_user.collector_profile else None
    recycler_id = current_user.recycler_profile.id if current_user.recycler_profile else None
    auth_status = current_user.recycler_profile.authorization_status if current_user.recycler_profile else None

    return UserResponse(
        id=current_user.id,
        name=current_user.name,
        email=current_user.email,
        role=current_user.role,
        created_at=current_user.created_at,
        collector_id=collector_id,
        recycler_id=recycler_id,
        authorization_status=auth_status
    )
