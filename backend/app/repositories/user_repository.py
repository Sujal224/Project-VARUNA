"""
User Repository for Firestore Persistence.

Provides data access operations for user profiles stored in the users collection.
"""
from datetime import datetime, timezone
from typing import Optional
from google.cloud.firestore import AsyncClient

from app.repositories.firestore_base import FirestoreBaseRepository
from app.schemas.user import ProfileCreate, ProfileUpdate, UserProfile, UserRole, UserStatus


class UserRepository(FirestoreBaseRepository[UserProfile]):
    """
    Manages persistence of UserProfile entities in the Firestore 'users' collection.
    Document ID corresponds directly to the Firebase UID.
    """

    def __init__(self, client: AsyncClient) -> None:
        super().__init__(
            client=client,
            collection_name="users",
            model_class=UserProfile,
        )

    async def create_profile(
        self,
        uid: str,
        email: Optional[str],
        phone_number: Optional[str],
        profile_data: ProfileCreate,
    ) -> UserProfile:
        """
        Initializes a new user profile with default role FISHERMAN and status ACTIVE.
        Server controls UID, role, status, and audit timestamps.
        """
        now = datetime.now(timezone.utc)
        user = UserProfile(
            id=uid,
            email=email,
            phone_number=profile_data.phone_number or phone_number,
            display_name=profile_data.display_name,
            role=UserRole.FISHERMAN,
            status=UserStatus.ACTIVE,
            vessel_id=profile_data.vessel_id,
            created_at=now,
            updated_at=now,
        )
        await self.set(uid, user)
        return user

    async def update_profile(
        self,
        uid: str,
        update_data: ProfileUpdate,
    ) -> Optional[UserProfile]:
        """
        Updates self-service profile fields for an existing user.
        Strictly prevents client modification of role, status, UID, or created_at.
        """
        existing = await self.get(uid)
        if existing is None:
            return None

        now = datetime.now(timezone.utc)
        data_dict = existing.model_dump()

        # Update allowed non-privileged fields only if provided in update_data
        if update_data.display_name is not None:
            data_dict["display_name"] = update_data.display_name
        if update_data.phone_number is not None:
            data_dict["phone_number"] = update_data.phone_number
        if update_data.vessel_id is not None:
            data_dict["vessel_id"] = update_data.vessel_id

        data_dict["updated_at"] = now
        updated_user = UserProfile.model_validate(data_dict)
        await self.set(uid, updated_user)
        return updated_user
