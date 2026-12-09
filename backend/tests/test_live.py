import os
import sys
import time
import threading
import urllib.request
import json

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))
import uvicorn
from backend.app.main import app

def run_server():
    config = uvicorn.Config(app, host="127.0.0.1", port=8008, log_level="warning")
    server = uvicorn.Server(config)
    server.run()

if __name__ == "__main__":
    t = threading.Thread(target=run_server, daemon=True)
    t.start()
    time.sleep(2)

    try:
        # 1. Root
        req = urllib.request.urlopen("http://127.0.0.1:8008/")
        data = json.loads(req.read().decode())
        print("Root response:", data)
        assert data["project"] == "EcoScrap AI"

        # 2. Prices
        req = urllib.request.urlopen("http://127.0.0.1:8008/api/prices")
        prices = json.loads(req.read().decode())
        print(f"Prices response: {len(prices)} categories loaded")
        assert len(prices) >= 8

        # 3. Lots
        req = urllib.request.urlopen("http://127.0.0.1:8008/api/lots")
        lots = json.loads(req.read().decode())
        print(f"Lots response: {len(lots)} lots loaded")
        assert len(lots) >= 15

        # 4. Matching recommendations
        post_data = json.dumps({"category_id": 1, "weight_kg": 20.0}).encode('utf-8')
        m_req = urllib.request.Request("http://127.0.0.1:8008/api/matching/recommendations", data=post_data, headers={'Content-Type': 'application/json'})
        m_res = json.loads(urllib.request.urlopen(m_req).read().decode())
        print(f"Matching recommendations: {len(m_res)} verified recyclers matched (Top: {m_res[0]['facility_name']})")

        # 5. Multilingual Chat
        chat_data = json.dumps({"message": "Mere paas 5 kilo copper wire hai", "language": "hi"}).encode('utf-8')
        c_req = urllib.request.Request("http://127.0.0.1:8008/api/ai/chat", data=chat_data, headers={'Content-Type': 'application/json'})
        c_res = json.loads(urllib.request.urlopen(c_req).read().decode())
        print("Chat response received (length:", len(c_res["reply"]), ")")

        # 6. Admin Analytics Natural Language
        ask_data = json.dumps({"query": "Which material has the highest transaction volume?"}).encode('utf-8')
        a_req = urllib.request.Request("http://127.0.0.1:8008/api/analytics/ask", data=ask_data, headers={'Content-Type': 'application/json'})
        a_res = json.loads(urllib.request.urlopen(a_req).read().decode())
        print("Analytics Ask response:", a_res["answer"])

        print("\nSUCCESS: All live HTTP endpoints verified and working perfectly!")
    except Exception as e:
        print("Error during test:", e)
        sys.exit(1)
