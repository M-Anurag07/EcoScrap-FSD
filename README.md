# EcoScrap AI ♻️

> **Tagline:** Turning Electronic Waste into Sustainable Opportunities.  
> **Category:** AI-Powered E-Waste Recycling and Scrap Marketplace.  
> **Target Audience:** Informal scrap collectors, waste-pickers, aggregators, authorized CPCB recyclers, and environmental auditors across India.

---

## 🌟 Executive Overview

India's electronic waste ecosystem relies heavily on informal scrap collectors and aggregators who collect over 90% of discarded electronics. Historically, these workers have lacked transparent pricing, direct access to authorized recyclers, digital transaction records, and knowledge of safe handling—often resulting in dangerous open cable burning, acid leaching, and severe financial exploitation.

**EcoScrap AI** solves this systemic challenge with an end-to-end, AI-enabled marketplace connecting informal collectors with authorized, verified e-waste recyclers.

---

## 🚀 Key Modules & Capabilities

### 1. 📷 AI-Powered Scrap Identification & Valuation
- **Vision Recognition:** Collectors snap a photo of collected scrap (PCBs, copper cables, lithium-ion batteries, CRT monitors, LCD panels, electric motors, etc.).
- **Structured AI Response:** Returns predicted category, subcategory, visual description, confidence score, hazardous traits, and CPCB handling precautions.
- **Collector Correction:** Collectors can review and correct AI suggestions before creating lots.
- **Deterministic Pricing Engine:** Calculates `Estimated Value = Weight (kg) × Benchmark Reference Rate (₹/kg)` with min/max indicative spreads. The LLM never hallucinates financial values.

### 2. 🤝 Intelligent Recycler Recommendation Engine
- **Strict Verification Filter:** Only recyclers with an authorized status approved by administrators are recommended.
- **Multi-Factor Scoring:** Ranks facilities based on offered buying rate (₹/kg), distance (Haversine formula), service radius, and doorstep pickup fleet availability.
- **Transparent Justification:** Clear explanations for every recommendation (e.g. *"Recommended because this facility offers ₹460/kg, supports doorstep pickup, and is within your service area"*).
- **AI Fair-Price Assistant:** Compares competing recycler offers, computes difference margins, and highlights the highest net return.

### 3. 🌐 Multilingual AI Floating Assistant
- **Trilingual Support:** Fluent in **English**, **हिंदी (Hindi)**, and **मराठी (Marathi)**.
- **RAG-Powered:** Context-aware responses using Central Pollution Control Board (CPCB) Guidelines, live reference rates, and recycler profiles.
- **Example Queries:**
  - *"Mere paas 5 kilo PCB hai, iska kitna paisa milega?"*
  - *"बैटरी को सुरक्षित तरीके से कैसे संभालें?"*
  - *"तांब्याच्या केबलचे सध्याचे दर काय आहेत?"*

### 4. ⚖️ Digital Handover & Traceability
- **Verifiable Chain of Custody:** Track the entire lifecycle from lot creation to quotation, acceptance, pickup, and physical weighbridge confirmation.
- **Unique Identifiers:** Generates tracked references (`LOT-2026-XXXX`, `TXN-XXXX`, `HND-2026-XXXXX`).
- **Two-Sided Signoff:** Transactions are completed only after the recycler logs confirmed scale weights and uploads digital scale receipts.
- **Downloadable Receipts:** Digital certificates with EPR (Extended Producer Responsibility) credit compliance.

### 5. 🛡️ Transaction Risk Monitor (Anomaly Detection)
- **Trust Monitoring:** Statistical heuristics flag:
  - Excessively high or low quotations (>60% deviation from benchmark).
  - Scale weight discrepancies (>25% difference between declared and scale weight).
  - Completed transactions missing weighbridge proof photos.
  - Incomplete two-sided recycler signoffs.

### 6. 📊 "Ask EcoScrap Analytics" (Natural Language Admin Query)
- Administrators query live database metrics in plain natural language (e.g. *"Which material has the highest volume?"*, *"Show top recyclers by completed transactions"*, *"What is the average buying price of PCBs?"*).
- Safe, read-only database query execution—no arbitrary destructive SQL.

### 7. 📈 Public Price Board & Safety Protocols
- Real-time material benchmark ticker with interactive historical price change charts.
- Dedicated pictorial and text safety guides for critical hazardous components (Li-ion fire safety, CRT implosion/lead hazards, zero open burning policies).

### 8. 📱 PWA & Offline Drafts
- Installable on mobile devices with `manifest.json` and service worker caching.
- Offline scrap lot drafts preserved locally in browser storage, with 1-click synchronization when back online.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS, Lucide Icons, React Router, Recharts |
| **Backend** | Python 3.10+, FastAPI, Pydantic v2, SQLAlchemy 2.0, Uvicorn, PyJWT, Bcrypt |
| **Database** | Relational SQLite (Zero-config local development) / PostgreSQL |
| **AI Integration** | Configurable Vision-capable LLM abstraction (Gemini API with realistic fallback simulation mode) |
| **PWA & Offline** | Web App Manifest, Service Worker, LocalStorage/IndexedDB draft queue |

---

## 👥 Demo Accounts (Pre-Seeded & Ready)

For immediate demonstration, EcoScrap AI comes with pre-seeded accounts and 1-click login buttons in the UI:

| Role | Name | Email | Password | Key Portal Capabilities |
|---|---|---|---|---|
| **Scrap Collector** | Ramesh Yadav | `collector@ecoscrap.ai` | `Collector@123` | Photo upload, lot creation, price estimation, pickup requests |
| **Verified Recycler** | Dr. Anil Deshmukh | `recycler@ecoscrap.ai` | `Recycler@123` | Quotation submission, rate cards, weighbridge scale signoffs |
| **Administrator** | Sunil Sharma | `admin@ecoscrap.ai` | `Admin@123` | Recycler approvals, Transaction Risk Monitor, Natural Language Analytics |

*(Note: You can also register custom accounts with full role support).*

---

## 📁 Repository Organization

```
EcoScrap/
├── backend/
│   ├── app/
│   │   ├── api/            # REST API route handlers
│   │   ├── core/           # Config, database session & bcrypt/JWT security
│   │   ├── models/         # SQLAlchemy relational database models
│   │   ├── schemas/        # Pydantic request/response schemas
│   │   ├── services/       # Pricing, matching, and risk monitor services
│   │   ├── ai/             # AI provider abstraction, vision classifier & RAG assistant
│   │   └── main.py         # FastAPI application entrypoint
│   ├── tests/              # End-to-end API test suites
│   ├── seed.py             # Database initialization with 16 lots, 8 recyclers, 5 collectors
│   ├── requirements.txt    # Backend Python dependencies
│   └── .env.example        # Environment variable templates
├── frontend/
│   ├── src/
│   │   ├── components/     # Navbar, Sidebar, Footer, FloatingAIAssistant
│   │   ├── pages/          # Landing, Login, Register, PriceBoard, Safety, Transactions
│   │   │   ├── collector/  # Collector dashboard, AI scrap creator, lots list, matching
│   │   │   ├── recycler/   # Recycler dashboard, rate manager, weighbridge signoff
│   │   │   └── admin/      # Admin overview, verification portal, risk monitor, analytics Q&A
│   │   ├── services/       # Unified API client & offline drafts cache
│   │   ├── context/        # Authentication & session context
│   │   └── types/          # TypeScript interfaces
│   ├── public/             # PWA manifest.json, sw.js service worker
│   └── package.json        # Frontend dependencies
├── docs/                   # Architecture, Database Design & API Documentation
├── ml/                     # Model architecture and computer vision documentation
├── run_app.bat             # One-click Windows startup script
├── run_app.ps1             # PowerShell startup script
└── README.md               # Master Project Documentation
```

---

## ⚡ Quickstart Setup & Execution

### Prerequisites
- Python 3.10+
- Node.js 18+ and npm

### 1. Initialize & Seed Database
```powershell
python backend/seed.py
```
*Output: `EcoScrap AI Demonstration Database successfully seeded with 16 lots, 8 recyclers, 5 collectors, transactions, and CPCB safety guides!`*

### 2. Run API Test Suite
```powershell
python backend/tests/test_live.py
```

### 3. Start Backend Server
```powershell
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
```
Interactive API Swagger Documentation will be available at: `http://localhost:8000/docs`

### 4. Start Frontend Client
```powershell
cd frontend
npm.cmd run dev
```
Open your browser at: `http://localhost:5173`

---

## 🌍 United Nations Sustainable Development Goals (SDGs)
- **SDG 12: Responsible Consumption and Production** — Maximizing extraction yield of critical materials (Cobalt, Lithium, Gold, Copper).
- **SDG 8: Decent Work and Economic Growth** — Formalizing the livelihoods of informal waste-pickers with digital earnings ledgers.
- **SDG 13: Climate Action** — Eliminating uncontrolled open burning and heavy metal soil contamination.

---

## 📜 License
Developed for educational, sustainability, and commercial circular economy demonstration. Aligned with India's **E-Waste (Management) Rules, 2022**.
