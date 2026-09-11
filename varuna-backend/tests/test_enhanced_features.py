"""
Integration & Regression Test Suite for Enhanced VARUNA Backend Features
Tests:
- Multilingual Discovery Feed (/api/v1/discovery/articles)
- In-situ Research Survey Data Upload (/api/v1/data/upload-survey)
- Dynamic Waypoint Route Solver (/api/v1/routes/calculate)
- Stateful Alert Dismissal (/api/v1/alerts/{id}/dismiss)
- Grounded AI Chat Assistant (/api/v1/ai/chat)
- Stateful User Registration (/api/v1/auth/register, /api/v1/auth/me)
"""

import sys
from pathlib import Path

# Add backend directory to sys.path
sys.path.insert(0, r'C:\Second Drive\Project VARUNA\varuna-backend')

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_discovery_articles():
    print("Testing Discovery Articles...")
    res = client.get("/api/v1/discovery/articles?category=all&language=EN")
    assert res.status_code == 200
    data = res.json()
    assert "articles" in data
    assert "discoveries" in data
    assert len(data["articles"]) >= 2
    assert len(data["discoveries"]) >= 2
    assert data["language"] == "EN"

    # Category filter
    res_pfz = client.get("/api/v1/discovery/articles?category=pfz")
    assert res_pfz.status_code == 200
    for a in res_pfz.json()["articles"]:
        assert a["category"] == "pfz"
    print("[PASS] Discovery feed endpoint passed")


def test_survey_data_upload():
    print("Testing In-Situ Survey Upload...")
    csv_payload = {
        "filename": "Station_12_CTD_Cast.csv",
        "csv_text": "depth_m,salinity_psu,temperature_c,turbidity_ntu\n10,32.4,28.8,14.2\n20,33.1,28.1,12.5\n30,34.0,26.5,8.0",
        "notes": "Research station 12 survey cast",
    }
    res = client.post("/api/v1/data/upload-survey", json=csv_payload)
    assert res.status_code == 200
    data = res.json()
    assert data["success"] is True
    assert data["records_count"] >= 3
    assert data["mean_salinity_psu"] > 30.0
    assert "dataset_id" in data
    print("[PASS] Survey upload endpoint passed")


def test_route_calculation():
    print("Testing Safe Route Calculation...")
    route_req = {
        "origin": {"latitude": 17.6868, "longitude": 83.2185},  # Vizag Port
        "destination": {"latitude": 17.4200, "longitude": 83.3800},  # Sector Alpha
    }
    res = client.post("/api/v1/routes/calculate", json=route_req)
    assert res.status_code == 200
    data = res.json()
    assert data["distance_nm"] > 0
    assert len(data["waypoints"]) >= 4
    # First waypoint should match origin
    assert abs(data["waypoints"][0]["latitude"] - 17.6868) < 0.01
    # Last waypoint should match destination
    assert abs(data["waypoints"][-1]["latitude"] - 17.4200) < 0.01
    print(f"[PASS] Safe route calculation passed (Distance: {data['distance_nm']} NM, Waypoints: {len(data['waypoints'])})")


def test_stateful_alert_dismissal():
    print("Testing Stateful Alert Dismissal...")
    # Fetch active alerts
    res1 = client.get("/api/v1/alerts/active?lat=17.38&lng=83.25")
    assert res1.status_code == 200
    initial_alerts = res1.json()
    assert len(initial_alerts) >= 1
    target_id = initial_alerts[0]["id"]

    # Dismiss alert
    res_dismiss = client.post(f"/api/v1/alerts/{target_id}/dismiss")
    assert res_dismiss.status_code == 200

    # Fetch active alerts again -> target alert should be dismissed
    res2 = client.get("/api/v1/alerts/active?lat=17.38&lng=83.25")
    assert res2.status_code == 200
    updated_alerts = res2.json()
    assert not any(a["id"] == target_id for a in updated_alerts)
    print(f"[PASS] Alert dismissal successfully filtered alert {target_id}")


def test_ai_chat():
    print("Testing AI Chat...")
    ai_req = {
        "message": "Is it safe to navigate to Sector Alpha today?",
        "currentLocation": {"latitude": 17.38, "longitude": 83.25},
    }
    res = client.post("/api/v1/ai/chat", json=ai_req)
    assert res.status_code == 200
    data = res.json()
    assert "message" in data
    assert data["message"]["sender"] == "varuna"
    assert len(data["message"]["text"]) > 10
    assert "groundedInsight" in data
    assert data["groundedInsight"] is not None
    print("[PASS] AI Chat copilot passed")


def test_user_registration_and_me():
    print("Testing User Registration and Profile...")
    reg_req = {
        "idToken": "mock-test-token-998",
        "displayName": "Captain Ananya Sharma",
        "role": "captain",
        "harborHomePort": "Paradip Pier 2",
        "licenseNumber": "IND-DG-PAR-9982",
    }
    res_reg = client.post("/api/v1/auth/register", json=reg_req)
    assert res_reg.status_code == 200
    user_data = res_reg.json()
    assert user_data["displayName"] == "Captain Ananya Sharma"
    assert user_data["licenseNumber"] == "IND-DG-PAR-9982"

    # Verify /auth/me returns this user for dev token
    res_me = client.get("/api/v1/auth/me", headers={"Authorization": "Bearer dev-token"})
    assert res_me.status_code == 200
    me_data = res_me.json()
    assert me_data["role"] == "captain"
    print("[PASS] User registration and profile test passed")


if __name__ == "__main__":
    print("Running Enhanced VARUNA Backend Features Test Suite...")
    test_discovery_articles()
    test_survey_data_upload()
    test_route_calculation()
    test_stateful_alert_dismissal()
    test_ai_chat()
    test_user_registration_and_me()
    print("\nALL ENHANCED TESTS PASSED PERFECTLY!")
