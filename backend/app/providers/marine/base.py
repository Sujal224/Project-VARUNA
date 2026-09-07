"""
Base Marine Provider Interface and Exception Definitions.

Defines the abstract interface for external marine data providers and
specialized error types for graceful handling.
"""
from abc import ABC, abstractmethod
from typing import Any, Optional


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


class BaseMarineProvider(ABC):
    """
    Abstract interface for external marine data providers.
    Providers are solely responsible for HTTP communication and raw payload extraction.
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
