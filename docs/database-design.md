# EcoScrap AI — Relational Database Architecture

EcoScrap AI uses a normalized relational data model (SQLAlchemy 2.0 with SQLite development fallback and full PostgreSQL production support).

## Entity Relationship Overview

```mermaid
erDiagram
    USERS ||--o| COLLECTORS : "has profile"
    USERS ||--o| RECYCLERS : "has facility"
    COLLECTORS ||--o{ LOTS : "creates"
    MATERIAL_CATEGORIES ||--o{ LOTS : "categorizes"
    MATERIAL_CATEGORIES ||--o{ RECYCLER_RATES : "priced by"
    RECYCLERS ||--o{ RECYCLER_RATES : "offers"
    RECYCLERS ||--o{ TRANSACTIONS : "buys"
    LOTS ||--o{ TRANSACTIONS : "subject of"
    TRANSACTIONS ||--o| HANDOVERS : "physical transfer"
    TRANSACTIONS ||--o| PAYMENTS : "reconciles"
    MATERIAL_CATEGORIES ||--o{ PRICE_HISTORY : "tracks"
```

## Tables & Schema Specifications

### 1. `users`
- `id`: Integer, Primary Key, Auto-increment
- `name`: String(255), Not Null
- `email`: String(255), Unique, Indexed, Not Null
- `password_hash`: String(255), Bcrypt hash, Not Null
- `role`: String(50), Enum ('collector', 'recycler', 'admin')
- `created_at`: DateTime (UTC)

### 2. `collectors`
- `id`: Integer, Primary Key
- `user_id`: Integer, ForeignKey(`users.id`), Unique, OnDelete Cascade
- `preferred_language`: String(10), Default 'en' ('en', 'hi', 'mr')
- `general_location`: String(255) (e.g. 'Dharavi Hub, Mumbai')
- `pin_hash`: String(255), Nullable (Quick PIN login)
- `created_at`: DateTime (UTC)

### 3. `recyclers`
- `id`: Integer, Primary Key
- `user_id`: Integer, ForeignKey(`users.id`), Unique, OnDelete Cascade
- `facility_name`: String(255), Not Null
- `address`: String(500), Not Null
- `latitude`: Float, Nullable
- `longitude`: Float, Nullable
- `authorization_number`: String(100), Nullable (CPCB / SPCB license)
- `authorization_status`: String(50), Default 'pending' ('verified', 'pending', 'rejected')
- `phone`: String(50), Nullable
- `pickup_available`: Boolean, Default True
- `service_radius_km`: Float, Default 25.0
- `created_at`: DateTime (UTC)

### 4. `material_categories`
- `id`: Integer, Primary Key
- `name`: String(255), Unique, Not Null
- `subcategory`: String(255), Nullable
- `hazard_level`: String(50), Default 'low' ('low', 'medium', 'high', 'critical')
- `description`: Text
- `base_reference_price`: Float (INR/kg benchmark)

### 5. `recycler_rates`
- `id`: Integer, Primary Key
- `recycler_id`: Integer, ForeignKey(`recyclers.id`), OnDelete Cascade
- `category_id`: Integer, ForeignKey(`material_categories.id`), OnDelete Cascade
- `rate_per_kg`: Float, Not Null
- `updated_at`: DateTime (UTC)

### 6. `lots`
- `id`: Integer, Primary Key
- `lot_ref`: String(50), Unique, Indexed (e.g. 'LOT-2026-1001')
- `collector_id`: Integer, ForeignKey(`collectors.id`), OnDelete Cascade
- `category_id`: Integer, ForeignKey(`material_categories.id`)
- `description`: Text, Nullable
- `image_path`: String(500), Nullable
- `weight_kg`: Float, Not Null
- `condition`: String(50), Default 'fair' ('good', 'fair', 'mixed', 'damaged')
- `latitude`: Float, Nullable
- `longitude`: Float, Nullable
- `estimated_value`: Float, Computed via Pricing Engine
- `status`: String(50), Default 'available'
- `ai_classification`: Text, Nullable (Structured JSON from Vision AI)
- `created_at`: DateTime (UTC)

### 7. `price_history`
- `id`: Integer, Primary Key
- `category_id`: Integer, ForeignKey(`material_categories.id`)
- `location`: String(100), Default 'Mumbai MMR, India'
- `date`: DateTime (UTC)
- `buying_price`: Float, Not Null
- `quoted_price`: Float, Nullable
- `unit`: String(20), Default 'kg'
- `recycler_id`: Integer, ForeignKey(`recyclers.id`), Nullable
- `source_type`: String(50) ('reference_market', 'recycler_offer', 'completed_transaction')

### 8. `transactions`
- `id`: Integer, Primary Key
- `lot_id`: Integer, ForeignKey(`lots.id`), OnDelete Cascade
- `recycler_id`: Integer, ForeignKey(`recyclers.id`)
- `quoted_price`: Float (Agreed rate/kg)
- `final_price`: Float (Total calculated payout)
- `payment_status`: String(50), Default 'pending' ('pending', 'completed')
- `transaction_status`: String(50), Default 'quotation_submitted'
- `created_at`: DateTime (UTC)

### 9. `handovers`
- `id`: Integer, Primary Key
- `transaction_id`: Integer, ForeignKey(`transactions.id`), Unique, OnDelete Cascade
- `reference_number`: String(100), Unique, Indexed (e.g. 'HND-2026-88239')
- `photograph_path`: String(500), Nullable (Weighbridge scale slip)
- `confirmed_weight`: Float, Scale reading
- `timestamp`: DateTime (UTC)
- `latitude`: Float, Nullable
- `longitude`: Float, Nullable
- `recycler_confirmation`: Boolean, Default False

### 10. `payments`
- `id`: Integer, Primary Key
- `transaction_id`: Integer, ForeignKey(`transactions.id`), Unique, OnDelete Cascade
- `amount`: Float, Not Null
- `payment_method`: String(50), Default 'cash' ('cash', 'upi', 'bank_transfer')
- `payment_status`: String(50), Default 'pending'
- `paid_at`: DateTime (UTC), Nullable

### 11. `safety_documents`
- `id`: Integer, Primary Key
- `title`: String(255), Not Null
- `material_category`: String(255), Not Null
- `content`: Text, Not Null
- `source`: String(255), CPCB Guidelines
- `hazard_level`: String(50), Default 'medium'
- `updated_at`: DateTime (UTC)
