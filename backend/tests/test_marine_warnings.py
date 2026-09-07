"""
Unit and Integration Tests for IMD Marine Warnings.

Verifies:
- MarineWarning and MarineWarningDetails domain schema validation
- IMD provider authentication and bounded timeouts
- Proper credential redaction (secrets never exposed)
- Robust normalization of all 4 warning types (Sea, Coastal, Port, Fishermen)
- Controlled error handling:
  * 503 on unconfigured credentials
  * 502 on upstream timeout / HTTP error / malformed JSON / invalid schema
  * 500 on unexpected internal VARUNA exception
- Warning type filtering (queries ONLY requested endpoint)
- Controlled aggregation with explicit failed_categories tracking
- Zero mock data injection and zero fabricated spatial coordinates
- Isolation from Firestore
"""
from datetime import datetime, timezone
from unittest.mock import AsyncMock, patch
import httpx
import pytest
from pydantic import ValidationError
from fastapi.testclient import TestClient

from app.api.v1.marine import get_imd_marine_warning_provider, get_marine_warning_service
from app.core.config import settings
from app.core.firebase import firebase_manager
from app.main import app
from app.providers.marine.base import (
    MarineProviderConfigurationError,
    MarineProviderError,
    MarineProviderResponseError,
    MarineProviderTimeoutError,
)
from app.providers.marine.imd import (
    IMDCoastalBulletinRaw,
    IMDFishermenWarningRaw,
    IMDMarineWarningProvider,
    IMDPortWarningRaw,
    IMDSeaBulletinRaw,
)
from app.schemas.marine_warning import (
    MarineWarning,
    MarineWarningDetails,
    MarineWarningsResponse,
    MarineWarningType,
)
from app.services.marine_warning_service import MarineWarningService, _try_parse_datetime

client = TestClient(app)


@pytest.fixture(autouse=True)
def cleanup_overrides():
    """Ensures dependency overrides do not leak between tests."""
    app.dependency_overrides.clear()
    yield
    app.dependency_overrides.clear()


# ==============================================================================
# 1. Domain Schema Validation Tests
# ==============================================================================

def test_marine_warning_schema_validation():
    """Verify MarineWarning model instantiation, provenance defaults, and field preservation."""
    now = datetime.now(timezone.utc)
    details = MarineWarningDetails(
        wind="45-55 kmph",
        sea_condition="Rough",
        port_signal="Local Cautionary Signal No. III",
    )
    warning = MarineWarning(
        warning_id="101",
        warning_type=MarineWarningType.SEA_BULLETIN,
        region="North Bay",
        port_signal="Local Cautionary Signal No. III",
        issued_at=now,
        valid_until=now,
        narrative="Squally weather with wind speed reaching 45-55 kmph.",
        details=details,
        source="imd",
        data_type="official_advisory",
        retrieved_at=now,
    )

    assert warning.warning_id == "101"
    assert warning.warning_type == MarineWarningType.SEA_BULLETIN
    assert warning.region == "North Bay"
    assert warning.port_signal == "Local Cautionary Signal No. III"
    assert warning.source == "imd"
    assert warning.data_type == "official_advisory"
    assert warning.details.wind == "45-55 kmph"
    assert warning.details.sea_condition == "Rough"
    assert "Squally" in warning.narrative


def test_marine_warning_minimal_schema():
    """Verify MarineWarning handles optional fields cleanly without fabrication."""
    now = datetime.now(timezone.utc)
    warning = MarineWarning(
        warning_type=MarineWarningType.PORT_WARNING,
        narrative="Port warning hoisted.",
        retrieved_at=now,
    )

    assert warning.warning_id is None
    assert warning.region is None
    assert warning.port_name is None
    assert warning.port_signal is None
    assert warning.issued_at is None
    assert warning.details.wind is None
    assert warning.source == "imd"
    assert warning.data_type == "official_advisory"


def test_marine_warning_details_forbids_extra_arbitrary_fields():
    """Verify MarineWarningDetails strictly rejects arbitrary unexpected fields."""
    with pytest.raises(ValueError):
        MarineWarningDetails.model_validate({"wind": "10 kt", "arbitrary_invented_key": "injected"})


def test_marine_warnings_response_schema():
    """Verify MarineWarningsResponse wrapper attributes and failed_categories default."""
    now = datetime.now(timezone.utc)
    response = MarineWarningsResponse(
        source="imd",
        retrieved_at=now,
        total_count=0,
        warning_type_filter=None,
        failed_categories=[],
        warnings=[],
    )
    assert response.source == "imd"
    assert response.total_count == 0
    assert response.failed_categories == []
    assert response.warnings == []


# ==============================================================================
# 2. Provider Authentication & Configuration Tests
# ==============================================================================

def test_provider_unconfigured_raises_configuration_error():
    """Verify provider raises MarineProviderConfigurationError if API Key or Token is missing."""
    provider = IMDMarineWarningProvider(api_key=None, api_token=None)
    with pytest.raises(MarineProviderConfigurationError) as exc_info:
        provider._verify_configuration()
    assert "credentials are not configured" in str(exc_info.value).lower()

    # Empty strings must also raise
    provider_empty = IMDMarineWarningProvider(api_key="   ", api_token="  ")
    with pytest.raises(MarineProviderConfigurationError):
        provider_empty._verify_configuration()


def test_provider_builds_two_part_auth_headers():
    """Verify provider generates X-Api-Key, Authorization Bearer, and Accept headers."""
    provider = IMDMarineWarningProvider(
        api_key="secret-key-xyz",
        api_token="jwt-token-abc",
    )
    headers = provider._build_auth_headers()

    assert headers["X-Api-Key"] == "secret-key-xyz"
    assert headers["Authorization"] == "Bearer jwt-token-abc"
    assert headers["Accept"] == "application/json"


def test_provider_repr_sanitizes_credentials():
    """Verify provider string representation never prints raw keys or JWT tokens."""
    provider = IMDMarineWarningProvider(
        api_key="very-secret-api-key",
        api_token="super-secret-jwt-token",
    )
    rep = repr(provider)
    assert "very-secret-api-key" not in rep
    assert "super-secret-jwt-token" not in rep
    assert "configured=True" in rep


# ==============================================================================
# 3. Provider Transport & Upstream Error Tests (Mocked HTTPX)
# ==============================================================================

@pytest.mark.anyio
async def test_provider_timeout_raises_marine_provider_timeout_error():
    """Verify upstream HTTP timeout is caught and re-raised as MarineProviderTimeoutError."""
    mock_client = AsyncMock(spec=httpx.AsyncClient)
    mock_client.get.side_effect = httpx.TimeoutException("Connection timed out")

    provider = IMDMarineWarningProvider(
        api_key="dummy-key",
        api_token="dummy-token",
        client=mock_client,
    )

    with pytest.raises(MarineProviderTimeoutError) as exc_info:
        await provider.fetch_sea_bulletins()
    assert "timed out" in str(exc_info.value).lower()
    assert "dummy-key" not in str(exc_info.value)


@pytest.mark.anyio
async def test_provider_http_status_error_raises_response_error():
    """Verify non-2xx status code from IMD raises MarineProviderResponseError."""
    mock_response = httpx.Response(
        status_code=500,
        request=httpx.Request("GET", "https://api.imd.gov.in/api/v1/seabulletin"),
    )
    mock_client = AsyncMock(spec=httpx.AsyncClient)
    mock_client.get.return_value = mock_response

    provider = IMDMarineWarningProvider(
        api_key="dummy-key",
        api_token="dummy-token",
        client=mock_client,
    )

    with pytest.raises(MarineProviderResponseError) as exc_info:
        await provider.fetch_sea_bulletins()
    assert exc_info.value.status_code == 500
    assert "http error 500" in str(exc_info.value).lower()


@pytest.mark.anyio
async def test_provider_transport_error_raises_provider_error():
    """Verify network connection errors map to MarineProviderError."""
    mock_client = AsyncMock(spec=httpx.AsyncClient)
    mock_client.get.side_effect = httpx.ConnectError("DNS resolution failure")

    provider = IMDMarineWarningProvider(
        api_key="dummy-key",
        api_token="dummy-token",
        client=mock_client,
    )

    with pytest.raises(MarineProviderError):
        await provider.fetch_coastal_bulletins()


@pytest.mark.anyio
async def test_provider_malformed_json_raises_response_error():
    """Verify invalid/non-JSON upstream content raises MarineProviderResponseError."""
    mock_response = httpx.Response(
        status_code=200,
        content=b"<html><body>502 Bad Gateway from Cloudflare</body></html>",
        request=httpx.Request("GET", "https://api.imd.gov.in/api/v1/portwarning"),
    )
    mock_client = AsyncMock(spec=httpx.AsyncClient)
    mock_client.get.return_value = mock_response

    provider = IMDMarineWarningProvider(
        api_key="dummy-key",
        api_token="dummy-token",
        client=mock_client,
    )

    with pytest.raises(MarineProviderResponseError) as exc_info:
        await provider.fetch_port_warnings()
    assert "malformed json" in str(exc_info.value).lower()


@pytest.mark.anyio
async def test_provider_fetch_all_warnings_raises_when_all_fail():
    """Verify fetch_all_warnings raises provider error if every category fails."""
    mock_client = AsyncMock(spec=httpx.AsyncClient)
    mock_client.get.side_effect = httpx.ConnectError("Service unreachable")

    provider = IMDMarineWarningProvider(
        api_key="dummy-key",
        api_token="dummy-token",
        client=mock_client,
    )

    with pytest.raises(MarineProviderError):
        await provider.fetch_all_warnings()


# ==============================================================================
# 4. Service Normalization & Data Integrity Tests
# ==============================================================================

@pytest.mark.anyio
async def test_service_normalization_all_categories():
    """Verify MarineWarningService normalizes Sea, Coastal, Port, and Fishermen raw data."""
    mock_provider = AsyncMock(spec=IMDMarineWarningProvider)
    mock_provider.provider_name = "imd"

    mock_provider.fetch_all_warnings.return_value = {
        "coastal_bulletin": {
            "items": [
                IMDCoastalBulletinRaw(
                    Id=2,
                    Layer="South Tamilnadu coast",
                    Dated="2026-09-07 06:00:00",
                    Valid_Upto="2026-09-07 18:00:00",
                    Wind="Westerly 15 to 20 knots",
                    Weather="Fair",
                    Visibility="Good",
                    Sea_Condition="Slight",
                    Port_Warning="Nil",
                    Information="Coastal weather remains normal",
                )
            ],
            "error": None,
        },
        "sea_bulletin": {
            "items": [
                IMDSeaBulletinRaw(
                    Id=1,
                    Layer="North Bay",
                    Dated="2026-09-07 12:00:00",
                    Valid_Upto="2026-09-08 12:00:00",
                    Wind="Southwesterly 20 to 25 knots",
                    Weather="Widespread rain or thundershowers",
                    Visibility="Moderate becoming poor in rain",
                    Sea_Condition="Moderate to rough",
                    Port_Warning="Nil",
                    Information="Low pressure area over North Bay",
                )
            ],
            "error": None,
        },
        "port_warning": {
            "items": [
                IMDPortWarningRaw(
                    Id=3,
                    PortId=108,
                    PortName="Chennai Port",
                    Signal="Local Cautionary Signal No. III",
                    Information="Hoisted Local Cautionary Signal No. 3 due to depression",
                    Dated="2026-09-07 09:00:00",
                    Valid_Upto="2026-09-08 09:00:00",
                )
            ],
            "error": None,
        },
        "fishermen_warning": {
            "items": [
                IMDFishermenWarningRaw(
                    Id=4,
                    Area="Southwest Bay of Bengal",
                    Warning="Fishermen are advised not to venture into Southwest Bay of Bengal",
                    Information="Squally wind speed reaching 45-55 kmph",
                    Dated="2026-09-07 11:00:00",
                    Valid_Upto="2026-09-08 11:00:00",
                )
            ],
            "error": None,
        },
    }

    service = MarineWarningService(provider=mock_provider)
    response = await service.get_warnings()

    assert response.source == "imd"
    assert response.total_count == 4
    assert len(response.warnings) == 4
    assert response.failed_categories == []

    # Verify Sea Bulletin
    sea = next(w for w in response.warnings if w.warning_type == MarineWarningType.SEA_BULLETIN)
    assert sea.region == "North Bay"
    assert sea.details.wind == "Southwesterly 20 to 25 knots"
    assert sea.details.sea_condition == "Moderate to rough"
    assert sea.source == "imd"
    assert sea.data_type == "official_advisory"
    assert sea.issued_at is not None

    # Verify Coastal Bulletin
    coastal = next(w for w in response.warnings if w.warning_type == MarineWarningType.COASTAL_BULLETIN)
    assert coastal.coastal_area == "South Tamilnadu coast"
    assert coastal.details.visibility == "Good"

    # Verify Port Warning
    port = next(w for w in response.warnings if w.warning_type == MarineWarningType.PORT_WARNING)
    assert port.port_name == "Chennai Port"
    assert port.port_id == "108"
    assert port.port_signal == "Local Cautionary Signal No. III"
    assert port.details.port_signal == "Local Cautionary Signal No. III"
    assert "Signal No. 3" in port.narrative

    # Verify Fishermen Warning
    fish = next(w for w in response.warnings if w.warning_type == MarineWarningType.FISHERMEN_WARNING)
    assert fish.region == "Southwest Bay of Bengal"
    assert fish.details.fishermen_advisory == "Fishermen are advised not to venture into Southwest Bay of Bengal"
    assert "not to venture" in fish.narrative


@pytest.mark.anyio
async def test_service_controlled_aggregation_partial_failure():
    """Verify that if one category fails, other categories succeed and failed_categories is populated."""
    mock_provider = AsyncMock(spec=IMDMarineWarningProvider)
    mock_provider.provider_name = "imd"

    mock_provider.fetch_all_warnings.return_value = {
        "coastal_bulletin": {
            "items": [IMDCoastalBulletinRaw(Id=1, Layer="Kerala coast", Information="Fair weather")],
            "error": None,
        },
        "sea_bulletin": {
            "items": [],
            "error": None,
        },
        "port_warning": {
            "items": [],
            "error": "Upstream IMD service timed out for endpoint '/portwarning'",
        },
        "fishermen_warning": {
            "items": [IMDFishermenWarningRaw(Id=2, Area="Arabian Sea", Warning="Rough sea warning")],
            "error": None,
        },
    }

    service = MarineWarningService(provider=mock_provider)
    response = await service.get_warnings()

    assert response.total_count == 2
    assert "port_warning" in response.failed_categories
    assert len(response.failed_categories) == 1
    assert any(w.coastal_area == "Kerala coast" for w in response.warnings)
    assert any(w.region == "Arabian Sea" for w in response.warnings)


@pytest.mark.anyio
async def test_no_fabricated_geographic_mapping():
    """Verify that warnings contain only official labels and zero fabricated coordinates/polygons."""
    mock_provider = AsyncMock(spec=IMDMarineWarningProvider)
    mock_provider.provider_name = "imd"
    mock_provider.fetch_sea_bulletins.return_value = [
        IMDSeaBulletinRaw(Id=1, Layer="West Central Bay", Information="Rough sea")
    ]

    service = MarineWarningService(provider=mock_provider)
    res = await service.get_warnings(warning_type=MarineWarningType.SEA_BULLETIN)

    w = res.warnings[0]
    # Ensure no coordinate attributes or fabricated geometries exist on MarineWarning
    assert not hasattr(w, "latitude")
    assert not hasattr(w, "longitude")
    assert not hasattr(w, "polygon")
    assert not hasattr(w, "bounding_box")
    assert w.region == "West Central Bay"


@pytest.mark.anyio
async def test_no_mock_warning_data_when_upstream_empty():
    """Verify service returns total_count=0 when upstream returns no warnings; no mock data is generated."""
    mock_provider = AsyncMock(spec=IMDMarineWarningProvider)
    mock_provider.provider_name = "imd"
    mock_provider.fetch_all_warnings.return_value = {
        "coastal_bulletin": {"items": [], "error": None},
        "sea_bulletin": {"items": [], "error": None},
        "port_warning": {"items": [], "error": None},
        "fishermen_warning": {"items": [], "error": None},
    }

    service = MarineWarningService(provider=mock_provider)
    res = await service.get_warnings()

    assert res.total_count == 0
    assert res.warnings == []
    assert res.failed_categories == []


@pytest.mark.anyio
async def test_service_warning_type_filtering_queries_only_requested_endpoint():
    """Verify warning_type queries ONLY the requested endpoint, not all four."""
    mock_provider = AsyncMock(spec=IMDMarineWarningProvider)
    mock_provider.provider_name = "imd"
    mock_provider.fetch_port_warnings.return_value = [
        IMDPortWarningRaw(Id=1, PortName="Kolkata Port", Signal="Cautionary Signal 1")
    ]

    service = MarineWarningService(provider=mock_provider)
    res = await service.get_warnings(warning_type=MarineWarningType.PORT_WARNING)

    assert res.total_count == 1
    assert res.warning_type_filter == "port_warning"
    mock_provider.fetch_port_warnings.assert_called_once()
    mock_provider.fetch_sea_bulletins.assert_not_called()
    mock_provider.fetch_coastal_bulletins.assert_not_called()
    mock_provider.fetch_fishermen_warnings.assert_not_called()
    mock_provider.fetch_all_warnings.assert_not_called()


# ==============================================================================
# 5. API Endpoint Integration Tests (GET /api/v1/marine/warnings)
# ==============================================================================

def test_endpoint_unconfigured_credentials_returns_503():
    """Verify endpoint returns HTTP 503 when IMD credentials are not configured."""
    with patch.object(settings, "IMD_API_KEY", None), patch.object(settings, "IMD_API_TOKEN", None):
        res = client.get("/api/v1/marine/warnings")
        assert res.status_code == 503
        payload = res.json()
        assert payload["success"] is False
        assert "not configured" in payload["message"].lower()


def test_endpoint_successful_retrieval_with_mock_service():
    """Verify endpoint returns 200 with standard envelope and serialized warnings."""
    now = datetime.now(timezone.utc)
    sample_response = MarineWarningsResponse(
        source="imd",
        retrieved_at=now,
        total_count=1,
        warning_type_filter=None,
        failed_categories=[],
        warnings=[
            MarineWarning(
                warning_id="99",
                warning_type=MarineWarningType.PORT_WARNING,
                port_name="Visakhapatnam Port",
                port_signal="Local Cautionary Signal No. 3",
                narrative="Cautionary advisory for Visakhapatnam Port",
                source="imd",
                data_type="official_advisory",
                retrieved_at=now,
            )
        ],
    )

    mock_service = AsyncMock(spec=MarineWarningService)
    mock_service.get_warnings.return_value = sample_response

    app.dependency_overrides[get_marine_warning_service] = lambda: mock_service

    res = client.get("/api/v1/marine/warnings")
    assert res.status_code == 200

    body = res.json()
    assert body["success"] is True
    assert body["message"] == "Marine warnings retrieved successfully"
    data = body["data"]
    assert data["source"] == "imd"
    assert data["total_count"] == 1
    assert data["warnings"][0]["port_name"] == "Visakhapatnam Port"
    assert data["warnings"][0]["port_signal"] == "Local Cautionary Signal No. 3"


def test_endpoint_invalid_warning_type_returns_422():
    """Verify invalid warning_type query parameter returns 422 Unprocessable Entity."""
    res = client.get("/api/v1/marine/warnings?warning_type=invalid_category")
    assert res.status_code == 422


def test_endpoint_upstream_timeout_returns_502():
    """Verify upstream provider timeout maps cleanly to HTTP 502 without stack traces."""
    mock_service = AsyncMock(spec=MarineWarningService)
    mock_service.get_warnings.side_effect = MarineProviderTimeoutError("Request timed out", provider="imd")

    app.dependency_overrides[get_marine_warning_service] = lambda: mock_service

    res = client.get("/api/v1/marine/warnings")
    assert res.status_code == 502
    body = res.json()
    assert body["success"] is False
    assert "timed out" in body["message"].lower()


def test_endpoint_upstream_http_error_returns_502():
    """Verify upstream provider HTTP failure maps cleanly to HTTP 502."""
    mock_service = AsyncMock(spec=MarineWarningService)
    mock_service.get_warnings.side_effect = MarineProviderResponseError("HTTP 500 error", status_code=500, provider="imd")

    app.dependency_overrides[get_marine_warning_service] = lambda: mock_service

    res = client.get("/api/v1/marine/warnings")
    assert res.status_code == 502
    body = res.json()
    assert body["success"] is False
    assert "upstream" in body["message"].lower()


def test_endpoint_unexpected_internal_error_returns_500():
    """Verify unexpected internal exception maps to HTTP 500 (NOT 502) without leaking tracebacks."""
    mock_service = AsyncMock(spec=MarineWarningService)
    mock_service.get_warnings.side_effect = RuntimeError("Fatal memory corruption or internal failure")

    app.dependency_overrides[get_marine_warning_service] = lambda: mock_service

    res = client.get("/api/v1/marine/warnings")
    assert res.status_code == 500
    body = res.json()
    assert body["success"] is False
    assert "internal server error" in body["message"].lower()
    # Ensure internal exception details are not leaked
    assert "corruption" not in body["message"].lower()


def test_endpoint_does_not_access_firestore():
    """Verify marine warnings retrieval never invokes Firestore."""
    now = datetime.now(timezone.utc)
    sample_response = MarineWarningsResponse(
        source="imd",
        retrieved_at=now,
        total_count=0,
        failed_categories=[],
        warnings=[],
    )
    mock_service = AsyncMock(spec=MarineWarningService)
    mock_service.get_warnings.return_value = sample_response

    app.dependency_overrides[get_marine_warning_service] = lambda: mock_service

    with patch.object(firebase_manager, "get_firestore_client") as mock_firestore:
        res = client.get("/api/v1/marine/warnings")
        assert res.status_code == 200
        mock_firestore.assert_not_called()


# ==============================================================================
# 6. Structural Validation, Boundary Protection & Timestamp Parser Tests
# ==============================================================================

def test_raw_imd_models_structural_validation_rejects_bogus_objects():
    """Verify raw models reject objects with zero recognized domain fields (e.g. {'foo': 'bar'})."""
    # Reject arbitrary unrecognized dictionary
    with pytest.raises(ValidationError):
        IMDSeaBulletinRaw.model_validate({"foo": "bar"})

    with pytest.raises(ValidationError):
        IMDCoastalBulletinRaw.model_validate({"foo": "bar"})

    with pytest.raises(ValidationError):
        IMDPortWarningRaw.model_validate({"foo": "bar"})

    with pytest.raises(ValidationError):
        IMDFishermenWarningRaw.model_validate({"foo": "bar"})

    # Reject empty dictionaries
    with pytest.raises(ValidationError):
        IMDSeaBulletinRaw.model_validate({})

    with pytest.raises(ValidationError):
        IMDCoastalBulletinRaw.model_validate({})

    with pytest.raises(ValidationError):
        IMDPortWarningRaw.model_validate({})

    with pytest.raises(ValidationError):
        IMDFishermenWarningRaw.model_validate({})

    # Reject whitespace-only content
    with pytest.raises(ValidationError):
        IMDSeaBulletinRaw.model_validate({"Layer": "   ", "Wind": "  "})


def test_raw_imd_models_tolerate_legitimate_optional_and_harmless_extra_fields():
    """Verify raw models tolerate legitimate optional fields and harmless future extra fields."""
    # Harmless extra field with valid domain field
    sea = IMDSeaBulletinRaw.model_validate({"Layer": "North Bay", "future_unknown_attr": "ok"})
    assert sea.Layer == "North Bay"

    coastal = IMDCoastalBulletinRaw.model_validate({"Weather": "Fair", "extra_metric": 42})
    assert coastal.Weather == "Fair"

    port = IMDPortWarningRaw.model_validate({"PortName": "Paradip", "Signal": "Signal II", "extra": True})
    assert port.Port_Name == "Paradip"
    assert port.Signal_Hoisted == "Signal II"

    fish = IMDFishermenWarningRaw.model_validate({"Warning": "Do not venture out", "metadata": {}})
    assert fish.Warning == "Do not venture out"


@pytest.mark.anyio
async def test_provider_fetch_rejects_invalid_payloads():
    """Verify provider fetch methods raise MarineProviderResponseError on invalid item structures."""
    mock_client = AsyncMock(spec=httpx.AsyncClient)
    # Upstream returns array of unrecognized objects
    mock_client.get.return_value = httpx.Response(
        status_code=200,
        json=[{"foo": "bar"}],
        request=httpx.Request("GET", "https://api.imd.gov.in/api/v1/seabulletin"),
    )

    provider = IMDMarineWarningProvider(
        api_key="valid-key",
        api_token="valid-token",
        client=mock_client,
    )

    with pytest.raises(MarineProviderResponseError) as exc_info:
        await provider.fetch_sea_bulletins()
    assert "invalid payload structure" in str(exc_info.value).lower()

    # Upstream returns array with non-dict item
    mock_client.get.return_value = httpx.Response(
        status_code=200,
        json=["not-a-dict"],
        request=httpx.Request("GET", "https://api.imd.gov.in/api/v1/coastalbulletin"),
    )
    with pytest.raises(MarineProviderResponseError):
        await provider.fetch_coastal_bulletins()


def test_service_normalizers_reject_invalid_items_at_boundary():
    """Verify service normalizers reject invalid items at provider/service boundary."""
    now = datetime.now(timezone.utc)
    service = MarineWarningService()

    with pytest.raises(ValidationError):
        service._normalize_sea_bulletin({"foo": "bar"}, now)

    with pytest.raises(ValidationError):
        service._normalize_coastal_bulletin({"foo": "bar"}, now)

    with pytest.raises(ValidationError):
        service._normalize_port_warning({"foo": "bar"}, now)

    with pytest.raises(ValidationError):
        service._normalize_fishermen_warning({"foo": "bar"}, now)


def test_timestamp_parser_comprehensive():
    """
    Verify timestamp parser:
    - Preserves and converts timezone-aware timestamps to UTC
    - Naive timestamps are interpreted deliberately as IST (UTC+05:30) and converted to UTC
    - Explicit 'IST', 'UTC', 'GMT' suffixes are recognized
    - Invalid timestamps return None without crashing
    - Missing timestamps return None (zero fabrication)
    """
    # 1. Timezone-aware ISO (+05:30) -> UTC
    dt_aware = _try_parse_datetime("2026-09-08T12:00:00+05:30")
    assert dt_aware == datetime(2026, 9, 8, 6, 30, tzinfo=timezone.utc)

    # 2. Timezone-aware ISO UTC (Z) -> UTC
    dt_utc = _try_parse_datetime("2026-09-08T12:00:00Z")
    assert dt_utc == datetime(2026, 9, 8, 12, 0, tzinfo=timezone.utc)

    # 3. Naive ISO -> Deliberately interpreted as IST, converted to UTC
    dt_naive = _try_parse_datetime("2026-09-08T12:00:00")
    assert dt_naive == datetime(2026, 9, 8, 6, 30, tzinfo=timezone.utc)

    # 4. Explicit IST suffix -> UTC
    dt_ist = _try_parse_datetime("2026-09-08 12:00:00 IST")
    assert dt_ist == datetime(2026, 9, 8, 6, 30, tzinfo=timezone.utc)

    # 5. Explicit UTC suffix -> UTC
    dt_utc_sfx = _try_parse_datetime("2026-09-08 12:00:00 UTC")
    assert dt_utc_sfx == datetime(2026, 9, 8, 12, 0, tzinfo=timezone.utc)

    # 6. Explicit GMT suffix -> UTC
    dt_gmt_sfx = _try_parse_datetime("2026-09-08 12:00:00 GMT")
    assert dt_gmt_sfx == datetime(2026, 9, 8, 12, 0, tzinfo=timezone.utc)

    # 7. Common IMD candidate format (%d-%m-%Y %H:%M:%S) -> IST to UTC
    dt_fmt = _try_parse_datetime("08-09-2026 12:00:00")
    assert dt_fmt == datetime(2026, 9, 8, 6, 30, tzinfo=timezone.utc)

    # 8. Date-only format (%d/%m/%Y) -> IST midnight to UTC
    dt_date = _try_parse_datetime("08/09/2026")
    assert dt_date == datetime(2026, 9, 7, 18, 30, tzinfo=timezone.utc)

    # 9. Invalid timestamps return None without crashing
    assert _try_parse_datetime("invalid-timestamp-string") is None
    assert _try_parse_datetime("9999-99-99 99:99:99") is None

    # 10. Missing / empty returns None (zero fabrication)
    assert _try_parse_datetime("") is None
    assert _try_parse_datetime(None) is None


def test_endpoint_provider_level_dependency_override():
    """Verify provider instance can be overridden at the FastAPI dependency level."""
    mock_provider = AsyncMock(spec=IMDMarineWarningProvider)
    mock_provider.provider_name = "imd"
    mock_provider.fetch_all_warnings.return_value = {
        "coastal_bulletin": {"items": [], "error": None},
        "sea_bulletin": {
            "items": [
                IMDSeaBulletinRaw(Id=10, Layer="South Bay", Weather="Clear sky", Wind="Calm")
            ],
            "error": None,
        },
        "port_warning": {"items": [], "error": None},
        "fishermen_warning": {"items": [], "error": None},
    }

    # Override provider dependency (not service)
    app.dependency_overrides[get_imd_marine_warning_provider] = lambda: mock_provider

    res = client.get("/api/v1/marine/warnings")
    assert res.status_code == 200
    body = res.json()
    assert body["success"] is True
    assert body["data"]["total_count"] == 1
    assert body["data"]["warnings"][0]["region"] == "South Bay"
    assert body["data"]["warnings"][0]["source"] == "imd"
    assert body["data"]["warnings"][0]["data_type"] == "official_advisory"


@pytest.mark.anyio
async def test_fetch_all_warnings_bounded_concurrency_partial_and_total_failure():
    """Verify fetch_all_warnings handles partial and total failures with bounded concurrency."""
    mock_client = AsyncMock(spec=httpx.AsyncClient)

    # Simulate 1 endpoint failing with 500, other 3 returning empty lists []
    def side_effect(url, **kwargs):
        if "portwarning" in url:
            return httpx.Response(status_code=500, request=httpx.Request("GET", url))
        return httpx.Response(status_code=200, json=[], request=httpx.Request("GET", url))

    mock_client.get.side_effect = side_effect

    provider = IMDMarineWarningProvider(
        api_key="test-key",
        api_token="test-token",
        client=mock_client,
    )

    # Partial failure: port_warning fails, 3 succeed -> returns aggregated results
    agg = await provider.fetch_all_warnings()
    assert agg["port_warning"]["error"] is not None
    assert agg["sea_bulletin"]["error"] is None
    assert agg["coastal_bulletin"]["error"] is None
    assert agg["fishermen_warning"]["error"] is None

    # Total failure: all endpoints fail -> raises provider exception
    mock_client.get.side_effect = httpx.TimeoutException("All timed out")
    with pytest.raises(MarineProviderTimeoutError):
        await provider.fetch_all_warnings()


def test_marine_warnings_caching_and_correlation_headers():
    """
    Verify:
    1. First request for warnings is a cache MISS and queries provider.
    2. Second request with same warning_type filter is a cache HIT and does NOT re-query provider.
    3. Canonical X-Request-ID and X-Cache headers are present in responses.
    """
    mock_provider = AsyncMock(spec=IMDMarineWarningProvider)
    mock_provider.provider_name = "imd"
    mock_provider.fetch_sea_bulletins.return_value = [
        IMDSeaBulletinRaw(Id=101, Layer="North Bay", Weather="Scattered rain", Wind="15 knots")
    ]

    app.dependency_overrides[get_imd_marine_warning_provider] = lambda: mock_provider

    # 1. First call -> Cache MISS
    res1 = client.get("/api/v1/marine/warnings?warning_type=sea_bulletin")
    assert res1.status_code == 200
    assert res1.headers.get("X-Cache") == "MISS"
    assert res1.headers.get("X-Request-ID") is not None
    assert mock_provider.fetch_sea_bulletins.call_count == 1

    # 2. Second call -> Cache HIT
    res2 = client.get("/api/v1/marine/warnings?warning_type=sea_bulletin")
    assert res2.status_code == 200
    assert res2.headers.get("X-Cache") == "HIT"
    assert res2.headers.get("X-Request-ID") is not None
    # Provider must NOT have been called a second time
    assert mock_provider.fetch_sea_bulletins.call_count == 1
