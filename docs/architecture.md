# EcoScrap AI — System Architecture & Workflow

## Overview
EcoScrap AI is an AI-powered e-waste recycling marketplace designed specifically for informal scrap collectors, waste-pickers, aggregators, authorized recycling facilities, and environmental regulatory authorities.

## Architecture Diagram

```mermaid
flowchart TD
    subgraph Client ["Frontend (React 19 + TypeScript + Vite + Tailwind)"]
        UI[Tailwind UI & Lucide Icons]
        PWA[PWA & Offline Drafts Cache]
        ChatWidget[Multilingual Floating AI]
        Charts[Recharts Analytics]
    end

    subgraph Server ["Backend (FastAPI + Python 3.10)"]
        Router[REST API Router]
        AuthSec[JWT & Bcrypt Security]
        PriceEngine[Deterministic Pricing Engine]
        MatchEngine[Recycler Recommendation Engine]
        RiskMon[Transaction Risk Monitor]
        RAGAssist[Multilingual RAG Assistant]
        VisionAI[Gemini / Demo Vision Classifier]
    end

    subgraph Data ["Persistence & Document Storage"]
        DB[(Relational DB: SQLite / PostgreSQL)]
        Uploads[Uploads Directory: Weighbridge & Scrap Photos]
    end

    UI <--> Router
    PWA <--> Router
    ChatWidget <--> Router
    Router --> AuthSec
    Router --> PriceEngine
    Router --> MatchEngine
    Router --> RiskMon
    Router --> RAGAssist
    Router --> VisionAI
    Server <--> DB
    Server <--> Uploads
```

## Key Architectural Principles

1. **Deterministic Pricing Engine vs Generative AI**:
   - The pricing engine calculates: `Estimated Value = Weight (kg) × Benchmark Reference Rate (₹/kg)`.
   - The LLM does NOT invent prices or halluncinate financial quotes.
   - All rates are backed by active database records and authorized facility price lists.

2. **Strict Verification Guardrails for Matching**:
   - Only recyclers with `authorization_status == "verified"` are returned by the Recommendation Engine.
   - Unverified or pending facilities cannot bid on or receive scrap allocations until approved by the Administrator.

3. **Two-Sided Digital Handover Verification**:
   - Scrap transactions are not completed based on informal promises.
   - Physical scale reading on weighbridge is entered, scale receipt is uploaded, and the facility manager signs off digitally, generating an immutable handover receipt (`HND-XXXXX`).

4. **Offline First Drafts (Section 17)**:
   - Collectors operating in cellular dead zones or underground basements can capture photos, fill lot details, and save drafts locally.
   - Drafts are synchronized to the live database when network connectivity returns.

5. **Risk Surveillance**:
   - Automated rules flag price deviations (>60% above benchmark or <50% below benchmark), weight variations (>25%), missing proof photographs, and incomplete signoffs.
