"""
Unit tests for the bounded In-Memory TTL Cache and Coordinate Quantization.

Verifies:
- Bounded capacity and LRU eviction order
- Expiration semantics using monotonic time (no stale fallback)
- Async concurrency and thread safety
- Coordinate quantization precision and idempotence
"""
import asyncio
import time
import pytest

from app.core.cache import InMemoryTTLCache, quantize_coordinates


@pytest.mark.anyio
async def test_cache_set_and_get():
    """Verify basic set and get operations."""
    cache: InMemoryTTLCache[str] = InMemoryTTLCache(max_size=10, default_ttl_seconds=60.0)
    await cache.set("key1", "value1")

    val = await cache.get("key1")
    assert val == "value1"

    missing = await cache.get("nonexistent")
    assert missing is None


@pytest.mark.anyio
async def test_cache_delete_and_clear():
    """Verify delete and clear functionality."""
    cache: InMemoryTTLCache[int] = InMemoryTTLCache(max_size=10, default_ttl_seconds=60.0)
    await cache.set("a", 1)
    await cache.set("b", 2)

    assert await cache.size() == 2
    deleted = await cache.delete("a")
    assert deleted is True
    assert await cache.get("a") is None
    assert await cache.size() == 1

    delete_missing = await cache.delete("a")
    assert delete_missing is False

    await cache.clear()
    assert await cache.size() == 0
    assert await cache.get("b") is None


@pytest.mark.anyio
async def test_cache_ttl_expiration_no_stale_fallback():
    """
    Verify expired entries return None and are pruned upon access.
    No stale data is returned under any circumstances.
    """
    cache: InMemoryTTLCache[str] = InMemoryTTLCache(max_size=10, default_ttl_seconds=0.05)
    await cache.set("short_lived", "data", ttl_seconds=0.05)

    # Immediately available
    assert await cache.get("short_lived") == "data"

    # Wait for expiration
    await asyncio.sleep(0.06)

    # Must return None (safe behavior: miss on expiration)
    assert await cache.get("short_lived") is None
    # Underlying store should have purged it
    assert await cache.size() == 0


@pytest.mark.anyio
async def test_cache_lru_eviction_bounded_memory():
    """
    Verify that when max_size is reached, the least-recently-used entry is evicted.
    Accessing an existing entry marks it as recently used, protecting it from eviction.
    """
    cache: InMemoryTTLCache[str] = InMemoryTTLCache(max_size=3, default_ttl_seconds=60.0)

    await cache.set("k1", "v1")
    await cache.set("k2", "v2")
    await cache.set("k3", "v3")

    # Access k1 to make it most-recently used.
    # Order of MRU now: k2 (oldest), k3, k1 (newest)
    assert await cache.get("k1") == "v1"

    # Insert k4 -> should evict k2 (the least recently used)
    await cache.set("k4", "v4")

    assert await cache.size() == 3
    assert await cache.get("k2") is None  # Evicted!
    assert await cache.get("k1") == "v1"  # Retained
    assert await cache.get("k3") == "v3"  # Retained
    assert await cache.get("k4") == "v4"  # Retained


@pytest.mark.anyio
async def test_cache_metadata_retrieval():
    """Verify get_with_metadata returns the value, creation time, and positive remaining TTL."""
    cache: InMemoryTTLCache[str] = InMemoryTTLCache(max_size=5, default_ttl_seconds=10.0)
    await cache.set("meta_key", "meta_val", ttl_seconds=5.0)

    res = await cache.get_with_metadata("meta_key")
    assert res is not None
    val, created_at, remaining_ttl = res
    assert val == "meta_val"
    assert created_at is not None
    assert 0 < remaining_ttl <= 5.0


@pytest.mark.anyio
async def test_cache_concurrent_access():
    """Verify concurrent async readers and writers maintain cache integrity."""
    cache: InMemoryTTLCache[int] = InMemoryTTLCache(max_size=50, default_ttl_seconds=30.0)

    async def worker(worker_id: int):
        for i in range(20):
            key = f"key_{worker_id}_{i % 5}"
            await cache.set(key, i)
            val = await cache.get(key)
            assert val is not None

    tasks = [asyncio.create_task(worker(w)) for w in range(10)]
    await asyncio.gather(*tasks)

    # Bounded size must not be exceeded
    assert await cache.size() <= 50


def test_quantize_coordinates_accuracy():
    """Verify coordinate quantization preserves reasonable spatial granularity and is idempotent."""
    lat, lon = quantize_coordinates(22.80491, 87.92415, precision=2)
    assert lat == 22.80
    assert lon == 87.92

    # Verify idempotence
    lat2, lon2 = quantize_coordinates(lat, lon, precision=2)
    assert lat2 == lat
    assert lon2 == lon

    # Negative coordinates
    neg_lat, neg_lon = quantize_coordinates(-15.4382, -73.8191, precision=2)
    assert neg_lat == -15.44
    assert neg_lon == -73.82


@pytest.mark.anyio
async def test_cache_rejects_invalid_ttl_and_size():
    """Verify InMemoryTTLCache rejects non-positive, NaN, and infinite TTL and capacity values."""
    import math

    # Invalid max_size
    with pytest.raises(ValueError, match="max_size"):
        InMemoryTTLCache(max_size=0)
    with pytest.raises(ValueError, match="max_size"):
        InMemoryTTLCache(max_size=-10)

    # Invalid default_ttl_seconds
    with pytest.raises(ValueError, match="default_ttl_seconds"):
        InMemoryTTLCache(default_ttl_seconds=0)
    with pytest.raises(ValueError, match="default_ttl_seconds"):
        InMemoryTTLCache(default_ttl_seconds=-5.0)
    with pytest.raises(ValueError, match="default_ttl_seconds"):
        InMemoryTTLCache(default_ttl_seconds=float("nan"))
    with pytest.raises(ValueError, match="default_ttl_seconds"):
        InMemoryTTLCache(default_ttl_seconds=float("inf"))

    # Invalid per-item ttl_seconds in set()
    cache: InMemoryTTLCache[str] = InMemoryTTLCache(max_size=10, default_ttl_seconds=60.0)
    with pytest.raises(ValueError, match="ttl_seconds"):
        await cache.set("k", "v", ttl_seconds=0)
    with pytest.raises(ValueError, match="ttl_seconds"):
        await cache.set("k", "v", ttl_seconds=-1.0)
    with pytest.raises(ValueError, match="ttl_seconds"):
        await cache.set("k", "v", ttl_seconds=float("nan"))
    with pytest.raises(ValueError, match="ttl_seconds"):
        await cache.set("k", "v", ttl_seconds=float("inf"))


@pytest.mark.anyio
async def test_cache_isolation_step1_populates_singleton():
    """
    Step 1 of isolation proof: populate the global marine conditions singleton cache.
    The subsequent test verifies this does NOT persist across test boundaries.
    """
    from app.core.cache import marine_conditions_cache
    assert await marine_conditions_cache.size() == 0
    await marine_conditions_cache.set("test:isolation:step1", "leaked_val")
    assert await marine_conditions_cache.size() == 1


@pytest.mark.anyio
async def test_cache_isolation_step2_verifies_singleton_is_pristine():
    """
    Step 2 of isolation proof: verify that values set in step 1 are cleanly wiped
    by the hermetic autouse fixture before this test begins.
    """
    from app.core.cache import marine_conditions_cache
    assert await marine_conditions_cache.size() == 0
    assert await marine_conditions_cache.get("test:isolation:step1") is None


def test_data_type_canonical_values_and_aliases():
    """
    Verify the six canonical DataType semantic values remain distinct strings,
    and aliases preserve backward compatibility and unambiguous serialization.
    """
    from app.schemas.provenance import DataType

    # 1. Six canonical semantic values must remain distinct
    canonical_values = {
        DataType.OBSERVATION.value,
        DataType.FORECAST.value,
        DataType.ADVISORY.value,
        DataType.MODEL_PREDICTION.value,
        DataType.DERIVED_INSIGHT.value,
        DataType.STATIC_REFERENCE.value,
    }
    assert len(canonical_values) == 6
    assert canonical_values == {
        "observation",
        "forecast",
        "advisory",
        "model_prediction",
        "derived_insight",
        "static_reference",
    }

    # 2. Aliases map directly to canonical enum instances
    assert DataType.MODEL is DataType.MODEL_PREDICTION
    assert DataType.STATIC is DataType.STATIC_REFERENCE

    # 3. Serialization is unambiguous
    assert DataType("model_prediction") == DataType.MODEL_PREDICTION
    assert DataType("static_reference") == DataType.STATIC_REFERENCE
    assert str(DataType.MODEL_PREDICTION.value) == "model_prediction"


@pytest.mark.anyio
async def test_concurrent_service_calls_do_not_overwrite_cache_hit_state():
    """
    Concurrency Regression Test:
    Demonstrates that two concurrent service calls on the same shared MarineService instance
    (one resulting in a cache HIT and the other in a cache MISS) return independent, request-local
    ServiceResult instances without race conditions or overwriting each other's cache_hit state.
    """
    from datetime import datetime, timezone
    from unittest.mock import AsyncMock
    from app.core.cache import InMemoryTTLCache, quantize_coordinates
    from app.providers.marine import OpenMeteoMarineProvider
    from app.schemas.marine import MarineConditionsResponse
    from app.services.marine_service import MarineService

    cache: InMemoryTTLCache[MarineConditionsResponse] = InMemoryTTLCache(max_size=20, default_ttl_seconds=300.0)

    # Prime cache for Location A (HIT)
    lat_hit, lon_hit = 15.0, 73.0
    q_lat_hit, q_lon_hit = quantize_coordinates(lat_hit, lon_hit, precision=2)
    hit_key = f"marine:conditions:{q_lat_hit}:{q_lon_hit}:24"
    cached_payload = MarineConditionsResponse(
        requested_latitude=lat_hit,
        requested_longitude=lon_hit,
        retrieved_at=datetime.now(timezone.utc),
        forecast_hours=24,
        hourly_forecast=[],
    )
    await cache.set(hit_key, cached_payload)

    # Mock provider for Location B (MISS) with slight delay to interleave execution
    mock_provider = AsyncMock(spec=OpenMeteoMarineProvider)
    mock_provider.provider_name = "open_meteo"

    from tests.test_marine import build_sample_open_meteo_payload
    from app.providers.marine.open_meteo import OpenMeteoMarineRaw

    sample_raw = OpenMeteoMarineRaw.model_validate(build_sample_open_meteo_payload())

    async def delayed_fetch(lat, lon):
        await asyncio.sleep(0.02)  # Simulate network latency during miss
        return sample_raw

    mock_provider.fetch_marine_data.side_effect = delayed_fetch

    # Single shared service instance
    shared_service = MarineService(provider=mock_provider, cache=cache)

    # Launch two concurrent calls: Call 1 hits cache, Call 2 misses cache
    task_hit = asyncio.create_task(
        shared_service.get_marine_conditions(latitude=lat_hit, longitude=lon_hit, forecast_hours=24)
    )
    task_miss = asyncio.create_task(
        shared_service.get_marine_conditions(latitude=22.80, longitude=87.92, forecast_hours=24)
    )

    res_hit, res_miss = await asyncio.gather(task_hit, task_miss)

    # Assert request-local results are completely isolated
    assert res_hit.cache_hit is True
    assert res_hit.data is cached_payload

    assert res_miss.cache_hit is False
    assert res_miss.data.requested_latitude == 22.80


def test_service_result_immutability_and_proxy_semantics():
    """
    Verify ServiceResult:
    1. Genuinely immutable (frozen dataclass raises FrozenInstanceError on mutation)
    2. Transparently proxies valid attributes to underlying payload
    3. Accurately raises standard AttributeError for nonexistent attributes without recursion or swallowing
    4. Correctly reports hasattr as False for missing attributes
    """
    from dataclasses import FrozenInstanceError
    from app.services.base import ServiceResult

    class DummyPayload:
        def __init__(self):
            self.foo = "bar"
            self.count = 42

    payload = DummyPayload()
    res = ServiceResult(data=payload, cache_hit=True)

    # 1. Immutability
    with pytest.raises(FrozenInstanceError):
        res.cache_hit = False
    with pytest.raises(FrozenInstanceError):
        res.data = "new_payload"

    # 2. Transparent proxying of existing attributes
    assert res.foo == "bar"
    assert res.count == 42
    assert res.data is payload
    assert res.cache_hit is True

    # 3. Nonexistent attributes raise AttributeError directly from underlying model
    with pytest.raises(AttributeError, match="has no attribute 'nonexistent'"):
        _ = res.nonexistent

    # 4. hasattr semantics
    assert hasattr(res, "foo") is True
    assert hasattr(res, "count") is True
    assert hasattr(res, "data") is True
    assert hasattr(res, "cache_hit") is True
    assert hasattr(res, "nonexistent") is False
