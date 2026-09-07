"""
Base Marine Provider Interface and Exception Definitions.

Defines the abstract interface for external marine data providers,
passive health tracking metrics, and specialized error types for graceful handling.
"""
from abc import ABC, abstractmethod
from datetime import datetime, timezone
from typing import Any, Optional

from app.schemas.health import ComponentHealth, ProviderHealthStatus


class MarineProviderError(Exception):
    """Base exception for marine provider failures."""
    def __init__(self, message: str, provider: str = "open-meteo") -> None:
        self.message = message
        self.provider = provider
        super().__init__(f"[{provider}] {message}")


class MarineProviderTimeoutError(MarineProviderError):
    """Raised when upstream marine provider request times out."""
    def __init__(self, message: str = "Request to upstream marine service timed out", provider: str = "open-meteo") -> None:
        super().__init__(message, provider=provider)


class MarineProviderResponseError(MarineProviderError):
    """Raised when upstream marine provider returns an HTTP error or malformed payload."""
    def __init__(
        self,
        message: str,
        status_code: Optional[int] = None,
        provider: str = "open-meteo",
    ) -> None:
        self.status_code = status_code
        super().__init__(message, provider=provider)


class MarineProviderConfigurationError(MarineProviderError):
    """Raised when an external marine provider is missing required credentials or configuration."""
    def __init__(
        self,
        message: str = "Marine provider is not configured or credentials are missing",
        provider: str = "imd",
    ) -> None:
        super().__init__(message, provider=provider)


class ProviderHealthTracker:
    """
    Passive operational health metrics recorder for external providers.
    Tracks timestamps and consecutive error counts during normal application requests.
    Does NOT initiate live network probing.
    """

    def __init__(
        self,
        provider_name: str,
        is_configured: bool = True,
        degraded_threshold: int = 1,
        unavailable_threshold: int = 3,
    ) -> None:
        self.provider_name = provider_name
        self.is_configured = is_configured
        self.degraded_threshold = degraded_threshold
        self.unavailable_threshold = unavailable_threshold
        self.last_contact_at: Optional[datetime] = None
        self.last_success_at: Optional[datetime] = None
        self.last_failure_at: Optional[datetime] = None
        self.last_error_message: Optional[str] = None
        self.consecutive_failures: int = 0

    def record_success(self) -> None:
        """Records a successful upstream interaction."""
        now = datetime.now(timezone.utc)
        self.last_contact_at = now
        self.last_success_at = now
        self.consecutive_failures = 0
        self.last_error_message = None

    def record_failure(self, error_message: str) -> None:
        """Records an upstream failure or timeout."""
        now = datetime.now(timezone.utc)
        self.last_contact_at = now
        self.last_failure_at = now
        self.consecutive_failures += 1
        self.last_error_message = error_message

    def get_status(self, is_configured: Optional[bool] = None) -> ComponentHealth:
        """
        Calculates and returns current passive health status.
        Never performs network I/O.
        """
        configured = self.is_configured if is_configured is None else is_configured
        if not configured:
            return ComponentHealth(
                status=ProviderHealthStatus.NOT_CONFIGURED,
                last_contact_at=self.last_contact_at,
                consecutive_failures=self.consecutive_failures,
                details=f"{self.provider_name} credentials or endpoints are not configured",
            )

        if self.last_contact_at is None:
            return ComponentHealth(
                status=ProviderHealthStatus.UNKNOWN,
                last_contact_at=None,
                consecutive_failures=0,
                details=f"{self.provider_name} has not been contacted since service startup",
            )

        if self.consecutive_failures >= self.unavailable_threshold:
            return ComponentHealth(
                status=ProviderHealthStatus.UNAVAILABLE,
                last_contact_at=self.last_contact_at,
                consecutive_failures=self.consecutive_failures,
                details=f"Repeated failures ({self.consecutive_failures}): {self.last_error_message or 'Upstream unreachable'}",
            )

        if self.consecutive_failures >= self.degraded_threshold:
            return ComponentHealth(
                status=ProviderHealthStatus.DEGRADED,
                last_contact_at=self.last_contact_at,
                consecutive_failures=self.consecutive_failures,
                details=f"Recent failure ({self.consecutive_failures}): {self.last_error_message or 'Upstream error'}",
            )

        return ComponentHealth(
            status=ProviderHealthStatus.HEALTHY,
            last_contact_at=self.last_contact_at,
            consecutive_failures=0,
            details=f"{self.provider_name} operational and responsive",
        )


class BaseMarineProvider(ABC):
    """
    Abstract interface for external marine data providers.
    Providers are solely responsible for HTTP communication, passive health recording,
    and raw payload extraction.
    """

    @property
    @abstractmethod
    def provider_name(self) -> str:
        """Identifier name of the data provider."""
        pass

    @abstractmethod
    async def fetch_marine_data(self, latitude: float, longitude: float) -> Any:
        """
        Fetches raw marine environmental data for a given geographical coordinate.

        :param latitude: Latitude in decimal degrees (-90 to 90)
        :param longitude: Longitude in decimal degrees (-180 to 180)
        :return: Raw provider response model or dictionary
        :raises MarineProviderTimeoutError: On network or read timeout
        :raises MarineProviderResponseError: On non-2xx status or malformed JSON
        :raises MarineProviderError: On any unexpected transport or provider error
        """
        pass

    @abstractmethod
    def get_health_status(self) -> ComponentHealth:
        """Returns passive health status of the provider without live network queries."""
        pass
