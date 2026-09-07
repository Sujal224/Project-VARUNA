"""
Marine Intelligence API Endpoints.

Provides public operational marine weather, wave, swell, and ocean current
conditions and forecasts normalized from external authoritative providers.
"""
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response, status

from app.core.logging import logger
from app.providers.marine.base import (
    BaseMarineProvider,
    MarineProviderConfigurationError,
    MarineProviderError,
    MarineProviderResponseError,
    MarineProviderTimeoutError,
)
from app.providers.marine.imd import IMDMarineWarningProvider
from app.providers.marine.open_meteo import OpenMeteoMarineProvider
from app.schemas.marine import MarineConditionsResponse
from app.schemas.marine_warning import MarineWarningsResponse, MarineWarningType
from app.schemas.response import ApiResponse
from app.services.base import ServiceResult
from app.services.marine_service import MarineService
from app.services.marine_warning_service import MarineWarningService

router = APIRouter(prefix="/marine", tags=["Marine Intelligence"])


def get_open_meteo_provider() -> OpenMeteoMarineProvider:
    """Dependency provider returning an OpenMeteoMarineProvider."""
    return OpenMeteoMarineProvider()


def get_marine_service(
    provider: BaseMarineProvider = Depends(get_open_meteo_provider),
) -> MarineService:
    """Dependency provider returning an initialized MarineService."""
    return MarineService(provider=provider)


def get_imd_marine_warning_provider() -> IMDMarineWarningProvider:
    """Dependency provider returning an IMDMarineWarningProvider."""
    return IMDMarineWarningProvider()


def get_marine_warning_service(
    provider: IMDMarineWarningProvider = Depends(get_imd_marine_warning_provider),
) -> MarineWarningService:
    """Dependency provider returning an initialized MarineWarningService."""
    return MarineWarningService(provider=provider)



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
    response: Response,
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
        result = await service.get_marine_conditions(
            latitude=latitude,
            longitude=longitude,
            forecast_hours=forecast_hours,
        )
        data = result.data if isinstance(result, ServiceResult) else result
        cache_hit = result.cache_hit if isinstance(result, ServiceResult) else getattr(result, "cache_hit", False)

        response.headers["X-Cache"] = "HIT" if cache_hit else "MISS"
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
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected internal server error occurred while retrieving marine conditions.",
        ) from exc


@router.get(
    "/warnings",
    response_model=ApiResponse[MarineWarningsResponse],
    summary="Get Official Marine Warnings and Bulletins",
    description=(
        "Retrieves official marine warnings, coastal bulletins, sea area bulletins, "
        "and port warnings directly from the India Meteorological Department (IMD). "
        "Attribution: Official Meteorological Data from IMD, Ministry of Earth Sciences, "
        "Government of India. This endpoint provides official administrative advisories "
        "and does not perform coordinate-to-region spatial interpolation."
    ),
)
async def get_marine_warnings(
    response: Response,
    warning_type: Optional[MarineWarningType] = Query(
        default=None,
        description="Filter warnings by type ('sea_bulletin', 'coastal_bulletin', 'port_warning', 'fishermen_warning')",
    ),
    service: MarineWarningService = Depends(get_marine_warning_service),
) -> ApiResponse[MarineWarningsResponse]:
    """
    Retrieves normalized official marine warnings from IMD.
    Maps unconfigured credentials to HTTP 503 and upstream provider issues to HTTP 502 Bad Gateway.
    """
    try:
        result = await service.get_warnings(warning_type=warning_type)
        data = result.data if isinstance(result, ServiceResult) else result
        cache_hit = result.cache_hit if isinstance(result, ServiceResult) else getattr(result, "cache_hit", False)

        response.headers["X-Cache"] = "HIT" if cache_hit else "MISS"
        return ApiResponse(
            success=True,
            data=data,
            message="Marine warnings retrieved successfully",
        )

    except MarineProviderConfigurationError as exc:
        logger.warning(f"IMD marine warning provider not configured: {exc}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="IMD marine warning service is not configured. Institutional credentials required.",
        ) from exc

    except MarineProviderTimeoutError as exc:
        logger.warning(f"Upstream IMD provider timeout: {exc}")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Upstream IMD marine warning service timed out.",
        ) from exc

    except (MarineProviderResponseError, MarineProviderError) as exc:
        logger.error(f"Upstream IMD provider failure: {exc}")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Upstream IMD marine warning service error.",
        ) from exc

    except Exception as exc:
        logger.error(f"Unexpected internal error in marine warnings endpoint: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected internal server error occurred while processing marine warnings.",
        ) from exc
