import os
import sys
import asyncio
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))
import httpx
from backend.app.main import app

async def run_tests():
    print("Running EcoScrap AI API Test Suite...")
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        # 1. Root
        r = await client.get("/")
        assert r.status_code == 200, f"Root failed: {r.text}"
        assert r.json()["project"] == "EcoScrap AI"
        print("✓ Root endpoint passed")

        # 2. Login Admin
        r = await client.post("/api/auth/login", json={
            "email": "admin@ecoscrap.ai",
            "password": "Admin@123"
        })
        assert r.status_code == 200, f"Admin login failed: {r.text}"
        admin_data = r.json()
        assert "access_token" in admin_data
        assert admin_data["user"]["role"] == "admin"
        admin_token = admin_data["access_token"]
        print("✓ Admin login passed")

        # 3. Login Collector
        r = await client.post("/api/auth/login", json={
            "email": "collector@ecoscrap.ai",
            "password": "Collector@123"
        })
        assert r.status_code == 200, f"Collector login failed: {r.text}"
        collector_token = r.json()["access_token"]
        print("✓ Collector login passed")

        # 4. Prices
        r = await client.get("/api/prices")
        assert r.status_code == 200, f"Prices failed: {r.text}"
        assert len(r.json()) >= 8
        print("✓ Price Board endpoint passed (Categories:", len(r.json()), ")")

        # 5. Lots
        r = await client.get("/api/lots")
        assert r.status_code == 200, f"Lots failed: {r.text}"
        assert len(r.json()) >= 15
        print("✓ Scrap Lots endpoint passed (Total lots:", len(r.json()), ")")

        # 6. Recyclers
        r = await client.get("/api/recyclers")
        assert r.status_code == 200, f"Recyclers failed: {r.text}"
        assert len(r.json()) >= 8
        print("✓ Recyclers endpoint passed (Facilities:", len(r.json()), ")")

        # 7. AI Price Estimation
        r = await client.post("/api/ai/estimate-price", json={
            "category_id": 1,
            "weight_kg": 15.0
        })
        assert r.status_code == 200, f"AI price estimation failed: {r.text}"
        est = r.json()
        assert est["estimated_value"] > 0
        print(f"✓ AI Price Engine passed (Estimated 15kg PCB: ₹{est['estimated_value']:,.2f})")

        # 8. Recycler Matching Engine
        r = await client.post("/api/matching/recommendations", json={
            "category_id": 1,
            "weight_kg": 15.0
        })
        assert r.status_code == 200, f"Matching failed: {r.text}"
        matches = r.json()
        assert len(matches) > 0
        assert matches[0]["authorization_status"] == "verified"
        print(f"✓ Recycler Recommendation Engine passed (Top match: {matches[0]['facility_name']})")

        # 9. AI Multilingual Assistant
        r = await client.post("/api/ai/chat", json={
            "message": "Mere paas 5 kilo copper cables hai, iska kitna paisa milega?",
            "language": "hi"
        })
        assert r.status_code == 200, f"AI chat failed: {r.text}"
        assert len(r.json()["reply"]) > 20
        print("✓ Multilingual AI Chat passed (Hindi/Marathi response generated)")

        # 10. Analytics Natural Language Query
        r = await client.post("/api/analytics/ask", json={
            "query": "Which material has the highest transaction volume?"
        })
        assert r.status_code == 200, f"Analytics ask failed: {r.text}"
        assert "answer" in r.json()
        print(f"✓ Natural Language Analytics passed ({r.json()['answer'][:60]}...)")

        # 11. Transaction Risk Monitor
        r = await client.get("/api/admin/anomalies", headers={"Authorization": f"Bearer {admin_token}"})
        assert r.status_code == 200, f"Anomalies failed: {r.text}"
        print(f"✓ Transaction Risk Monitor passed ({r.json()['count']} risk alerts flagged)")

    print("\n🎉 ALL 11 END-TO-END BACKEND TESTS PASSED SUCCESSFULLY! 🎉")

if __name__ == "__main__":
    asyncio.run(run_tests())
