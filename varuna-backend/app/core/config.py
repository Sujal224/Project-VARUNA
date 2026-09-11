"""
VARUNA Backend Core Settings Configuration
"""

import os
from typing import List
from pydantic import BaseModel

try:
    from pydantic_settings import BaseSettings
    ConfigBase = BaseSettings
except ImportError:
    ConfigBase = BaseModel


class Settings(ConfigBase):
    PROJECT_NAME: str = "VARUNA Marine Intelligence API"
    VERSION: str = "1.0.0"
    API_V1_PREFIX: str = "/api/v1"
    DEBUG: bool = True
    PORT: int = 8000
    HOST: str = "0.0.0.0"

    # CORS configuration for web, physical mobile LAN & Expo development
    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:8080",
        "http://localhost:8081",
        "http://localhost:19006",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:8081",
        "http://10.0.2.2:8081",
    ]
    # Regex to match any local network or cloud development origin
    CORS_ORIGIN_REGEX: str = r"^https?://.*$"

    # Firebase
    FIREBASE_PROJECT_ID: str = os.getenv("FIREBASE_PROJECT_ID", "project-varuna")
    FIREBASE_CREDENTIALS_PATH: str = os.getenv("FIREBASE_CREDENTIALS_PATH", "")

    # GCP
    GCP_PROJECT_ID: str = os.getenv("GCP_PROJECT_ID", "project-varuna")
    GCS_BUCKET_NAME: str = os.getenv("GCS_BUCKET_NAME", "project-varuna-marine-data")

    # Gemini AI
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")

    # Network & Timeouts
    HTTP_CLIENT_TIMEOUT_SECONDS: float = 6.0
    CACHE_DEFAULT_TTL_SECONDS: int = 180


settings = Settings()
