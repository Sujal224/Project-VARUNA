"""
Marine Intelligence Domain Schemas.

Defines normalized models for marine environmental parameters, forecasts,
and provider-agnostic data contracts.
"""
from datetime import datetime
from typing import Dict, List, Optional
from pydantic import BaseModel, Field


class MarineMeasurement(BaseModel):
    """
    Standardized atomic marine measurement with strict provenance metadata.
    Never manufactures values if upstream is null.
    """
    value: Optional[float] = Field(None, description="Physical scalar measurement value or null if unavailable")
    unit: str = Field(..., description="Measurement unit (e.g., 'm', 's', '°', '°C', 'm/s')")
    valid_at: datetime = Field(..., description="UTC timestamp for which this measurement is valid")
    source: str = Field(default="open-meteo", description="Originating data source identifier")
    data_type: str = Field(default="forecast", description="Semantic data type classification ('forecast', 'forecast_current')")


class CurrentMarineConditions(BaseModel):
    """
    Current instantaneous or nearest-hour marine environmental conditions.
    """
    time: datetime = Field(..., description="UTC timestamp of the current observation/forecast point")
    wave_height: Optional[MarineMeasurement] = Field(None, description="Significant wave height")
    wave_direction: Optional[MarineMeasurement] = Field(None, description="Dominant wave direction")
    wave_period: Optional[MarineMeasurement] = Field(None, description="Dominant wave period")
    swell_wave_height: Optional[MarineMeasurement] = Field(None, description="Swell wave height")
    swell_wave_direction: Optional[MarineMeasurement] = Field(None, description="Swell wave direction")
    swell_wave_period: Optional[MarineMeasurement] = Field(None, description="Swell wave period")
    sea_surface_temperature: Optional[MarineMeasurement] = Field(None, description="Sea surface temperature")
    ocean_current_velocity: Optional[MarineMeasurement] = Field(None, description="Ocean current speed/velocity")
    ocean_current_direction: Optional[MarineMeasurement] = Field(None, description="Ocean current direction")


class HourlyMarineForecastPoint(BaseModel):
    """
    Hourly forecast step containing marine environmental parameters.
    """
    time: datetime = Field(..., description="UTC timestamp for this forecast point")
    wave_height: Optional[MarineMeasurement] = Field(None, description="Significant wave height")
    wave_direction: Optional[MarineMeasurement] = Field(None, description="Dominant wave direction")
    wave_period: Optional[MarineMeasurement] = Field(None, description="Dominant wave period")
    swell_wave_height: Optional[MarineMeasurement] = Field(None, description="Swell wave height")
    swell_wave_direction: Optional[MarineMeasurement] = Field(None, description="Swell wave direction")
    swell_wave_period: Optional[MarineMeasurement] = Field(None, description="Swell wave period")
    sea_surface_temperature: Optional[MarineMeasurement] = Field(None, description="Sea surface temperature")
    ocean_current_velocity: Optional[MarineMeasurement] = Field(None, description="Ocean current speed/velocity")
    ocean_current_direction: Optional[MarineMeasurement] = Field(None, description="Ocean current direction")


class MarineConditionsResponse(BaseModel):
    """
    Normalized response structure for marine conditions and forecasts.
    Preserves requested coordinates alongside matched provider grid coordinates.
    """
    requested_latitude: float = Field(..., description="Client requested latitude (-90 to 90)")
    requested_longitude: float = Field(..., description="Client requested longitude (-180 to 180)")
    grid_latitude: Optional[float] = Field(None, description="Provider model grid cell latitude")
    grid_longitude: Optional[float] = Field(None, description="Provider model grid cell longitude")
    source: str = Field(default="open-meteo", description="Data source provider identifier")
    retrieved_at: datetime = Field(..., description="UTC timestamp when data was fetched from upstream")
    data_type: str = Field(default="forecast", description="Classification of primary payload")
    units: Dict[str, str] = Field(default_factory=dict, description="Mapping of parameter names to physical units")
    current: Optional[CurrentMarineConditions] = Field(None, description="Current conditions if available")
    hourly: List[HourlyMarineForecastPoint] = Field(default_factory=list, description="Hourly forecast timeseries")
