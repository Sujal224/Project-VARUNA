"""
User and Authentication Domain Schemas.

Defines identity, application profile, and request/response models for
Firebase Authentication and Role-Based Access Control (RBAC).
"""
from datetime import datetime
from enum import Enum
from typing import Optional
from pydantic import BaseModel, Field


class UserRole(str, Enum):
    """Platform access roles."""
    FISHERMAN = "fisherman"
    OPERATOR = "operator"
    ADMIN = "admin"


class UserStatus(str, Enum):
    """Account status."""
    ACTIVE = "active"
    SUSPENDED = "suspended"


class AuthenticatedIdentity(BaseModel):
    """
    Verified identity extracted directly from a valid Firebase ID token (AuthN).
    """
    uid: str = Field(..., description="Firebase Authentication unique user ID")
    email: Optional[str] = Field(None, description="User email address if available")
    phone_number: Optional[str] = Field(None, description="User phone number if available")
    email_verified: bool = Field(default=False, description="Whether user email is verified")


class UserProfile(BaseModel):
    """
    Application profile stored in Firestore at users/{uid} (AuthZ & Profile).
    """
    id: str = Field(..., description="Unique user identifier, matching the Firebase UID")
    email: Optional[str] = Field(None, description="Associated email address")
    phone_number: Optional[str] = Field(None, description="Associated phone number")
    display_name: Optional[str] = Field(None, description="Mariner or operator display name")
    role: UserRole = Field(default=UserRole.FISHERMAN, description="Assigned platform role")
    status: UserStatus = Field(default=UserStatus.ACTIVE, description="Current account standing")
    vessel_id: Optional[str] = Field(None, description="Associated vessel ID if registered")
    created_at: datetime = Field(..., description="UTC creation timestamp")
    updated_at: datetime = Field(..., description="UTC last modification timestamp")


class TokenVerificationResponse(BaseModel):
    """
    Payload returned by the token verification endpoint.
    Indicates whether the user's Firestore profile already exists.
    """
    uid: str = Field(..., description="Verified Firebase UID")
    email: Optional[str] = Field(None, description="User email if available")
    phone_number: Optional[str] = Field(None, description="User phone number if available")
    profile_exists: bool = Field(..., description="True if a Firestore user profile exists")


class ProfileCreate(BaseModel):
    """
    Client request payload for initial profile onboarding.
    Explicitly excludes role and status to prevent client privilege elevation.
    """
    display_name: Optional[str] = Field(None, max_length=100, description="User's display name")
    phone_number: Optional[str] = Field(None, max_length=20, description="Contact phone number")
    vessel_id: Optional[str] = Field(None, max_length=100, description="Optional vessel identifier")


class ProfileUpdate(BaseModel):
    """
    Client request payload for updating self-service profile fields.
    Role, status, UID, and timestamps are strictly non-modifiable by clients.
    """
    display_name: Optional[str] = Field(None, max_length=100, description="Updated display name")
    phone_number: Optional[str] = Field(None, max_length=20, description="Updated phone number")
    vessel_id: Optional[str] = Field(None, max_length=100, description="Updated vessel identifier")
