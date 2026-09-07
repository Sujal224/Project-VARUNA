"""
Structured Request Lifecycle Logging Middleware.

Measures HTTP request execution duration and emits structured logs
containing request method, path, status code, latency (ms), and correlation ID.
Never outputs authorization headers, API keys, or credentials.
"""
import time
from typing import Callable
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

from app.core.logging import logger
from app.middleware.correlation import get_current_request_id


class RequestLoggingMiddleware(BaseHTTPMiddleware):
    """
    Logs inbound HTTP request lifecycle events with sanitized metadata and latency.
    """

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        start_time = time.perf_counter()
        request_id = get_current_request_id()

        try:
            response: Response = await call_next(request)
            duration_ms = round((time.perf_counter() - start_time) * 1000, 2)

            logger.info(
                f"HTTP {request.method} {request.url.path} -> {response.status_code} ({duration_ms}ms)",
                extra={
                    "request_id": request_id,
                    "method": request.method,
                    "path": request.url.path,
                    "status_code": response.status_code,
                    "duration_ms": duration_ms,
                },
            )
            return response

        except Exception as exc:
            duration_ms = round((time.perf_counter() - start_time) * 1000, 2)
            logger.error(
                f"HTTP {request.method} {request.url.path} failed with unhandled error after {duration_ms}ms: {type(exc).__name__}",
                extra={
                    "request_id": request_id,
                    "method": request.method,
                    "path": request.url.path,
                    "duration_ms": duration_ms,
                },
                exc_info=True,
            )
            raise
