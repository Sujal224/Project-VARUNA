"""
Request Correlation and Identification Middleware.

Extracts or generates an X-Request-ID identifier for each inbound HTTP request,
sanitizes it against log injection and control characters, propagates it via ContextVar,
and ensures the canonical X-Request-ID response header is attached.
"""
from contextvars import ContextVar
import re
from typing import Callable, Optional
import uuid
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

# ContextVar for async-safe request ID access across any coroutine in the call tree
request_id_ctx: ContextVar[str] = ContextVar("request_id", default="")

# Strict whitelist: alphanumeric characters, hyphens, and underscores only; 1-64 chars
REQUEST_ID_REGEX = re.compile(r"^[a-zA-Z0-9_-]{1,64}$")
CANONICAL_HEADER = "X-Request-ID"
FALLBACK_HEADER = "X-Correlation-ID"


def get_current_request_id() -> str:
    """Returns the current request ID from context or empty string if outside request context."""
    return request_id_ctx.get()


get_request_id = get_current_request_id


def sanitize_or_generate_request_id(incoming_header: Optional[str]) -> str:
    """
    Validates the incoming request ID header.
    Rejects malformed, control-character-laden, or oversized identifiers
    and substitutes a fresh UUID4 hex string to prevent log injection.
    """
    if not incoming_header:
        return uuid.uuid4().hex

    cleaned = incoming_header.strip()
    if REQUEST_ID_REGEX.match(cleaned):
        return cleaned

    return uuid.uuid4().hex


class CorrelationIdMiddleware(BaseHTTPMiddleware):
    """
    Middleware that manages the X-Request-ID header lifecycle.
    """

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        incoming_id = request.headers.get(CANONICAL_HEADER) or request.headers.get(FALLBACK_HEADER)
        request_id = sanitize_or_generate_request_id(incoming_id)

        # Store in request state for endpoint access
        request.state.request_id = request_id

        # Set in ContextVar for async propagation across logging & providers
        token = request_id_ctx.set(request_id)
        try:
            response: Response = await call_next(request)
            response.headers[CANONICAL_HEADER] = request_id
            return response
        finally:
            request_id_ctx.reset(token)
