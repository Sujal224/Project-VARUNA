"""
Core Application Configuration.
Manages application settings loaded from environment variables with sensible defaults.
"""
from typing import List, Optional, Union
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    # Application Metadata
    PROJECT_NAME: str = "VARUNA Marine Intelligence API"
    VERSION: str = "1.0.0"
    DESCRIPTION: str = "Backend platform for real-time marine intelligence, weather risk analysis, and vessel safety."

    # Environment
    ENVIRONMENT: str = "development"

    # Server Bindings
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    # API Routing
    API_V1_PREFIX: str = "/api/v1"

    # CORS Settings
    # Default allowed origins support local development with Expo / React Native Web
    CORS_ORIGINS: Union[List[str], str] = [
        "http://localhost:8081",
        "http://127.0.0.1:8081",
        "http://localhost:19006",
        "http://localhost:3000",
        "http://localhost:8000",
    ]

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str):
            if v.startswith("[") and v.endswith("]"):
                import json
                try:
                    return json.loads(v)
                except Exception:
                    pass
            return [i.strip() for i in v.split(",") if i.strip()]
        return v

    # Logging Configuration
    LOG_LEVEL: str = "INFO"

    # Firebase & Firestore Configuration
    # NOTE: The Firebase project display name is "VARUNA Marine Intelligence".
    # The actual Project ID must be supplied through configuration once verified.
    # Do NOT invent or hardcode a guessed project ID.
    FIREBASE_PROJECT_ID: Optional[str] = None
    FIRESTORE_DATABASE_ID: str = "(default)"
    FIREBASE_CREDENTIALS_PATH: Optional[str] = None
    FIRESTORE_EMULATOR_HOST: Optional[str] = None

    # India Meteorological Department (IMD) Marine Warning Configuration
    # Official API Gateway: https://api.imd.gov.in/api/v1
    # Requires two-part authentication (API Key + Bearer JWT Token)
    IMD_BASE_URL: str = "https://api.imd.gov.in/api/v1"
    IMD_API_KEY: Optional[str] = None
    IMD_API_TOKEN: Optional[str] = None
    IMD_TIMEOUT_SECONDS: float = 10.0

    @property
    def is_imd_configured(self) -> bool:
        """Returns True if both IMD API Key and Bearer Token are configured and non-empty."""
        return bool(self.IMD_API_KEY and self.IMD_API_KEY.strip() and self.IMD_API_TOKEN and self.IMD_API_TOKEN.strip())

    @property
    def is_development(self) -> bool:
        """Returns True if running in development mode."""
        return self.ENVIRONMENT.lower() == "development"

    @property
    def is_production(self) -> bool:
        """Returns True if running in production mode."""
        return self.ENVIRONMENT.lower() == "production"

    @property
    def is_testing(self) -> bool:
        """Returns True if running in test mode."""
        return self.ENVIRONMENT.lower() == "testing"



settings = Settings()
