"""
Pytest configuration and test isolation fixtures for VARUNA backend.
Ensures in-memory TTL caches and passive provider health trackers are cleanly reset
between individual test cases.
"""
import pytest

from app.core.cache import marine_conditions_cache, marine_warnings_cache, pfz_advisories_cache
from app.main import app
from app.providers.marine import imd_health_tracker, open_meteo_health_tracker


@pytest.fixture(autouse=True)
def reset_test_caches_and_health():
    """
    Clears in-memory caches, dependency overrides, and resets passive health metrics
    before and after each test. Guarantees hermetic isolation across independent test runs.
    """
    # Clear FastAPI dependency overrides
    app.dependency_overrides.clear()

    # Reset trackers
    open_meteo_health_tracker.last_contact_at = None
    open_meteo_health_tracker.last_success_at = None
    open_meteo_health_tracker.last_failure_at = None
    open_meteo_health_tracker.last_error_message = None
    open_meteo_health_tracker.consecutive_failures = 0

    imd_health_tracker.last_contact_at = None
    imd_health_tracker.last_success_at = None
    imd_health_tracker.last_failure_at = None
    imd_health_tracker.last_error_message = None
    imd_health_tracker.consecutive_failures = 0

    # Synchronously clear underlying stores
    marine_conditions_cache._store.clear()
    marine_warnings_cache._store.clear()
    pfz_advisories_cache._store.clear()

    yield

    app.dependency_overrides.clear()
    marine_conditions_cache._store.clear()
    marine_warnings_cache._store.clear()
    pfz_advisories_cache._store.clear()
