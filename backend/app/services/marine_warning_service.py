"""
Marine Warning Service Layer.

Orchestrates retrieval of official maritime warnings from the IMD provider and
normalizes them into VARUNA's standardized domain schemas while preserving
raw narrative text, provenance metadata, and data integrity.
"""
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Union

from app.core.cache import InMemoryTTLCache, marine_warnings_cache
from app.core.logging import logger
from app.providers.marine.imd import (
    IMDCoastalBulletinRaw,
    IMDFishermenWarningRaw,
    IMDMarineWarningProvider,
    IMDPortWarningRaw,
    IMDSeaBulletinRaw,
)
from app.schemas.marine_warning import (
    MarineWarning,
    MarineWarningDetails,
    MarineWarningsResponse,
    MarineWarningType,
)
from app.services.base import ServiceResult

# Official Indian Standard Time (IST) offset: UTC+05:30
IST = timezone(timedelta(hours=5, minutes=30), name="IST")


def _clean_str(val: Any) -> Optional[str]:
    """Helper to strip and clean string attributes, returning None for empty strings."""
    if val is None:
        return None
    cleaned = str(val).strip()
    return cleaned if cleaned else None


def _try_parse_datetime(dt_str: Optional[str]) -> Optional[datetime]:
    """
    Attempts to parse heterogeneous date strings returned by IMD endpoints.
    - Preserves and normalizes timezone-aware timestamps to UTC.
    - Explicit timezone abbreviations ('IST', 'UTC', 'GMT') are recognized and handled.
    - Naive timestamps are interpreted deliberately as Indian Standard Time (IST, UTC+05:30)
      in accordance with IMD national operational issuance convention, and normalized to UTC.
    - Invalid timestamps return None without crashing the response.
    - Never fabricates a missing or default timestamp.
    """
    if not dt_str or not str(dt_str).strip():
        return None

    cleaned = str(dt_str).strip()

    # Handle explicit timezone suffixes in text
    upper = cleaned.upper()
    if upper.endswith(" IST") or (upper.endswith("IST") and len(cleaned) > 3 and cleaned[-4].isdigit()):
        cleaned = cleaned[:-3].strip() + "+05:30"
    elif upper.endswith(" UTC") or (upper.endswith("UTC") and len(cleaned) > 3 and cleaned[-4].isdigit()):
        cleaned = cleaned[:-3].strip() + "+00:00"
    elif upper.endswith(" GMT") or (upper.endswith("GMT") and len(cleaned) > 3 and cleaned[-4].isdigit()):
        cleaned = cleaned[:-3].strip() + "+00:00"

    # Try ISO format
    try:
        dt = datetime.fromisoformat(cleaned)
        if dt.tzinfo is None:
            # Naive ISO format: assign IST and convert to UTC
            return dt.replace(tzinfo=IST).astimezone(timezone.utc)
        return dt.astimezone(timezone.utc)
    except (ValueError, TypeError):
        pass

    # Common IMD date/time formats
    candidate_formats = [
        "%Y-%m-%d %H:%M:%S",
        "%d-%m-%Y %H:%M:%S",
        "%d/%m/%Y %H:%M:%S",
        "%Y-%m-%d %H:%M",
        "%d-%m-%Y %H:%M",
        "%d/%m/%Y %H:%M",
        "%Y-%m-%d",
        "%d-%m-%Y",
        "%d/%m/%Y",
    ]

    for fmt in candidate_formats:
        try:
            dt = datetime.strptime(cleaned, fmt)
            # Deliberately assign IST to naive IMD date, then convert to UTC
            return dt.replace(tzinfo=IST).astimezone(timezone.utc)
        except (ValueError, TypeError):
            continue

    return None


class MarineWarningService:
    """
    Service layer for IMD Marine Warnings.
    Transforms raw IMD payloads into strict VARUNA domain contracts.
    Returns request-local ServiceResult to eliminate concurrency risks on transport cache state.
    """

    def __init__(
        self,
        provider: Optional[IMDMarineWarningProvider] = None,
        cache: Optional[InMemoryTTLCache[MarineWarningsResponse]] = None,
    ) -> None:
        self.provider = provider or IMDMarineWarningProvider()
        self.cache: InMemoryTTLCache[MarineWarningsResponse] = cache or marine_warnings_cache

    async def get_warnings(
        self,
        warning_type: Optional[MarineWarningType] = None,
    ) -> ServiceResult[MarineWarningsResponse]:
        """
        Retrieves official marine warnings from IMD and normalizes them.
        Applies in-memory caching with a 5-minute TTL (300s) as an application caching policy.
        Does NOT imply or guarantee immediate propagation of urgent warnings or maritime safety.

        - If warning_type is specified: Queries ONLY that specific upstream endpoint.
        - If warning_type is None: Queries all four endpoints using fetch_all_warnings(),
          with controlled aggregation and explicit failed category tracking.

        :param warning_type: Optional filter by specific warning category
        :return: Request-local ServiceResult containing normalized MarineWarningsResponse and cache_hit flag
        """
        cache_key = f"marine:warnings:{warning_type.value if warning_type else 'all'}"

        # 1. Fresh cache hit -> return cached response immediately in request-local ServiceResult
        cached_response = await self.cache.get(cache_key)
        if cached_response is not None:
            logger.debug(f"[marine-warning-service] Cache HIT for key '{cache_key}'")
            return ServiceResult(data=cached_response, cache_hit=True)

        # 2. Cache miss -> query provider
        logger.debug(f"[marine-warning-service] Cache MISS for key '{cache_key}'")
        retrieved_at = datetime.now(timezone.utc)
        normalized_warnings: List[MarineWarning] = []
        failed_categories: List[str] = []

        if warning_type == MarineWarningType.SEA_BULLETIN:
            sea_items = await self.provider.fetch_sea_bulletins()
            normalized_warnings.extend(
                self._normalize_sea_bulletin(item, retrieved_at) for item in sea_items
            )

        elif warning_type == MarineWarningType.COASTAL_BULLETIN:
            coastal_items = await self.provider.fetch_coastal_bulletins()
            normalized_warnings.extend(
                self._normalize_coastal_bulletin(item, retrieved_at) for item in coastal_items
            )

        elif warning_type == MarineWarningType.PORT_WARNING:
            port_items = await self.provider.fetch_port_warnings()
            normalized_warnings.extend(
                self._normalize_port_warning(item, retrieved_at) for item in port_items
            )

        elif warning_type == MarineWarningType.FISHERMEN_WARNING:
            fishermen_items = await self.provider.fetch_fishermen_warnings()
            normalized_warnings.extend(
                self._normalize_fishermen_warning(item, retrieved_at) for item in fishermen_items
            )

        else:
            # Query all four endpoints via controlled aggregation in provider
            aggregated_results = await self.provider.fetch_all_warnings()

            # Coastal Bulletin
            coastal_res = aggregated_results.get("coastal_bulletin", {})
            if coastal_res.get("error"):
                failed_categories.append("coastal_bulletin")
            else:
                for item in coastal_res.get("items", []):
                    normalized_warnings.append(self._normalize_coastal_bulletin(item, retrieved_at))

            # Sea Bulletin
            sea_res = aggregated_results.get("sea_bulletin", {})
            if sea_res.get("error"):
                failed_categories.append("sea_bulletin")
            else:
                for item in sea_res.get("items", []):
                    normalized_warnings.append(self._normalize_sea_bulletin(item, retrieved_at))

            # Port Warning
            port_res = aggregated_results.get("port_warning", {})
            if port_res.get("error"):
                failed_categories.append("port_warning")
            else:
                for item in port_res.get("items", []):
                    normalized_warnings.append(self._normalize_port_warning(item, retrieved_at))

            # Fishermen Warning
            fish_res = aggregated_results.get("fishermen_warning", {})
            if fish_res.get("error"):
                failed_categories.append("fishermen_warning")
            else:
                for item in fish_res.get("items", []):
                    normalized_warnings.append(self._normalize_fishermen_warning(item, retrieved_at))

        response = MarineWarningsResponse(
            source=self.provider.provider_name,
            retrieved_at=retrieved_at,
            total_count=len(normalized_warnings),
            warning_type_filter=warning_type.value if warning_type else None,
            failed_categories=failed_categories,
            warnings=normalized_warnings,
        )

        # 3. Provider success -> cache for 5 minutes (300s) as application caching policy
        await self.cache.set(cache_key, response, ttl_seconds=300.0)
        return ServiceResult(data=response, cache_hit=False)

    def _normalize_sea_bulletin(
        self,
        item: Union[IMDSeaBulletinRaw, Dict[str, Any]],
        retrieved_at: datetime,
    ) -> MarineWarning:
        """Normalizes an IMD Sea Area Bulletin item with intentional details schema."""
        if not isinstance(item, IMDSeaBulletinRaw):
            item = IMDSeaBulletinRaw.model_validate(item)
        else:
            item.validate_has_domain_fields()

        details = MarineWarningDetails(
            wind=_clean_str(item.Wind),
            weather=_clean_str(item.Weather),
            visibility=_clean_str(item.Visibility),
            sea_condition=_clean_str(item.Sea_Condition),
            synoptic_situation=_clean_str(item.Information),
            port_signal=None,
            port_warning=_clean_str(item.Port_Warning) if _clean_str(item.Port_Warning) and _clean_str(item.Port_Warning).lower() != "nil" else None,
            fishermen_advisory=None,
        )

        # Build narrative text preserving IMD terminology
        parts = []
        if details.synoptic_situation:
            parts.append(details.synoptic_situation)
        if details.weather:
            parts.append(f"Weather: {details.weather}")
        if details.wind:
            parts.append(f"Wind: {details.wind}")
        if details.sea_condition:
            parts.append(f"Sea Condition: {details.sea_condition}")
        if details.port_warning:
            parts.append(f"Port Warning: {details.port_warning}")

        narrative = ". ".join(parts) if parts else "Official IMD Sea Area Bulletin."

        return MarineWarning(
            warning_id=str(item.Id) if item.Id is not None else None,
            warning_type=MarineWarningType.SEA_BULLETIN,
            region=_clean_str(item.Layer),
            coastal_area=None,
            port_name=None,
            port_id=None,
            port_signal=None,
            issued_at=_try_parse_datetime(item.Dated),
            valid_until=_try_parse_datetime(item.Valid_Upto),
            narrative=narrative,
            details=details,
            source=self.provider.provider_name,
            data_type="official_advisory",
            retrieved_at=retrieved_at,
        )

    def _normalize_coastal_bulletin(
        self,
        item: Union[IMDCoastalBulletinRaw, Dict[str, Any]],
        retrieved_at: datetime,
    ) -> MarineWarning:
        """Normalizes an IMD Coastal Weather Bulletin item with intentional details schema."""
        if not isinstance(item, IMDCoastalBulletinRaw):
            item = IMDCoastalBulletinRaw.model_validate(item)
        else:
            item.validate_has_domain_fields()

        details = MarineWarningDetails(
            wind=_clean_str(item.Wind),
            weather=_clean_str(item.Weather),
            visibility=_clean_str(item.Visibility),
            sea_condition=_clean_str(item.Sea_Condition),
            synoptic_situation=_clean_str(item.Information),
            port_signal=None,
            port_warning=_clean_str(item.Port_Warning) if _clean_str(item.Port_Warning) and _clean_str(item.Port_Warning).lower() != "nil" else None,
            fishermen_advisory=None,
        )

        parts = []
        if details.synoptic_situation:
            parts.append(details.synoptic_situation)
        if details.weather:
            parts.append(f"Weather: {details.weather}")
        if details.wind:
            parts.append(f"Wind: {details.wind}")
        if details.sea_condition:
            parts.append(f"Sea Condition: {details.sea_condition}")
        if details.port_warning:
            parts.append(f"Port Warning: {details.port_warning}")

        narrative = ". ".join(parts) if parts else "Official IMD Coastal Weather Bulletin."

        return MarineWarning(
            warning_id=str(item.Id) if item.Id is not None else None,
            warning_type=MarineWarningType.COASTAL_BULLETIN,
            region=None,
            coastal_area=_clean_str(item.Layer),
            port_name=None,
            port_id=None,
            port_signal=None,
            issued_at=_try_parse_datetime(item.Dated),
            valid_until=_try_parse_datetime(item.Valid_Upto),
            narrative=narrative,
            details=details,
            source=self.provider.provider_name,
            data_type="official_advisory",
            retrieved_at=retrieved_at,
        )

    def _normalize_port_warning(
        self,
        item: Union[IMDPortWarningRaw, Dict[str, Any]],
        retrieved_at: datetime,
    ) -> MarineWarning:
        """Normalizes an IMD Port Warning item preserving port signal without inventing severity."""
        if not isinstance(item, IMDPortWarningRaw):
            item = IMDPortWarningRaw.model_validate(item)
        else:
            item.validate_has_domain_fields()

        port_signal = _clean_str(item.Signal_Hoisted)
        details = MarineWarningDetails(
            wind=None,
            weather=None,
            visibility=None,
            sea_condition=None,
            synoptic_situation=_clean_str(item.Information),
            port_signal=port_signal,
            port_warning=None,
            fishermen_advisory=None,
        )

        parts = []
        if details.synoptic_situation:
            parts.append(details.synoptic_situation)
        if port_signal:
            parts.append(f"Signal Hoisted: {port_signal}")

        port_str = _clean_str(item.Port_Name) or "Port"
        fallback = f"Official Port Warning for {port_str}."
        narrative = ". ".join(parts) if parts else fallback

        return MarineWarning(
            warning_id=str(item.Id) if item.Id is not None else None,
            warning_type=MarineWarningType.PORT_WARNING,
            region=None,
            coastal_area=None,
            port_name=_clean_str(item.Port_Name),
            port_id=str(item.PortId) if item.PortId is not None else None,
            port_signal=port_signal,
            issued_at=_try_parse_datetime(item.Dated),
            valid_until=_try_parse_datetime(item.Valid_Upto),
            narrative=narrative,
            details=details,
            source=self.provider.provider_name,
            data_type="official_advisory",
            retrieved_at=retrieved_at,
        )

    def _normalize_fishermen_warning(
        self,
        item: Union[IMDFishermenWarningRaw, Dict[str, Any]],
        retrieved_at: datetime,
    ) -> MarineWarning:
        """Normalizes an IMD Fishermen Warning item with intentional details schema."""
        if not isinstance(item, IMDFishermenWarningRaw):
            item = IMDFishermenWarningRaw.model_validate(item)
        else:
            item.validate_has_domain_fields()

        details = MarineWarningDetails(
            wind=None,
            weather=None,
            visibility=None,
            sea_condition=None,
            synoptic_situation=_clean_str(item.Information),
            port_signal=None,
            port_warning=None,
            fishermen_advisory=_clean_str(item.Warning),
        )

        narrative = (
            details.fishermen_advisory
            if details.fishermen_advisory
            else (details.synoptic_situation if details.synoptic_situation else "Fishermen Weather Warning Advisory.")
        )

        return MarineWarning(
            warning_id=str(item.Id) if item.Id is not None else None,
            warning_type=MarineWarningType.FISHERMEN_WARNING,
            region=_clean_str(item.Area),
            coastal_area=None,
            port_name=None,
            port_id=None,
            port_signal=None,
            issued_at=_try_parse_datetime(item.Dated),
            valid_until=_try_parse_datetime(item.Valid_Upto),
            narrative=narrative,
            details=details,
            source=self.provider.provider_name,
            data_type="official_advisory",
            retrieved_at=retrieved_at,
        )
