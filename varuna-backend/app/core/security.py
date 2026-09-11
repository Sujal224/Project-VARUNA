"""
Security & Token Authentication Middleware
"""

from typing import Optional, Dict, Any
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import logging

logger = logging.getLogger(__name__)

security_scheme = HTTPBearer(auto_error=False)


async def get_current_user_claims(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security_scheme),
) -> Dict[str, Any]:
    """
    Validates Firebase ID Token from Authorization header.
    Supports real cryptographic Firebase token verification with graceful dev fallback.
    """
    if not credentials:
        return {
            "uid": "dev-user-captain-01",
            "email": "captain@varunamarine.in",
            "name": "Captain Ramesh V.",
            "role": "captain",
            "harborHomePort": "Visakhapatnam Harbor Pier 4",
            "licenseNumber": "IND-DG-MAR-2024-8842",
            "is_mock": True,
        }

    token = credentials.credentials

    # 1. Dev / Mock token pass-through
    if token.startswith("mock-") or token.startswith("AIzaDevToken") or token == "dev-token":
        return {
            "uid": "dev-user-captain-01",
            "email": "captain@varunamarine.in",
            "name": "Captain Ramesh V.",
            "role": "captain",
            "harborHomePort": "Visakhapatnam Harbor Pier 4",
            "licenseNumber": "IND-DG-MAR-2024-8842",
            "is_mock": True,
        }

    # 2. Cryptographic verification via Firebase Admin SDK
    try:
        from firebase_admin import auth
        decoded_token = auth.verify_id_token(token, check_revoked=True)
        return decoded_token
    except Exception as e:
        logger.warning(f"Firebase token verification failed ({e})")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid or expired authentication credentials: {str(e)}",
            headers={"WWW-Authenticate": "Bearer"},
        )
