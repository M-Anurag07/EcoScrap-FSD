import os
import sys
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
import random
from datetime import datetime, timezone, timedelta
from sqlalchemy.orm import Session
from backend.app.core.database import SessionLocal, Base, engine
from backend.app.core.security import get_password_hash
from backend.app.models.models import (
    User, Collector, Recycler, MaterialCategory, RecyclerRate,
    Lot, PriceHistory, Transaction, Handover, Payment, SafetyDocument
)

def seed_database():
    print("Initializing EcoScrap AI Demonstration Database...")
    Base.metadata.create_all(bind=engine)
    db: Session = SessionLocal()

    # Clear existing data cleanly if any
    try:
        db.query(Payment).delete()
        db.query(Handover).delete()
        db.query(Transaction).delete()
        db.query(Lot).delete()
        db.query(PriceHistory).delete()
        db.query(RecyclerRate).delete()
        db.query(SafetyDocument).delete()
        db.query(MaterialCategory).delete()
        db.query(Collector).delete()
        db.query(Recycler).delete()
        db.query(User).delete()
        db.commit()
    except Exception as e:
        db.rollback()
        print(f"Note during clear: {e}")

    # 1. Seed Material Categories
    categories_data = [
        {
            "name": "Printed Circuit Boards (PCBs)",
            "subcategory": "Class A Telecom & Server Motherboards",
            "hazard_level": "medium",
            "base_reference_price": 580.0,
            "description": "High-value FR4 multi-layer boards rich in gold, silver, copper, and palladium edge pins."
        },
        {
            "name": "Copper Cables",
            "subcategory": "Multi-strand Insulated Copper Wiring",
            "hazard_level": "low",
            "base_reference_price": 450.0,
            "description": "Industrial wiring, appliance cords, and power harness cables suitable for mechanical stripping."
        },
        {
            "name": "Lithium-ion Batteries",
            "subcategory": "18650 Cylindrical & Li-Po Pouch Cells",
            "hazard_level": "critical",
            "base_reference_price": 320.0,
            "description": "Rechargeable batteries containing critical materials such as cobalt, nickel, and lithium."
        },
        {
            "name": "LCD Panels",
            "subcategory": "TFT Display Units with LED/CCFL Backlights",
            "hazard_level": "medium",
            "base_reference_price": 140.0,
            "description": "Flat screen monitors and laptop panels with driver boards and polarizers."
        },
        {
            "name": "CRT Monitors and Televisions",
            "subcategory": "Vacuum Tubes with Lead Glass Funnels",
            "hazard_level": "high",
            "base_reference_price": 65.0,
            "description": "Legacy cathode ray displays requiring specialized lead smelting and hazardous phosphorus isolation."
        },
        {
            "name": "Electric Motors",
            "subcategory": "Single & Three-Phase Induction Motors",
            "hazard_level": "low",
            "base_reference_price": 190.0,
            "description": "Scrap fan, pump, and compressor units with dense copper stator windings and magnetic iron."
        },
        {
            "name": "Magnet-bearing Assemblies",
            "subcategory": "Hard Disk Drives (HDDs) & NdFeB Magnets",
            "hazard_level": "low",
            "base_reference_price": 280.0,
            "description": "Computer storage drives and high-strength neodymium magnets for rare-earth element extraction."
        },
        {
            "name": "Mixed Electronic Plastics",
            "subcategory": "ABS, Polycarbonate & Flame Retardant Casings",
            "hazard_level": "medium",
            "base_reference_price": 45.0,
            "description": "Printer casings, CPU shells, and monitor frames suited for polymer extrusion after BFR sorting."
        },
        {
            "name": "Computer Components",
            "subcategory": "CPUs, RAM Sticks & Heat Sinks",
            "hazard_level": "low",
            "base_reference_price": 850.0,
            "description": "Concentrated e-scrap with dense precious metal coatings on contact fingers."
        },
        {
            "name": "Other Electronic Waste",
            "subcategory": "Mixed Household Small Appliances",
            "hazard_level": "low",
            "base_reference_price": 85.0,
            "description": "Kettles, routers, chargers, and general e-scrap."
        }
    ]

    cat_map = {}
    for c_data in categories_data:
        cat = MaterialCategory(**c_data)
        db.add(cat)
        db.commit()
        db.refresh(cat)
        cat_map[cat.name] = cat

    # 2. Seed Users & Demo Accounts
    # Demo Admin
    admin_user = User(
        name="Sunil Sharma (Govt Verifier)",
        email="admin@ecoscrap.ai",
        password_hash=get_password_hash("Admin@123"),
        role="admin"
    )
    db.add(admin_user)

    # Demo Primary Collector
    collector_user = User(
        name="Ramesh Yadav (EcoCollector)",
        email="collector@ecoscrap.ai",
        password_hash=get_password_hash("Collector@123"),
        role="collector"
    )
    db.add(collector_user)

    # Demo Primary Recycler
    recycler_user = User(
        name="Dr. Anil Deshmukh (EcoGreen Recyclers)",
        email="recycler@ecoscrap.ai",
        password_hash=get_password_hash("Recycler@123"),
        role="recycler"
    )
    db.add(recycler_user)
    db.commit()

    # Collector Profile for Ramesh
    collector_ramesh = Collector(
        user_id=collector_user.id,
        preferred_language="hi",
        general_location="Dharavi Aggregator Hub, Mumbai",
        pin_hash=get_password_hash("1234")
    )
    db.add(collector_ramesh)

    # 4 Additional Collector Profiles (Total 5 Collectors)
    other_collectors_data = [
        ("Deepak Sawant", "deepak.collector@gmail.com", "mr", "Kurla West Scrap Market, Mumbai"),
        ("Sanjay Patil", "sanjay.patil@ecowaste.in", "mr", "Bhiwandi Aggregation Center, Thane"),
        ("Mohammad Altaf", "altaf.scrap@outlook.com", "hi", "Govandi Deonar Hub, Mumbai"),
        ("Prakash Jadhav", "prakash.jadhav@gmail.com", "mr", "Vashi APMC Electronic Yard, Navi Mumbai"),
    ]

    collector_objs = [collector_ramesh]
    for name, email, lang, loc in other_collectors_data:
        u = User(
            name=name,
            email=email,
            password_hash=get_password_hash("Collector@123"),
            role="collector"
        )
        db.add(u)
        db.commit()
        c = Collector(
            user_id=u.id,
            preferred_language=lang,
            general_location=loc,
            pin_hash=get_password_hash("1234")
        )
        db.add(c)
        db.commit()
        collector_objs.append(c)

    # Recycler Profile for Dr. Anil Deshmukh
    recycler_anil = Recycler(
        user_id=recycler_user.id,
        facility_name="EcoGreen Certified Metals & E-Waste Ltd",
        address="Plot C-14, TTC Industrial Area, MIDC Pawane, Navi Mumbai, Maharashtra 400705",
        latitude=19.0832,
        longitude=73.0118,
        authorization_number="MPCB/RO-HQ/E-WASTE/REG-2024-0089",
        authorization_status="verified",
        phone="+91 22 2768 9901",
        pickup_available=True,
        service_radius_km=45.0
    )
    db.add(recycler_anil)

    # 7 Additional Recycler Profiles (Total 8 Recyclers, 6 Verified, 2 Pending)
    other_recyclers_data = [
        {
            "name": "Vikram Mehta",
            "email": "vikram@maharashtrarecyclers.org",
            "facility": "Maharashtra Circular Hydrometallurgy Ltd",
            "address": "Gala 4, Koperkhairane MIDC Industrial Zone, Navi Mumbai",
            "lat": 19.1120, "lon": 73.0040,
            "auth_num": "CPCB-AUTH-MH-2023-412",
            "status": "verified",
            "phone": "+91 98201 11234",
            "pickup": True, "radius": 50.0
        },
        {
            "name": "Kavita Rao",
            "email": "kavita@swachhmetalsecology.com",
            "facility": "Swachh Bharat Copper & Cable Smelters",
            "address": "Survey 112, Mankhurd Link Road, Govandi East, Mumbai",
            "lat": 19.0560, "lon": 72.9320,
            "auth_num": "CPCB-AUTH-MH-2024-118",
            "status": "verified",
            "phone": "+91 98334 55678",
            "pickup": True, "radius": 30.0
        },
        {
            "name": "Rajendra Shinde",
            "email": "rajendra@sahyadribattery.in",
            "facility": "Sahyadri Advanced Li-ion Clean Recovery",
            "address": "Plot 88, Patalganga Industrial Area, Khalapur, Raigad",
            "lat": 18.8920, "lon": 73.1530,
            "auth_num": "CPCB-AUTH-BAT-2024-05",
            "status": "verified",
            "phone": "+91 99200 44321",
            "pickup": True, "radius": 75.0
        },
        {
            "name": "Amit Parekh",
            "email": "amit@greencircuittech.com",
            "facility": "GreenCircuit E-Waste Refinery Pvt Ltd",
            "address": "Phase II, Dombivli East MIDC, Thane",
            "lat": 19.2150, "lon": 73.1040,
            "auth_num": "MPCB/RO-TH/E-WASTE/REG-2023-11",
            "status": "verified",
            "phone": "+91 98199 88776",
            "pickup": False, "radius": 25.0
        },
        {
            "name": "Farhan Qureshi",
            "email": "farhan@bhiwandirecovery.com",
            "facility": "Apex Motor & Magnet Shredders",
            "address": "Bhiwandi Bypass Logistics Hub, Anjur Phata, Thane",
            "lat": 19.2810, "lon": 73.0520,
            "auth_num": "CPCB-AUTH-MH-2024-302",
            "status": "verified",
            "phone": "+91 97690 33445",
            "pickup": True, "radius": 40.0
        },
        {
            "name": "Gaurav Singhal",
            "email": "gaurav@singhalecoplastic.in",
            "facility": "PolymerReclaim Secondary Processors",
            "address": "Gala 18, Waliv Naka, Vasai East, Palghar",
            "lat": 19.3920, "lon": 72.8430,
            "auth_num": "APPL-PENDING-2026-904",
            "status": "pending",  # Pending verification (Section 3 requirement)
            "phone": "+91 98210 99881",
            "pickup": True, "radius": 35.0
        },
        {
            "name": "Ashok Kadam",
            "email": "ashok@kadame-smelters.com",
            "facility": "Kadam Industrial Precious Smelting Unit",
            "address": "Ambewadi, Chakan Phase 3, Pune",
            "lat": 18.7510, "lon": 73.8120,
            "auth_num": "APPL-PENDING-2026-771",
            "status": "pending",  # Pending verification
            "phone": "+91 98900 12345",
            "pickup": False, "radius": 60.0
        }
    ]

    recycler_objs = [recycler_anil]
    for r_info in other_recyclers_data:
        u = User(
            name=r_info["name"],
            email=r_info["email"],
            password_hash=get_password_hash("Recycler@123"),
            role="recycler"
        )
        db.add(u)
        db.commit()
        r = Recycler(
            user_id=u.id,
            facility_name=r_info["facility"],
            address=r_info["address"],
            latitude=r_info["lat"],
            longitude=r_info["lon"],
            authorization_number=r_info["auth_num"],
            authorization_status=r_info["status"],
            phone=r_info["phone"],
            pickup_available=r_info["pickup"],
            service_radius_km=r_info["radius"]
        )
        db.add(r)
        db.commit()
        recycler_objs.append(r)

    # 3. Seed Recycler Rates for accepted materials
    all_categories = list(cat_map.values())
    for r in recycler_objs:
        for c in all_categories:
            # Vary rates slightly (+/- 8%) around base reference price
            variance = random.uniform(0.92, 1.08)
            rate_val = round(c.base_reference_price * variance, 2)
            rr = RecyclerRate(
                recycler_id=r.id,
                category_id=c.id,
                rate_per_kg=rate_val
            )
            db.add(rr)
    db.commit()

    # 4. Seed Historical Price Records (Section 15 & 18)
    now = datetime.now(timezone.utc)
    for c in all_categories:
        for days_ago in [60, 45, 30, 20, 10, 2]:
            dt = now - timedelta(days=days_ago)
            factor = 1.0 + random.uniform(-0.06, 0.08)
            price = round(c.base_reference_price * factor, 2)
            ph = PriceHistory(
                category_id=c.id,
                location="Mumbai MMR, India",
                date=dt,
                buying_price=price,
                quoted_price=round(price * 1.02, 2),
                unit="kg",
                recycler_id=recycler_objs[0].id,
                source_type="reference_market" if days_ago > 20 else "completed_transaction"
            )
            db.add(ph)
    db.commit()

    # 5. Seed 16 Sample Scrap Lots (Section 18 requirement: At least 15 sample scrap lots)
    sample_lots_data = [
        (1, "Printed Circuit Boards (PCBs)", 14.5, "Class A server motherboards sorted and depotted", "good", 19.0410, 72.8530, "available"),
        (1, "Copper Cables", 28.0, "Multi-strand heavy industrial copper wires with PVC sheathing", "good", 19.0410, 72.8530, "completed"),
        (1, "Lithium-ion Batteries", 8.2, "18650 packs from power tools and e-bikes, insulated terminals", "fair", 19.0410, 72.8530, "pickup_scheduled"),
        (2, "Copper Cables", 45.0, "High-purity peeled domestic cables and flexible ribbons", "good", 19.0650, 72.8800, "completed"),
        (2, "LCD Panels", 18.0, "Assorted 21-inch computer display panels, frames intact", "fair", 19.0650, 72.8800, "offers_received"),
        (2, "Printed Circuit Boards (PCBs)", 7.8, "Mixed green computer boards and power inverter PCBs", "mixed", 19.0650, 72.8800, "available"),
        (3, "Electric Motors", 35.0, "Washing machine and water pump scrap induction motors", "fair", 19.2900, 73.0600, "completed"),
        (3, "Magnet-bearing Assemblies", 12.0, "Seagate and WD hard drives with rare-earth magnets", "good", 19.2900, 73.0600, "available"),
        (3, "Mixed Electronic Plastics", 50.0, "De-shelled PC casing plastic and printer covers", "fair", 19.2900, 73.0600, "available"),
        (4, "CRT Monitors and Televisions", 42.0, "Two intact 21-inch CRT display units with neck coils", "damaged", 19.0550, 72.9300, "handed_over"),
        (4, "Computer Components", 6.5, "Intel and AMD processors and RAM modules with gold contacts", "good", 19.0550, 72.9300, "completed"),
        (4, "Lithium-ion Batteries", 12.0, "Electric scooter battery module packs", "good", 19.0550, 72.9300, "offers_received"),
        (5, "Printed Circuit Boards (PCBs)", 22.0, "Telecom exchange cards with high precious metal yield", "good", 19.0750, 72.9980, "available"),
        (5, "Copper Cables", 15.0, "Insulated copper coaxial cables and wiring harnesses", "fair", 19.0750, 72.9980, "available"),
        (5, "Electric Motors", 60.0, "Heavy industrial ceiling fan and cooler motor scrap", "good", 19.0750, 72.9980, "completed"),
        (1, "Other Electronic Waste", 25.0, "Assorted discarded household electronics, adapters, cables", "mixed", 19.0410, 72.8530, "available")
    ]

    lot_objs = []
    for idx, (col_idx, cat_name, wt, desc, cond, lat, lon, st) in enumerate(sample_lots_data, start=1):
        cat = cat_map[cat_name]
        val = round(wt * cat.base_reference_price, 2)
        lot = Lot(
            lot_ref=f"LOT-2026-{1000 + idx}",
            collector_id=collector_objs[col_idx - 1].id,
            category_id=cat.id,
            description=desc,
            image_path=None,
            weight_kg=wt,
            condition=cond,
            latitude=lat,
            longitude=lon,
            estimated_value=val,
            status=st,
            ai_classification=f'{{"confidence": 0.94, "category": "{cat_name}", "suggested_rate": {cat.base_reference_price}}}',
            created_at=now - timedelta(days=random.randint(1, 20))
        )
        db.add(lot)
        db.commit()
        db.refresh(lot)
        lot_objs.append(lot)

    # 6. Seed Sample Quotations, Completed & Pending Transactions & Handovers (Section 11 & 18)
    # Txn 1: Completed Copper Cables (Lot index 1, 28kg)
    t1 = Transaction(
        lot_id=lot_objs[1].id,
        recycler_id=recycler_objs[0].id,
        quoted_price=460.0,
        final_price=round(28.0 * 460.0, 2),
        payment_status="completed",
        transaction_status="completed",
        created_at=now - timedelta(days=12)
    )
    db.add(t1)
    db.commit()
    db.refresh(t1)

    h1 = Handover(
        transaction_id=t1.id,
        reference_number="HND-2026-88239",
        photograph_path="/uploads/demo_scale_receipt.jpg",
        confirmed_weight=28.0,
        timestamp=now - timedelta(days=11),
        latitude=19.0410,
        longitude=72.8530,
        recycler_confirmation=True
    )
    db.add(h1)

    p1 = Payment(
        transaction_id=t1.id,
        amount=t1.final_price,
        payment_method="cash",
        payment_status="completed",
        paid_at=now - timedelta(days=11)
    )
    db.add(p1)

    # Txn 2: Completed High Purity Copper (Lot index 3, 45kg)
    t2 = Transaction(
        lot_id=lot_objs[3].id,
        recycler_id=recycler_objs[2].id,
        quoted_price=455.0,
        final_price=round(45.0 * 455.0, 2),
        payment_status="completed",
        transaction_status="completed",
        created_at=now - timedelta(days=8)
    )
    db.add(t2)
    db.commit()
    db.refresh(t2)

    h2 = Handover(
        transaction_id=t2.id,
        reference_number="HND-2026-44102",
        photograph_path="/uploads/demo_scale_receipt.jpg",
        confirmed_weight=45.2,
        timestamp=now - timedelta(days=7),
        latitude=19.0650,
        longitude=72.8800,
        recycler_confirmation=True
    )
    db.add(h2)

    p2 = Payment(
        transaction_id=t2.id,
        amount=t2.final_price,
        payment_method="upi",
        payment_status="completed",
        paid_at=now - timedelta(days=7)
    )
    db.add(p2)

    # Txn 3: Pickup Scheduled for Li-ion Batteries (Lot index 2, 8.2kg)
    t3 = Transaction(
        lot_id=lot_objs[2].id,
        recycler_id=recycler_objs[3].id,
        quoted_price=330.0,
        final_price=round(8.2 * 330.0, 2),
        payment_status="pending",
        transaction_status="pickup_scheduled",
        created_at=now - timedelta(days=2)
    )
    db.add(t3)

    # Txn 4: Handed Over CRT Displays (Lot index 9, 42kg)
    t4 = Transaction(
        lot_id=lot_objs[9].id,
        recycler_id=recycler_objs[1].id,
        quoted_price=70.0,
        final_price=round(42.0 * 70.0, 2),
        payment_status="pending",
        transaction_status="handed_over",
        created_at=now - timedelta(days=3)
    )
    db.add(t4)
    db.commit()
    db.refresh(t4)

    h4 = Handover(
        transaction_id=t4.id,
        reference_number="HND-2026-66319",
        photograph_path=None,
        confirmed_weight=42.0,
        timestamp=now - timedelta(days=1),
        latitude=19.0550,
        longitude=72.9300,
        recycler_confirmation=False
    )
    db.add(h4)

    # Txn 5: Completed CPUs and RAM modules (Lot index 10, 6.5kg)
    t5 = Transaction(
        lot_id=lot_objs[10].id,
        recycler_id=recycler_objs[0].id,
        quoted_price=880.0,
        final_price=round(6.5 * 880.0, 2),
        payment_status="completed",
        transaction_status="completed",
        created_at=now - timedelta(days=5)
    )
    db.add(t5)
    db.commit()
    db.refresh(t5)

    h5 = Handover(
        transaction_id=t5.id,
        reference_number="HND-2026-77821",
        photograph_path="/uploads/demo_scale_receipt.jpg",
        confirmed_weight=6.5,
        timestamp=now - timedelta(days=4),
        latitude=19.0550,
        longitude=72.9300,
        recycler_confirmation=True
    )
    db.add(h5)

    p5 = Payment(
        transaction_id=t5.id,
        amount=t5.final_price,
        payment_method="cash",
        payment_status="completed",
        paid_at=now - timedelta(days=4)
    )
    db.add(p5)

    # 7. Seed Safety Guidelines (Section 9 & 18)
    safety_docs = [
        {
            "title": "Safe Handling & Storage of Lithium-ion Batteries",
            "material_category": "Lithium-ion Batteries",
            "hazard_level": "critical",
            "source": "CPCB E-Waste Management Rules & Fire Safety Standard 2022",
            "content": (
                "1. TERMINAL INSULATION: Immediately tape all positive and negative terminals with non-conductive electrical tape.\n"
                "2. FIRE RETARDANT STORAGE: Store batteries inside a dedicated dry sand bucket or metal bin equipped with a flame-arresting lid.\n"
                "3. CRUSH & PUNCTURE PREVENTION: Never compress, strike, or puncture battery cells. Swollen or leaking batteries emit toxic HF gas and are susceptible to explosive thermal runaway.\n"
                "4. TEMPERATURE CONTROL: Keep stored lots away from direct sunlight, open flames, and ambient temperatures exceeding 45°C.\n"
                "5. AUTHORIZED HANDOVER ONLY: Handover exclusively to CPCB registered recyclers with specialized inert shredding systems."
            )
        },
        {
            "title": "CRT Monitor Handling and Implosion Safeguards",
            "material_category": "CRT Monitors and Televisions",
            "hazard_level": "high",
            "source": "Ministry of Environment, Forest and Climate Change (MoEFCC)",
            "content": (
                "1. VACUUM IMPLOSION RISK: The cathode ray tube is maintained under deep vacuum. Never scratch, strike, or drop the glass envelope.\n"
                "2. LEAD CONTAMINATION: CRT funnel glass contains up to 22% lead oxide. Do not break open or pulverize glass in informal workshops.\n"
                "3. TOXIC PHOSPHOR COATING: The inner faceplate is coated with cadmium and zinc phosphor powders. Inhaling dust causes chronic respiratory damage.\n"
                "4. PPE REQUIREMENTS: Always wear heavy-duty eye protection, leather gauntlets, and an N95 dust mask when lifting.\n"
                "5. TRANSFER MANDATE: Transfer unbroken CRT shells directly to registered lead smelters for flux recovery."
            )
        },
        {
            "title": "Printed Circuit Boards: Anti-Dumping & Chemical Safety",
            "material_category": "Printed Circuit Boards (PCBs)",
            "hazard_level": "medium",
            "source": "Central Pollution Control Board Guidelines for Environmentally Sound Management",
            "content": (
                "1. STRICT BAN ON ACID LEACHING: Open pit aqua regia acid boiling or cyanide leaching of PCBs is strictly banned and illegal under Indian Environmental Law.\n"
                "2. NO OPEN BURNING: Open flame desoldering generates dangerous brominated dioxins and lead solder fumes.\n"
                "3. DRY SEGREGATION: Separate electrolytic capacitors and coin-cell batteries from motherboards before bulk lot consolidation.\n"
                "4. MOISTURE PROTECTION: Store boards under waterproof tarpaulins to prevent toxic run-off of tin, lead, and antimony salts into groundwater."
            )
        },
        {
            "title": "Copper Cables: Mechanical Stripping Protocols",
            "material_category": "Copper Cables",
            "hazard_level": "low",
            "source": "Maharashtra Pollution Control Board (MPCB) Scrap Circular",
            "content": (
                "1. ZERO BURNING POLICY: Open burning of PVC/lead cable insulation emits cancer-causing polychlorinated dibenzodioxins.\n"
                "2. MECHANICAL GRANULATION: Use automated mechanical cable strippers or granulating blades to peel copper cleanly.\n"
                "3. GLOVE PROTECTION: Use cut-resistant Grade 5 kevlar gloves to avoid lacerations from sharp steel armor or frayed multi-strand wires.\n"
                "4. DRY COILS: Maintain coiled bundles off bare ground to prevent oxidation and value depreciation."
            )
        },
        {
            "title": "LCD & Flat Panel Display Handling Guidelines",
            "material_category": "LCD Panels",
            "hazard_level": "medium",
            "source": "Bureau of Indian Standards (BIS) Electronic Waste Directives",
            "content": (
                "1. MERCURY LAMP CAUTION: Older LCD backlights contain cold cathode fluorescent lamps (CCFL) filled with mercury vapor. Do not crush panel edges.\n"
                "2. GLASS SHARD HAZARD: Thin tempered LCD substrate breaks into sharp slivers. Always wear safety goggles and puncture-resistant work gloves.\n"
                "3. INDIUM RECOVERY: Handover unbroken display panels to authorized hydrometallurgy facilities to preserve high-value Indium Tin Oxide (ITO) films."
            )
        }
    ]

    for s_doc in safety_docs:
        sd = SafetyDocument(**s_doc)
        db.add(sd)

    db.commit()
    db.close()
    print("EcoScrap AI Demonstration Database successfully seeded with 16 lots, 8 recyclers, 5 collectors, transactions, and CPCB safety guides!")

if __name__ == "__main__":
    seed_database()
