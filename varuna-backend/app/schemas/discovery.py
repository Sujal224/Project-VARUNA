"""
Discovery & Marine Articles Schemas
"""

from typing import List, Optional
from pydantic import BaseModel


class WeatherNewsArticle(BaseModel):
    id: str
    title: str
    summary: str
    source: str
    publishedAt: str
    category: str  # all | meteorology | pfz | currents | warnings
    region: str
    readTimeMinutes: int
    imageUrl: Optional[str] = None
    content: str
    tags: List[str]


class MarineDiscoveryItem(BaseModel):
    id: str
    title: str
    subtitle: str
    category: str
    timestamp: str
    confidenceScore: Optional[int] = None
    primaryMetric: dict
    details: str


class DiscoveryArticlesResponse(BaseModel):
    articles: List[WeatherNewsArticle]
    discoveries: List[MarineDiscoveryItem]
    language: str
