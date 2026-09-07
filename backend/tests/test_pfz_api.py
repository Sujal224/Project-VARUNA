"""
Integration tests for PFZ API endpoints (/api/v1/pfz).
Verifies route contracts, X-Cache headers, 404 responses, and strict data integrity.
"""
from datetime import datetime, timezone
from unittest.mock import AsyncMock, MagicMock
import pytest
from fastapi.testclient import TestClient

from app.api.v1.pfz import get_pfz_service
from app.core.cache import InMemoryTTLCache
from app.main import app
from app.schemas.pfz import AdvisoryStatus, PfzAdvisory
from app.schemas.provenance import DataType
from app.services.pfz_service import PfzService

client = TestClient(app)


def create_sample_advisory(advisory_id: str = "incois-ap-vizag-01") -> PfzAdvisory:
    """Helper creating an official PfzAdvisory model."""
    return PfzAdvisory(
        advisory_id=advisory_id,
        sector="Andhra Pradesh",
        landing_centre="Visakhapatnam Fishing Harbour",
        landing_centre_id="flc-in-ap-01",
        coordinates={"latitude": 17.6868, "longitude": 83.2185},
        boundary_polygon=None,
        distance_km=26.3,
        distance_nm=14.2,
        bearing_deg=124.0,
        direction_text="ESE",
        depth_meters=64.0,
        target_fishery="Pelagic",
        issued_at=datetime(2026, 9, 8, 6, 0, tzinfo=timezone.utc),
        valid_from=datetime(2026, 9, 8, 6, 0, tzinfo=timezone.utc),
        valid_until=datetime(2026, 9, 10, 18, 0, tzinfo=timezone.utc),
        status=AdvisoryStatus.ACTIVE,
        narrative="Favourable pelagic aggregation zone along the 60-80m depth contour.",
        provenance={
            "source": "incois",
            "retrieved_at": datetime(2026, 9, 8, 8, 0, tzinfo=timezone.utc),
            "observed_at": None,
            "valid_at": datetime(2026, 9, 8, 6, 0, tzinfo=timezone.utc),
            "data_type": DataType.ADVISORY,
            "confidence": None,
        },
    )


def test_get_pfz_advisories_success_and_cache_headers():
    """Verifies that listing advisories succeeds and propagates X-Cache: MISS then HIT."""
    mock_repo = MagicMock()
    mock_repo.list_advisories = AsyncMock(return_value=[create_sample_advisory("adv-01")])

    cache = InMemoryTTLCache(max_size=10, default_ttl_seconds=3600.0)
    test_service = PfzService(repository=mock_repo, cache=cache)
    app.dependency_overrides[get_pfz_service] = lambda: test_service

    # First request -> MISS
    response_1 = client.get("/api/v1/pfz/advisories?sector=Andhra%20Pradesh")
    assert response_1.status_code == 200
    assert response_1.headers.get("X-Cache") == "MISS"
    data_1 = response_1.json()
    assert data_1["success"] is True
    assert data_1["data"]["total_count"] == 1
    assert data_1["data"]["advisories"][0]["advisory_id"] == "adv-01"

    # Second request -> HIT
    response_2 = client.get("/api/v1/pfz/advisories?sector=Andhra%20Pradesh")
    assert response_2.status_code == 200
    assert response_2.headers.get("X-Cache") == "HIT"
    data_2 = response_2.json()
    assert data_2["data"]["total_count"] == 1


def test_get_pfz_advisories_query_filters():
    """Verifies that query parameters are correctly forwarded to the service."""
    mock_repo = MagicMock()
    mock_repo.list_advisories = AsyncMock(return_value=[])

    cache = InMemoryTTLCache(max_size=10, default_ttl_seconds=3600.0)
    test_service = PfzService(repository=mock_repo, cache=cache)
    app.dependency_overrides[get_pfz_service] = lambda: test_service

    response = client.get(
        "/api/v1/pfz/advisories?sector=Kerala&landing_centre_id=flc-in-kl-01&status=active&limit=15"
    )
    assert response.status_code == 200
    mock_repo.list_advisories.assert_awaited_once_with(
        sector="Kerala",
        landing_centre_id="flc-in-kl-01",
        status=AdvisoryStatus.ACTIVE,
        limit=15,
    )


def test_get_pfz_advisories_invalid_limit():
    """Verifies that limit validation rejects values outside 1-100."""
    mock_repo = MagicMock()
    cache = InMemoryTTLCache(max_size=10, default_ttl_seconds=3600.0)
    test_service = PfzService(repository=mock_repo, cache=cache)
    app.dependency_overrides[get_pfz_service] = lambda: test_service

    response_zero = client.get("/api/v1/pfz/advisories?limit=0")
    assert response_zero.status_code == 422

    response_high = client.get("/api/v1/pfz/advisories?limit=101")
    assert response_high.status_code == 422



def test_get_pfz_advisory_by_id_success():
    """Verifies retrieving a specific advisory by ID returns 200 and X-Cache headers."""
    mock_repo = MagicMock()
    mock_repo.get_by_id = AsyncMock(return_value=create_sample_advisory("incois-ap-vizag-01"))

    cache = InMemoryTTLCache(max_size=10, default_ttl_seconds=3600.0)
    test_service = PfzService(repository=mock_repo, cache=cache)
    app.dependency_overrides[get_pfz_service] = lambda: test_service

    response_1 = client.get("/api/v1/pfz/advisories/incois-ap-vizag-01")
    assert response_1.status_code == 200
    assert response_1.headers.get("X-Cache") == "MISS"
    data = response_1.json()
    assert data["success"] is True
    assert data["data"]["advisory_id"] == "incois-ap-vizag-01"

    # Second request hits cache
    response_2 = client.get("/api/v1/pfz/advisories/incois-ap-vizag-01")
    assert response_2.status_code == 200
    assert response_2.headers.get("X-Cache") == "HIT"


def test_get_pfz_advisory_by_id_not_found():
    """Verifies that requesting a nonexistent advisory returns 404."""
    mock_repo = MagicMock()
    mock_repo.get_by_id = AsyncMock(return_value=None)

    cache = InMemoryTTLCache(max_size=10, default_ttl_seconds=3600.0)
    test_service = PfzService(repository=mock_repo, cache=cache)
    app.dependency_overrides[get_pfz_service] = lambda: test_service

    response = client.get("/api/v1/pfz/advisories/missing-advisory-id")
    assert response.status_code == 404
    data = response.json()
    assert data["success"] is False
    assert "not found" in data["message"].lower()


def test_pfz_payload_no_fabricated_fields():
    """
    Critical integrity test: confirms that the API response payload contains
    NO fabricated fields (confidence_percent, matchPercent, chlorophyll_mg_m3, safety_score).
    """
    mock_repo = MagicMock()
    mock_repo.list_advisories = AsyncMock(return_value=[create_sample_advisory("adv-01")])

    cache = InMemoryTTLCache(max_size=10, default_ttl_seconds=3600.0)
    test_service = PfzService(repository=mock_repo, cache=cache)
    app.dependency_overrides[get_pfz_service] = lambda: test_service

    response = client.get("/api/v1/pfz/advisories")
    assert response.status_code == 200
    advisory_dict = response.json()["data"]["advisories"][0]

    # Forbidden fabricated fields
    assert "confidence_percent" not in advisory_dict
    assert "matchPercent" not in advisory_dict
    assert "match_percent" not in advisory_dict
    assert "chlorophyll_mg_m3" not in advisory_dict
    assert "sea_temp_c" not in advisory_dict
    assert "optimal_time_window" not in advisory_dict
    assert "safety_score" not in advisory_dict
    assert "fuel_estimated_liters" not in advisory_dict

    # Verified genuine provenance
    prov = advisory_dict["provenance"]
    assert prov["source"] == "incois"
    assert prov["data_type"] == "advisory"
    assert prov["confidence"] is None
