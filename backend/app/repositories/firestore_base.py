"""
Generic Firestore Base Repository.

Provides a minimal asynchronous implementation of BaseRepository
backed by Google Cloud Firestore AsyncClient.
"""
from typing import Generic, Optional, Type, TypeVar
from google.cloud.firestore import AsyncClient
from pydantic import BaseModel

from app.repositories.base import BaseRepository

T = TypeVar("T", bound=BaseModel)


class FirestoreBaseRepository(BaseRepository[T], Generic[T]):
    """
    Minimal asynchronous repository for document persistence in Firestore.
    Encapsulates collection referencing, serialization, and deserialization.
    """

    def __init__(self, client: AsyncClient, collection_name: str, model_class: Type[T]) -> None:
        self._client = client
        self._collection_name = collection_name
        self._model_class = model_class

    @property
    def collection(self):
        """Returns the Firestore AsyncCollectionReference for this repository."""
        return self._client.collection(self._collection_name)

    async def get(self, document_id: str) -> Optional[T]:
        """
        Retrieves a document by its ID and returns a validated Pydantic model instance.
        Returns None if document does not exist.
        """
        doc_ref = self.collection.document(document_id)
        snapshot = await doc_ref.get()
        if not snapshot.exists:
            return None
        data = snapshot.to_dict() or {}
        if "id" not in data:
            data["id"] = snapshot.id
        return self._model_class.model_validate(data)

    async def set(self, document_id: str, data: T) -> None:
        """
        Persists a Pydantic model instance to Firestore at document_id.
        Excludes the document ID from the payload body if present.
        """
        doc_ref = self.collection.document(document_id)
        payload = data.model_dump(exclude={"id"}, mode="json")
        await doc_ref.set(payload)

    async def delete(self, document_id: str) -> bool:
        """
        Deletes a document by ID. Returns True if the document existed, False otherwise.
        """
        doc_ref = self.collection.document(document_id)
        snapshot = await doc_ref.get()
        if not snapshot.exists:
            return False
        await doc_ref.delete()
        return True
