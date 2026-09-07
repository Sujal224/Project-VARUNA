"""
Unit and integration tests for Passive Provider Health Tracking and /health endpoint.

Verifies:
- Distinct health states: healthy, degraded, unknown, unavailable, not_configured
- Never claiming healthy merely because configured
- Initial uncontacted state is unknown
- Unconfigured credentials yield not_configured
- Consecutive failure thresholds (degraded at 1-2, unavailable at >=3)
- Health check endpoint executes passively without live upstream requests
"""
from unittest.mock import patch
import pytest
from fastapi.testclient import TestClient

from app.core.config import settings
from app.core.firebase import firebase_manager
from app.main import app
from app.providers.marine import ProviderHealthTracker, imd_health_tracker, open_meteo_health_tracker
from app.schemas.health import ProviderHealthStatus

client = TestClient(app)


def test_health_tracker_initial_state_is_unknown():
    """Verify provider health tracker reports unknown when never contacted."""
    tracker = ProviderHealthTracker(provider_name="test_provider", is_configured=True)
    status = tracker.get_status()
    assert status.status == ProviderHealthStatus.UNKNOWN
    assert status.last_contact_at is None
    assert status.consecutive_failures == 0


def test_health_tracker_unconfigured_state():
    """Verify provider health tracker reports not_configured when credentials or endpoints are missing."""
    tracker = ProviderHealthTracker(provider_name="test_provider", is_configured=False)
    status = tracker.get_status()
    assert status.status == ProviderHealthStatus.NOT_CONFIGURED
    assert "not configured" in status.details.lower()


def test_health_tracker_lifecycle_transitions():
    """
    Verify full lifecycle transitions:
    unknown -> healthy -> degraded (1-2 failures) -> unavailable (>=3 failures) -> healthy (recovery)
    """
    tracker = ProviderHealthTracker(
        provider_name="test_provider",
        is_configured=True,
        degraded_threshold=1,
        unavailable_threshold=3,
    )

    # 1. Start: UNKNOWN
    assert tracker.get_status().status == ProviderHealthStatus.UNKNOWN

    # 2. First contact succeeds: HEALTHY
    tracker.record_success()
    healthy_status = tracker.get_status()
    assert healthy_status.status == ProviderHealthStatus.HEALTHY
    assert healthy_status.consecutive_failures == 0
    assert healthy_status.last_contact_at is not None

    # 3. 1st failure: DEGRADED
    tracker.record_failure("Upstream 502 Bad Gateway")
    degraded_1 = tracker.get_status()
    assert degraded_1.status == ProviderHealthStatus.DEGRADED
    assert degraded_1.consecutive_failures == 1

    # 4. 2nd failure: Still DEGRADED
    tracker.record_failure("Upstream timeout")
    degraded_2 = tracker.get_status()
    assert degraded_2.status == ProviderHealthStatus.DEGRADED
    assert degraded_2.consecutive_failures == 2

    # 5. 3rd failure: UNAVAILABLE
    tracker.record_failure("Connection refused")
    unavailable = tracker.get_status()
    assert unavailable.status == ProviderHealthStatus.UNAVAILABLE
    assert unavailable.consecutive_failures == 3

    # 6. Recovery: HEALTHY
    tracker.record_success()
    recovered = tracker.get_status()
    assert recovered.status == ProviderHealthStatus.HEALTHY
    assert recovered.consecutive_failures == 0


def test_health_endpoint_passive_metrics_structure():
    """
    Verify /api/v1/health returns passive breakdown of components without live probing.
    """
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    payload = res.json()

    assert payload["success"] is True
    data = payload["data"]
    assert data["status"] == "healthy"
    assert data["version"] == "1.0.0"

    components = data["components"]
    assert "firestore" in components
    assert "open_meteo" in components
    assert "imd" in components

    # In default offline testing mode without IMD credentials:
    # Open-Meteo has not been contacted yet -> UNKNOWN
    assert components["open_meteo"]["status"] == ProviderHealthStatus.UNKNOWN.value
    # IMD credentials are not configured -> NOT_CONFIGURED
    assert components["imd"]["status"] == ProviderHealthStatus.NOT_CONFIGURED.value


def test_health_endpoint_never_makes_live_network_requests():
    """Verify that calling /api/v1/health executes zero outbound HTTP requests."""
    with patch("httpx.AsyncClient.get") as mock_http_get:
        res = client.get("/api/v1/health")
        assert res.status_code == 200
        mock_http_get.assert_not_called()


def test_health_endpoint_reports_honest_firestore_status_never_fake_healthy():
    """
    Verify Firestore health is NOT claimed as healthy merely because client was initialized.
    Must be honest: NOT_CONFIGURED or UNKNOWN (because live probes are forbidden).
    """
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    firestore = res.json()["data"]["components"]["firestore"]
    assert firestore["status"] in [
        ProviderHealthStatus.NOT_CONFIGURED.value,
        ProviderHealthStatus.UNKNOWN.value,
    ]
    assert firestore["status"] != ProviderHealthStatus.HEALTHY.value


@pytest.mark.anyio
async def test_cache_hit_does_not_alter_open_meteo_health_tracker():
    """
    Regression Test for Point 3:
    Verify that cache hits do NOT:
    - reset provider consecutive failures
    - update last_contact_at
    - update last_success_at
    Only actual upstream provider contact may update provider health.
    """
    from datetime import datetime, timezone
    from unittest.mock import AsyncMock
    from app.core.cache import InMemoryTTLCache, quantize_coordinates
    from app.providers.marine import OpenMeteoMarineProvider, ProviderHealthTracker
    from app.schemas.marine import MarineConditionsResponse
    from app.services.marine_service import MarineService

    tracker = ProviderHealthTracker(provider_name="open_meteo", is_configured=True)
    tracker.record_failure("Upstream timeout 1")
    tracker.record_failure("Upstream 502 error 2")
    assert tracker.consecutive_failures == 2
    initial_contact_at = tracker.last_contact_at
    initial_failure_at = tracker.last_failure_at
    assert tracker.last_success_at is None

    mock_provider = AsyncMock(spec=OpenMeteoMarineProvider)
    mock_provider.provider_name = "open_meteo"
    mock_provider.health_tracker = tracker

    cache: InMemoryTTLCache[MarineConditionsResponse] = InMemoryTTLCache(max_size=10, default_ttl_seconds=300.0)
    service = MarineService(provider=mock_provider, cache=cache)

    # Prime cache manually
    lat, lon = 20.0, 85.0
    q_lat, q_lon = quantize_coordinates(lat, lon, precision=2)
    cache_key = f"marine:conditions:{q_lat}:{q_lon}:24"
    dummy_response = MarineConditionsResponse(
        requested_latitude=lat,
        requested_longitude=lon,
        retrieved_at=datetime.now(timezone.utc),
        forecast_hours=24,
        hourly_forecast=[],
    )
    await cache.set(cache_key, dummy_response)

    # Execute service call -> returns cache hit
    result = await service.get_marine_conditions(latitude=lat, longitude=lon, forecast_hours=24)
    assert result.cache_hit is True
    assert result.data is dummy_response

    # Verify mock provider was NEVER contacted
    mock_provider.fetch_marine_data.assert_not_called()

    # CRITICAL: Verify provider health was NOT touched by cache hit
    assert tracker.consecutive_failures == 2
    assert tracker.last_contact_at == initial_contact_at
    assert tracker.last_failure_at == initial_failure_at
    assert tracker.last_success_at is None
    assert tracker.get_status().status == ProviderHealthStatus.DEGRADED


@pytest.mark.anyio
async def test_cache_hit_does_not_alter_imd_health_tracker():
    """
    Regression Test for Point 3:
    Verify that cache hits on MarineWarningService do NOT alter IMD provider health metrics.
    """
    from datetime import datetime, timezone
    from unittest.mock import AsyncMock
    from app.core.cache import InMemoryTTLCache
    from app.providers.marine import IMDMarineWarningProvider, ProviderHealthTracker
    from app.schemas.marine_warning import MarineWarningsResponse, MarineWarningType
    from app.services.marine_warning_service import MarineWarningService

    tracker = ProviderHealthTracker(provider_name="imd", is_configured=True)
    tracker.record_failure("Upstream timeout")
    assert tracker.consecutive_failures == 1
    initial_contact_at = tracker.last_contact_at
    assert tracker.last_success_at is None

    mock_provider = AsyncMock(spec=IMDMarineWarningProvider)
    mock_provider.provider_name = "imd"
    mock_provider.health_tracker = tracker

    cache: InMemoryTTLCache[MarineWarningsResponse] = InMemoryTTLCache(max_size=10, default_ttl_seconds=300.0)
    service = MarineWarningService(provider=mock_provider, cache=cache)

    # Prime cache manually for sea_bulletin
    cache_key = "marine:warnings:sea_bulletin"
    dummy_warnings = MarineWarningsResponse(
        source="imd",
        retrieved_at=datetime.now(timezone.utc),
        total_count=0,
        warning_type_filter="sea_bulletin",
        failed_categories=[],
        warnings=[],
    )
    await cache.set(cache_key, dummy_warnings)

    # Execute service call -> returns cache hit
    result = await service.get_warnings(warning_type=MarineWarningType.SEA_BULLETIN)
    assert result.cache_hit is True
    assert result.data is dummy_warnings

    # Verify mock provider was NEVER called
    mock_provider.fetch_sea_bulletins.assert_not_called()

    # CRITICAL: Verify provider health was NOT touched by cache hit
    assert tracker.consecutive_failures == 1
    assert tracker.last_contact_at == initial_contact_at
    assert tracker.last_success_at is None
    assert tracker.get_status().status == ProviderHealthStatus.DEGRADED

