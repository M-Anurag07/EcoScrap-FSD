import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from contextlib import asynccontextmanager

from backend.app.api import (
    admin,
    ai,
    analytics,
    auth,
    collectors,
    handovers,
    lots,
    matching,
    payments,
    prices,
    recyclers,
    safety,
    transactions,
)
from backend.app.core.config import settings
from backend.app.core.database import Base, SessionLocal, engine
from backend.app.models.models import MaterialCategory
from backend.app.routers import vision
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.query(MaterialCategory).count() == 0:
            from backend.seed import seed_database

            seed_database()
    finally:
        db.close()
    yield


app = FastAPI(
    title="EcoScrap AI API",
    description="Turning Electronic Waste into Sustainable Opportunities — RESTful API",
    version=settings.VERSION,
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_origin_regex=settings.CORS_ORIGIN_REGEX,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=str(settings.UPLOAD_DIR)), name="uploads")

app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(collectors.router, prefix="/api/collectors", tags=["Collectors"])
app.include_router(lots.router, prefix="/api/lots", tags=["Scrap Lots"])
app.include_router(recyclers.router, prefix="/api/recyclers", tags=["Recyclers"])
app.include_router(matching.router, prefix="/api/matching", tags=["Matching"])
app.include_router(
    transactions.router, prefix="/api/transactions", tags=["Transactions"]
)
app.include_router(handovers.router, prefix="/api/handovers", tags=["Handovers"])
app.include_router(prices.router, prefix="/api/prices", tags=["Prices"])
app.include_router(payments.router, prefix="/api/payments", tags=["Payments"])
app.include_router(ai.router, prefix="/api/ai", tags=["AI Intelligence"])
app.include_router(analytics.router, prefix="/api/analytics", tags=["Analytics"])
app.include_router(admin.router, prefix="/api/admin", tags=["Administration"])
app.include_router(safety.router, prefix="/api/safety", tags=["Safety"])
app.include_router(vision.router, prefix="/api", tags=["Vision AI"])


@app.get("/")
def root():
    return {
        "project": "EcoScrap AI",
        "tagline": "Turning Electronic Waste into Sustainable Opportunities",
        "status": "operational",
        "version": settings.VERSION,
    }


@app.get("/api/health")
def health_check():
    return {"status": "ok", "ai_engine": "ready"}
