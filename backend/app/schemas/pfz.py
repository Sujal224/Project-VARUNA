"""
Potential Fishing Zone (PFZ) Domain Schemas.

Defines strongly-typed, normalized models for official maritime fishing zone
advisories issued by the Indian National Centre for Ocean Information Services (INCOIS).

Adheres to strict data integrity:
- Preserves authoritative source attribution (source='incois', data_type=DataType.ADVISORY).
- Rejects fabricated confidence scores on official government advisories.
- Distinguishes official advisories from future model predictions.
"""
from datetime import datetime
from enum import Enum
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.provenance import DataType, ProvenanceMetadata


class AdvisoryStatus(str, Enum):
    """Lifecycle state of an official fishing advisory."""
    ACTIVE = "active"
    EXPIRED = "expired"
    SUSPENDED = "suspended"  # E.g., during monsoon trawl bans or cyclonic weather warnings


class Coordinates(BaseModel):
    """Geographic coordinate pair in decimal degrees."""
    model_config = ConfigDict(extra="forbid")

    latitude: float = Field(
        ...,
        ge=-90.0,
        le=90.0,
        description="Target latitude in decimal degrees (-90.0 to 90.0)",
    )
    longitude: float = Field(
        ...,
        ge=-180.0,
        le=180.0,
        description="Target longitude in decimal degrees (-180.0 to 180.0)",
    )


class PfzAdvisory(BaseModel):
    """
    Standardized Potential Fishing Zone advisory.

    Represents an official spatial fishing advisory issued for a coastal sector
    referenced against an identifiable fish landing centre.
    """
    model_config = ConfigDict(extra="forbid")

    advisory_id: str = Field(
        ...,
        min_length=1,
        description="Unique business identifier for the advisory record",
    )
    sector: str = Field(
        ...,
        min_length=1,
        description="Official coastal administrative sector (e.g., 'Andhra Pradesh', 'Kerala')",
    )
    landing_centre: str = Field(
        ...,
        min_length=1,
        description="Reference fish landing centre from which fishermen depart",
    )
    landing_centre_id: Optional[str] = Field(
        None,
        description="Standardized identifier or slug for the landing centre if indexed",
    )
    coordinates: Coordinates = Field(
        ...,
        description="Geographic centroid or reference point of the fishing zone",
    )
    boundary_polygon: Optional[List[Coordinates]] = Field(
        None,
        description="Closed boundary polygon if published by authority (real GPS coordinates only)",
    )
    distance_km: float = Field(
        ...,
        ge=0.0,
        description="Navigational distance from the landing centre in kilometers as reported by authority",
    )
    distance_nm: Optional[float] = Field(
        None,
        ge=0.0,
        description="Optional derived navigational distance in nautical miles (1 NM = 1.852 km)",
    )
    bearing_deg: Optional[float] = Field(
        None,
        ge=0.0,
        le=360.0,
        description="Compass bearing angle (0.0° to 360.0°) from landing centre to zone",
    )
    direction_text: Optional[str] = Field(
        None,
        description="Cardinal compass text direction (e.g., 'ESE', 'SSE') from official bulletin",
    )
    depth_meters: Optional[float] = Field(
        None,
        ge=0.0,
        description="Bathymetric sea floor depth at the zone in meters",
    )
    target_fishery: Optional[str] = Field(
        None,
        description="Specific fishery classification if designated (e.g., 'Oceanic Tuna', 'Pelagic')",
    )
    issued_at: datetime = Field(
        ...,
        description="UTC timestamp when the advisory was dated and published by the authority",
    )
    valid_from: Optional[datetime] = Field(
        None,
        description="UTC timestamp of the start of the operational validity window",
    )
    valid_until: Optional[datetime] = Field(
        None,
        description="UTC timestamp until which the advisory is officially valid",
    )
    status: AdvisoryStatus = Field(
        ...,
        description="Explicit operational validity status of the advisory ('active', 'expired', 'suspended')",
    )
    narrative: str = Field(
        ...,
        min_length=1,
        description="Verbatim narrative or operational advisory text from the authority",
    )
    provenance: ProvenanceMetadata = Field(
        ...,
        description="Standardized data provenance tracking lineage and authoritative origin",
    )

    @field_validator("provenance")
    @classmethod
    def validate_official_provenance(cls, v: ProvenanceMetadata) -> ProvenanceMetadata:
        """
        Enforces strict source separation and data integrity for official advisories.
        Rejects non-INCOIS sources, AI model prediction classifications, and fabricated confidence.
        """
        if v.source != "incois":
            raise ValueError(f"Official PFZ advisory must have canonical source='incois', got '{v.source}'")
        if v.data_type != DataType.ADVISORY:
            raise ValueError(
                f"Official PFZ advisory must have data_type=DataType.ADVISORY, got '{v.data_type}'"
            )
        if v.confidence is not None:
            raise ValueError(
                "Official INCOIS advisories do not provide numeric confidence scores; confidence must be null"
            )
        return v

    def model_post_init(self, __context) -> None:
        """
        Validates physical distance consistency between distance_km and distance_nm
        when both are supplied. Tolerates standard maritime nautical conversion rounding.
        """
        if self.distance_nm is not None and self.distance_km is not None:
            expected_km = self.distance_nm * 1.852
            # Allow tolerance for standard bulletin roundoff: maximum of 1.5 km or 10% discrepancy
            tolerance = max(1.5, self.distance_km * 0.10)
            if abs(self.distance_km - expected_km) > tolerance:
                raise ValueError(
                    f"Physical inconsistency: distance_km ({self.distance_km}) and distance_nm ({self.distance_nm}) "
                    f"diverge beyond acceptable conversion tolerance ({tolerance:.2f} km)"
                )


class PfzAdvisoriesResponse(BaseModel):
    """
    Top-level response payload for PFZ advisory queries.
    Contains list of normalized advisories alongside filtering and source metadata.
    """
    model_config = ConfigDict(extra="forbid")

    source: str = Field(
        default="incois",
        description="Authoritative source identifier",
    )
    retrieved_at: datetime = Field(
        ...,
        description="UTC timestamp when the advisories were retrieved",
    )
    total_count: int = Field(
        ...,
        ge=0,
        description="Total number of active advisories matching the query",
    )
    sector_filter: Optional[str] = Field(
        None,
        description="Applied coastal sector filter, or null if all sectors were requested",
    )
    landing_centre_filter: Optional[str] = Field(
        None,
        description="Applied landing centre filter, or null if unconstrained",
    )
    status_filter: Optional[str] = Field(
        None,
        description="Applied advisory status filter",
    )
    advisories: List[PfzAdvisory] = Field(
        default_factory=list,
        description="List of normalized PFZ advisories",
    )
