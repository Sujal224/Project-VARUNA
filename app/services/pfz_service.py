"""
Potential Fishing Zone (PFZ) Business Logic Service.

Orchestrates retrieval of official INCOIS fishing zone advisories through
the PfzRepository and provides in-memory TTL caching with request-local
ServiceResult wrapping.
"""
from datetime import datetime, timezone
from typing import Any, Optional

from app.core.cache import InMemoryTTLCache, pfz_advisories_cache
from app.core.logging import logger
from app.repositories.pfz_repository import PfzRepository
from app.schemas.pfz import AdvisoryStatus, PfzAdvisoriesResponse, PfzAdvisory
from app.services.base import ServiceResult


class PfzService:
    """
    Service layer for Potential Fishing Zone (PFZ) advisories.
    Decoupled from persistence and transport details.
    Applies in-memory caching with a 1-hour TTL as an application caching policy.
    Returns request-local ServiceResult to eliminate concurrency risks on transport cache state.
    """

    def __init__(
        self,
        repository: PfzRepository,
        cache: Optional[InMemoryTTLCache[Any]] = None,
    ) -> None:
        self.repository = repository
        self.cache: InMemoryTTLCache[Any] = cache or pfz_advisories_cache

    async def get_advisories(
        self,
        sector: Optional[str] = None,
        landing_centre_id: Optional[str] = None,
        status: Optional[AdvisoryStatus] = None,
        limit: int = 20,
    ) -> ServiceResult[PfzAdvisoriesResponse]:
        """
        Retrieves matching PFZ advisories from persistence or cache.

        :param sector: Optional coastal sector filter (e.g. 'Andhra Pradesh')
        :param landing_centre_id: Optional landing centre identifier
        :param status: Optional status filter (default 'active')
        :param limit: Maximum number of records to return
        :return: Request-local ServiceResult containing PfzAdvisoriesResponse and cache_hit flag
        """
        status_key = status.value if status else "all"
        cache_key = f"pfz:advisories:{sector or 'all'}:{landing_centre_id or 'all'}:{status_key}:{limit}"

        # 1. Fresh cache hit -> return cached response immediately
        cached_response = await self.cache.get(cache_key)
        if cached_response is not None:
            logger.debug(f"[pfz-service] Cache HIT for key '{cache_key}'")
            return ServiceResult(data=cached_response, cache_hit=True)

        # 2. Cache miss -> query repository
        logger.debug(f"[pfz-service] Cache MISS for key '{cache_key}'")
        advisories = await self.repository.list_advisories(
            sector=sector,
            landing_centre_id=landing_centre_id,
            status=status,
            limit=limit,
        )

        response_payload = PfzAdvisoriesResponse(
            source="incois",
            retrieved_at=datetime.now(timezone.utc),
            total_count=len(advisories),
            sector_filter=sector,
            landing_centre_filter=landing_centre_id,
            status_filter=status.value if status else None,
            advisories=advisories,
        )

        # 3. Populate cache (3600s TTL = 1 hour policy)
        await self.cache.set(cache_key, response_payload, ttl_seconds=3600.0)
        return ServiceResult(data=response_payload, cache_hit=False)

    async def get_advisory_by_id(
        self,
        advisory_id: str,
    ) -> ServiceResult[Optional[PfzAdvisory]]:
        """
        Retrieves a single PFZ advisory by its unique identifier.

        :param advisory_id: Unique advisory business key
        :return: Request-local ServiceResult containing PfzAdvisory (or None) and cache_hit flag
        """
        cache_key = f"pfz:advisory:{advisory_id}"

        cached_advisory = await self.cache.get(cache_key)
        if cached_advisory is not None:
            logger.debug(f"[pfz-service] Cache HIT for key '{cache_key}'")
            return ServiceResult(data=cached_advisory, cache_hit=True)

        logger.debug(f"[pfz-service] Cache MISS for key '{cache_key}'")
        advisory = await self.repository.get_by_id(advisory_id)

        if advisory is not None:
            await self.cache.set(cache_key, advisory, ttl_seconds=3600.0)

        return ServiceResult(data=advisory, cache_hit=False)
