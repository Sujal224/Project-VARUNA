"""
Unit tests for Role-Based Access Control (RBAC).
Verifies strict separation of HTTP 401 Unauthorized vs HTTP 403 Forbidden.
"""
from datetime import datetime, timezone
from unittest.mock import AsyncMock, patch
import pytest
from fastapi import APIRouter, Depends, FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse
from fastapi.testclient import TestClient

from app.api.deps import get_user_repository, require_roles
from app.schemas.user import UserProfile, UserRole, UserStatus

# Dedicated FastAPI test application to avoid mutating the production app instance
rbac_app = FastAPI()


@rbac_app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException) -> JSONResponse:
    """Mirrors the production exception envelope for HTTPException."""
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "data": None,
            "message": exc.detail,
        },
    )


# Define dedicated RBAC verification routes attached specifically for test validation
rbac_test_router = APIRouter(prefix="/api/v1/test-rbac", tags=["Test RBAC"])


@rbac_test_router.get("/fisherman-only")
async def fisherman_route(user: UserProfile = Depends(require_roles(UserRole.FISHERMAN))):
    return {"status": "ok", "role": user.role}


@rbac_test_router.get("/operator-only")
async def operator_route(user: UserProfile = Depends(require_roles(UserRole.OPERATOR))):
    return {"status": "ok", "role": user.role}


@rbac_test_router.get("/operator-or-admin")
async def operator_or_admin_route(
    user: UserProfile = Depends(require_roles(UserRole.OPERATOR, UserRole.ADMIN))
):
    return {"status": "ok", "role": user.role}


# Include test routes in the test application instance ONLY
rbac_app.include_router(rbac_test_router)

client = TestClient(rbac_app)


@pytest.fixture(autouse=True)
def cleanup_overrides():
    """Ensures dependency overrides do not leak between tests."""
    rbac_app.dependency_overrides.clear()
    yield
    rbac_app.dependency_overrides.clear()


@pytest.fixture
def mock_user_repo():
    """Mock UserRepository for testing RBAC profiles."""
    repo = AsyncMock()
    rbac_app.dependency_overrides[get_user_repository] = lambda: repo
    return repo


def build_user_profile(uid: str, role: UserRole, status: UserStatus = UserStatus.ACTIVE) -> UserProfile:
    """Helper to construct UserProfile fixtures."""
    now = datetime.now(timezone.utc)
    return UserProfile(
        id=uid,
        email=f"{role.value}@varuna.marine",
        role=role,
        status=status,
        created_at=now,
        updated_at=now,
    )


# ==============================================================================
# 401 vs 403 Distinct Verification
# ==============================================================================

def test_unauthenticated_request_to_rbac_route_returns_401():
    """Verify missing authentication returns HTTP 401 (never 403)."""
    response = client.get("/api/v1/test-rbac/operator-only")
    assert response.status_code == 401
    assert "Missing Authorization header" in response.json()["message"]


@patch("firebase_admin.auth.verify_id_token")
def test_fisherman_allowed_on_fisherman_route(mock_verify, mock_user_repo):
    """Verify user with FISHERMAN role can access FISHERMAN route."""
    mock_verify.return_value = {"uid": "user_fisher"}
    mock_user_repo.get.return_value = build_user_profile("user_fisher", UserRole.FISHERMAN)

    response = client.get(
        "/api/v1/test-rbac/fisherman-only",
        headers={"Authorization": "Bearer valid_token"},
    )
    assert response.status_code == 200
    assert response.json()["role"] == "fisherman"


@patch("firebase_admin.auth.verify_id_token")
def test_fisherman_denied_on_operator_route_returns_403(mock_verify, mock_user_repo):
    """Verify user with FISHERMAN role receives HTTP 403 on OPERATOR route."""
    mock_verify.return_value = {"uid": "user_fisher"}
    mock_user_repo.get.return_value = build_user_profile("user_fisher", UserRole.FISHERMAN)

    response = client.get(
        "/api/v1/test-rbac/operator-only",
        headers={"Authorization": "Bearer valid_token"},
    )
    assert response.status_code == 403
    payload = response.json()
    assert "Insufficient privileges" in payload["message"]


@patch("firebase_admin.auth.verify_id_token")
def test_operator_allowed_on_operator_route(mock_verify, mock_user_repo):
    """Verify user with OPERATOR role can access OPERATOR route."""
    mock_verify.return_value = {"uid": "user_operator"}
    mock_user_repo.get.return_value = build_user_profile("user_operator", UserRole.OPERATOR)

    response = client.get(
        "/api/v1/test-rbac/operator-only",
        headers={"Authorization": "Bearer valid_token"},
    )
    assert response.status_code == 200
    assert response.json()["role"] == "operator"


@patch("firebase_admin.auth.verify_id_token")
def test_admin_allowed_on_operator_or_admin_route(mock_verify, mock_user_repo):
    """Verify user with ADMIN role can access OPERATOR_OR_ADMIN route."""
    mock_verify.return_value = {"uid": "user_admin"}
    mock_user_repo.get.return_value = build_user_profile("user_admin", UserRole.ADMIN)

    response = client.get(
        "/api/v1/test-rbac/operator-or-admin",
        headers={"Authorization": "Bearer valid_token"},
    )
    assert response.status_code == 200
    assert response.json()["role"] == "admin"


@patch("firebase_admin.auth.verify_id_token")
def test_suspended_user_denied_returns_403(mock_verify, mock_user_repo):
    """Verify user with SUSPENDED status receives HTTP 403 even for valid role."""
    mock_verify.return_value = {"uid": "user_suspended"}
    mock_user_repo.get.return_value = build_user_profile(
        "user_suspended", UserRole.FISHERMAN, status=UserStatus.SUSPENDED
    )

    response = client.get(
        "/api/v1/test-rbac/fisherman-only",
        headers={"Authorization": "Bearer valid_token"},
    )
    assert response.status_code == 403
    payload = response.json()
    assert "suspended" in payload["message"].lower()


@patch("firebase_admin.auth.verify_id_token")
def test_unregistered_user_denied_returns_403(mock_verify, mock_user_repo):
    """Verify user without Firestore profile receives HTTP 403 (Onboarding required)."""
    mock_verify.return_value = {"uid": "user_no_profile"}
    mock_user_repo.get.return_value = None

    response = client.get(
        "/api/v1/test-rbac/fisherman-only",
        headers={"Authorization": "Bearer valid_token"},
    )
    assert response.status_code == 403
    payload = response.json()
    assert "Onboarding required" in payload["message"]


def test_production_app_is_not_polluted_with_test_routes():
    """Verify that the production app returns 404 for test-rbac routes."""
    from app.main import app as production_app

    production_client = TestClient(production_app)
    response = production_client.get("/api/v1/test-rbac/fisherman-only")
    assert response.status_code == 404


