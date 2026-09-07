"""Marine providers package."""
from app.providers.marine.base import (
    BaseMarineProvider,
    MarineProviderConfigurationError,
    MarineProviderError,
    MarineProviderResponseError,
    MarineProviderTimeoutError,
)
from app.providers.marine.imd import (
    IMDCoastalBulletinRaw,
    IMDFishermenWarningRaw,
    IMDMarineWarningProvider,
    IMDPortWarningRaw,
    IMDSeaBulletinRaw,
)
from app.providers.marine.open_meteo import (
    OPEN_METEO_BASE_URL,
    OPEN_METEO_MARINE_VARIABLES,
    OpenMeteoMarineProvider,
    OpenMeteoMarineRaw,
)

__all__ = [
    "BaseMarineProvider",
    "MarineProviderError",
    "MarineProviderTimeoutError",
    "MarineProviderResponseError",
    "MarineProviderConfigurationError",
    "OpenMeteoMarineProvider",
    "OpenMeteoMarineRaw",
    "OPEN_METEO_BASE_URL",
    "OPEN_METEO_MARINE_VARIABLES",
    "IMDMarineWarningProvider",
    "IMDSeaBulletinRaw",
    "IMDCoastalBulletinRaw",
    "IMDPortWarningRaw",
    "IMDFishermenWarningRaw",
]
