"""
In-Memory Asynchronous TTL Cache for VARUNA Providers.

Provides an async-safe, bounded in-memory cache with monotonic TTL expiration
and LRU eviction. Designed for high performance without external infrastructure
dependencies (e.g. Redis).
"""
import asyncio
from dataclasses import dataclass
from datetime import datetime, timezone
import math
from typing import Any, Dict, Generic, Optional, Tuple, TypeVar

T = TypeVar("T")


@dataclass
class CacheEntry(Generic[T]):
    """Internal cache entry wrapper storing payload and temporal boundaries."""
    value: T
    expires_at_monotonic: float
    created_at_utc: datetime


def quantize_coordinates(latitude: float, longitude: float, precision: int = 2) -> Tuple[float, float]:
    """
    Rounds latitude and longitude to a specified decimal precision.

    Application performance optimization designed to group proximate client requests
    and prevent cache fragmentation from continuous GPS drift or micro-panning.
    Does NOT represent the exact Open-Meteo numerical model grid or an official
    maritime navigation standard.

    :param latitude: Latitude in decimal degrees (-90 to 90)
    :param longitude: Longitude in decimal degrees (-180 to 180)
    :param precision: Decimal places (default 2, ~1.1km at equator)
    :return: (quantized_lat, quantized_lon)
    """
    return round(latitude, precision), round(longitude, precision)


class InMemoryTTLCache(Generic[T]):
    """
    Thread- and async-safe bounded in-memory cache with monotonic TTL expiration.
    Maintains an internal dict where keys are ordered by insertion/access time.
    When capacity is reached, the oldest (least recently used) entry is evicted.
    Uses monotonic loop time to prevent clock shift anomalies.
    """

    def __init__(self, max_size: int = 1000, default_ttl_seconds: float = 300.0) -> None:
        if max_size < 1:
            raise ValueError("max_size must be at least 1")
        if default_ttl_seconds <= 0 or math.isnan(default_ttl_seconds) or math.isinf(default_ttl_seconds):
            raise ValueError("default_ttl_seconds must be a positive finite number")

        self.max_size = max_size
        self.default_ttl_seconds = default_ttl_seconds
        self._store: Dict[str, CacheEntry[T]] = {}
        self._lock = asyncio.Lock()

    async def get(self, key: str) -> Optional[T]:
        """
        Retrieves a cached value if present and unexpired.
        Moves accessed key to the most-recently-used position.
        """
        result = await self.get_with_metadata(key)
        return result[0] if result is not None else None

    async def get_with_metadata(self, key: str) -> Optional[Tuple[T, datetime, float]]:
        """
        Retrieves cached value alongside its creation timestamp and remaining TTL seconds.
        Returns None on cache miss or expiration.
        """
        async with self._lock:
            entry = self._store.get(key)
            if entry is None:
                return None

            try:
                loop = asyncio.get_running_loop()
                current_time = loop.time()
            except RuntimeError:
                import time
                current_time = time.monotonic()

            if current_time >= entry.expires_at_monotonic:
                # Expired - remove from store
                del self._store[key]
                return None

            # Refresh LRU access order: pop and re-insert at end
            self._store[key] = self._store.pop(key)
            remaining_ttl = entry.expires_at_monotonic - current_time
            return entry.value, entry.created_at_utc, remaining_ttl

    async def set(self, key: str, value: T, ttl_seconds: Optional[float] = None) -> None:
        """
        Stores an item with an explicit or default TTL.
        Evicts the oldest entry if max_size is reached.
        Rejects non-positive, infinite, or NaN TTL values.
        """
        ttl = ttl_seconds if ttl_seconds is not None else self.default_ttl_seconds
        if ttl <= 0 or math.isnan(ttl) or math.isinf(ttl):
            raise ValueError(f"ttl_seconds must be a positive finite number, got {ttl}")
        try:
            loop = asyncio.get_running_loop()
            current_time = loop.time()
        except RuntimeError:
            import time
            current_time = time.monotonic()

        expires_at = current_time + ttl
        created_at = datetime.now(timezone.utc)
        entry = CacheEntry(value=value, expires_at_monotonic=expires_at, created_at_utc=created_at)

        async with self._lock:
            if key in self._store:
                self._store.pop(key)
            elif len(self._store) >= self.max_size:
                # Evict oldest entry (first item in dict)
                oldest_key = next(iter(self._store))
                del self._store[oldest_key]

            self._store[key] = entry

    async def delete(self, key: str) -> bool:
        """Removes a key from the cache. Returns True if key existed."""
        async with self._lock:
            return self._store.pop(key, None) is not None

    async def clear(self) -> None:
        """Removes all items from the cache."""
        async with self._lock:
            self._store.clear()

    async def size(self) -> int:
        """Returns the current number of cached items."""
        async with self._lock:
            return len(self._store)


# ------------------------------------------------------------------------------
# Application Cache Singletons
# ------------------------------------------------------------------------------

# Marine conditions cache: 15-minute TTL as an application freshness policy
marine_conditions_cache: InMemoryTTLCache[Any] = InMemoryTTLCache(
    max_size=1000,
    default_ttl_seconds=900.0,
)

# IMD marine warnings cache: 5-minute TTL as an application caching policy
marine_warnings_cache: InMemoryTTLCache[Any] = InMemoryTTLCache(
    max_size=20,
    default_ttl_seconds=300.0,
)

# INCOIS PFZ advisories cache: 1-hour TTL as an application caching policy
# Official bulletins update 3 times per week (~48-72 hours). 1-hour TTL eliminates
# redundant database reads while ensuring timely freshness propagation.
pfz_advisories_cache: InMemoryTTLCache[Any] = InMemoryTTLCache(
    max_size=200,
    default_ttl_seconds=3600.0,
)
