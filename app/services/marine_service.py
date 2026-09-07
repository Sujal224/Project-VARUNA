"""
Marine Intelligence Business Logic Service.

Orchestrates marine data retrieval through external providers and normalizes
the payload into VARUNA standardized domain schemas.
"""
from datetime import datetime, timezone
from typing import Dict, List, Optional

from app.core.logging import logger
from app.providers.marine.base import BaseMarineProvider
from app.providers.marine.open_meteo import OPEN_METEO_MARINE_VARIABLES, OpenMeteoMarineProvider
from app.schemas.marine import (
    CurrentMarineConditions,
    HourlyMarineForecastPoint,
    MarineConditionsResponse,
    MarineMeasurement,
)


def _parse_utc_datetime(dt_str: str) -> datetime:
    """Parses an ISO format datetime string and ensures UTC timezone."""
    dt = datetime.fromisoformat(dt_str)
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


class MarineService:
    """
    Service layer for marine conditions and forecasts.
    Decoupled from persistence and transport.
    """

    def __init__(self, provider: Optional[BaseMarineProvider] = None) -> None:
        self.provider: BaseMarineProvider = provider or OpenMeteoMarineProvider()

    async def get_marine_conditions(
        self,
        latitude: float,
        longitude: float,
        forecast_hours: int = 24,
    ) -> MarineConditionsResponse:
        """
        Retrieves marine conditions from the configured provider and normalizes the response.

        :param latitude: Validated latitude (-90 to 90)
        :param longitude: Validated longitude (-180 to 180)
        :param forecast_hours: Requested forecast window (1 to 168 hours)
        :return: Normalized MarineConditionsResponse
        """
        raw_data = await self.provider.fetch_marine_data(latitude, longitude)
        retrieved_at = datetime.now(timezone.utc)

        # Merge physical units
        units: Dict[str, str] = {}
        units.update(raw_data.current_units)
        units.update(raw_data.hourly_units)
        # Remove metadata keys if present in units
        units.pop("time", None)
        units.pop("interval", None)

        # Normalize current conditions
        current_conditions = self._normalize_current(raw_data.current, raw_data.current_units)

        # Normalize hourly forecast points
        current_time = current_conditions.time if current_conditions else None
        hourly_points = self._normalize_hourly(
            raw_data.hourly,
            raw_data.hourly_units,
            current_time=current_time,
            forecast_hours=forecast_hours,
        )

        return MarineConditionsResponse(
            requested_latitude=latitude,
            requested_longitude=longitude,
            grid_latitude=raw_data.latitude,
            grid_longitude=raw_data.longitude,
            source=self.provider.provider_name,
            retrieved_at=retrieved_at,
            data_type="forecast",
            units=units,
            current=current_conditions,
            hourly=hourly_points,
        )

    def _normalize_current(
        self,
        current_dict: Optional[Dict[str, any]],
        units_dict: Dict[str, str],
    ) -> Optional[CurrentMarineConditions]:
        """Converts raw current observation/forecast dict into CurrentMarineConditions."""
        if not current_dict or "time" not in current_dict:
            return None

        current_time = _parse_utc_datetime(str(current_dict["time"]))
        measurements: Dict[str, Optional[MarineMeasurement]] = {}

        for var_name in OPEN_METEO_MARINE_VARIABLES:
            val = current_dict.get(var_name)
            # Strict data integrity: never substitute 0 for missing/null values
            float_val = float(val) if val is not None else None
            unit = units_dict.get(var_name, "")
            measurements[var_name] = MarineMeasurement(
                value=float_val,
                unit=unit,
                valid_at=current_time,
                source=self.provider.provider_name,
                data_type="forecast_current",
            )

        return CurrentMarineConditions(time=current_time, **measurements)

    def _normalize_hourly(
        self,
        hourly_dict: Optional[Dict[str, any]],
        units_dict: Dict[str, str],
        current_time: Optional[datetime],
        forecast_hours: int,
    ) -> List[HourlyMarineForecastPoint]:
        """Converts raw hourly series dict into a sliced list of HourlyMarineForecastPoint."""
        if not hourly_dict or "time" not in hourly_dict:
            return []

        time_series: List[str] = hourly_dict.get("time", [])
        if not time_series:
            return []

        # Find starting index: prefer current time forward
        start_idx = 0
        if current_time:
            for idx, t_str in enumerate(time_series):
                try:
                    dt = _parse_utc_datetime(t_str)
                    if dt >= current_time:
                        start_idx = idx
                        break
                except Exception:
                    continue

        end_idx = min(start_idx + forecast_hours, len(time_series))
        points: List[HourlyMarineForecastPoint] = []

        for i in range(start_idx, end_idx):
            t_str = time_series[i]
            point_time = _parse_utc_datetime(t_str)
            measurements: Dict[str, Optional[MarineMeasurement]] = {}

            for var_name in OPEN_METEO_MARINE_VARIABLES:
                series = hourly_dict.get(var_name, [])
                val = series[i] if i < len(series) else None
                # Strict data integrity: preserve null, do not manufacture mock values
                float_val = float(val) if val is not None else None
                unit = units_dict.get(var_name, "")
                measurements[var_name] = MarineMeasurement(
                    value=float_val,
                    unit=unit,
                    valid_at=point_time,
                    source=self.provider.provider_name,
                    data_type="forecast",
                )

            points.append(HourlyMarineForecastPoint(time=point_time, **measurements))

        return points
