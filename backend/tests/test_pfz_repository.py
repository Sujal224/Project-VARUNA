"""
Unit tests for PfzRepository.
Verifies asynchronous Firestore collection querying and error handling using AsyncMock.
"""
from datetime import datetime, timezone
from unittest.mock import AsyncMock, MagicMock
import pytest

from app.repositories.pfz_repository import PfzRepository
from app.schemas.pfz import AdvisoryStatus, PfzAdvisory
from app.schemas.provenance import DataType


def create_sample_advisory_dict(advisory_id: str = "incois-ap-vizag-01") -> dict:
    """Creates a raw dictionary representing an advisory document in Firestore."""
    return {
        "advisory_id": advisory_id,
        "sector": "Andhra Pradesh",
        "landing_centre": "Visakhapatnam Fishing Harbour",
        "landing_centre_id": "flc-in-ap-01",
        "coordinates": {"latitude": 17.6868, "longitude": 83.2185},
        "boundary_polygon": None,
        "distance_km": 26.3,
        "distance_nm": 14.2,
        "bearing_deg": 124.0,
        "direction_text": "ESE",
        "depth_meters": 64.0,
        "target_fishery": "Pelagic",
        "issued_at": datetime(2026, 9, 8, 6, 0, tzinfo=timezone.utc),
        "valid_from": datetime(2026, 9, 8, 6, 0, tzinfo=timezone.utc),
        "valid_until": datetime(2026, 9, 10, 18, 0, tzinfo=timezone.utc),
        "status": "active",
        "narrative": "Favourable pelagic aggregation zone.",
        "provenance": {
            "source": "incois",
            "retrieved_at": datetime(2026, 9, 8, 8, 0, tzinfo=timezone.utc),
            "observed_at": None,
            "valid_at": datetime(2026, 9, 8, 6, 0, tzinfo=timezone.utc),
            "data_type": DataType.ADVISORY,
            "confidence": None,
        },
    }


@pytest.fixture
def mock_firestore():
    """Creates a mock Firestore client structure."""
    client = MagicMock()
    collection_ref = MagicMock()
    client.collection.return_value = collection_ref
    return client, collection_ref


@pytest.mark.anyio
async def test_pfz_repo_get_by_id_exists(mock_firestore):
    """Verifies get_by_id returns PfzAdvisory when document exists."""
    client, collection_ref = mock_firestore
    doc_ref = MagicMock()
    collection_ref.document.return_value = doc_ref

    mock_snapshot = MagicMock()
    mock_snapshot.exists = True
    mock_snapshot.id = "incois-ap-vizag-01"
    mock_snapshot.to_dict.return_value = create_sample_advisory_dict("incois-ap-vizag-01")
    doc_ref.get = AsyncMock(return_value=mock_snapshot)

    repo = PfzRepository(client)
    result = await repo.get_by_id("incois-ap-vizag-01")

    collection_ref.document.assert_called_once_with("incois-ap-vizag-01")
    assert result is not None
    assert isinstance(result, PfzAdvisory)
    assert result.advisory_id == "incois-ap-vizag-01"
    assert result.sector == "Andhra Pradesh"


@pytest.mark.anyio
async def test_pfz_repo_get_by_id_not_found(mock_firestore):
    """Verifies get_by_id returns None when document does not exist."""
    client, collection_ref = mock_firestore
    doc_ref = MagicMock()
    collection_ref.document.return_value = doc_ref

    mock_snapshot = MagicMock()
    mock_snapshot.exists = False
    doc_ref.get = AsyncMock(return_value=mock_snapshot)

    repo = PfzRepository(client)
    result = await repo.get_by_id("nonexistent-id")

    assert result is None


@pytest.mark.anyio
async def test_pfz_repo_list_advisories_with_filters(mock_firestore):
    """Verifies list_advisories applies equality filters and limits."""
    client, collection_ref = mock_firestore

    query_1 = MagicMock()
    query_2 = MagicMock()
    query_3 = MagicMock()
    query_final = MagicMock()

    collection_ref.where.return_value = query_1
    query_1.where.return_value = query_2
    query_2.where.return_value = query_3
    query_3.limit.return_value = query_final

    doc_snap_1 = MagicMock()
    doc_snap_1.id = "adv-01"
    doc_snap_1.to_dict.return_value = create_sample_advisory_dict("adv-01")

    doc_snap_2 = MagicMock()
    doc_snap_2.id = "adv-02"
    doc_snap_2.to_dict.return_value = create_sample_advisory_dict("adv-02")

    query_final.stream.return_value = [doc_snap_1, doc_snap_2]

    repo = PfzRepository(client)
    results = await repo.list_advisories(
        sector="Andhra Pradesh",
        landing_centre_id="flc-in-ap-01",
        status=AdvisoryStatus.ACTIVE,
        limit=10,
    )

    collection_ref.where.assert_called_once_with("sector", "==", "Andhra Pradesh")
    query_1.where.assert_called_once_with("landing_centre_id", "==", "flc-in-ap-01")
    query_2.where.assert_called_once_with("status", "==", "active")
    query_3.limit.assert_called_once_with(10)

    assert len(results) == 2
    assert results[0].advisory_id == "adv-01"
    assert results[1].advisory_id == "adv-02"


@pytest.mark.anyio
async def test_pfz_repo_list_advisories_skips_malformed_documents(mock_firestore):
    """Verifies that an unparseable document is logged and skipped without failing the query."""
    client, collection_ref = mock_firestore

    query_limited = MagicMock()
    collection_ref.limit.return_value = query_limited

    valid_snap = MagicMock()
    valid_snap.id = "adv-valid"
    valid_snap.to_dict.return_value = create_sample_advisory_dict("adv-valid")

    malformed_snap = MagicMock()
    malformed_snap.id = "adv-corrupt"
    malformed_snap.to_dict.return_value = {"unrelated_key": 123}  # Missing required fields

    query_limited.stream.return_value = [valid_snap, malformed_snap]

    repo = PfzRepository(client)
    results = await repo.list_advisories(limit=50)

    assert len(results) == 1
    assert results[0].advisory_id == "adv-valid"


@pytest.mark.anyio
async def test_pfz_repo_get_by_id_propagates_firestore_exception(mock_firestore):
    """Verifies that Firestore exceptions in get_by_id are propagated."""
    client, collection_ref = mock_firestore
    doc_ref = MagicMock()
    collection_ref.document.return_value = doc_ref
    doc_ref.get = AsyncMock(side_effect=RuntimeError("Firestore connection error"))

    repo = PfzRepository(client)
    with pytest.raises(RuntimeError, match="Firestore connection error"):
        await repo.get_by_id("any-id")


@pytest.mark.anyio
async def test_pfz_repo_list_advisories_propagates_firestore_exception(mock_firestore):
    """Verifies that Firestore exceptions in list_advisories are logged and re-raised."""
    client, collection_ref = mock_firestore
    collection_ref.limit.side_effect = RuntimeError("Firestore query stream error")

    repo = PfzRepository(client)
    with pytest.raises(RuntimeError, match="Firestore query stream error"):
        await repo.list_advisories(limit=10)
