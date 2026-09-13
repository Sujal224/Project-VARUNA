"""
Map Compatibility API Endpoint.

Provides a frontend-facing compatibility projection of marine conditions at:

    GET /api/v1/map/conditions

This route is a thin adapter that:
  1. Accepts both frontend coordinate aliases (lat/lng) and canonical backend
     coordinate names (latitude/longitude) in every combination.
  2. Delegates entirely to the existing MarineService, reusing its cached,
     provider-backed ServiceResult — no second HTTP client, no second cache.
  3. Projects the canonical MarineConditionsResponse.current object onto the
     MapConditionsResponse frontend contract, mapping only genuinely available
     fields and leaving unavailable fields explicitly null.
  4. Propagates X-Cache and X-Request-ID observability headers identically to
     the canonical /api/v1/marine/conditions route.
  5. Maps upstream provider failures to HTTP 502 using the same error hierarchy
     as the canonical marine route.

Semantic note — wind_direction_deg:
    Open-Meteo wave_direction represents ocean wave propagation direction, which
    is physically distinct from atmospheric wind direction. The two must never
    be conflated. wind_direction_deg remains null until an atmospheric wind
    source is integrated.

Architecture:
    Route (this file)
        → MarineService (app/services/marine_service.py)
            → OpenMeteoMarineProvider (app/providers/marine/open_meteo.py)
"""
import math
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status

from app.api.v1.marine import get_marine_service
from app.core.logging import logger
from app.providers.marine.base import (
    MarineProviderConfigurationError,
    MarineProviderError,
    MarineProviderResponseError,
    MarineProviderTimeoutError,
)
from app.schemas.map import MapConditionsResponse
from app.schemas.response import ApiResponse
from app.services.base import ServiceResult
from app.services.marine_service import MarineService

router = APIRouter(prefix="/map", tags=["Map Compatibility"])

# Floating-point tolerance used when both alias spellings of the same coordinate
# are supplied simultaneously. Values within this tolerance are treated as equal;
# values that diverge beyond it cause HTTP 422.
_COORD_ALIAS_TOLERANCE: float = 1e-5

# Conversion factor: metres per second → knots (1 m/s = 1.94384 kn exactly)
_MS_TO_KNOTS: float = 1.94384


def _resolve_coordinate(
    primary: Optional[float],
    alias: Optional[float],
    coord_name: str,
) -> float:
    """
    Resolves a coordinate value from two optional alias parameters.

    Rules:
    - Exactly one alias supplied  → use that value.
    - Both aliases supplied with agreeing values (within tolerance) → use primary.
    - Both aliases supplied with conflicting values → raise HTTPException 422.
    - Neither alias supplied → raise HTTPException 422 (required coordinate missing).

    :param primary:    Value from the canonical alias (e.g. latitude / longitude).
    :param alias:      Value from the short alias (e.g. lat / lng).
    :param coord_name: Human-readable name for error messages ("latitude" / "longitude").
    :return:           Resolved float coordinate value.
    :raises HTTPException 422: On conflict or missing required coordinate.
    """
    if primary is None and alias is None:
        raise HTTPException(
            status_code=422,
            detail=(
                f"Missing required coordinate: supply '{coord_name}' or its alias. "
                f"Expected one of: '{coord_name}' or the short form."
            ),
        )

    if primary is not None and alias is not None:
        # Both spellings supplied — must agree within documented tolerance.
        if not math.isclose(primary, alias, abs_tol=_COORD_ALIAS_TOLERANCE):
            raise HTTPException(
                status_code=422,
                detail=(
                    f"Conflicting '{coord_name}' aliases: received {primary!r} and {alias!r}. "
                    "When both spellings of a coordinate are provided they must agree. "
                    f"Tolerance: {_COORD_ALIAS_TOLERANCE}."
                ),
            )
        return primary

    # Exactly one alias provided.
    return primary if primary is not None else alias  # type: ignore[return-value]


def _to_knots(velocity_ms: Optional[float]) -> Optional[float]:
    """
    Converts ocean current velocity from metres per second to knots.

    Returns None if the upstream value is None, preserving data-integrity
    invariant: never manufacture a measurement from a missing source.

    :param velocity_ms: Ocean current velocity in m/s, or None.
    :return:            Speed in knots rounded to 2 decimal places, or None.
    """
    if velocity_ms is None:
        return None
    return round(velocity_ms * _MS_TO_KNOTS, 2)


def _extract_float(measurement: Optional[object]) -> Optional[float]:
    """
    Safely extracts the scalar .value from a MarineMeasurement object.

    Returns None when:
      - the measurement object itself is None (field absent from upstream), or
      - measurement.value is None (upstream explicitly returned null).

    :param measurement: A MarineMeasurement instance or None.
    :return:            float value or None.
    """
    if measurement is None:
        return None
    return getattr(measurement, "value", None)


def _build_map_response(service_result: ServiceResult) -> MapConditionsResponse:  # type: ignore[type-arg]
    """
    Projects the canonical MarineConditionsResponse.current onto MapConditionsResponse.

    Only fields genuinely available from the Open-Meteo Marine API are mapped.
    All unavailable fields (wave_speed, chlorophyll, wind_direction_deg,
    salinity_psu, surface_visibility_km) remain None.

    Semantic constraint enforced here:
        wind_direction_deg is NOT mapped from wave_direction.
        Wave propagation direction ≠ atmospheric wind direction.

    :param service_result: ServiceResult wrapping a MarineConditionsResponse.
    :return:               Populated MapConditionsResponse.
    """
    current = None
    if service_result.data is not None:
        current = service_result.data.current  # CurrentMarineConditions | None

    if current is None:
        # Upstream returned no current block; all fields null.
        return MapConditionsResponse()

    # Convert ocean_current_velocity (m/s) → knots before mapping.
    velocity_value = _extract_float(current.ocean_current_velocity)

    return MapConditionsResponse(
        # Available
        sea_temperature=_extract_float(current.sea_surface_temperature),
        wave_height=_extract_float(current.wave_height),
        swell_direction_deg=_extract_float(current.swell_wave_direction),
        swell_period_sec=_extract_float(current.swell_wave_period),
        current_speed_knots=_to_knots(velocity_value),
        current_direction_deg=_extract_float(current.ocean_current_direction),
        # Unavailable — explicitly null
        wave_speed=None,
        chlorophyll=None,
        wind_direction_deg=None,   # NOT derived from wave_direction; see module docstring.
        salinity_psu=None,
        surface_visibility_km=None,
    )


@router.get(
    "/conditions",
    response_model=ApiResponse[MapConditionsResponse],
    summary="Get Live Marine Conditions (Frontend Compatibility)",
    description=(
        "Returns current marine conditions projected onto the frontend compatibility contract. "
        "Accepts both canonical coordinate names (latitude/longitude) and the short frontend "
        "aliases (lat/lng) in any combination. Supplying conflicting values for the same "
        "coordinate returns HTTP 422. "
        "Data is sourced entirely from the existing marine service and its in-memory cache — "
        "no separate cache or upstream HTTP call is introduced by this route. "
        "Fields that the current provider does not supply (wave_speed, chlorophyll, "
        "wind_direction_deg, salinity_psu, surface_visibility_km) are always null. "
        "Attribution: Weather data by Open-Meteo.com under CC BY 4.0."
    ),
)
async def get_map_conditions(
    response: Response,
    # Canonical backend coordinate names
    latitude: Optional[float] = Query(
        None,
        ge=-90.0,
        le=90.0,
        description="Target latitude in decimal degrees (-90.0 to 90.0). Alias: lat.",
        examples=[22.80],
    ),
    longitude: Optional[float] = Query(
        None,
        ge=-180.0,
        le=180.0,
        description="Target longitude in decimal degrees (-180.0 to 180.0). Alias: lng.",
        examples=[87.92],
    ),
    # Short frontend coordinate aliases (same bounds)
    lat: Optional[float] = Query(
        None,
        ge=-90.0,
        le=90.0,
        description="Target latitude in decimal degrees (-90.0 to 90.0). Alias for 'latitude'.",
        examples=[22.80],
    ),
    lng: Optional[float] = Query(
        None,
        ge=-180.0,
        le=180.0,
        description="Target longitude in decimal degrees (-180.0 to 180.0). Alias for 'longitude'.",
        examples=[87.92],
    ),
    service: MarineService = Depends(get_marine_service),
) -> ApiResponse[MapConditionsResponse]:
    """
    Resolves coordinate aliases, delegates to MarineService, and projects the
    result onto the frontend-facing MapConditionsResponse contract.

    Coordinate alias resolution:
    - lat / lng        → short frontend aliases
    - latitude / longitude → canonical backend names
    - Any combination of the above is accepted.
    - If both spellings of the same coordinate are supplied they must agree
      within 1e-5 degrees; conflicting values return HTTP 422.
    - A complete coordinate pair (one latitude value + one longitude value)
      is required; missing either returns HTTP 422.

    Provider failure mapping:
    - MarineProviderTimeoutError        → HTTP 502 (timed out)
    - MarineProviderConfigurationError  → HTTP 503 (provider not configured)
    - MarineProviderResponseError       → HTTP 502 (upstream data failure)
    - MarineProviderError               → HTTP 502 (upstream failure)
    - Any other exception               → HTTP 500 (internal server error)
    """
    # --- Coordinate alias resolution ---
    try:
        resolved_lat = _resolve_coordinate(latitude, lat, "latitude")
        resolved_lon = _resolve_coordinate(longitude, lng, "longitude")
    except HTTPException:
        raise

    try:
        result = await service.get_marine_conditions(
            latitude=resolved_lat,
            longitude=resolved_lon,
        )

        response.headers["X-Cache"] = "HIT" if result.cache_hit else "MISS"

        return ApiResponse(
            success=True,
            data=_build_map_response(result),
            message="Marine conditions retrieved successfully",
        )

    except MarineProviderTimeoutError as exc:
        logger.warning(f"[map-compat] Upstream provider timeout: {exc}")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Upstream marine data provider request timed out.",
        ) from exc

    except MarineProviderConfigurationError as exc:
        logger.warning(f"[map-compat] Provider not configured: {exc}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Marine data provider is not configured.",
        ) from exc

    except (MarineProviderResponseError, MarineProviderError) as exc:
        logger.error(f"[map-compat] Upstream provider failure: {exc}")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Upstream marine data provider failed to return valid data.",
        ) from exc

    except Exception as exc:
        logger.error(f"[map-compat] Unexpected error: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected internal server error occurred while retrieving marine conditions.",
        ) from exc
