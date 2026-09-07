"""Data access repositories package."""
from app.repositories.base import BaseRepository
from app.repositories.firestore_base import FirestoreBaseRepository

__all__ = ["BaseRepository", "FirestoreBaseRepository"]
