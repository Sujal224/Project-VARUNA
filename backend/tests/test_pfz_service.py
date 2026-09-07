"""
Unit tests for PfzService.
Verifies business logic, in-memory TTL caching, and request-local ServiceResult wrapping.
"""
from datetime import datetime, timezone
from unittest.mock import AsyncMock, MagicMock
import pytest

from app.core.cache import InMemoryTTLCache
from app.schemas.pfz import AdvisoryStatus, PfzAdvisory
from app.schemas.provenance import DataType
from app.services.base import ServiceResult
from app.services.pfz_service import PfzService


def create_sample_advisory(advisory_id: str = "adv-01") -> PfzAdvisory:
    """Helper creating a PfzAdvisory model."""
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
        narrative="Favourable pelagic aggregation zone.",
        provenance={
            "source": "incois",
            "retrieved_at": datetime(2026, 9, 8, 8, 0, tzinfo=timezone.utc),
            "observed_at": None,
            "valid_at": datetime(2026, 9, 8, 6, 0, tzinfo=timezone.utc),
            "data_type": DataType.ADVISORY,
            "confidence": None,
        },
    )


@pytest.mark.anyio
async def test_pfz_service_get_advisories_cache_miss_and_hit():
    """Verifies that the first call misses cache and populates it, and the second hits cache."""
    mock_repo = MagicMock()
    mock_repo.list_advisories = AsyncMock(return_value=[create_sample_advisory("adv-01")])

    cache = InMemoryTTLCache(max_size=10, default_ttl_seconds=3600.0)
    service = PfzService(repository=mock_repo, cache=cache)

    # 1. First call -> Cache MISS
    result_1 = await service.get_advisories(sector="Andhra Pradesh", limit=20)
    assert isinstance(result_1, ServiceResult)
    assert result_1.cache_hit is False
    assert result_1.data.total_count == 1
    assert result_1.data.advisories[0].advisory_id == "adv-01"
    mock_repo.list_advisories.assert_awaited_once_with(
        sector="Andhra Pradesh",
        landing_centre_id=None,
        status=None,
        limit=20,
    )

    # 2. Second call -> Cache HIT
    mock_repo.list_advisories.reset_mock()
    result_2 = await service.get_advisories(sector="Andhra Pradesh", limit=20)
    assert isinstance(result_2, ServiceResult)
    assert result_2.cache_hit is True
    assert result_2.data.total_count == 1
    mock_repo.list_advisories.assert_not_awaited()


@pytest.mark.anyio
async def test_pfz_service_get_advisory_by_id_cache_miss_and_hit():
    """Verifies single advisory retrieval caching by advisory_id."""
    mock_repo = MagicMock()
    mock_repo.get_by_id = AsyncMock(return_value=create_sample_advisory("adv-single-01"))

    cache = InMemoryTTLCache(max_size=10, default_ttl_seconds=3600.0)
    service = PfzService(repository=mock_repo, cache=cache)

    # 1. First call -> Cache MISS
    result_1 = await service.get_advisory_by_id("adv-single-01")
    assert isinstance(result_1, ServiceResult)
    assert result_1.cache_hit is False
    assert result_1.data is not None
    assert result_1.data.advisory_id == "adv-single-01"
    mock_repo.get_by_id.assert_awaited_once_with("adv-single-01")

    # 2. Second call -> Cache HIT
    mock_repo.get_by_id.reset_mock()
    result_2 = await service.get_advisory_by_id("adv-single-01")
    assert isinstance(result_2, ServiceResult)
    assert result_2.cache_hit is True
    assert result_2.data.advisory_id == "adv-single-01"
    mock_repo.get_by_id.assert_not_awaited()


@pytest.mark.anyio
async def test_pfz_service_get_advisory_by_id_not_found():
    """Verifies single advisory retrieval when advisory does not exist."""
    mock_repo = MagicMock()
    mock_repo.get_by_id = AsyncMock(return_value=None)

    cache = InMemoryTTLCache(max_size=10, default_ttl_seconds=3600.0)
    service = PfzService(repository=mock_repo, cache=cache)

    result = await service.get_advisory_by_id("nonexistent")
    assert isinstance(result, ServiceResult)
    assert result.cache_hit is False
    assert result.data is None
    # None should not be cached
    assert await cache.size() == 0


@pytest.mark.anyio
async def test_pfz_service_get_advisories_repo_failure_does_not_populate_cache():
    """Verifies that repository errors propagate and leave cache empty (no stale fallback)."""
    mock_repo = MagicMock()
    mock_repo.list_advisories = AsyncMock(side_effect=RuntimeError("Database failure"))

    cache = InMemoryTTLCache(max_size=10, default_ttl_seconds=3600.0)
    service = PfzService(repository=mock_repo, cache=cache)

    with pytest.raises(RuntimeError, match="Database failure"):
        await service.get_advisories(sector="Andhra Pradesh")

    assert await cache.size() == 0


@pytest.mark.anyio
async def test_pfz_service_get_advisory_by_id_repo_failure_does_not_populate_cache():
    """Verifies that repository errors in single lookup propagate and leave cache empty."""
    mock_repo = MagicMock()
    mock_repo.get_by_id = AsyncMock(side_effect=RuntimeError("Database failure"))

    cache = InMemoryTTLCache(max_size=10, default_ttl_seconds=3600.0)
    service = PfzService(repository=mock_repo, cache=cache)

    with pytest.raises(RuntimeError, match="Database failure"):
        await service.get_advisory_by_id("adv-01")

    assert await cache.size() == 0
