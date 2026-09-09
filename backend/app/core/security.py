"""
Security and Authentication Core Adapter.

Provides thin, stateless verification of Firebase ID tokens using the
official Firebase Admin SDK.
"""
from typing import Any, Dict
from firebase_admin import auth
from app.core.logging import logger
from app.schemas.user import AuthenticatedIdentity


class AuthenticationError(Exception):
    """Base exception for authentication failures."""
    def __init__(self, message: str, code: str = "AUTH_FAILED") -> None:
        self.message = message
        self.code = code
        super().__init__(message)


class TokenExpiredError(AuthenticationError):
    """Raised when the Firebase ID token has expired."""
    def __init__(self, message: str = "Firebase ID token has expired.") -> None:
        super().__init__(message, code="TOKEN_EXPIRED")


class InvalidTokenError(AuthenticationError):
    """Raised when the Firebase ID token is malformed, invalid, or forged."""
    def __init__(self, message: str = "Invalid Firebase authentication token.") -> None:
        super().__init__(message, code="INVALID_TOKEN")


def verify_firebase_token(token: str) -> AuthenticatedIdentity:
    """
    Verifies a Firebase ID token using the Firebase Admin SDK.

    Relies exclusively on the SDK for cryptographic verification, certificate
    fetching, and signature checks.
    """
    if not token or not isinstance(token, str):
        raise InvalidTokenError("Token must be a non-empty string.")

    try:
        decoded_token: Dict[str, Any] = auth.verify_id_token(token, clock_skew_seconds=10)
        uid = decoded_token.get("uid")
        if not uid:
            raise InvalidTokenError("Token payload does not contain a valid UID.")

        return AuthenticatedIdentity(
            uid=uid,
            email=decoded_token.get("email"),
            phone_number=decoded_token.get("phone_number"),
            email_verified=bool(decoded_token.get("email_verified", False)),
        )
    except auth.ExpiredIdTokenError as exc:
        logger.debug(f"Firebase token expired: {exc}")
        raise TokenExpiredError() from exc
    except (auth.InvalidIdTokenError, auth.RevokedIdTokenError, ValueError) as exc:
        logger.debug(f"Invalid Firebase token: {exc}")
        raise InvalidTokenError() from exc
    except Exception as exc:
        logger.error(f"Unexpected error during Firebase token verification: {exc}", exc_info=True)
        raise InvalidTokenError("Authentication token verification failed.") from exc
