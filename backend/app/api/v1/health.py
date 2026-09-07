"""
Health Check API Route.
Provides an endpoint to verify that the FastAPI server process is running.
"""
from fastapi import APIRouter
from app.schemas.response import ApiResponse
from app.schemas.health import HealthData

router = APIRouter(tags=["Health"])


@router.get(
    "/health",
    response_model=ApiResponse[HealthData],
    summary="API Process Health Check",
    description="Returns the operational status of the VARUNA FastAPI server process.",
)
async def get_health() -> ApiResponse[HealthData]:
    """
    Returns the basic process health status.
    Note: External services (Firestore, external weather/marine APIs, etc.)
    are not evaluated here as they belong to subsequent phases.
    """
    return ApiResponse(
        success=True,
        data=HealthData(status="healthy"),
        message="VARUNA API is healthy",
    )
