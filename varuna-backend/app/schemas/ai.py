"""
AI Pydantic Schemas
"""

from typing import Optional, List, Dict, Any
from pydantic import BaseModel
from app.schemas.map import Coordinates, MapRecommendation


class ChatMessageSchema(BaseModel):
    id: str
    sender: str  # "user" | "varuna"
    text: str
    timestamp: str
    suggestedActions: Optional[List[str]] = None


class AiChatRequest(BaseModel):
    message: str
    conversationId: Optional[str] = None
    currentLocation: Optional[Coordinates] = None
    vesselId: Optional[str] = None


class AiChatResponse(BaseModel):
    conversationId: str
    message: ChatMessageSchema
    groundedInsight: Optional[MapRecommendation] = None
    suggestedActions: Optional[List[str]] = None
