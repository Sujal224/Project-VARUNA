"""
Data Provenance and Integrity Schemas.

Defines reusable metadata contracts tracking source attribution, validity,
and quality for marine/environmental intelligence data.

Conceptual future domain integration:
    EnvironmentalRecord
        ├── value (e.g. float, dict)
        ├── unit (e.g. "m/s", "celsius")
        └── provenance (ProvenanceMetadata)
             ├── source
             ├── observed_at
             ├── retrieved_at
             ├── valid_at
             ├── data_type
             └── confidence
"""
from datetime import datetime
from enum import Enum
from typing import Optional
from pydantic import BaseModel, Field


class DataType(str, Enum):
    """Classification of data origin and processing level."""
    OBSERVATION = "observation"
    FORECAST = "forecast"
    ADVISORY = "advisory"
    MODEL_PREDICTION = "model_prediction"
    DERIVED_INSIGHT = "derived_insight"
    STATIC_REFERENCE = "static_reference"
    # Aliases for backward compatibility
    MODEL = "model_prediction"
    STATIC = "static_reference"


class ProvenanceMetadata(BaseModel):
    """
    Standardized provenance metadata for data integrity and traceability.
    Tracks lineage, retrieval times, and reliability metrics.
    """
    source: str = Field(
        ...,
        description="Originating data provider or authority (e.g. 'incois', 'open_meteo', 'imd')",
    )
    retrieved_at: datetime = Field(
        ...,
        description="UTC timestamp when the record was retrieved by the system",
    )
    observed_at: Optional[datetime] = Field(
        None,
        description="UTC timestamp of the physical sensor or satellite measurement",
    )
    valid_at: Optional[datetime] = Field(
        None,
        description="UTC timestamp or window for which a forecast or advisory is applicable",
    )
    data_type: DataType = Field(
        default=DataType.OBSERVATION,
        description="Categorical type of the recorded data point",
    )
    confidence: Optional[float] = Field(
        None,
        ge=0.0,
        le=1.0,
        description="Optional normalized quality or confidence score (0.0 to 1.0)",
    )
