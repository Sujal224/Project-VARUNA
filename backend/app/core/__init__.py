"""Core package initialization."""
from app.core.config import settings
from app.core.logging import logger
from app.core.firebase import firebase_manager, FirebaseManager

__all__ = ["settings", "logger", "firebase_manager", "FirebaseManager"]

