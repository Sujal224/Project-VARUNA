"""
Potential Fishing Zone (PFZ) API Endpoints.

Provides public operational access to official INCOIS Potential Fishing Zone
advisories, coastal sector bulletins, and fish landing centre references.
"""
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response, status

from app.core.firebase import firebase_manager
from app.core.logging import logger
from app.repositories.pfz_repository import PfzRepository
from app.schemas.pfz import AdvisoryStatus, PfzAdvisoriesResponse, PfzAdvisory
from app.schemas.response import ApiResponse
from app.services.base import ServiceResult
from app.services.pfz_service import PfzService

router = APIRouter(prefix="/pfz", tags=["Potential Fishing Zones (PFZ)"])


def get_pfz_repository() -> PfzRepository:
    """Dependency provider returning an initialized PfzRepository."""
    client = firebase_manager.get_firestore_client()
    return PfzRepository(client=client)


def get_pfz_service(
    repository: PfzRepository = Depends(get_pfz_repository),
) -> PfzService:
    """Dependency provider returning an initialized PfzService."""
    return PfzService(repository=repository)


@router.get(
    "/advisories",
    response_model=ApiResponse[PfzAdvisoriesResponse],
    summary="Get Official PFZ Advisories",
    description=(
        "Retrieves official Potential Fishing Zone advisories issued by the "
        "Indian National Centre for Ocean Information Services (INCOIS), "
        "Ministry of Earth Sciences, Government of India. Supports filtering "
        "by coastal sector, fish landing centre identifier, and lifecycle status."
    ),
)
async def get_advisories(
    response: Response,
    sector: Optional[str] = Query(
        default=None,
        description="Filter by coastal administrative sector (e.g., 'Andhra Pradesh', 'Kerala')",
        examples=["Andhra Pradesh"],
    ),
    landing_centre_id: Optional[str] = Query(
        default=None,
        description="Filter by reference fish landing centre code/slug (e.g., 'flc-in-ap-01')",
        examples=["flc-in-ap-01"],
    ),
    status_filter: Optional[AdvisoryStatus] = Query(
        default=AdvisoryStatus.ACTIVE,
        alias="status",
        description="Filter by advisory operational status ('active', 'expired', 'suspended')",
    ),
    limit: int = Query(
        default=20,
        ge=1,
        le=100,
        description="Maximum number of advisories to return (1 to 100, default 20)",
        examples=[20],
    ),
    service: PfzService = Depends(get_pfz_service),
) -> ApiResponse[PfzAdvisoriesResponse]:
    """
    Retrieves filtered list of official PFZ advisories from persistence or cache.
    Populates X-Cache header based on request-local ServiceResult metadata.
    """
    try:
        result = await service.get_advisories(
            sector=sector,
            landing_centre_id=landing_centre_id,
            status=status_filter,
            limit=limit,
        )
        data = result.data if isinstance(result, ServiceResult) else result
        cache_hit = result.cache_hit if isinstance(result, ServiceResult) else getattr(result, "cache_hit", False)

        response.headers["X-Cache"] = "HIT" if cache_hit else "MISS"
        return ApiResponse(
            success=True,
            data=data,
            message="PFZ advisories retrieved successfully",
        )

    except Exception as exc:
        logger.error(f"Unexpected error in PFZ advisories endpoint: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected internal server error occurred while retrieving PFZ advisories.",
        ) from exc


@router.get(
    "/advisories/{advisory_id}",
    response_model=ApiResponse[PfzAdvisory],
    summary="Get PFZ Advisory by ID",
    description=(
        "Retrieves a single official Potential Fishing Zone advisory by its "
        "unique business identifier. Returns 404 if the advisory is not found."
    ),
)
async def get_advisory_by_id(
    response: Response,
    advisory_id: str,
    service: PfzService = Depends(get_pfz_service),
) -> ApiResponse[PfzAdvisory]:
    """
    Retrieves a single advisory by identifier.
    Returns 404 Not Found if missing; populates X-Cache header based on cache hit.
    """
    try:
        result = await service.get_advisory_by_id(advisory_id=advisory_id)
        data = result.data if isinstance(result, ServiceResult) else result
        cache_hit = result.cache_hit if isinstance(result, ServiceResult) else getattr(result, "cache_hit", False)

        if data is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"PFZ advisory '{advisory_id}' not found.",
            )

        response.headers["X-Cache"] = "HIT" if cache_hit else "MISS"
        return ApiResponse(
            success=True,
            data=data,
            message="PFZ advisory retrieved successfully",
        )

    except HTTPException:
        raise

    except Exception as exc:
        logger.error(f"Unexpected error retrieving PFZ advisory '{advisory_id}': {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected internal server error occurred while retrieving the PFZ advisory.",
        ) from exc
