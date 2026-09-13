"""
Map Compatibility Response Schema.

Defines the frontend-facing data contract for the /api/v1/map/conditions
compatibility endpoint. This schema is a purposefully narrow projection of the
canonical MarineConditionsResponse, shaped to match the existing genuine frontend
field names and units.

Availability summary (Open-Meteo Marine API with the 9 configured variables):
    AVAILABLE
        sea_temperature         <- sea_surface_temperature  (°C)
        wave_height             <- wave_height              (m)
        swell_direction_deg     <- swell_wave_direction     (°)
        swell_period_sec        <- swell_wave_period        (s)
        current_speed_knots     <- ocean_current_velocity   (m/s → knot conversion)
        current_direction_deg   <- ocean_current_direction  (°)

    UNAVAILABLE — must remain null; fabrication is prohibited
        wave_speed              Not produced by the Open-Meteo Marine API.
        chlorophyll             Biogeochemical ocean color; not a wave/current model output.
        wind_direction_deg      Atmospheric wind vector is not included in the 9 configured
                                marine variables. This field MUST NOT be populated from
                                wave_direction (wave propagation ≠ wind direction).
        salinity_psu            Not produced by the Open-Meteo Marine API.
        surface_visibility_km   Atmospheric visibility; not a marine oceanographic variable.
"""
from typing import Optional
from pydantic import BaseModel, Field


class MapConditionsResponse(BaseModel):
    """
    Frontend-facing compatibility projection of marine conditions.

    Each genuinely available field is sourced from the canonical
    MarineConditionsResponse.current object. All genuinely unavailable fields
    are explicitly typed Optional[float] and must remain None; values must
    never be manufactured or inferred.

    Units:
        sea_temperature       °C
        wave_height           m
        wave_speed            m/s    (unavailable — always null)
        chlorophyll           mg/m³  (unavailable — always null)
        swell_direction_deg   °
        swell_period_sec      s
        wind_direction_deg    °      (unavailable — always null; MUST NOT be derived
                                     from wave_direction, which is wave propagation
                                     direction, not atmospheric wind direction)
        salinity_psu          PSU    (unavailable — always null)
        current_speed_knots   knot   (converted from ocean_current_velocity in m/s
                                     using factor 1.94384, rounded to 2 dp)
        current_direction_deg °
        surface_visibility_km km     (unavailable — always null)
    """

    sea_temperature: Optional[float] = Field(
        None,
        description="Sea surface temperature in degrees Celsius (°C). "
                    "Sourced from Open-Meteo sea_surface_temperature. Null when upstream is null.",
    )
    wave_height: Optional[float] = Field(
        None,
        description="Significant wave height in metres (m). "
                    "Sourced from Open-Meteo wave_height. Null when upstream is null.",
    )
    wave_speed: Optional[float] = Field(
        None,
        description="Wave propagation speed in m/s. "
                    "Currently unavailable: Open-Meteo Marine API does not supply this variable. "
                    "Always null.",
    )
    chlorophyll: Optional[float] = Field(
        None,
        description="Chlorophyll-a concentration in mg/m³. "
                    "Currently unavailable: not a wave/current model output. "
                    "Always null.",
    )
    swell_direction_deg: Optional[float] = Field(
        None,
        description="Dominant swell propagation direction in degrees from North (°). "
                    "Sourced from Open-Meteo swell_wave_direction. Null when upstream is null.",
    )
    swell_period_sec: Optional[float] = Field(
        None,
        description="Dominant swell period in seconds (s). "
                    "Sourced from Open-Meteo swell_wave_period. Null when upstream is null.",
    )
    wind_direction_deg: Optional[float] = Field(
        None,
        description="Atmospheric wind direction in degrees from North (°). "
                    "Currently unavailable: the 9 configured Open-Meteo Marine variables do not "
                    "include an atmospheric wind vector. "
                    "IMPORTANT: this field MUST NOT be populated from Open-Meteo wave_direction, "
                    "because wave propagation direction is physically distinct from wind direction. "
                    "Always null until an atmospheric wind source is integrated.",
    )
    salinity_psu: Optional[float] = Field(
        None,
        description="Sea water salinity in Practical Salinity Units (PSU). "
                    "Currently unavailable: not produced by the Open-Meteo Marine API. "
                    "Always null.",
    )
    current_speed_knots: Optional[float] = Field(
        None,
        description="Ocean current speed in knots (kn). "
                    "Derived from Open-Meteo ocean_current_velocity (m/s) × 1.94384, "
                    "rounded to 2 decimal places. Null when upstream velocity is null.",
    )
    current_direction_deg: Optional[float] = Field(
        None,
        description="Ocean current direction in degrees from North (°). "
                    "Sourced from Open-Meteo ocean_current_direction. Null when upstream is null.",
    )
    surface_visibility_km: Optional[float] = Field(
        None,
        description="Horizontal surface visibility in kilometres (km). "
                    "Currently unavailable: atmospheric visibility is not a marine "
                    "oceanographic variable supplied by Open-Meteo Marine API. "
                    "Always null.",
    )
