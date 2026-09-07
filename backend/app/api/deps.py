"""
FastAPI Security and Authentication Dependencies.

Provides modular dependencies for extracting caller identity, resolving
application user profiles, and enforcing Role-Based Access Control (RBAC).
"""
from typing import Callable, Optional
from fastapi import Depends, HTTPException, Request, Security, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.firebase import firebase_manager
from app.core.security import (
    AuthenticationError,
    TokenExpiredError,
    verify_firebase_token,
)
from app.repositories.user_repository import UserRepository
from app.schemas.user import AuthenticatedIdentity, UserProfile, UserRole, UserStatus

# Use auto_error=False so missing/malformed headers can be explicitly mapped
# to HTTP 401 Unauthorized instead of FastAPI's default 403.
bearer_scheme = HTTPBearer(auto_error=False)


def get_user_repository() -> UserRepository:
    """Provides UserRepository configured with the active Firestore AsyncClient."""
    client = firebase_manager.get_firestore_client()
    return UserRepository(client)


async def get_current_identity(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Security(bearer_scheme),
) -> AuthenticatedIdentity:
    """
    Validates the Bearer token from the Authorization header (AuthN).
    Missing, malformed, invalid, or expired tokens result in HTTP 401 Unauthorized.
    """
    auth_header = request.headers.get("authorization")
    if not auth_header:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Missing Authorization header.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    parts = auth_header.strip().split(" ", 1)
    if len(parts) != 2 or parts[0].lower() != "bearer" or not parts[1].strip():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication scheme. 'Bearer <token>' required.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    raw_token = parts[1].strip()
    try:
        return verify_firebase_token(raw_token)

    except TokenExpiredError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Firebase ID token has expired. Please refresh session.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc
    except AuthenticationError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=exc.message,
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc


async def get_current_user(
    identity: AuthenticatedIdentity = Depends(get_current_identity),
    user_repo: UserRepository = Depends(get_user_repository),
) -> UserProfile:
    """
    Resolves the application UserProfile from Firestore at users/{uid} (AuthZ).
    Raises HTTP 403 Forbidden if the profile does not exist or if account is suspended.
    """
    user = await user_repo.get(identity.uid)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User profile not found. Onboarding required.",
        )

    if user.status == UserStatus.SUSPENDED:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is suspended. Access denied.",
        )

    return user


def require_roles(*allowed_roles: UserRole) -> Callable:
    """
    Dependency factory that restricts access to callers holding one of the allowed roles.
    Raises HTTP 403 Forbidden if user role is insufficient.
    """
    async def role_checker(
        current_user: UserProfile = Depends(get_current_user),
    ) -> UserProfile:
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Forbidden: Insufficient privileges for this resource.",
            )
        return current_user

    return role_checker
