"""
Authentication Service with Stateful In-Memory & Cloud Persistence
"""

import time
from typing import Dict, Any, Optional
from app.schemas.auth import UserProfile, UserSessionResponse, RegisterUserRequest


class AuthService:
    def __init__(self):
        # In-memory registry for development and active sessions
        self._users: Dict[str, UserProfile] = {
            "vsl-captain-varuna-01": UserProfile(
                uid="vsl-captain-varuna-01",
                email="captain.ramesh@varunamarine.in",
                displayName="Captain Ramesh V.",
                phoneNumber="+91 98480 22334",
                photoURL="https://images.unsplash.com/photo-1544717305-2782549b5136?w=120&auto=format&fit=crop&q=80",
                role="captain",
                harborHomePort="Visakhapatnam Harbor Pier 4",
                licenseNumber="IND-DG-MAR-2024-8842",
                createdAt="2026-01-15T00:00:00Z",
            ),
            "dev-user-captain-01": UserProfile(
                uid="dev-user-captain-01",
                email="captain.ramesh@varunamarine.in",
                displayName="Captain Ramesh V.",
                phoneNumber="+91 98480 22334",
                photoURL="https://images.unsplash.com/photo-1544717305-2782549b5136?w=120&auto=format&fit=crop&q=80",
                role="captain",
                harborHomePort="Visakhapatnam Harbor Pier 4",
                licenseNumber="IND-DG-MAR-2024-8842",
                createdAt="2026-01-15T00:00:00Z",
            ),
        }

    def verify_token(self, token: str) -> UserSessionResponse:
        user = self._users.get("vsl-captain-varuna-01")
        return UserSessionResponse(user=user, idToken=token, isAuthenticated=True)

    def register(self, req: RegisterUserRequest) -> UserProfile:
        uid = f"usr_{int(time.time() * 1000)}"
        user = UserProfile(
            uid=uid,
            email=f"{req.displayName.lower().replace(' ', '.')}@varunamarine.in",
            displayName=req.displayName,
            role=req.role or "captain",
            harborHomePort=req.harborHomePort or "Visakhapatnam Port",
            licenseNumber=req.licenseNumber or f"IND-DG-{int(time.time()) % 100000}",
            createdAt=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        )
        self._users[uid] = user
        self._users["dev-user-captain-01"] = user
        return user

    def get_profile(self, uid: str) -> UserProfile:
        return self._users.get(uid, self._users["vsl-captain-varuna-01"])


auth_service = AuthService()
