"""
Authentication and User Profile API Endpoints.

Provides token verification, initial profile creation/onboarding,
and self-service profile management for authenticated users.
"""
from fastapi import APIRouter, Depends, HTTPException, status

from app.api.deps import get_current_identity, get_current_user, get_user_repository
from app.repositories.user_repository import UserRepository
from app.schemas.response import ApiResponse
from app.schemas.user import (
    AuthenticatedIdentity,
    ProfileCreate,
    ProfileUpdate,
    TokenVerificationResponse,
    UserProfile,
)

router = APIRouter(prefix="/auth", tags=["Authentication & Profile"])


@router.post(
    "/verify",
    response_model=ApiResponse[TokenVerificationResponse],
    summary="Verify Firebase ID Token",
    description="Validates the caller's Firebase ID token and checks if a Firestore application profile exists.",
)
async def verify_token(
    identity: AuthenticatedIdentity = Depends(get_current_identity),
    user_repo: UserRepository = Depends(get_user_repository),
) -> ApiResponse[TokenVerificationResponse]:
    """
    Verifies token validity without side-effects.
    Does NOT automatically create a Firestore user profile.
    """
    existing_profile = await user_repo.get(identity.uid)
    return ApiResponse(
        success=True,
        data=TokenVerificationResponse(
            uid=identity.uid,
            email=identity.email,
            phone_number=identity.phone_number,
            profile_exists=existing_profile is not None,
        ),
        message="Token verified successfully",
    )


@router.post(
    "/profile",
    response_model=ApiResponse[UserProfile],
    status_code=status.HTTP_201_CREATED,
    summary="Create Initial User Profile",
    description="Explicit onboarding endpoint to initialize a new user profile with default role FISHERMAN.",
)
async def create_profile(
    profile_data: ProfileCreate,
    identity: AuthenticatedIdentity = Depends(get_current_identity),
    user_repo: UserRepository = Depends(get_user_repository),
) -> ApiResponse[UserProfile]:
    """
    Initializes a new profile for an authenticated identity.
    Rejects duplicate registration with HTTP 409 Conflict.
    Role and status are strictly server-assigned.
    """
    existing_profile = await user_repo.get(identity.uid)
    if existing_profile is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A user profile already exists for this account.",
        )

    new_profile = await user_repo.create_profile(
        uid=identity.uid,
        email=identity.email,
        phone_number=identity.phone_number,
        profile_data=profile_data,
    )

    return ApiResponse(
        success=True,
        data=new_profile,
        message="User profile created successfully",
    )


@router.get(
    "/profile",
    response_model=ApiResponse[UserProfile],
    summary="Get Current User Profile",
    description="Returns the active application profile for the authenticated caller.",
)
async def get_profile(
    current_user: UserProfile = Depends(get_current_user),
) -> ApiResponse[UserProfile]:
    """Retrieves current user's profile and assigned role."""
    return ApiResponse(
        success=True,
        data=current_user,
        message="Profile retrieved successfully",
    )


@router.patch(
    "/profile",
    response_model=ApiResponse[UserProfile],
    summary="Update User Profile",
    description="Updates non-privileged self-service profile fields (display_name, phone_number, vessel_id).",
)
async def update_profile(
    update_data: ProfileUpdate,
    current_user: UserProfile = Depends(get_current_user),
    user_repo: UserRepository = Depends(get_user_repository),
) -> ApiResponse[UserProfile]:
    """
    Updates client-modifiable profile attributes.
    Role, status, UID, and timestamps cannot be altered via this endpoint.
    """
    updated_profile = await user_repo.update_profile(current_user.id, update_data)
    if updated_profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User profile not found.",
        )

    return ApiResponse(
        success=True,
        data=updated_profile,
        message="Profile updated successfully",
    )
