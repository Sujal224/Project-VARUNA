"""
Unit and integration tests for Correlation ID and Request Logging Middleware.

Verifies:
- Canonical X-Request-ID header propagation
- Strict sanitization (rejection of control characters, oversized values, CRLF injection)
- Safe fallback UUID generation
- ContextVar propagation across async call stacks
- Structured lifecycle logging without credential leakage
"""
import logging
import re
from unittest.mock import patch
from fastapi.testclient import TestClient

from app.main import app
from app.middleware import get_request_id

client = TestClient(app)

UUID_HEX_PATTERN = re.compile(r"^[0-9a-f]{32}$")


def test_missing_request_id_generates_valid_hex_uuid():
    """Verify that a request without X-Request-ID receives a newly generated 32-char hex UUID."""
    res = client.get("/")
    assert res.status_code == 200
    req_id = res.headers.get("X-Request-ID")
    assert req_id is not None
    assert UUID_HEX_PATTERN.match(req_id)


def test_valid_custom_request_id_preserved():
    """Verify that a valid incoming X-Request-ID conforming to strict identifier rules is preserved."""
    custom_id = "trace-client-abc-123_456"
    res = client.get("/", headers={"X-Request-ID": custom_id})
    assert res.status_code == 200
    assert res.headers.get("X-Request-ID") == custom_id


def test_oversized_request_id_replaced_with_uuid():
    """Verify that an incoming X-Request-ID exceeding 64 characters is discarded and replaced."""
    oversized_id = "a" * 65
    res = client.get("/", headers={"X-Request-ID": oversized_id})
    assert res.status_code == 200
    req_id = res.headers.get("X-Request-ID")
    assert req_id != oversized_id
    assert UUID_HEX_PATTERN.match(req_id)


def test_invalid_characters_and_crlf_injection_rejected():
    """Verify that dangerous characters (CRLF, spaces, punctuation) are rejected and replaced."""
    malicious_inputs = [
        "id_with\r\nInjected-Header: evil",
        "id with spaces",
        "id<script>alert(1)</script>",
        "id;drop table users;",
        "id/slash",
    ]
    for bad_id in malicious_inputs:
        res = client.get("/", headers={"X-Request-ID": bad_id})
        assert res.status_code == 200
        req_id = res.headers.get("X-Request-ID")
        assert req_id != bad_id
        assert UUID_HEX_PATTERN.match(req_id)


def test_request_logging_lifecycle_records_duration_and_no_credentials(caplog):
    """Verify that request lifecycle is logged with duration and does not expose Authorization headers."""
    caplog.set_level(logging.INFO)

    secret_bearer = "Bearer sensitive-secret-jwt-token-12345"
    res = client.get(
        "/api/v1/health",
        headers={
            "Authorization": secret_bearer,
            "X-Request-ID": "test-safe-logging-id",
        },
    )
    assert res.status_code == 200

    # Inspect captured log messages
    combined_logs = " ".join(record.getMessage() for record in caplog.records)

    # 1. Must record lifecycle with method, path, and duration
    assert "HTTP GET /api/v1/health -> 200" in combined_logs
    assert "ms)" in combined_logs

    # 2. Must NEVER log raw Authorization credentials
    assert "sensitive-secret-jwt-token-12345" not in combined_logs
    assert "Authorization" not in combined_logs


def test_context_var_is_reset_after_request():
    """
    Verify ContextVar token is reset in finally block so request IDs cannot leak
    between requests or across asynchronous task boundaries.
    """
    from app.middleware import get_current_request_id, request_id_ctx

    # Before request, contextvar is empty
    assert get_current_request_id() == ""
    assert request_id_ctx.get() == ""

    # Execute request with custom ID
    custom_id = "test-leakage-check-123"
    res = client.get("/", headers={"X-Request-ID": custom_id})
    assert res.status_code == 200
    assert res.headers.get("X-Request-ID") == custom_id

    # After request completes, ContextVar must be cleanly reset to ""
    assert get_current_request_id() == ""
    assert request_id_ctx.get() == ""


def test_request_logging_does_not_log_query_parameters_or_secrets(caplog):
    """
    Verify request lifecycle logging logs only request.url.path,
    never query strings or URL query credentials (e.g. ?api_key=xyz&token=abc).
    """
    caplog.set_level(logging.INFO)

    secret_key = "super_secret_query_key_999"
    secret_token = "confidential_jwt_token_888"

    res = client.get(f"/api/v1/health?api_key={secret_key}&token={secret_token}")
    assert res.status_code == 200

    # Filter strictly for our application request logging middleware records
    varuna_logs = " ".join(record.getMessage() for record in caplog.records if record.name == "varuna")

    # Path is logged by our middleware
    assert "HTTP GET /api/v1/health -> 200" in varuna_logs
    # Query parameters and credentials MUST NOT appear in our application lifecycle logs
    assert secret_key not in varuna_logs
    assert secret_token not in varuna_logs
    assert "api_key=" not in varuna_logs
    assert "token=" not in varuna_logs

