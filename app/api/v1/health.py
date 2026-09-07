"""
Health Check API Route.
Provides an endpoint to verify that the FastAPI server process is running
and reports passive health metrics for external providers and storage subsystems.
"""
from datetime import datetime, timezone
from fastapi import APIRouter

from app.core.config import settings
from app.core.firebase import firebase_manager
from app.providers.marine import imd_health_tracker, open_meteo_health_tracker
from app.schemas.health import ComponentHealth, HealthData, ProviderHealthStatus
from app.schemas.response import ApiResponse

router = APIRouter(tags=["Health"])


@router.get(
    "/health",
    response_model=ApiResponse[HealthData],
    summary="API Process Health Check",
    description=(
        "Returns the operational status of the VARUNA FastAPI server process along with "
        "passive component metrics. Subsystem and provider health is evaluated strictly via "
        "passive metrics and local initialization state without initiating live network probes."
    ),
)
async def get_health() -> ApiResponse[HealthData]:
    """
    Returns the basic process health status along with passive component metrics.
    Never performs live upstream HTTP requests or database pings.
    """
    # 1. Passive Firestore evaluation:
    # Do not equate client initialization with a successful database health check,
    # because /health must not perform live outbound DB probes.
    if firebase_manager.is_initialized:
        firestore_health = ComponentHealth(
            status=ProviderHealthStatus.UNKNOWN,
            details="Firestore client initialized; live database readiness not probed by /health",
        )
    elif not settings.FIREBASE_CREDENTIALS_PATH and not settings.FIRESTORE_EMULATOR_HOST:
        firestore_health = ComponentHealth(
            status=ProviderHealthStatus.NOT_CONFIGURED,
            details="Firestore credentials or emulator host not configured",
        )
    else:
        firestore_health = ComponentHealth(
            status=ProviderHealthStatus.UNKNOWN,
            details="Firestore credentials present but client not initialized; readiness unknown",
        )

    # 2. Passive Open-Meteo health status
    open_meteo_health = open_meteo_health_tracker.get_status()

    # 3. Passive IMD health status
    imd_health = imd_health_tracker.get_status(is_configured=settings.is_imd_configured)

    components = {
        "firestore": firestore_health,
        "open_meteo": open_meteo_health,
        "imd": imd_health,
    }

    return ApiResponse(
        success=True,
        data=HealthData(
            status="healthy",
            version=settings.VERSION,
            timestamp=datetime.now(timezone.utc),
            components=components,
        ),
        message="VARUNA API is healthy",
    )
