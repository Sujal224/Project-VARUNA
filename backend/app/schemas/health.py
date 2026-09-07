"""
Health check schemas.
"""
from pydantic import BaseModel, Field


class HealthData(BaseModel):
    """Payload representing API process health status."""
    status: str = Field(default="healthy", description="Status of the API process")
