"""
Integration and unit tests for root and health endpoints.
"""
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_root_endpoint_status_code():
    """Verify GET / returns HTTP 200."""
    response = client.get("/")
    assert response.status_code == 200


def test_root_endpoint_payload():
    """Verify GET / returns valid service metadata and docs pointers."""
    response = client.get("/")
    assert response.status_code == 200
    payload = response.json()
    assert payload.get("service") == "VARUNA Marine Intelligence API"
    assert payload.get("version") == "1.0.0"
    assert payload.get("status") == "running"
    assert payload.get("docs_url") == "/docs"
    assert payload.get("api_v1") == "/api/v1"


def test_health_endpoint_status_code():
    """Verify GET /api/v1/health returns HTTP 200."""
    response = client.get("/api/v1/health")
    assert response.status_code == 200


def test_health_endpoint_response_structure():
    """
    Verify GET /api/v1/health conforms to the required structure:
    - success == True
    - data.status == "healthy"
    - message == "VARUNA API is healthy"
    """
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    payload = response.json()

    assert payload.get("success") is True
    assert "data" in payload
    assert isinstance(payload["data"], dict)
    assert payload["data"].get("status") == "healthy"
    assert payload.get("message") == "VARUNA API is healthy"
