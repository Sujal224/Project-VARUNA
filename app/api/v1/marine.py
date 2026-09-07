"""
Marine Intelligence API Endpoints.

Provides public operational marine weather, wave, swell, and ocean current
conditions and forecasts normalized from external authoritative providers.
"""
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.logging import logger
from app.providers.marine.base import (
    MarineProviderError,
    MarineProviderResponseError,
    MarineProviderTimeoutError,
)
from app.schemas.marine import MarineConditionsResponse
from app.schemas.response import ApiResponse
from app.services.marine_service import MarineService

router = APIRouter(prefix="/marine", tags=["Marine Intelligence"])


def get_marine_service() -> MarineService:
    """Dependency provider returning an initialized MarineService."""
    return MarineService()


@router.get(
    "/conditions",
    response_model=ApiResponse[MarineConditionsResponse],
    summary="Get Marine Conditions and Forecast",
    description=(
        "Retrieves real-time marine conditions and hourly forecasts for given geographical "
        "coordinates using Open-Meteo Marine API. Data includes wave height, direction, period, "
        "swell parameters, sea surface temperature, and ocean current velocity/direction. "
        "Attribution: Weather data by Open-Meteo.com under CC BY 4.0."
    ),
)
async def get_marine_conditions(
    latitude: float = Query(
        ...,
        ge=-90.0,
        le=90.0,
        description="Target latitude in decimal degrees (-90.0 to 90.0)",
        examples=[22.80],
    ),
    longitude: float = Query(
        ...,
        ge=-180.0,
        le=180.0,
        description="Target longitude in decimal degrees (-180.0 to 180.0)",
        examples=[87.92],
    ),
    forecast_hours: int = Query(
        default=24,
        ge=1,
        le=168,
        description="Forecast window in hours from current conditions (1 to 168 hours, default 24)",
        examples=[24],
    ),
    service: MarineService = Depends(get_marine_service),
) -> ApiResponse[MarineConditionsResponse]:
    """
    Validates geographical coordinates and retrieves normalized marine conditions.
    Maps upstream provider issues to HTTP 502 Bad Gateway without leaking internal stack traces.
    """
    try:
        data = await service.get_marine_conditions(
            latitude=latitude,
            longitude=longitude,
            forecast_hours=forecast_hours,
        )
        return ApiResponse(
            success=True,
            data=data,
            message="Marine conditions retrieved successfully",
        )

    except MarineProviderTimeoutError as exc:
        logger.warning(f"Upstream provider timeout during conditions fetch: {exc}")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Upstream marine data provider request timed out.",
        ) from exc

    except (MarineProviderResponseError, MarineProviderError) as exc:
        logger.error(f"Upstream provider failure during conditions fetch: {exc}")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Upstream marine data provider failed to return valid data.",
        ) from exc

    except Exception as exc:
        logger.error(f"Unexpected error in marine conditions endpoint: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Failed to retrieve marine conditions due to upstream error.",
        ) from exc
