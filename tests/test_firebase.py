"""
Unit tests for FirebaseManager and Firebase lifecycle.
Ensures zero live network requests and complete test isolation.
"""
from unittest.mock import AsyncMock, MagicMock, patch
import pytest
import firebase_admin

from app.core.config import settings
from app.core.firebase import FirebaseManager


@pytest.fixture(autouse=True)
def clean_firebase_state():
    """Isolates tests by resetting FirebaseManager and firebase_admin global app state."""
    original_apps = dict(firebase_admin._apps)
    yield
    # Cleanup after test
    firebase_admin._apps.clear()
    firebase_admin._apps.update(original_apps)


@pytest.mark.anyio
async def test_firebase_manager_idempotent_initialization():
    """Verify initialize() can be called multiple times without duplicate app errors."""
    manager = FirebaseManager()

    mock_app = MagicMock()
    mock_client = AsyncMock()

    with patch("firebase_admin.initialize_app", return_value=mock_app) as mock_init:
        with patch("firebase_admin.credentials.ApplicationDefault", return_value=MagicMock()):
            with patch("app.core.firebase.AsyncClient", return_value=mock_client):
                # First initialization
                await manager.initialize()
                assert manager.is_initialized is True
                assert manager.get_firestore_client() is mock_client
                assert mock_init.call_count == 1

                # Second call should be a no-op
                await manager.initialize()
                assert mock_init.call_count == 1

    # Cleanup
    await manager.close()
    assert manager.is_initialized is False


@pytest.mark.anyio
async def test_firebase_manager_close_lifecycle():
    """Verify close() closes the AsyncClient cleanly."""
    manager = FirebaseManager()
    mock_client = AsyncMock()

    manager._firestore_client = mock_client
    manager._is_initialized = True

    await manager.close()

    mock_client.close.assert_awaited_once()
    assert manager._firestore_client is None
    assert manager.is_initialized is False


@pytest.mark.anyio
async def test_firebase_manager_get_client_uninitialized_raises():
    """Verify get_firestore_client() raises RuntimeError if uninitialized."""
    manager = FirebaseManager()
    with pytest.raises(RuntimeError, match="Firestore AsyncClient has not been initialized"):
        manager.get_firestore_client()


@pytest.mark.anyio
async def test_firebase_production_fail_fast():
    """Verify that in production mode, initialization failure raises RuntimeError."""
    manager = FirebaseManager()

    with patch.object(settings, "ENVIRONMENT", "production"):
        with patch("firebase_admin.initialize_app", side_effect=Exception("Credential resolution error")):
            with patch("firebase_admin.credentials.ApplicationDefault", side_effect=Exception("No ADC")):
                with pytest.raises(RuntimeError, match="Critical startup failure"):
                    await manager.initialize()

    assert manager.is_initialized is False


@pytest.mark.anyio
async def test_firebase_development_mode_logs_warning_without_raising():
    """Verify that in development mode, missing credentials do not crash application."""
    manager = FirebaseManager()

    with patch.object(settings, "ENVIRONMENT", "development"):
        with patch("firebase_admin.initialize_app", side_effect=Exception("No credentials found")):
            with patch("firebase_admin.credentials.ApplicationDefault", side_effect=Exception("No ADC")):
                # Should not raise
                await manager.initialize()

    assert manager.is_initialized is False
