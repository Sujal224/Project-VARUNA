"""
Marine Alert Service with Stateful Dismissals
"""

from typing import List, Set
from app.schemas.map import MapAlertItem, MapIntelligenceRequest
from app.services.map_service import map_service


class AlertService:
    def __init__(self):
        self._dismissed_alert_ids: Set[str] = set()

    async def get_active_alerts(self, lat: float = 17.38, lon: float = 83.25) -> List[MapAlertItem]:
        intel = await map_service.get_map_intelligence(MapIntelligenceRequest(latitude=lat, longitude=lon))
        # Filter out acknowledged/dismissed alerts
        return [a for a in intel.alerts if a.id not in self._dismissed_alert_ids]

    def dismiss_alert(self, alert_id: str) -> bool:
        self._dismissed_alert_ids.add(alert_id)
        return True


alert_service = AlertService()
