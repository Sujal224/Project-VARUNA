"""
Open-Meteo Marine Data Provider.

Implements asynchronous communication with the official Open-Meteo Marine API:
https://api.open-meteo.com/v1/marine
"""
from typing import Any, Dict, List, Optional
import httpx
from pydantic import BaseModel, Field, ValidationError

from app.core.logging import logger
from app.providers.marine.base import (
    BaseMarineProvider,
    MarineProviderError,
    MarineProviderResponseError,
    MarineProviderTimeoutError,
    ProviderHealthTracker,
)
from app.schemas.health import ComponentHealth

OPEN_METEO_BASE_URL = "https://api.open-meteo.com/v1/marine"

# Singleton tracker shared across provider instances to capture metrics for /health
open_meteo_health_tracker = ProviderHealthTracker("open-meteo", is_configured=True)

# Exactly the 9 documented marine variables required for Phase 3A
OPEN_METEO_MARINE_VARIABLES: List[str] = [
    "wave_height",
    "wave_direction",
    "wave_period",
    "swell_wave_height",
    "swell_wave_direction",
    "swell_wave_period",
    "sea_surface_temperature",
    "ocean_current_velocity",
    "ocean_current_direction",
]


class OpenMeteoMarineRaw(BaseModel):
    """
    Validation schema for raw Open-Meteo Marine API payload.
    Does NOT manufacture fallback values; preserves nulls.
    """
    latitude: float = Field(..., description="Grid latitude matched by Open-Meteo")
    longitude: float = Field(..., description="Grid longitude matched by Open-Meteo")
    generationtime_ms: Optional[float] = None
    utc_offset_seconds: Optional[int] = None
    timezone: Optional[str] = None
    timezone_abbreviation: Optional[str] = None
    elevation: Optional[float] = None
    current_units: Dict[str, str] = Field(default_factory=dict)
    current: Optional[Dict[str, Any]] = None
    hourly_units: Dict[str, str] = Field(default_factory=dict)
    hourly: Optional[Dict[str, Any]] = None


class OpenMeteoMarineProvider(BaseMarineProvider):
    """
    Client for Open-Meteo Marine API.
    Performs async HTTP requests, handles timeouts/errors, and validates raw schemas.
    """

    def __init__(
        self,
        base_url: str = OPEN_METEO_BASE_URL,
        timeout: Optional[httpx.Timeout] = None,
        client: Optional[httpx.AsyncClient] = None,
        health_tracker: Optional[ProviderHealthTracker] = None,
    ) -> None:
        self.base_url = base_url
        self.timeout = timeout or httpx.Timeout(10.0, connect=5.0)
        self._client = client
        self.health_tracker = health_tracker or open_meteo_health_tracker

    @property
    def provider_name(self) -> str:
        return "open-meteo"

    def get_health_status(self) -> ComponentHealth:
        """Returns passive health status without live network queries."""
        return self.health_tracker.get_status()

    def _build_params(self, latitude: float, longitude: float) -> Dict[str, Any]:
        """Constructs canonical query parameters for Open-Meteo Marine API."""
        vars_param = ",".join(OPEN_METEO_MARINE_VARIABLES)
        return {
            "latitude": latitude,
            "longitude": longitude,
            "current": vars_param,
            "hourly": vars_param,
            "timezone": "UTC",
            "cell_selection": "sea",
        }

    async def fetch_marine_data(self, latitude: float, longitude: float) -> OpenMeteoMarineRaw:
        """
        Executes HTTP GET against Open-Meteo Marine API and returns validated raw data.
        Passively records operational health metrics upon success or failure.
        """
        params = self._build_params(latitude, longitude)

        try:
            if self._client is not None:
                response = await self._client.get(self.base_url, params=params, timeout=self.timeout)
                raw_data = self._process_response(response)
            else:
                async with httpx.AsyncClient(timeout=self.timeout) as client:
                    response = await client.get(self.base_url, params=params)
                    raw_data = self._process_response(response)

            self.health_tracker.record_success()
            return raw_data

        except httpx.TimeoutException as exc:
            self.health_tracker.record_failure(f"Upstream timeout: {exc}")
            logger.error(
                f"[{self.provider_name}] Upstream request timed out for lat={latitude}, lon={longitude}: {exc}"
            )
            raise MarineProviderTimeoutError(
                message="Upstream marine service request timed out.",
                provider=self.provider_name,
            ) from exc

        except httpx.HTTPStatusError as exc:
            status_code = exc.response.status_code
            self.health_tracker.record_failure(f"Upstream HTTP error {status_code}")
            logger.error(
                f"[{self.provider_name}] Upstream HTTP status error: status={status_code} for lat={latitude}, lon={longitude}"
            )
            raise MarineProviderResponseError(
                message=f"Upstream marine service returned HTTP error {status_code}.",
                status_code=status_code,
                provider=self.provider_name,
            ) from exc

        except httpx.RequestError as exc:
            self.health_tracker.record_failure(f"Network transport error: {type(exc).__name__}")
            logger.error(
                f"[{self.provider_name}] Network transport error for lat={latitude}, lon={longitude}: {exc}"
            )
            raise MarineProviderError(
                message="Upstream marine service network transport error.",
                provider=self.provider_name,
            ) from exc

        except Exception as exc:
            self.health_tracker.record_failure(f"Unexpected error: {type(exc).__name__}")
            raise

    def _process_response(self, response: httpx.Response) -> OpenMeteoMarineRaw:
        """Processes and validates raw HTTP response into OpenMeteoMarineRaw."""
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError:
            raise

        try:
            payload = response.json()
        except Exception as exc:
            logger.error(f"[{self.provider_name}] Failed to decode JSON payload: {exc}")
            raise MarineProviderResponseError(
                message="Malformed JSON received from upstream marine service.",
                status_code=response.status_code,
                provider=self.provider_name,
            ) from exc

        try:
            return OpenMeteoMarineRaw.model_validate(payload)
        except ValidationError as exc:
            logger.error(f"[{self.provider_name}] Response failed schema validation: {exc}")
            raise MarineProviderResponseError(
                message="Invalid payload structure received from upstream marine service.",
                status_code=response.status_code,
                provider=self.provider_name,
            ) from exc
