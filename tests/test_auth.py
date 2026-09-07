"""
Unit tests for Firebase Authentication and Profile Endpoints.
Ensures zero live network calls to Google Cloud.
"""
from datetime import datetime, timezone
from unittest.mock import AsyncMock, patch
import pytest
from fastapi.testclient import TestClient
from firebase_admin import auth

from app.api.deps import get_user_repository
from app.main import app
from app.schemas.user import UserProfile, UserRole, UserStatus

client = TestClient(app)


@pytest.fixture(autouse=True)
def cleanup_overrides():
    """Ensures dependency overrides do not leak between tests."""
    app.dependency_overrides.clear()
    yield
    app.dependency_overrides.clear()


@pytest.fixture
def mock_user_repo():
    """Mock UserRepository for testing profile storage interactions."""
    repo = AsyncMock()
    app.dependency_overrides[get_user_repository] = lambda: repo
    return repo


# ==============================================================================
# Authentication Tests (Token Verification & 401 Behavior)
# ==============================================================================

def test_missing_authorization_header_returns_401():
    """Verify missing Authorization header results in HTTP 401."""
    response = client.post("/api/v1/auth/verify")
    assert response.status_code == 401
    payload = response.json()
    assert "Missing Authorization header" in payload["message"]


def test_malformed_authorization_scheme_returns_401():
    """Verify non-Bearer scheme results in HTTP 401."""
    response = client.post(
        "/api/v1/auth/verify",
        headers={"Authorization": "Basic dXNlcjpwYXNz"},
    )
    assert response.status_code == 401
    payload = response.json()
    assert "Bearer" in payload["message"]


def test_malformed_empty_bearer_token_returns_401():
    """Verify empty Bearer token results in HTTP 401."""
    response = client.post(
        "/api/v1/auth/verify",
        headers={"Authorization": "Bearer"},
    )
    assert response.status_code == 401


@patch("firebase_admin.auth.verify_id_token")
def test_expired_firebase_token_returns_401(mock_verify):
    """Verify ExpiredIdTokenError results in HTTP 401."""
    mock_verify.side_effect = auth.ExpiredIdTokenError("Token has expired", "mock_cause")

    response = client.post(
        "/api/v1/auth/verify",
        headers={"Authorization": "Bearer expired_token"},
    )
    assert response.status_code == 401
    payload = response.json()
    assert "expired" in payload["message"].lower()


@patch("firebase_admin.auth.verify_id_token")
def test_invalid_firebase_token_returns_401(mock_verify):
    """Verify InvalidIdTokenError results in HTTP 401."""
    mock_verify.side_effect = auth.InvalidIdTokenError("Invalid token signature")

    response = client.post(
        "/api/v1/auth/verify",
        headers={"Authorization": "Bearer invalid_token"},
    )
    assert response.status_code == 401
    payload = response.json()
    assert "invalid" in payload["message"].lower()


# ==============================================================================
# Profile Verification & Onboarding Tests
# ==============================================================================

@patch("firebase_admin.auth.verify_id_token")
def test_verify_endpoint_profile_exists_false(mock_verify, mock_user_repo):
    """Verify token validation indicates profile_exists=False when user document is missing."""
    mock_verify.return_value = {
        "uid": "new_user_123",
        "email": "mariner@varuna.marine",
        "phone_number": "+919876543210",
        "email_verified": True,
    }
    mock_user_repo.get.return_value = None

    response = client.post(
        "/api/v1/auth/verify",
        headers={"Authorization": "Bearer valid_token"},
    )
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["uid"] == "new_user_123"
    assert data["email"] == "mariner@varuna.marine"
    assert data["profile_exists"] is False
    # Verify it did NOT create a profile
    mock_user_repo.create_profile.assert_not_called()


@patch("firebase_admin.auth.verify_id_token")
def test_verify_endpoint_profile_exists_true(mock_verify, mock_user_repo):
    """Verify token validation indicates profile_exists=True when user document exists."""
    mock_verify.return_value = {
        "uid": "existing_user_456",
        "email": "fisher@varuna.marine",
    }
    now = datetime.now(timezone.utc)
    mock_user_repo.get.return_value = UserProfile(
        id="existing_user_456",
        email="fisher@varuna.marine",
        role=UserRole.FISHERMAN,
        status=UserStatus.ACTIVE,
        created_at=now,
        updated_at=now,
    )

    response = client.post(
        "/api/v1/auth/verify",
        headers={"Authorization": "Bearer valid_token"},
    )
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["uid"] == "existing_user_456"
    assert data["profile_exists"] is True


@patch("firebase_admin.auth.verify_id_token")
def test_create_profile_success_default_fisherman(mock_verify, mock_user_repo):
    """Verify explicit profile onboarding creates a profile with role=FISHERMAN."""
    mock_verify.return_value = {
        "uid": "onboard_user_789",
        "email": "onboard@varuna.marine",
        "phone_number": "+919876543210",
    }
    mock_user_repo.get.return_value = None

    now = datetime.now(timezone.utc)
    created_profile = UserProfile(
        id="onboard_user_789",
        email="onboard@varuna.marine",
        phone_number="+919876543210",
        display_name="Ramesh Mariner",
        role=UserRole.FISHERMAN,
        status=UserStatus.ACTIVE,
        vessel_id="VESSEL-001",
        created_at=now,
        updated_at=now,
    )
    mock_user_repo.create_profile.return_value = created_profile

    response = client.post(
        "/api/v1/auth/profile",
        headers={"Authorization": "Bearer valid_token"},
        json={
            "display_name": "Ramesh Mariner",
            "vessel_id": "VESSEL-001",
        },
    )
    assert response.status_code == 201
    data = response.json()["data"]
    assert data["id"] == "onboard_user_789"
    assert data["role"] == "fisherman"
    assert data["status"] == "active"
    assert data["display_name"] == "Ramesh Mariner"


@patch("firebase_admin.auth.verify_id_token")
def test_create_profile_conflict_when_already_exists(mock_verify, mock_user_repo):
    """Verify duplicate profile creation returns HTTP 409 Conflict."""
    mock_verify.return_value = {"uid": "user_already_registered"}
    now = datetime.now(timezone.utc)
    mock_user_repo.get.return_value = UserProfile(
        id="user_already_registered",
        role=UserRole.FISHERMAN,
        status=UserStatus.ACTIVE,
        created_at=now,
        updated_at=now,
    )

    response = client.post(
        "/api/v1/auth/profile",
        headers={"Authorization": "Bearer valid_token"},
        json={"display_name": "Duplicate User"},
    )
    assert response.status_code == 409
    payload = response.json()
    assert "already exists" in payload["message"]


@patch("firebase_admin.auth.verify_id_token")
def test_get_profile_success(mock_verify, mock_user_repo):
    """Verify GET /api/v1/auth/profile returns caller's profile."""
    mock_verify.return_value = {"uid": "user_111"}
    now = datetime.now(timezone.utc)
    mock_user_repo.get.return_value = UserProfile(
        id="user_111",
        email="test@varuna.marine",
        display_name="Captain Test",
        role=UserRole.FISHERMAN,
        status=UserStatus.ACTIVE,
        created_at=now,
        updated_at=now,
    )

    response = client.get(
        "/api/v1/auth/profile",
        headers={"Authorization": "Bearer valid_token"},
    )
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["id"] == "user_111"
    assert data["display_name"] == "Captain Test"


@patch("firebase_admin.auth.verify_id_token")
def test_get_profile_unregistered_returns_403(mock_verify, mock_user_repo):
    """Verify GET /api/v1/auth/profile returns HTTP 403 if profile has not been created."""
    mock_verify.return_value = {"uid": "unregistered_uid"}
    mock_user_repo.get.return_value = None

    response = client.get(
        "/api/v1/auth/profile",
        headers={"Authorization": "Bearer valid_token"},
    )
    assert response.status_code == 403
    payload = response.json()
    assert "Onboarding required" in payload["message"]


@patch("firebase_admin.auth.verify_id_token")
def test_update_profile_safe_fields(mock_verify, mock_user_repo):
    """Verify self-service update modifies display_name and phone_number."""
    mock_verify.return_value = {"uid": "user_222"}
    now = datetime.now(timezone.utc)
    mock_user_repo.get.return_value = UserProfile(
        id="user_222",
        display_name="Old Name",
        role=UserRole.FISHERMAN,
        status=UserStatus.ACTIVE,
        created_at=now,
        updated_at=now,
    )

    updated_profile = UserProfile(
        id="user_222",
        display_name="New Name",
        phone_number="+919999999999",
        role=UserRole.FISHERMAN,
        status=UserStatus.ACTIVE,
        created_at=now,
        updated_at=now,
    )
    mock_user_repo.update_profile.return_value = updated_profile

    response = client.patch(
        "/api/v1/auth/profile",
        headers={"Authorization": "Bearer valid_token"},
        json={
            "display_name": "New Name",
            "phone_number": "+919999999999",
        },
    )
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["display_name"] == "New Name"
    assert data["phone_number"] == "+919999999999"


@patch("firebase_admin.auth.verify_id_token")
def test_update_profile_cannot_escalate_role_or_status(mock_verify, mock_user_repo):
    """
    Verify client attempting to supply 'role' or 'status' in update payload
    does not modify role/status (ProfileUpdate excludes them).
    """
    mock_verify.return_value = {"uid": "user_333"}
    now = datetime.now(timezone.utc)
    mock_user_repo.get.return_value = UserProfile(
        id="user_333",
        role=UserRole.FISHERMAN,
        status=UserStatus.ACTIVE,
        created_at=now,
        updated_at=now,
    )

    updated_profile = UserProfile(
        id="user_333",
        display_name="Hacker Name",
        role=UserRole.FISHERMAN,  # Stays fisherman!
        status=UserStatus.ACTIVE,
        created_at=now,
        updated_at=now,
    )
    mock_user_repo.update_profile.return_value = updated_profile

    response = client.patch(
        "/api/v1/auth/profile",
        headers={"Authorization": "Bearer valid_token"},
        json={
            "display_name": "Hacker Name",
            "role": "admin",  # Injected field
            "status": "active",
        },
    )
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["role"] == "fisherman"
