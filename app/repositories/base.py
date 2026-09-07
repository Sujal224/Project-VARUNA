"""
Abstract Base Repository Contract.

Defines the minimal generic persistence contract for asynchronous data access.
"""
from abc import ABC, abstractmethod
from typing import Generic, Optional, TypeVar
from pydantic import BaseModel

T = TypeVar("T", bound=BaseModel)


class BaseRepository(ABC, Generic[T]):
    """Minimal contract for asynchronous persistence operations."""

    @abstractmethod
    async def get(self, document_id: str) -> Optional[T]:
        """Fetches a document by its unique identifier and parses it into model T."""
        pass

    @abstractmethod
    async def set(self, document_id: str, data: T) -> None:
        """Persists or completely overwrites a document."""
        pass

    @abstractmethod
    async def delete(self, document_id: str) -> bool:
        """Deletes a document by its identifier. Returns True if deleted, False if not found."""
        pass
