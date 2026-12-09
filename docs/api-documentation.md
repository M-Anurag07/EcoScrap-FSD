# EcoScrap AI — RESTful API Specification

The EcoScrap AI backend is built with FastAPI and provides auto-generated interactive documentation at `/docs` (Swagger UI) and `/redoc` (ReDoc).

Base URL: `http://localhost:8000/api`

---

## 1. Authentication (`/api/auth`)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/auth/register` | Register new Collector, Recycler, or Admin | No |
| `POST` | `/api/auth/login` | Authenticate email and password, returns JWT | No |
| `GET` | `/api/auth/me` | Fetch authenticated user profile & role | Yes |

---

## 2. Collectors (`/api/collectors`)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/collectors/dashboard` | Collector KPI metrics, earnings trend, and nearby recyclers | Yes |
| `GET` | `/api/collectors/profile` | View profile details | Yes |
| `PUT` | `/api/collectors/profile` | Update preferred language, location, name | Yes |

---

## 3. Scrap Lots (`/api/lots`)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/lots` | Create new scrap lot with AI valuation | Yes |
| `GET` | `/api/lots` | List lots (filters: status, category_id, collector_only) | Optional |
| `GET` | `/api/lots/{id}` | Retrieve specific lot details | No |
| `PUT` | `/api/lots/{id}` | Update lot status or declared weight | Yes |
| `DELETE` | `/api/lots/{id}` | Delete or cancel a lot | Yes |

---

## 4. AI Intelligence (`/api/ai`)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/ai/classify-material` | Vision AI photo analysis & structured hazard response | No |
| `POST` | `/api/ai/estimate-price` | Compute transparent indicative valuation & explanation | No |
| `POST` | `/api/ai/chat` | Multilingual assistant (English, Hindi, Marathi) with RAG | No |
| `POST` | `/api/ai/analyze-transaction` | Execute risk monitor audit across transactions | No |

---

## 5. Recyclers (`/api/recyclers`)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/recyclers` | List recyclers (filters: verified, pickup_only) | No |
| `GET` | `/api/recyclers/{id}` | Facility profile & accepted buying rates | No |
| `PUT` | `/api/recyclers/{id}` | Update facility details | Recycler/Admin |
| `POST` | `/api/recyclers/rates` | Configure buying rates per kg for material categories | Recycler |

---

## 6. Recycler Recommendation Matching (`/api/matching`)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/matching/recommendations` | Haversine distance, verified status, rank & explanation | No |

---

## 7. Transactions & Traceability (`/api/transactions`)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/transactions` | Submit quotation or request pickup | Yes |
| `GET` | `/api/transactions` | List user or facility transactions | Yes |
| `GET` | `/api/transactions/{id}` | Specific transaction details & handover status | Yes |
| `PUT` | `/api/transactions/{id}/status` | Update transaction lifecycle status | Yes |

---

## 8. Digital Handovers (`/api/handovers`)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/handovers` | Log weighbridge verified physical weight & proof | Yes |
| `POST` | `/api/handovers/{id}/confirm` | Two-sided recycler signoff; finalizes payment | Yes |

---

## 9. Price Board & History (`/api/prices`)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/prices` | Benchmark rates and indicative spreads | No |
| `GET` | `/api/prices/history` | Historical price trends over time | No |

---

## 10. Administration & Governance (`/api/admin`)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/admin/dashboard` | Platform metrics, pending recyclers, anomalies | Admin |
| `GET` | `/api/admin/recyclers/pending` | List unverified facility registrations | Admin |
| `PUT` | `/api/admin/recyclers/{id}/verify` | Approve or reject recycler authorization | Admin |
| `GET` | `/api/admin/anomalies` | Transaction risk monitor alerts | Admin |

---

## 11. Natural Language Analytics (`/api/analytics`)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/analytics/overview` | Platform-wide totals & monthly volumes | No |
| `GET` | `/api/analytics/materials` | Scrap volume distribution per category | No |
| `POST` | `/api/analytics/ask` | Safe natural-language queries (Ask EcoScrap Analytics) | No |
