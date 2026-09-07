"""
Standard API response schemas.
"""
from typing import Generic, Optional, TypeVar
from pydantic import BaseModel

T = TypeVar("T")


class ApiResponse(BaseModel, Generic[T]):
    """Standardized top-level response envelope for VARUNA API endpoints."""
    success: bool = True
    data: Optional[T] = None
    message: Optional[str] = None
