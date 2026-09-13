"""
Hermetic tests for the /api/v1/map/conditions compatibility endpoint.

All tests run completely offline with zero live external network calls.
The MarineService dependency is overridden at the FastAPI application level,
short-circuiting the OpenMeteoMarineProvider before any HTTPX connection
is ever attempted.

Coverage matrix:
    1.  Successful response with lat + lng aliases
    2.  Successful response with latitude + longitude canonical names
    3.  Successful response with mixed aliases (lat + longitude)
    4.  Successful response with mixed aliases (latitude + lng)
    5.  Conflicting lat / latitude values → HTTP 422
    6.  Conflicting lng / longitude values → HTTP 422
    7.  Missing latitude entirely → HTTP 422
    8.  Missing longitude entirely → HTTP 422
    9.  Latitude out of bounds (>90, <-90) → HTTP 422
    10. Longitude out of bounds (>180, <-180) → HTTP 422
    11. Both aliases equal within tolerance → treated as no conflict (200)
    12. Both aliases equal exactly → treated as no conflict (200)
    13. ocean_current_velocity m/s → knots conversion (with 2 dp rounding)
    14. Null upstream current velocity → null knots (fabrication never occurs)
    15. Null upstream sea_surface_temperature → null sea_temperature
    16. Null upstream wave_height → null wave_height
    17. Unavailable fields (wave_speed, chlorophyll, wind_direction_deg,
        salinity_psu, surface_visibility_km) are always null
    18. ApiResponse envelope: success, data, message
    19. X-Cache: MISS on first call (cache miss)
    20. X-Cache: HIT on second equivalent call (served from cache)
    21. X-Request-ID header present in every response
    22. Provider timeout → HTTP 502
    23. Provider response error → HTTP 502
    24. Generic provider error → HTTP 502
    25. Canonical GET /api/v1/marine/conditions still works normally (unaffected)
    26. No current block returned → all fields null
"""
import math
from unittest.mock import AsyncMock, MagicMock
from datetime import datetime, timezone

import httpx
import pytest
from fastapi.testclient import TestClient

from app.api.v1.map import get_marine_service
from app.api.v1.marine import get_marine_service as canonical_get_marine_service
from app.main import app
from app.providers.marine.base import (
    MarineProviderConfigurationError,
    MarineProviderError,
    MarineProviderResponseError,
    MarineProviderTimeoutError,
)
from app.providers.marine.open_meteo import OPEN_METEO_BASE_URL, OpenMeteoMarineRaw
from app.schemas.marine import (
    CurrentMarineConditions,
    MarineConditionsResponse,
    MarineMeasurement,
)
from app.services.base import ServiceResult
from app.services.marine_service import MarineService

client = TestClient(app)


# ---------------------------------------------------------------------------
# Fixtures & helpers
# ---------------------------------------------------------------------------

_VALID_TIME = datetime(2026, 9, 13, 0, 0, 0, tzinfo=timezone.utc)


def _make_measurement(value, unit="m") -> MarineMeasurement:
    """Convenience constructor for a MarineMeasurement with a fixed valid_at."""
    return MarineMeasurement(
        value=value,
        unit=unit,
        valid_at=_VALID_TIME,
        source="open-meteo",
        data_type="forecast_current",
    )


def _make_current(
    sea_surface_temperature=28.5,
    wave_height=1.5,
    wave_direction=185.0,
    swell_wave_direction=190.0,
    swell_wave_period=7.0,
    ocean_current_velocity=0.50,
    ocean_current_direction=120.0,
) -> CurrentMarineConditions:
    """
    Builds a representative CurrentMarineConditions object.
    Any argument can be passed as None to simulate an upstream null.
    """
    return CurrentMarineConditions(
        time=_VALID_TIME,
        wave_height=_make_measurement(wave_height, "m"),
        wave_direction=_make_measurement(wave_direction, "°"),
        wave_period=_make_measurement(6.0, "s"),
        swell_wave_height=_make_measurement(0.8, "m"),
        swell_wave_direction=_make_measurement(swell_wave_direction, "°"),
        swell_wave_period=_make_measurement(swell_wave_period, "s"),
        sea_surface_temperature=_make_measurement(sea_surface_temperature, "°C"),
        ocean_current_velocity=_make_measurement(ocean_current_velocity, "m/s"),
        ocean_current_direction=_make_measurement(ocean_current_direction, "°"),
    )


def _make_service_result(current=None, cache_hit=False) -> ServiceResult:
    """
    Builds a ServiceResult wrapping a MarineConditionsResponse.
    :param current: CurrentMarineConditions or None to simulate absent current block.
    """
    marine_response = MarineConditionsResponse(
        requested_latitude=10.0,
        requested_longitude=80.0,
        grid_latitude=10.0,
        grid_longitude=80.0,
        source="open-meteo",
        retrieved_at=_VALID_TIME,
        data_type="forecast",
        units={},
        current=current,
        hourly=[],
    )
    return ServiceResult(data=marine_response, cache_hit=cache_hit)


def _build_mock_service(service_result: ServiceResult) -> MarineService:
    """Returns a MarineService whose get_marine_conditions is an AsyncMock."""
    mock_svc = MagicMock(spec=MarineService)
    mock_svc.get_marine_conditions = AsyncMock(return_value=service_result)
    return mock_svc


@pytest.fixture(autouse=True)
def cleanup_overrides():
    """Ensures dependency overrides do not leak between tests."""
    app.dependency_overrides.clear()
    yield
    app.dependency_overrides.clear()


# ---------------------------------------------------------------------------
# 1–4. Successful responses with all coordinate alias combinations
# ---------------------------------------------------------------------------

def test_success_lat_lng():
    """lat + lng aliases produce a 200 with correct ApiResponse envelope."""
    current = _make_current()
    mock_svc = _build_mock_service(_make_service_result(current=current))
    app.dependency_overrides[get_marine_service] = lambda: mock_svc

    res = client.get("/api/v1/map/conditions?lat=10.0&lng=80.0")
    assert res.status_code == 200
    payload = res.json()
    assert payload["success"] is True
    assert payload["data"] is not None
    assert payload["message"] == "Marine conditions retrieved successfully"


def test_success_latitude_longitude():
    """latitude + longitude canonical names produce a 200."""
    current = _make_current()
    mock_svc = _build_mock_service(_make_service_result(current=current))
    app.dependency_overrides[get_marine_service] = lambda: mock_svc

    res = client.get("/api/v1/map/conditions?latitude=10.0&longitude=80.0")
    assert res.status_code == 200
    assert res.json()["success"] is True


def test_success_mixed_lat_and_longitude():
    """lat + longitude mixed combination produces a 200."""
    current = _make_current()
    mock_svc = _build_mock_service(_make_service_result(current=current))
    app.dependency_overrides[get_marine_service] = lambda: mock_svc

    res = client.get("/api/v1/map/conditions?lat=10.0&longitude=80.0")
    assert res.status_code == 200
    assert res.json()["success"] is True


def test_success_mixed_latitude_and_lng():
    """latitude + lng mixed combination produces a 200."""
    current = _make_current()
    mock_svc = _build_mock_service(_make_service_result(current=current))
    app.dependency_overrides[get_marine_service] = lambda: mock_svc

    res = client.get("/api/v1/map/conditions?latitude=10.0&lng=80.0")
    assert res.status_code == 200
    assert res.json()["success"] is True


# ---------------------------------------------------------------------------
# 5–6. Conflicting aliases → HTTP 422
# ---------------------------------------------------------------------------

def test_conflicting_lat_latitude_returns_422():
    """Supplying conflicting lat and latitude must return HTTP 422."""
    res = client.get(
        "/api/v1/map/conditions?lat=10.0&latitude=20.0&lng=80.0"
    )
    assert res.status_code == 422
    payload = res.json()
    # ApiResponse envelope or FastAPI validation envelope, either way success must be absent/false
    # FastAPI raises HTTPException which is caught by the app exception handler.
    assert "latitude" in str(payload).lower() or "conflict" in str(payload).lower()


def test_conflicting_lng_longitude_returns_422():
    """Supplying conflicting lng and longitude must return HTTP 422."""
    res = client.get(
        "/api/v1/map/conditions?lat=10.0&lng=80.0&longitude=90.0"
    )
    assert res.status_code == 422
    payload = res.json()
    assert "longitude" in str(payload).lower() or "conflict" in str(payload).lower()


# ---------------------------------------------------------------------------
# 7–8. Missing coordinate → HTTP 422
# ---------------------------------------------------------------------------

def test_missing_latitude_returns_422():
    """No latitude or lat parameter must return HTTP 422."""
    res = client.get("/api/v1/map/conditions?lng=80.0")
    assert res.status_code == 422


def test_missing_longitude_returns_422():
    """No longitude or lng parameter must return HTTP 422."""
    res = client.get("/api/v1/map/conditions?lat=10.0")
    assert res.status_code == 422


def test_missing_both_coordinates_returns_422():
    """No coordinate parameters at all must return HTTP 422."""
    res = client.get("/api/v1/map/conditions")
    assert res.status_code == 422


# ---------------------------------------------------------------------------
# 9–10. Coordinate bounds enforcement
# ---------------------------------------------------------------------------

def test_latitude_bounds_rejection():
    """Latitude outside [-90, 90] must return HTTP 422."""
    res = client.get("/api/v1/map/conditions?lat=91.0&lng=80.0")
    assert res.status_code == 422
    res = client.get("/api/v1/map/conditions?lat=-91.0&lng=80.0")
    assert res.status_code == 422

    # Same via canonical names
    res = client.get("/api/v1/map/conditions?latitude=91.0&longitude=80.0")
    assert res.status_code == 422
    res = client.get("/api/v1/map/conditions?latitude=-91.0&longitude=80.0")
    assert res.status_code == 422


def test_longitude_bounds_rejection():
    """Longitude outside [-180, 180] must return HTTP 422."""
    res = client.get("/api/v1/map/conditions?lat=10.0&lng=181.0")
    assert res.status_code == 422
    res = client.get("/api/v1/map/conditions?lat=10.0&lng=-181.0")
    assert res.status_code == 422

    # Same via canonical names
    res = client.get("/api/v1/map/conditions?latitude=10.0&longitude=181.0")
    assert res.status_code == 422
    res = client.get("/api/v1/map/conditions?latitude=10.0&longitude=-181.0")
    assert res.status_code == 422


# ---------------------------------------------------------------------------
# 11–12. Both aliases within tolerance → no conflict
# ---------------------------------------------------------------------------

def test_both_latitude_aliases_within_tolerance_not_a_conflict():
    """
    Supplying both lat and latitude with values that agree within 1e-5
    must not be treated as a conflict and must return 200.
    """
    current = _make_current()
    mock_svc = _build_mock_service(_make_service_result(current=current))
    app.dependency_overrides[get_marine_service] = lambda: mock_svc

    # Difference: 10.000001 vs 10.0 — delta ≈ 1e-6, within 1e-5 tolerance
    res = client.get(
        "/api/v1/map/conditions?lat=10.000001&latitude=10.0&lng=80.0"
    )
    assert res.status_code == 200


def test_both_latitude_aliases_exactly_equal_not_a_conflict():
    """Supplying lat and latitude with identical values must return 200."""
    current = _make_current()
    mock_svc = _build_mock_service(_make_service_result(current=current))
    app.dependency_overrides[get_marine_service] = lambda: mock_svc

    res = client.get(
        "/api/v1/map/conditions?lat=10.0&latitude=10.0&longitude=80.0"
    )
    assert res.status_code == 200


# ---------------------------------------------------------------------------
# 13–14. Knots conversion
# ---------------------------------------------------------------------------

def test_current_velocity_ms_to_knots_conversion():
    """
    ocean_current_velocity (m/s) must be converted to knots with the
    factor 1.94384, rounded to 2 decimal places.

    0.50 m/s × 1.94384 = 0.97192 → 0.97 kn (rounded to 2 dp)
    """
    current = _make_current(ocean_current_velocity=0.50)
    mock_svc = _build_mock_service(_make_service_result(current=current))
    app.dependency_overrides[get_marine_service] = lambda: mock_svc

    res = client.get("/api/v1/map/conditions?lat=10.0&lng=80.0")
    assert res.status_code == 200
    data = res.json()["data"]
    expected_knots = round(0.50 * 1.94384, 2)
    assert data["current_speed_knots"] == expected_knots


def test_current_velocity_ms_to_knots_varied():
    """Additional knot conversion data point: 1.0 m/s → 1.94 kn."""
    current = _make_current(ocean_current_velocity=1.0)
    mock_svc = _build_mock_service(_make_service_result(current=current))
    app.dependency_overrides[get_marine_service] = lambda: mock_svc

    res = client.get("/api/v1/map/conditions?lat=10.0&lng=80.0")
    assert res.status_code == 200
    data = res.json()["data"]
    assert data["current_speed_knots"] == round(1.0 * 1.94384, 2)


def test_null_upstream_velocity_yields_null_knots():
    """
    CRITICAL: When upstream ocean_current_velocity.value is None,
    current_speed_knots must remain None. Must never be fabricated.
    """
    current = _make_current(ocean_current_velocity=None)
    mock_svc = _build_mock_service(_make_service_result(current=current))
    app.dependency_overrides[get_marine_service] = lambda: mock_svc

    res = client.get("/api/v1/map/conditions?lat=10.0&lng=80.0")
    assert res.status_code == 200
    data = res.json()["data"]
    assert data["current_speed_knots"] is None
    # Explicitly confirm it is not 0.0 — 0.0 would be a fabricated value
    assert data["current_speed_knots"] != 0.0


# ---------------------------------------------------------------------------
# 15–16. Null preservation for available fields
# ---------------------------------------------------------------------------

def test_null_sea_temperature_preserved():
    """Null upstream sea_surface_temperature must yield null sea_temperature."""
    current = _make_current(sea_surface_temperature=None)
    mock_svc = _build_mock_service(_make_service_result(current=current))
    app.dependency_overrides[get_marine_service] = lambda: mock_svc

    res = client.get("/api/v1/map/conditions?lat=10.0&lng=80.0")
    data = res.json()["data"]
    assert data["sea_temperature"] is None


def test_null_wave_height_preserved():
    """Null upstream wave_height must yield null wave_height."""
    current = _make_current(wave_height=None)
    mock_svc = _build_mock_service(_make_service_result(current=current))
    app.dependency_overrides[get_marine_service] = lambda: mock_svc

    res = client.get("/api/v1/map/conditions?lat=10.0&lng=80.0")
    data = res.json()["data"]
    assert data["wave_height"] is None


def test_null_swell_fields_preserved():
    """Null upstream swell fields must yield null swell_direction_deg and swell_period_sec."""
    current = _make_current(swell_wave_direction=None, swell_wave_period=None)
    mock_svc = _build_mock_service(_make_service_result(current=current))
    app.dependency_overrides[get_marine_service] = lambda: mock_svc

    res = client.get("/api/v1/map/conditions?lat=10.0&lng=80.0")
    data = res.json()["data"]
    assert data["swell_direction_deg"] is None
    assert data["swell_period_sec"] is None


def test_null_current_direction_preserved():
    """Null upstream ocean_current_direction must yield null current_direction_deg."""
    current = _make_current(ocean_current_direction=None)
    mock_svc = _build_mock_service(_make_service_result(current=current))
    app.dependency_overrides[get_marine_service] = lambda: mock_svc

    res = client.get("/api/v1/map/conditions?lat=10.0&lng=80.0")
    data = res.json()["data"]
    assert data["current_direction_deg"] is None


# ---------------------------------------------------------------------------
# 17. Unavailable frontend fields are always null
# ---------------------------------------------------------------------------

def test_unavailable_fields_are_always_null():
    """
    CRITICAL: wave_speed, chlorophyll, wind_direction_deg, salinity_psu,
    and surface_visibility_km are not produced by Open-Meteo Marine API.
    These fields must always be null — never fabricated, never derived.

    Additionally: wind_direction_deg must NOT be populated from wave_direction,
    which is ocean wave propagation direction (physically distinct from wind).
    """
    current = _make_current(wave_direction=250.0)  # wave_direction present in upstream
    mock_svc = _build_mock_service(_make_service_result(current=current))
    app.dependency_overrides[get_marine_service] = lambda: mock_svc

    res = client.get("/api/v1/map/conditions?lat=10.0&lng=80.0")
    assert res.status_code == 200
    data = res.json()["data"]

    # Must be null — not provided by Open-Meteo Marine API
    assert data["wave_speed"] is None
    assert data["chlorophyll"] is None
    assert data["salinity_psu"] is None
    assert data["surface_visibility_km"] is None

    # CRITICAL: wind_direction_deg must NOT inherit from wave_direction (250.0)
    assert data["wind_direction_deg"] is None
    assert data["wind_direction_deg"] != 250.0


# ---------------------------------------------------------------------------
# 18. ApiResponse envelope integrity
# ---------------------------------------------------------------------------

def test_api_response_envelope():
    """Response body must conform to the canonical ApiResponse envelope."""
    current = _make_current()
    mock_svc = _build_mock_service(_make_service_result(current=current))
    app.dependency_overrides[get_marine_service] = lambda: mock_svc

    res = client.get("/api/v1/map/conditions?lat=10.0&lng=80.0")
    assert res.status_code == 200
    payload = res.json()

    # Envelope fields
    assert "success" in payload
    assert "data" in payload
    assert "message" in payload
    assert payload["success"] is True

    # Data must contain the expected frontend contract fields
    data = payload["data"]
    expected_fields = {
        "sea_temperature",
        "wave_height",
        "wave_speed",
        "chlorophyll",
        "swell_direction_deg",
        "swell_period_sec",
        "wind_direction_deg",
        "salinity_psu",
        "current_speed_knots",
        "current_direction_deg",
        "surface_visibility_km",
    }
    for field in expected_fields:
        assert field in data, f"Expected field '{field}' missing from response data"


# ---------------------------------------------------------------------------
# 19–21. Observability headers
# ---------------------------------------------------------------------------

def test_x_cache_miss_on_first_call():
    """First call to the map endpoint must report X-Cache: MISS."""
    mock_svc = _build_mock_service(_make_service_result(current=_make_current(), cache_hit=False))
    app.dependency_overrides[get_marine_service] = lambda: mock_svc

    res = client.get("/api/v1/map/conditions?lat=10.0&lng=80.0")
    assert res.status_code == 200
    assert res.headers.get("X-Cache") == "MISS"


def test_x_cache_hit_when_service_reports_cache_hit():
    """When ServiceResult.cache_hit is True, X-Cache must be HIT."""
    mock_svc = _build_mock_service(_make_service_result(current=_make_current(), cache_hit=True))
    app.dependency_overrides[get_marine_service] = lambda: mock_svc

    res = client.get("/api/v1/map/conditions?lat=10.0&lng=80.0")
    assert res.status_code == 200
    assert res.headers.get("X-Cache") == "HIT"


def test_x_request_id_present_on_success():
    """Every response must carry a non-empty X-Request-ID header."""
    mock_svc = _build_mock_service(_make_service_result(current=_make_current()))
    app.dependency_overrides[get_marine_service] = lambda: mock_svc

    res = client.get("/api/v1/map/conditions?lat=10.0&lng=80.0")
    assert res.status_code == 200
    assert res.headers.get("X-Request-ID") is not None
    assert len(res.headers.get("X-Request-ID", "")) > 0


def test_x_request_id_present_on_error():
    """X-Request-ID must also be present on provider-error (502) responses."""
    mock_svc = MagicMock(spec=MarineService)
    mock_svc.get_marine_conditions = AsyncMock(
        side_effect=MarineProviderTimeoutError(
            message="timeout", provider="open-meteo"
        )
    )
    app.dependency_overrides[get_marine_service] = lambda: mock_svc

    res = client.get("/api/v1/map/conditions?lat=10.0&lng=80.0")
    assert res.status_code == 502
    assert res.headers.get("X-Request-ID") is not None


# ---------------------------------------------------------------------------
# 22–24. Provider error mapping
# ---------------------------------------------------------------------------

def test_provider_timeout_returns_502():
    """MarineProviderTimeoutError must map to HTTP 502 with timed-out message."""
    mock_svc = MagicMock(spec=MarineService)
    mock_svc.get_marine_conditions = AsyncMock(
        side_effect=MarineProviderTimeoutError(
            message="Read timed out", provider="open-meteo"
        )
    )
    app.dependency_overrides[get_marine_service] = lambda: mock_svc

    res = client.get("/api/v1/map/conditions?lat=10.0&lng=80.0")
    assert res.status_code == 502
    payload = res.json()
    assert payload["success"] is False
    assert "timed out" in payload["message"].lower()


def test_provider_response_error_returns_502():
    """MarineProviderResponseError must map to HTTP 502."""
    mock_svc = MagicMock(spec=MarineService)
    mock_svc.get_marine_conditions = AsyncMock(
        side_effect=MarineProviderResponseError(
            message="upstream 503", status_code=503, provider="open-meteo"
        )
    )
    app.dependency_overrides[get_marine_service] = lambda: mock_svc

    res = client.get("/api/v1/map/conditions?lat=10.0&lng=80.0")
    assert res.status_code == 502
    payload = res.json()
    assert payload["success"] is False
    assert "upstream" in payload["message"].lower()


def test_generic_provider_error_returns_502():
    """MarineProviderError must map to HTTP 502."""
    mock_svc = MagicMock(spec=MarineService)
    mock_svc.get_marine_conditions = AsyncMock(
        side_effect=MarineProviderError(message="network error", provider="open-meteo")
    )
    app.dependency_overrides[get_marine_service] = lambda: mock_svc

    res = client.get("/api/v1/map/conditions?lat=10.0&lng=80.0")
    assert res.status_code == 502
    assert res.json()["success"] is False


# ---------------------------------------------------------------------------
# 25. Canonical marine route unaffected invariant
# ---------------------------------------------------------------------------

def test_canonical_marine_conditions_route_unaffected():
    """
    CRITICAL: GET /api/v1/marine/conditions must remain completely unchanged.
    It must continue to serve its own response using the MarineService,
    fully independently from the map compatibility endpoint.
    """
    from unittest.mock import patch

    sample_payload = {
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
            "time": "2026-09-13T00:00",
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
            "time": [f"2026-09-13T{h:02d}:00" for h in range(24)],
            "wave_height": [1.0] * 24,
            "wave_direction": [185.0] * 24,
            "wave_period": [5.0] * 24,
            "swell_wave_height": [0.7] * 24,
            "swell_wave_direction": [190.0] * 24,
            "swell_wave_period": [6.0] * 24,
            "sea_surface_temperature": [28.0] * 24,
            "ocean_current_velocity": [0.4] * 24,
            "ocean_current_direction": [120.0] * 24,
        },
    }

    with patch("httpx.AsyncClient.get") as mock_get:
        mock_get.return_value = httpx.Response(
            status_code=200,
            json=sample_payload,
            request=httpx.Request("GET", OPEN_METEO_BASE_URL),
        )
        res = client.get(
            "/api/v1/marine/conditions?latitude=22.80&longitude=87.92"
        )

    assert res.status_code == 200
    payload = res.json()
    assert payload["success"] is True
    data = payload["data"]
    # Canonical response uses the full MarineConditionsResponse schema
    assert "requested_latitude" in data
    assert "requested_longitude" in data
    assert "current" in data
    assert "hourly" in data
    # Canonical response must NOT contain map-compat fields
    assert "sea_temperature" not in data
    assert "current_speed_knots" not in data


# ---------------------------------------------------------------------------
# 26. No current block → all fields null
# ---------------------------------------------------------------------------

def test_no_current_block_all_fields_null():
    """
    When MarineConditionsResponse.current is None (upstream returned no current
    block), every MapConditionsResponse field must be null.
    """
    mock_svc = _build_mock_service(_make_service_result(current=None))
    app.dependency_overrides[get_marine_service] = lambda: mock_svc

    res = client.get("/api/v1/map/conditions?lat=10.0&lng=80.0")
    assert res.status_code == 200
    data = res.json()["data"]

    for field, value in data.items():
        assert value is None, (
            f"Expected all fields to be null when current block is absent, "
            f"but '{field}' = {value!r}"
        )


# ---------------------------------------------------------------------------
# Extra: Available field values are correctly mapped
# ---------------------------------------------------------------------------

def test_available_fields_correctly_mapped():
    """
    Verify that the available fields are correctly projected from
    the canonical MarineConditionsResponse.current object.
    """
    current = _make_current(
        sea_surface_temperature=29.1,
        wave_height=2.0,
        swell_wave_direction=195.5,
        swell_wave_period=8.0,
        ocean_current_velocity=0.80,
        ocean_current_direction=135.0,
    )
    mock_svc = _build_mock_service(_make_service_result(current=current))
    app.dependency_overrides[get_marine_service] = lambda: mock_svc

    res = client.get("/api/v1/map/conditions?latitude=10.0&longitude=80.0")
    assert res.status_code == 200
    data = res.json()["data"]

    assert data["sea_temperature"] == 29.1
    assert data["wave_height"] == 2.0
    assert data["swell_direction_deg"] == 195.5
    assert data["swell_period_sec"] == 8.0
    assert data["current_direction_deg"] == 135.0
    assert data["current_speed_knots"] == round(0.80 * 1.94384, 2)


# ---------------------------------------------------------------------------
# 27. REGRESSION — MarineProviderConfigurationError → HTTP 503
#
# Bug: MarineProviderConfigurationError is a subclass of MarineProviderError.
# The original handler order placed `except (MarineProviderResponseError,
# MarineProviderError)` *before* `except MarineProviderConfigurationError`,
# so configuration errors were swallowed by the broader handler and returned
# HTTP 502 instead of the correct HTTP 503.
# ---------------------------------------------------------------------------

def test_provider_configuration_error_returns_503():
    """
    REGRESSION: MarineProviderConfigurationError must map to HTTP 503
    (provider not configured), NOT HTTP 502 (upstream failure).

    This test is hermetic — no network access is performed.
    The MarineService dependency is replaced with a mock that raises
    MarineProviderConfigurationError directly.
    """
    mock_svc = MagicMock(spec=MarineService)
    mock_svc.get_marine_conditions = AsyncMock(
        side_effect=MarineProviderConfigurationError(
            message="IMD provider credentials are not set",
            provider="imd",
        )
    )
    app.dependency_overrides[get_marine_service] = lambda: mock_svc

    res = client.get("/api/v1/map/conditions?lat=10.0&lng=80.0")

    assert res.status_code == 503, (
        f"Expected HTTP 503 for MarineProviderConfigurationError but got {res.status_code}. "
        "Check exception handler ordering in app/api/v1/map.py."
    )
    payload = res.json()
    # The app converts HTTPException into its ApiResponse envelope:
    # {"success": False, "data": null, "message": "<detail>"}
    assert payload["success"] is False
    assert "not configured" in payload["message"].lower(), (
        f"Expected 'not configured' in response message, got: {payload['message']!r}"
    )
