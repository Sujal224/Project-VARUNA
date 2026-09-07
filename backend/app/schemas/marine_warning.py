"""
Marine Warning Domain Schemas.

Defines normalized models for official maritime warnings, sea area bulletins,
coastal weather bulletins, and port cautionary advisories issued by
authoritative meteorological services (IMD).
"""
from datetime import datetime
from enum import Enum
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field


class MarineWarningType(str, Enum):
    """Classification of official marine warning types."""
    SEA_BULLETIN = "sea_bulletin"
    COASTAL_BULLETIN = "coastal_bulletin"
    PORT_WARNING = "port_warning"
    FISHERMEN_WARNING = "fishermen_warning"


class MarineWarningDetails(BaseModel):
    """
    Intentionally normalized meteorological and cautionary parameters.
    Preserves only parameters directly reported by official IMD bulletins;
    never mirrors arbitrary unstructured fields.
    """
    model_config = ConfigDict(extra="forbid")

    wind: Optional[str] = Field(
        None,
        description="Wind speed, direction, and gustiness forecast directly from IMD",
    )
    weather: Optional[str] = Field(
        None,
        description="Weather conditions forecast directly from IMD (e.g., widespread rain)",
    )
    visibility: Optional[str] = Field(
        None,
        description="Visibility forecast directly from IMD (e.g., moderate becoming poor)",
    )
    sea_condition: Optional[str] = Field(
        None,
        description="State of sea description directly from IMD (e.g., moderate to rough)",
    )
    synoptic_situation: Optional[str] = Field(
        None,
        description="Synoptic weather system or cyclonic disturbance description",
    )
    port_signal: Optional[str] = Field(
        None,
        description="Cautionary or warning signal hoisted at port (e.g. 'Local Cautionary Signal No. III')",
    )
    port_warning: Optional[str] = Field(
        None,
        description="Associated port warning advisory text included within bulletin",
    )
    fishermen_advisory: Optional[str] = Field(
        None,
        description="Specific operational advisory for fishermen (e.g., advised not to venture into sea)",
    )


class MarineWarning(BaseModel):
    """
    Standardized marine warning representation.
    Preserves original official narrative text and upstream attributes
    without manufacturing artificial spatial coordinates, synthetic severity levels, or mock values.
    """
    warning_id: Optional[str] = Field(
        None,
        description="Upstream warning or bulletin identifier when supplied by IMD",
    )
    warning_type: MarineWarningType = Field(
        ...,
        description="Type of marine warning ('sea_bulletin', 'coastal_bulletin', 'port_warning', 'fishermen_warning')",
    )
    region: Optional[str] = Field(
        None,
        description="Sea Area region / Layer name if supplied (e.g., 'North Bay', 'West Central Bay')",
    )
    coastal_area: Optional[str] = Field(
        None,
        description="Coastal sector name if supplied (e.g., 'South Tamilnadu coast', 'North Odisha coast')",
    )
    port_name: Optional[str] = Field(
        None,
        description="Port name if applicable to a port warning advisory",
    )
    port_id: Optional[str] = Field(
        None,
        description="Port identifier code if supplied by IMD",
    )
    port_signal: Optional[str] = Field(
        None,
        description="Port cautionary or warning signal hoisted if provided by IMD",
    )
    issued_at: Optional[datetime] = Field(
        None,
        description="UTC timestamp when the advisory was dated/issued by the authority",
    )
    valid_until: Optional[datetime] = Field(
        None,
        description="UTC timestamp until which the advisory is officially valid",
    )
    narrative: str = Field(
        ...,
        description="Original unedited narrative warning or bulletin advisory text from IMD",
    )
    details: MarineWarningDetails = Field(
        default_factory=MarineWarningDetails,
        description="Intentionally normalized bulletin parameters directly from IMD",
    )
    source: str = Field(
        default="imd",
        description="Authoritative source identifier ('imd' = India Meteorological Department)",
    )
    data_type: str = Field(
        default="official_advisory",
        description="Provenance classification for regulatory and safety advisories",
    )
    retrieved_at: datetime = Field(
        ...,
        description="UTC timestamp when the advisory was retrieved from the upstream service",
    )


class MarineWarningsResponse(BaseModel):
    """
    Top-level response payload for official marine warnings.
    Contains list of normalized advisories with overarching metadata.
    """
    source: str = Field(
        default="imd",
        description="Authoritative source provider ('imd')",
    )
    retrieved_at: datetime = Field(
        ...,
        description="UTC timestamp when upstream data was polled",
    )
    total_count: int = Field(
        ...,
        description="Total number of active warnings returned",
    )
    warning_type_filter: Optional[str] = Field(
        None,
        description="Applied warning type filter, or null if all available types were fetched",
    )
    failed_categories: List[str] = Field(
        default_factory=list,
        description="Categories that failed to retrieve during aggregation if any",
    )
    warnings: List[MarineWarning] = Field(
        default_factory=list,
        description="Normalized marine warnings and bulletins",
    )
