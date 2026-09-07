"""
PFZ Repository for Firestore Persistence.

Provides data access operations for official INCOIS Potential Fishing Zone
advisories stored in the 'pfz_advisories' Firestore collection.
"""
from typing import Any, List, Optional
from google.cloud.firestore import AsyncClient

from app.core.logging import logger
from app.repositories.firestore_base import FirestoreBaseRepository
from app.schemas.pfz import AdvisoryStatus, PfzAdvisory


class PfzRepository(FirestoreBaseRepository[PfzAdvisory]):
    """
    Manages persistence and retrieval of PfzAdvisory entities in the
    Firestore 'pfz_advisories' collection.
    """

    def __init__(self, client: AsyncClient) -> None:
        super().__init__(
            client=client,
            collection_name="pfz_advisories",
            model_class=PfzAdvisory,
        )

    def _parse_doc_snapshot(self, doc: Any) -> Optional[PfzAdvisory]:
        """
        Safely deserializes a Firestore document snapshot into a PfzAdvisory model.
        Returns None and logs a warning if document data is malformed.
        """
        try:
            data = doc.to_dict() or {}
            if "advisory_id" not in data:
                data["advisory_id"] = doc.id
            return self._model_class.model_validate(data)
        except Exception as exc:
            logger.warning(f"Skipping malformed PFZ advisory document '{getattr(doc, 'id', 'unknown')}': {exc}")
            return None

    async def get_by_id(self, advisory_id: str) -> Optional[PfzAdvisory]:
        """
        Fetches an advisory by its unique identifier.
        Returns None if document does not exist.
        """
        doc_ref = self.collection.document(advisory_id)
        snapshot = await doc_ref.get()
        if not snapshot.exists:
            return None
        return self._parse_doc_snapshot(snapshot)

    async def list_advisories(
        self,
        sector: Optional[str] = None,
        landing_centre_id: Optional[str] = None,
        status: Optional[AdvisoryStatus] = None,
        limit: int = 50,
    ) -> List[PfzAdvisory]:
        """
        Queries advisories with optional equality filters on sector, landing_centre_id, and status.
        Restricted to simple equality filters and limit to avoid complex composite index requirements.
        """
        query = self.collection

        if sector is not None:
            query = query.where("sector", "==", sector)
        if landing_centre_id is not None:
            query = query.where("landing_centre_id", "==", landing_centre_id)
        if status is not None:
            status_val = status.value if isinstance(status, AdvisoryStatus) else str(status)
            query = query.where("status", "==", status_val)

        query = query.limit(limit)

        results: List[PfzAdvisory] = []
        try:
            stream = query.stream()
            if hasattr(stream, "__aiter__"):
                async for doc in stream:
                    item = self._parse_doc_snapshot(doc)
                    if item is not None:
                        results.append(item)
            else:
                raw_docs = await stream if hasattr(stream, "__await__") else stream
                for doc in raw_docs:
                    item = self._parse_doc_snapshot(doc)
                    if item is not None:
                        results.append(item)
        except Exception as exc:
            logger.error(f"Error querying Firestore pfz_advisories: {exc}", exc_info=True)
            raise

        return results
