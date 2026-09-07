"""
Unit tests for FirestoreBaseRepository.
Verifies asynchronous document persistence logic using AsyncMock (zero network calls).
"""
from typing import Optional
from unittest.mock import AsyncMock, MagicMock
import pytest
from pydantic import BaseModel

from app.repositories.firestore_base import FirestoreBaseRepository


class SampleModel(BaseModel):
    """Sample Pydantic model for testing repository contracts."""
    id: Optional[str] = None
    title: str
    status: str


@pytest.fixture
def mock_firestore_client():
    """Creates a mocked Firestore AsyncClient structure."""
    client = MagicMock()
    collection_ref = MagicMock()
    doc_ref = MagicMock()

    client.collection.return_value = collection_ref
    collection_ref.document.return_value = doc_ref

    # Async methods on doc_ref
    doc_ref.get = AsyncMock()
    doc_ref.set = AsyncMock()
    doc_ref.delete = AsyncMock()

    return client, collection_ref, doc_ref


@pytest.mark.anyio
async def test_repository_get_document_exists(mock_firestore_client):
    """Verify get() deserializes Firestore snapshot into Pydantic model."""
    client, collection_ref, doc_ref = mock_firestore_client

    mock_snapshot = MagicMock()
    mock_snapshot.exists = True
    mock_snapshot.id = "doc-123"
    mock_snapshot.to_dict.return_value = {"title": "Test Document", "status": "active"}

    doc_ref.get.return_value = mock_snapshot

    repo = FirestoreBaseRepository(client, "test_collection", SampleModel)
    result = await repo.get("doc-123")

    collection_ref.document.assert_called_once_with("doc-123")
    doc_ref.get.assert_awaited_once()

    assert result is not None
    assert isinstance(result, SampleModel)
    assert result.id == "doc-123"
    assert result.title == "Test Document"
    assert result.status == "active"


@pytest.mark.anyio
async def test_repository_get_document_not_found(mock_firestore_client):
    """Verify get() returns None when document does not exist."""
    client, collection_ref, doc_ref = mock_firestore_client

    mock_snapshot = MagicMock()
    mock_snapshot.exists = False
    doc_ref.get.return_value = mock_snapshot

    repo = FirestoreBaseRepository(client, "test_collection", SampleModel)
    result = await repo.get("doc-missing")

    assert result is None
    collection_ref.document.assert_called_once_with("doc-missing")


@pytest.mark.anyio
async def test_repository_set_document(mock_firestore_client):
    """Verify set() serializes Pydantic model and calls doc_ref.set()."""
    client, collection_ref, doc_ref = mock_firestore_client

    repo = FirestoreBaseRepository(client, "test_collection", SampleModel)
    data = SampleModel(id="doc-456", title="New Record", status="pending")

    await repo.set("doc-456", data)

    collection_ref.document.assert_called_once_with("doc-456")
    doc_ref.set.assert_awaited_once_with({"title": "New Record", "status": "pending"})


@pytest.mark.anyio
async def test_repository_delete_document_success(mock_firestore_client):
    """Verify delete() deletes existing document and returns True."""
    client, collection_ref, doc_ref = mock_firestore_client

    mock_snapshot = MagicMock()
    mock_snapshot.exists = True
    doc_ref.get.return_value = mock_snapshot

    repo = FirestoreBaseRepository(client, "test_collection", SampleModel)
    result = await repo.delete("doc-delete-me")

    assert result is True
    doc_ref.delete.assert_awaited_once()


@pytest.mark.anyio
async def test_repository_delete_document_nonexistent(mock_firestore_client):
    """Verify delete() returns False when document does not exist."""
    client, collection_ref, doc_ref = mock_firestore_client

    mock_snapshot = MagicMock()
    mock_snapshot.exists = False
    doc_ref.get.return_value = mock_snapshot

    repo = FirestoreBaseRepository(client, "test_collection", SampleModel)
    result = await repo.delete("doc-missing")

    assert result is False
    doc_ref.delete.assert_not_awaited()
