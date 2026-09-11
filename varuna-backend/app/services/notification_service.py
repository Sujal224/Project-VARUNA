"""
Notification Service with Stateful Read-Tracking & Device Registration
"""

from typing import List, Dict, Set
from app.schemas.notifications import NotificationSchema, RegisterDeviceRequest


class NotificationService:
    def __init__(self):
        self._read_ids: Set[str] = set()
        self._registered_devices: Dict[str, str] = {}

    def get_notifications(self) -> List[NotificationSchema]:
        base_notifs = [
            NotificationSchema(
                id="notif-1",
                title="Cyclone Watch Advisory",
                body="Tropical low pressure system tracking 320nm SE. Nearshore coastal operations normal.",
                type="Cyclone Warning",
                severity="warning",
                timestamp="25m ago",
                read="notif-1" in self._read_ids,
            ),
            NotificationSchema(
                id="notif-2",
                title="New High-Density PFZ Detected",
                body="MODIS pass confirmed Sector Alpha (Swatch Deep) chlorophyll front at 2.4 mg/m³.",
                type="New PFZ Detected",
                severity="success",
                timestamp="1h ago",
                read="notif-2" in self._read_ids,
            ),
            NotificationSchema(
                id="notif-3",
                title="Swell Height Moderation",
                body="Wave swell decreased to 1.1m across Northern Andhra Shelf. Optimal operating window.",
                type="Navigational Advisory",
                severity="info",
                timestamp="3h ago",
                read="notif-3" in self._read_ids,
            ),
        ]
        return base_notifs

    def mark_read(self, notification_id: str) -> bool:
        self._read_ids.add(notification_id)
        return True

    def register_device(self, payload: RegisterDeviceRequest) -> bool:
        self._registered_devices[payload.push_token] = payload.platform or "mobile"
        return True


notification_service = NotificationService()
