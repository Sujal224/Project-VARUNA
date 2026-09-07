"""
Firebase Admin SDK and Firestore AsyncClient Lifecycle Manager.

Provides centralized, idempotent initialization of Firebase Admin and
vends the singleton Google Cloud Firestore AsyncClient for the application.
"""
import os
from typing import Optional

import firebase_admin
from firebase_admin import credentials
from google.cloud.firestore import AsyncClient

from app.core.config import settings
from app.core.logging import logger


class FirebaseManager:
    """Manages Firebase Admin SDK initialization and Firestore AsyncClient lifecycle."""

    def __init__(self) -> None:
        self._app: Optional[firebase_admin.App] = None
        self._firestore_client: Optional[AsyncClient] = None
        self._is_initialized: bool = False

    @property
    def is_initialized(self) -> bool:
        """Returns True if Firebase Admin and Firestore AsyncClient are ready."""
        return self._is_initialized

    async def initialize(self) -> None:
        """
        Initializes Firebase Admin SDK and the native Firestore AsyncClient.
        Called once during FastAPI lifespan startup.

        In production, failure to initialize raises an exception immediately (fail-fast).
        In development, missing credentials log a warning allowing non-database endpoints to function.
        """
        if self._is_initialized and self._firestore_client is not None:
            logger.debug("FirebaseManager is already initialized.")
            return

        try:
            # 1. Resolve credentials according to environment hierarchy
            cred = None
            emulator_host = settings.FIRESTORE_EMULATOR_HOST or os.getenv("FIRESTORE_EMULATOR_HOST")

            if emulator_host:
                logger.info(f"Targeting Firestore Emulator at: {emulator_host}")
                os.environ["FIRESTORE_EMULATOR_HOST"] = emulator_host

            if settings.FIREBASE_CREDENTIALS_PATH and os.path.isfile(settings.FIREBASE_CREDENTIALS_PATH):
                logger.info("Initializing Firebase Admin using local credentials certificate file.")
                cred = credentials.Certificate(settings.FIREBASE_CREDENTIALS_PATH)
            elif not emulator_host:
                # Use Google Application Default Credentials (ADC)
                logger.info("Initializing Firebase Admin using Google Application Default Credentials.")
                cred = credentials.ApplicationDefault()

            # 2. Idempotent Firebase Admin app initialization
            app_options = {}
            if settings.FIREBASE_PROJECT_ID:
                app_options["projectId"] = settings.FIREBASE_PROJECT_ID

            if not firebase_admin._apps:
                if cred is not None:
                    self._app = firebase_admin.initialize_app(cred, options=app_options)
                else:
                    self._app = firebase_admin.initialize_app(options=app_options)
            else:
                self._app = firebase_admin.get_app()

            # 3. Initialize native asynchronous Firestore AsyncClient
            client_kwargs = {
                "database": settings.FIRESTORE_DATABASE_ID,
            }
            if settings.FIREBASE_PROJECT_ID:
                client_kwargs["project"] = settings.FIREBASE_PROJECT_ID

            if cred is not None:
                # Extract underlying google-auth credentials for gRPC AsyncClient
                google_cred = self._app.credential.get_credential()
                client_kwargs["credentials"] = google_cred

            self._firestore_client = AsyncClient(**client_kwargs)
            self._is_initialized = True
            logger.info("Firebase Admin and Firestore AsyncClient initialized successfully.")

        except Exception as exc:
            self._is_initialized = False
            self._firestore_client = None

            if settings.is_production:
                logger.critical(
                    f"Firebase/Firestore initialization failed in production: {exc}",
                    exc_info=True,
                )
                raise RuntimeError(f"Critical startup failure: Firebase could not be initialized in production: {exc}") from exc

            logger.warning(
                f"Firebase credentials not configured or unavailable in {settings.ENVIRONMENT} mode ({exc}). "
                "Firestore persistence will be unavailable until credentials are provided."
            )

    async def close(self) -> None:
        """Closes the Firestore AsyncClient cleanly during application shutdown."""
        if self._firestore_client is not None:
            logger.info("Closing Firestore AsyncClient connection.")
            await self._firestore_client.close()
            self._firestore_client = None
        self._is_initialized = False

    def get_firestore_client(self) -> AsyncClient:
        """
        Returns the active Firestore AsyncClient.
        Raises RuntimeError if the client has not been initialized.
        """
        if not self._is_initialized or self._firestore_client is None:
            raise RuntimeError(
                "Firestore AsyncClient has not been initialized. "
                "Ensure Firebase credentials are configured."
            )
        return self._firestore_client


# Singleton manager instance for the application
firebase_manager = FirebaseManager()
