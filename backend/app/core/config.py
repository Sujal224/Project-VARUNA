"""
Core Application Configuration.
Manages application settings loaded from environment variables with sensible defaults.
"""
from typing import List, Union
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

    @property
    def is_development(self) -> bool:
        """Returns True if running in development mode."""
        return self.ENVIRONMENT.lower() == "development"


settings = Settings()
