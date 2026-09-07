"""
Official India Meteorological Department (IMD) Marine Warning Provider.

Implements asynchronous communication with the official IMD API Gateway:
https://api.imd.gov.in/api/v1/

Supports dual-header authentication (X-Api-Key + Bearer JWT Token), bounded timeouts,
and strict schema validation without fabricating mock data or exposing credentials.
"""
import asyncio
from typing import Any, Dict, List, Optional, Union
import httpx
from pydantic import BaseModel, ConfigDict, Field, ValidationError, model_validator

from app.core.config import settings
from app.core.logging import logger
from app.providers.marine.base import (
    MarineProviderConfigurationError,
    MarineProviderError,
    MarineProviderResponseError,
    MarineProviderTimeoutError,
    ProviderHealthTracker,
)
from app.schemas.health import ComponentHealth

# Singleton tracker shared across provider instances to capture metrics for /health
imd_health_tracker = ProviderHealthTracker("imd", is_configured=settings.is_imd_configured)

# Documented official IMD marine endpoints
PORT_WARNING_ENDPOINT = "/portwarning"
SEA_BULLETIN_ENDPOINT = "/seabulletin"
COASTAL_BULLETIN_ENDPOINT = "/coastalbulletin"
FISHERMEN_WARNING_ENDPOINT = "/fishermen_warning"


class IMDSeaBulletinRaw(BaseModel):
    """Raw validation schema for IMD Sea Area Bulletin payload item."""
    model_config = ConfigDict(extra="ignore", populate_by_name=True)

    Id: Optional[Union[str, int]] = None
    Layer: Optional[str] = Field(None, description="Sea area region name (e.g. 'North Bay')")
    Dated: Optional[str] = None
    Valid_Upto: Optional[str] = None
    Wind: Optional[str] = None
    Weather: Optional[str] = None
    Visibility: Optional[str] = None
    Sea_Condition: Optional[str] = None
    Port_Warning: Optional[str] = None
    Information: Optional[str] = None

    @model_validator(mode="after")
    def validate_has_domain_fields(self) -> "IMDSeaBulletinRaw":
        """Rejects objects containing zero recognized IMD sea bulletin fields (e.g. {'foo': 'bar'})."""
        domain_fields = [
            self.Layer,
            self.Wind,
            self.Weather,
            self.Sea_Condition,
            self.Visibility,
            self.Information,
            self.Port_Warning,
        ]
        if not any(f is not None and str(f).strip() for f in domain_fields):
            raise ValueError("Payload contains no recognizable IMD Sea Area Bulletin domain content.")
        return self


class IMDCoastalBulletinRaw(BaseModel):
    """Raw validation schema for IMD Coastal Bulletin payload item."""
    model_config = ConfigDict(extra="ignore", populate_by_name=True)

    Id: Optional[Union[str, int]] = None
    Layer: Optional[str] = Field(None, description="Coastal sector name (e.g. 'South Tamilnadu coast')")
    Dated: Optional[str] = None
    Valid_Upto: Optional[str] = None
    Wind: Optional[str] = None
    Weather: Optional[str] = None
    Visibility: Optional[str] = None
    Sea_Condition: Optional[str] = None
    Port_Warning: Optional[str] = None
    Information: Optional[str] = None

    @model_validator(mode="after")
    def validate_has_domain_fields(self) -> "IMDCoastalBulletinRaw":
        """Rejects objects containing zero recognized IMD coastal bulletin fields (e.g. {'foo': 'bar'})."""
        domain_fields = [
            self.Layer,
            self.Wind,
            self.Weather,
            self.Sea_Condition,
            self.Visibility,
            self.Information,
            self.Port_Warning,
        ]
        if not any(f is not None and str(f).strip() for f in domain_fields):
            raise ValueError("Payload contains no recognizable IMD Coastal Bulletin domain content.")
        return self


class IMDPortWarningRaw(BaseModel):
    """Raw validation schema for IMD Port Warning payload item."""
    model_config = ConfigDict(extra="ignore", populate_by_name=True)

    Id: Optional[Union[str, int]] = None
    PortId: Optional[Union[str, int]] = None
    Port_Name: Optional[str] = Field(None, alias="PortName")
    Signal_Hoisted: Optional[str] = Field(None, alias="Signal")
    Information: Optional[str] = None
    Dated: Optional[str] = None
    Valid_Upto: Optional[str] = None

    @model_validator(mode="after")
    def validate_has_domain_fields(self) -> "IMDPortWarningRaw":
        """Rejects objects containing zero recognized IMD port warning fields (e.g. {'foo': 'bar'})."""
        domain_fields = [
            self.PortId,
            self.Port_Name,
            self.Signal_Hoisted,
            self.Information,
        ]
        if not any(f is not None and str(f).strip() for f in domain_fields):
            raise ValueError("Payload contains no recognizable IMD Port Warning domain content.")
        return self


class IMDFishermenWarningRaw(BaseModel):
    """Raw validation schema for IMD Fishermen Warning payload item."""
    model_config = ConfigDict(extra="ignore", populate_by_name=True)

    Id: Optional[Union[str, int]] = None
    Dated: Optional[str] = None
    Valid_Upto: Optional[str] = None
    Area: Optional[str] = None
    Warning: Optional[str] = None
    Information: Optional[str] = None

    @model_validator(mode="after")
    def validate_has_domain_fields(self) -> "IMDFishermenWarningRaw":
        """Rejects objects containing zero recognized IMD fishermen warning fields (e.g. {'foo': 'bar'})."""
        domain_fields = [
            self.Area,
            self.Warning,
            self.Information,
        ]
        if not any(f is not None and str(f).strip() for f in domain_fields):
            raise ValueError("Payload contains no recognizable IMD Fishermen Warning domain content.")
        return self



class IMDMarineWarningProvider:
    """
    Client for the official IMD Marine Warning API.
    Performs authenticated HTTP GET requests against IMD's official gateway endpoints.
    Safeguards credentials and never emits mock data.
    """

    def __init__(
        self,
        base_url: Optional[str] = None,
        api_key: Optional[str] = None,
        api_token: Optional[str] = None,
        timeout: Optional[httpx.Timeout] = None,
        client: Optional[httpx.AsyncClient] = None,
        health_tracker: Optional[ProviderHealthTracker] = None,
    ) -> None:
        self.base_url = (base_url or settings.IMD_BASE_URL).rstrip("/")
        self.api_key = api_key if api_key is not None else settings.IMD_API_KEY
        self.api_token = api_token if api_token is not None else settings.IMD_API_TOKEN
        timeout_seconds = settings.IMD_TIMEOUT_SECONDS
        self.timeout = timeout or httpx.Timeout(timeout_seconds, connect=5.0)
        self._client = client
        self.health_tracker = health_tracker or imd_health_tracker

    @property
    def provider_name(self) -> str:
        return "imd"

    def get_health_status(self) -> ComponentHealth:
        """Returns passive health status of IMD provider without live network queries."""
        is_configured = bool(self.api_key and self.api_key.strip() and self.api_token and self.api_token.strip())
        return self.health_tracker.get_status(is_configured=is_configured)

    def __repr__(self) -> str:
        """Sanitized representation preventing secret leakage."""
        configured = bool(self.api_key and self.api_token)
        return f"<IMDMarineWarningProvider(base_url='{self.base_url}', configured={configured})>"

    def _verify_configuration(self) -> None:
        """
        Validates that required institutional API credentials are configured.
        Raises MarineProviderConfigurationError if either credential is missing.
        """
        if not self.api_key or not self.api_key.strip() or not self.api_token or not self.api_token.strip():
            logger.warning(
                f"[{self.provider_name}] Access requested but official credentials (API Key or Bearer token) are not configured."
            )
            raise MarineProviderConfigurationError(
                message="IMD Marine Warning API credentials are not configured. Institutional credentials required.",
                provider=self.provider_name,
            )

    def _build_auth_headers(self) -> Dict[str, str]:
        """Constructs official two-part authentication headers for IMD Gateway."""
        self._verify_configuration()
        return {
            "X-Api-Key": self.api_key.strip(),
            "Authorization": f"Bearer {self.api_token.strip()}",
            "Accept": "application/json",
        }

    async def _execute_get(self, endpoint: str, params: Optional[Dict[str, Any]] = None) -> Any:
        """
        Executes an authenticated HTTP GET against an IMD endpoint with bounded timeout and robust error mapping.
        Never exposes raw credentials or internal tracebacks in error messages.
        Passively records operational health metrics upon success or failure.
        """
        headers = self._build_auth_headers()
        url = f"{self.base_url}{endpoint}"

        try:
            if self._client is not None:
                response = await self._client.get(url, params=params, headers=headers, timeout=self.timeout)
                result = self._decode_json_response(response, endpoint)
            else:
                async with httpx.AsyncClient(timeout=self.timeout) as client:
                    response = await client.get(url, params=params, headers=headers)
                    result = self._decode_json_response(response, endpoint)

            self.health_tracker.record_success()
            return result

        except httpx.TimeoutException as exc:
            self.health_tracker.record_failure(f"Upstream timeout for {endpoint}")
            logger.error(f"[{self.provider_name}] Upstream request timed out for endpoint '{endpoint}'")
            raise MarineProviderTimeoutError(
                message=f"Upstream IMD service timed out for endpoint '{endpoint}'.",
                provider=self.provider_name,
            ) from exc

        except httpx.HTTPStatusError as exc:
            status_code = exc.response.status_code
            self.health_tracker.record_failure(f"Upstream HTTP error {status_code} for {endpoint}")
            logger.error(f"[{self.provider_name}] Upstream HTTP status error {status_code} for endpoint '{endpoint}'")
            raise MarineProviderResponseError(
                message=f"Upstream IMD service returned HTTP error {status_code}.",
                status_code=status_code,
                provider=self.provider_name,
            ) from exc

        except httpx.RequestError as exc:
            self.health_tracker.record_failure(f"Network transport error for {endpoint}")
            logger.error(f"[{self.provider_name}] Network transport error for endpoint '{endpoint}': {type(exc).__name__}")
            raise MarineProviderError(
                message="Upstream IMD service network transport error.",
                provider=self.provider_name,
            ) from exc

        except Exception as exc:
            self.health_tracker.record_failure(f"Unexpected error: {type(exc).__name__}")
            raise

    def _decode_json_response(self, response: httpx.Response, endpoint: str) -> Any:
        """Validates HTTP status and decodes JSON payload."""
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError:
            raise

        try:
            return response.json()
        except Exception as exc:
            logger.error(f"[{self.provider_name}] Failed to decode JSON from endpoint '{endpoint}'")
            raise MarineProviderResponseError(
                message="Malformed JSON received from upstream IMD service.",
                status_code=response.status_code,
                provider=self.provider_name,
            ) from exc

    async def fetch_sea_bulletins(self, bulletin_id: Optional[str] = None) -> List[IMDSeaBulletinRaw]:
        """Fetches and validates Sea Area Bulletins from IMD."""
        params = {"id": bulletin_id} if bulletin_id else None
        raw_payload = await self._execute_get(SEA_BULLETIN_ENDPOINT, params=params)

        if raw_payload is None:
            return []

        if isinstance(raw_payload, list):
            items = raw_payload
        elif isinstance(raw_payload, dict):
            items = [raw_payload]
        else:
            logger.error(f"[{self.provider_name}] Unexpected payload type: {type(raw_payload).__name__}")
            raise MarineProviderResponseError(
                message="Unexpected payload format received from IMD sea bulletin service.",
                provider=self.provider_name,
            )

        results: List[IMDSeaBulletinRaw] = []
        for item in items:
            if not isinstance(item, dict):
                logger.error(f"[{self.provider_name}] Non-dict item in sea bulletin payload: {type(item).__name__}")
                raise MarineProviderResponseError(
                    message="Invalid payload item structure received from IMD sea bulletin service.",
                    provider=self.provider_name,
                )
            try:
                results.append(IMDSeaBulletinRaw.model_validate(item))
            except ValidationError as exc:
                logger.error(f"[{self.provider_name}] Sea bulletin item failed schema validation")
                raise MarineProviderResponseError(
                    message="Invalid payload structure received from IMD sea bulletin service.",
                    provider=self.provider_name,
                ) from exc

        return results

    async def fetch_coastal_bulletins(self, bulletin_id: Optional[str] = None) -> List[IMDCoastalBulletinRaw]:
        """Fetches and validates Coastal Weather Bulletins from IMD."""
        params = {"id": bulletin_id} if bulletin_id else None
        raw_payload = await self._execute_get(COASTAL_BULLETIN_ENDPOINT, params=params)

        if raw_payload is None:
            return []

        if isinstance(raw_payload, list):
            items = raw_payload
        elif isinstance(raw_payload, dict):
            items = [raw_payload]
        else:
            logger.error(f"[{self.provider_name}] Unexpected payload type: {type(raw_payload).__name__}")
            raise MarineProviderResponseError(
                message="Unexpected payload format received from IMD coastal bulletin service.",
                provider=self.provider_name,
            )

        results: List[IMDCoastalBulletinRaw] = []
        for item in items:
            if not isinstance(item, dict):
                logger.error(f"[{self.provider_name}] Non-dict item in coastal bulletin payload: {type(item).__name__}")
                raise MarineProviderResponseError(
                    message="Invalid payload item structure received from IMD coastal bulletin service.",
                    provider=self.provider_name,
                )
            try:
                results.append(IMDCoastalBulletinRaw.model_validate(item))
            except ValidationError as exc:
                logger.error(f"[{self.provider_name}] Coastal bulletin item failed schema validation")
                raise MarineProviderResponseError(
                    message="Invalid payload structure received from IMD coastal bulletin service.",
                    provider=self.provider_name,
                ) from exc

        return results

    async def fetch_port_warnings(self, port_id: Optional[str] = None) -> List[IMDPortWarningRaw]:
        """Fetches and validates Port Warnings from IMD."""
        params = {"id": port_id} if port_id else None
        raw_payload = await self._execute_get(PORT_WARNING_ENDPOINT, params=params)

        if raw_payload is None:
            return []

        if isinstance(raw_payload, list):
            items = raw_payload
        elif isinstance(raw_payload, dict):
            items = [raw_payload]
        else:
            logger.error(f"[{self.provider_name}] Unexpected payload type: {type(raw_payload).__name__}")
            raise MarineProviderResponseError(
                message="Unexpected payload format received from IMD port warning service.",
                provider=self.provider_name,
            )

        results: List[IMDPortWarningRaw] = []
        for item in items:
            if not isinstance(item, dict):
                logger.error(f"[{self.provider_name}] Non-dict item in port warning payload: {type(item).__name__}")
                raise MarineProviderResponseError(
                    message="Invalid payload item structure received from IMD port warning service.",
                    provider=self.provider_name,
                )
            try:
                results.append(IMDPortWarningRaw.model_validate(item))
            except ValidationError as exc:
                logger.error(f"[{self.provider_name}] Port warning item failed schema validation")
                raise MarineProviderResponseError(
                    message="Invalid payload structure received from IMD port warning service.",
                    provider=self.provider_name,
                ) from exc

        return results

    async def fetch_fishermen_warnings(self) -> List[IMDFishermenWarningRaw]:
        """Fetches and validates Fishermen Warnings from IMD."""
        raw_payload = await self._execute_get(FISHERMEN_WARNING_ENDPOINT)

        if raw_payload is None:
            return []

        if isinstance(raw_payload, list):
            items = raw_payload
        elif isinstance(raw_payload, dict):
            items = [raw_payload]
        else:
            logger.error(f"[{self.provider_name}] Unexpected payload type: {type(raw_payload).__name__}")
            raise MarineProviderResponseError(
                message="Unexpected payload format received from IMD fishermen warning service.",
                provider=self.provider_name,
            )

        results: List[IMDFishermenWarningRaw] = []
        for item in items:
            if not isinstance(item, dict):
                logger.error(f"[{self.provider_name}] Non-dict item in fishermen warning payload: {type(item).__name__}")
                raise MarineProviderResponseError(
                    message="Invalid payload item structure received from IMD fishermen warning service.",
                    provider=self.provider_name,
                )
            try:
                results.append(IMDFishermenWarningRaw.model_validate(item))
            except ValidationError as exc:
                logger.error(f"[{self.provider_name}] Fishermen warning item failed schema validation")
                raise MarineProviderResponseError(
                    message="Invalid payload structure received from IMD fishermen warning service.",
                    provider=self.provider_name,
                ) from exc

        return results

    async def fetch_all_warnings(self) -> Dict[str, Any]:
        """
        Queries all four IMD marine endpoints with bounded async concurrency (asyncio.gather).
        Does not silently discard failures; records per-category items and errors.
        If all categories fail, raises the primary provider exception.
        """
        self._verify_configuration()

        category_keys = [
            "coastal_bulletin",
            "sea_bulletin",
            "port_warning",
            "fishermen_warning",
        ]
        tasks = [
            self.fetch_coastal_bulletins(),
            self.fetch_sea_bulletins(),
            self.fetch_port_warnings(),
            self.fetch_fishermen_warnings(),
        ]

        outcomes = await asyncio.gather(*tasks, return_exceptions=True)

        results: Dict[str, Any] = {}
        failures: Dict[str, Exception] = {}

        for cat_name, outcome in zip(category_keys, outcomes):
            if isinstance(outcome, Exception):
                logger.warning(
                    f"[{self.provider_name}] Category '{cat_name}' fetch failed during aggregation: {outcome}"
                )
                results[cat_name] = {"items": [], "error": str(outcome)}
                failures[cat_name] = outcome
            else:
                results[cat_name] = {"items": outcome, "error": None}

        # If all categories failed, raise to trigger controlled 502 Bad Gateway
        if len(failures) == len(category_keys):
            first_err = next(iter(failures.values()))
            raise first_err

        return results
