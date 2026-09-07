"""
Unit tests for Marine Conditions and Open-Meteo Provider.

Verifies validation, normalization, data integrity (no mock values),
error handling (timeouts, 502s), and non-access to Firestore.
All tests execute offline with zero live network calls.
"""
from datetime import datetime, timezone
from unittest.mock import AsyncMock, patch
import httpx
import pytest
from fastapi.testclient import TestClient

from app.api.v1.marine import get_marine_service
from app.core.firebase import firebase_manager
from app.main import app
from app.providers.marine.base import (
    BaseMarineProvider,
    MarineProviderError,
    MarineProviderResponseError,
    MarineProviderTimeoutError,
)
from app.providers.marine.open_meteo import (
    OPEN_METEO_BASE_URL,
    OPEN_METEO_MARINE_VARIABLES,
    OpenMeteoMarineProvider,
    OpenMeteoMarineRaw,
)
from app.services.marine_service import MarineService

client = TestClient(app)


def build_sample_open_meteo_payload():
    """Generates valid 48-hour Open-Meteo marine test payload."""
    hours = [f"2026-09-07T{h:02d}:00" for h in range(24)] + [f"2026-09-08T{h:02d}:00" for h in range(24)]
    return {
        "latitude": 22.75,
        "longitude": 88.0,
        "generationtime_ms": 0.15,
        "utc_offset_seconds": 0,
        "timezone": "UTC",
        "timezone_abbreviation": "UTC",
        "elevation": 0.0,
        "current_units": {
            "time": "iso8601",
            "interval": "seconds",
            "wave_height": "m",
            "wave_direction": "°",
            "wave_period": "s",
            "swell_wave_height": "m",
            "swell_wave_direction": "°",
            "swell_wave_period": "s",
            "sea_surface_temperature": "°C",
            "ocean_current_velocity": "m/s",
            "ocean_current_direction": "°",
        },
        "current": {
            "time": "2026-09-07T12:00",
            "interval": 900,
            "wave_height": 1.24,
            "wave_direction": 185.0,
            "wave_period": 5.2,
            "swell_wave_height": 0.8,
            "swell_wave_direction": 190.0,
            "swell_wave_period": 6.5,
            "sea_surface_temperature": 28.5,
            "ocean_current_velocity": 0.45,
            "ocean_current_direction": 120.0,
        },
        "hourly_units": {
            "time": "iso8601",
            "wave_height": "m",
            "wave_direction": "°",
            "wave_period": "s",
            "swell_wave_height": "m",
            "swell_wave_direction": "°",
            "swell_wave_period": "s",
            "sea_surface_temperature": "°C",
            "ocean_current_velocity": "m/s",
            "ocean_current_direction": "°",
        },
        "hourly": {
            "time": hours,
            "wave_height": [1.0 + (i * 0.02) for i in range(48)],
            "wave_direction": [180.0 + i for i in range(48)],
            "wave_period": [5.0 + (i * 0.05) for i in range(48)],
            "swell_wave_height": [0.7 + (i * 0.01) for i in range(48)],
            "swell_wave_direction": [190.0 for _ in range(48)],
            "swell_wave_period": [6.0 for _ in range(48)],
            "sea_surface_temperature": [28.0 for _ in range(48)],
            "ocean_current_velocity": [0.4 + (i * 0.005) for i in range(48)],
            "ocean_current_direction": [120.0 for _ in range(48)],
        },
    }


@pytest.fixture(autouse=True)
def cleanup_overrides():
    """Ensures dependency overrides do not leak between tests."""
    app.dependency_overrides.clear()
    yield
    app.dependency_overrides.clear()


# ==============================================================================
# 1. Validation Tests (Coordinates & Forecast Hours)
# ==============================================================================

def test_coordinate_validation_rejects_out_of_bounds():
    """Verify latitudes beyond [-90, 90] and longitudes beyond [-180, 180] return 422."""
    # Latitude > 90
    res = client.get("/api/v1/marine/conditions?latitude=91.0&longitude=80.0")
    assert res.status_code == 422

    # Latitude < -90
    res = client.get("/api/v1/marine/conditions?latitude=-95.0&longitude=80.0")
    assert res.status_code == 422

    # Longitude > 180
    res = client.get("/api/v1/marine/conditions?latitude=20.0&longitude=185.0")
    assert res.status_code == 422

    # Longitude < -180
    res = client.get("/api/v1/marine/conditions?latitude=20.0&longitude=-185.0")
    assert res.status_code == 422


def test_forecast_hours_validation_bounds():
    """Verify forecast_hours is bounded between 1 and 168 (inclusive)."""
    # 0 is invalid
    res = client.get("/api/v1/marine/conditions?latitude=20.0&longitude=80.0&forecast_hours=0")
    assert res.status_code == 422

    # Negative is invalid
    res = client.get("/api/v1/marine/conditions?latitude=20.0&longitude=80.0&forecast_hours=-5")
    assert res.status_code == 422

    # > 168 (7 days) is invalid
    res = client.get("/api/v1/marine/conditions?latitude=20.0&longitude=80.0&forecast_hours=169")
    assert res.status_code == 422

    # Non-integer is invalid
    res = client.get("/api/v1/marine/conditions?latitude=20.0&longitude=80.0&forecast_hours=abc")
    assert res.status_code == 422


# ==============================================================================
# 2. Successful Request & Normalization Tests
# ==============================================================================

@patch("httpx.AsyncClient.get")
def test_successful_marine_conditions_request(mock_get):
    """Verify valid request returns 200 with standard ApiResponse envelope and normalized data."""
    mock_response = httpx.Response(
        status_code=200,
        json=build_sample_open_meteo_payload(),
        request=httpx.Request("GET", OPEN_METEO_BASE_URL),
    )
    mock_get.return_value = mock_response

    res = client.get("/api/v1/marine/conditions?latitude=22.80&longitude=87.92&forecast_hours=12")
    assert res.status_code == 200

    payload = res.json()
    assert payload["success"] is True
    assert payload["message"] == "Marine conditions retrieved successfully"

    data = payload["data"]
    assert data["requested_latitude"] == 22.80
    assert data["requested_longitude"] == 87.92
    assert data["grid_latitude"] == 22.75
    assert data["grid_longitude"] == 88.0
    assert data["source"] == "open-meteo"
    assert data["data_type"] == "forecast"

    # Verify Current Conditions
    current = data["current"]
    assert current is not None
    assert current["time"].startswith("2026-09-07T12:00")
    assert current["wave_height"]["value"] == 1.24
    assert current["wave_height"]["unit"] == "m"
    assert current["wave_height"]["source"] == "open-meteo"
    assert current["wave_height"]["data_type"] == "forecast_current"
    assert current["sea_surface_temperature"]["value"] == 28.5
    assert current["ocean_current_velocity"]["value"] == 0.45

    # Verify Hourly Forecast Slicing (12 hours)
    hourly = data["hourly"]
    assert len(hourly) == 12
    for pt in hourly:
        assert pt["time"] is not None
        assert pt["wave_height"]["unit"] == "m"
        assert pt["wave_height"]["data_type"] == "forecast"
        assert pt["wave_height"]["source"] == "open-meteo"


# ==============================================================================
# 3. Data Integrity Tests: Missing / Null Upstream Values
# ==============================================================================

@patch("httpx.AsyncClient.get")
def test_null_upstream_values_preserved_as_null_never_fabricated(mock_get):
    """
    CRITICAL: When Open-Meteo returns null (e.g. near coastline), the system
    must preserve None and NEVER substitute 0.0 or fabricate fallback values.
    """
    sample = build_sample_open_meteo_payload()
    # Simulate missing/null current values
    sample["current"]["ocean_current_velocity"] = None
    sample["current"]["ocean_current_direction"] = None
    sample["current"]["sea_surface_temperature"] = None

    # Simulate missing/null hourly values in first step
    sample["hourly"]["ocean_current_velocity"][12] = None
    sample["hourly"]["wave_period"][12] = None

    mock_response = httpx.Response(
        status_code=200,
        json=sample,
        request=httpx.Request("GET", OPEN_METEO_BASE_URL),
    )
    mock_get.return_value = mock_response

    res = client.get("/api/v1/marine/conditions?latitude=22.80&longitude=87.92&forecast_hours=6")
    assert res.status_code == 200

    data = res.json()["data"]
    current = data["current"]

    # Verify nulls are strictly preserved
    assert current["ocean_current_velocity"]["value"] is None
    assert current["ocean_current_velocity"]["value"] != 0.0
    assert current["ocean_current_direction"]["value"] is None
    assert current["sea_surface_temperature"]["value"] is None

    # Units must still be preserved
    assert current["ocean_current_velocity"]["unit"] == "m/s"

    # Verify hourly point null preservation
    hourly_first = data["hourly"][0]
    assert hourly_first["ocean_current_velocity"]["value"] is None
    assert hourly_first["ocean_current_velocity"]["value"] != 0.0
    assert hourly_first["wave_period"]["value"] is None


# ==============================================================================
# 4. Upstream Error Handling Tests (Timeout, HTTP Error, Malformed JSON)
# ==============================================================================

@patch("httpx.AsyncClient.get")
def test_upstream_timeout_returns_502(mock_get):
    """Verify httpx.TimeoutException maps cleanly to HTTP 502 without stack traces."""
    mock_get.side_effect = httpx.ReadTimeout("Read timed out after 10.0s")

    res = client.get("/api/v1/marine/conditions?latitude=22.80&longitude=87.92")
    assert res.status_code == 502
    payload = res.json()
    assert payload["success"] is False
    assert "timed out" in payload["message"].lower()


@patch("httpx.AsyncClient.get")
def test_upstream_http_status_error_returns_502(mock_get):
    """Verify upstream non-2xx (e.g. 503 Service Unavailable) maps to HTTP 502."""
    mock_response = httpx.Response(
        status_code=503,
        content=b"Service Temporarily Unavailable",
        request=httpx.Request("GET", OPEN_METEO_BASE_URL),
    )
    mock_get.return_value = mock_response

    res = client.get("/api/v1/marine/conditions?latitude=22.80&longitude=87.92")
    assert res.status_code == 502
    payload = res.json()
    assert payload["success"] is False
    assert "upstream" in payload["message"].lower()


@patch("httpx.AsyncClient.get")
def test_upstream_malformed_json_returns_502(mock_get):
    """Verify invalid JSON payload from upstream maps to HTTP 502."""
    mock_response = httpx.Response(
        status_code=200,
        content=b"<html><body>502 Bad Gateway</body></html>",
        request=httpx.Request("GET", OPEN_METEO_BASE_URL),
    )
    mock_get.return_value = mock_response

    res = client.get("/api/v1/marine/conditions?latitude=22.80&longitude=87.92")
    assert res.status_code == 502
    payload = res.json()
    assert payload["success"] is False
    assert "upstream" in payload["message"].lower()


@patch("httpx.AsyncClient.get")
def test_upstream_invalid_schema_returns_502(mock_get):
    """Verify JSON with missing mandatory coordinates maps to HTTP 502."""
    mock_response = httpx.Response(
        status_code=200,
        json={"error": "Unexpected structure without latitude or longitude"},
        request=httpx.Request("GET", OPEN_METEO_BASE_URL),
    )
    mock_get.return_value = mock_response

    res = client.get("/api/v1/marine/conditions?latitude=22.80&longitude=87.92")
    assert res.status_code == 502


# ==============================================================================
# 5. Isolation Test: Provider & Service Do Not Access Firestore
# ==============================================================================

@patch("httpx.AsyncClient.get")
def test_provider_and_service_do_not_access_firestore(mock_get):
    """Verify marine conditions operations never access or query Firestore."""
    mock_response = httpx.Response(
        status_code=200,
        json=build_sample_open_meteo_payload(),
        request=httpx.Request("GET", OPEN_METEO_BASE_URL),
    )
    mock_get.return_value = mock_response

    with patch.object(firebase_manager, "get_firestore_client") as mock_firestore:
        res = client.get("/api/v1/marine/conditions?latitude=22.80&longitude=87.92")
        assert res.status_code == 200
        # Assert get_firestore_client was NEVER called during marine data retrieval
        mock_firestore.assert_not_called()


# ==============================================================================
# 6. Parameter Construction Test
# ==============================================================================

def test_open_meteo_provider_builds_canonical_parameters():
    """Verify provider constructs required parameters with cell_selection=sea and documented variables."""
    provider = OpenMeteoMarineProvider()
    params = provider._build_params(latitude=15.5, longitude=73.8)

    assert params["latitude"] == 15.5
    assert params["longitude"] == 73.8
    assert params["timezone"] == "UTC"
    assert params["cell_selection"] == "sea"

    # Must contain all 9 required variables
    for var in OPEN_METEO_MARINE_VARIABLES:
        assert var in params["current"]
        assert var in params["hourly"]


# ==============================================================================
# 7. Caching and Correlation Header Integration Tests
# ==============================================================================

@patch("httpx.AsyncClient.get")
def test_marine_conditions_caching_and_correlation_headers(mock_get):
    """
    Verify:
    1. First request is a cache MISS and issues upstream HTTP GET.
    2. Second request with same coordinates/forecast_hours is a cache HIT and does NOT call upstream.
    3. Different forecast_hours produces a cache MISS.
    4. Canonical X-Request-ID and X-Cache headers are present in responses.
    """
    mock_response = httpx.Response(
        status_code=200,
        json=build_sample_open_meteo_payload(),
        request=httpx.Request("GET", OPEN_METEO_BASE_URL),
    )
    mock_get.return_value = mock_response

    # 1. First call -> Cache MISS
    res1 = client.get("/api/v1/marine/conditions?latitude=12.92&longitude=80.13&forecast_hours=24")
    assert res1.status_code == 200
    assert res1.headers.get("X-Cache") == "MISS"
    assert res1.headers.get("X-Request-ID") is not None
    assert mock_get.call_count == 1

    # 2. Second call with equivalent quantized coords -> Cache HIT
    # (12.924 -> 12.92, 80.131 -> 80.13)
    res2 = client.get("/api/v1/marine/conditions?latitude=12.924&longitude=80.131&forecast_hours=24")
    assert res2.status_code == 200
    assert res2.headers.get("X-Cache") == "HIT"
    assert res2.headers.get("X-Request-ID") is not None
    # Upstream must NOT be called again
    assert mock_get.call_count == 1

    # 3. Third call with different forecast_hours -> Cache MISS
    res3 = client.get("/api/v1/marine/conditions?latitude=12.92&longitude=80.13&forecast_hours=48")
    assert res3.status_code == 200
    assert res3.headers.get("X-Cache") == "MISS"
    assert mock_get.call_count == 2
