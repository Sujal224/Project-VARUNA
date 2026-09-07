from datetime import datetime
from enum import Enum
from typing import Dict, Optional
from pydantic import BaseModel, Field


class ProviderHealthStatus(str, Enum):
    """
    Standard health states for external providers and internal components.
    Distinguishes operational readiness, degraded capability, and unconfigured state.
    """
    HEALTHY = "healthy"
    DEGRADED = "degraded"
    UNKNOWN = "unknown"
    UNAVAILABLE = "unavailable"
    NOT_CONFIGURED = "not_configured"


class ComponentHealth(BaseModel):
    """Health metrics and operational status for an individual subsystem or external provider."""
    status: ProviderHealthStatus = Field(
        ...,
        description="Current health classification ('healthy', 'degraded', 'unknown', 'unavailable', 'not_configured')",
    )
    last_contact_at: Optional[datetime] = Field(
        None,
        description="UTC timestamp when provider or component was last contacted",
    )
    consecutive_failures: int = Field(
        default=0,
        description="Count of consecutive request failures since last success",
    )
    details: Optional[str] = Field(
        None,
        description="Human-readable status summary or operational note without leaking credentials",
    )


class HealthData(BaseModel):
    """Payload representing API process and subsystem health status."""
    status: str = Field(
        default="healthy",
        description="Top-level status of the API process ('healthy', 'degraded', 'unhealthy')",
    )
    version: Optional[str] = Field(
        None,
        description="API version tag",
    )
    timestamp: Optional[datetime] = Field(
        None,
        description="UTC evaluation timestamp",
    )
    components: Dict[str, ComponentHealth] = Field(
        default_factory=dict,
        description="Passive health status breakdown by subsystem or data provider",
    )
