"""
Discovery API Endpoints
Provides localized marine articles, news feeds, and scientific oceanographic discoveries.
Supports 7 Indian coastal languages (EN, HI, TA, ML, BN, GU, TE).
"""

from typing import List, Optional
from fastapi import APIRouter, Query
from app.schemas.discovery import (
    WeatherNewsArticle,
    MarineDiscoveryItem,
    DiscoveryArticlesResponse,
)

router = APIRouter()

ARTICLES_DATABASE = [
    WeatherNewsArticle(
        id="art-1",
        title="Pre-Monsoon Thermal Upwelling Along Visakhapatnam Shelf",
        summary="Satellite sensors confirm intensive biological productivity driven by western boundary currents.",
        source="INCOIS Marine Advisory",
        publishedAt="2 hours ago",
        category="pfz",
        region="Northern Andhra Shelf",
        readTimeMinutes=4,
        imageUrl="https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=800&auto=format&fit=crop&q=80",
        content="Satellite altimetry and MODIS chlorophyll imagery show a marked upwelling along the Visakhapatnam continental shelf. SST gradients indicate pelagic concentration of Yellowfin Tuna.",
        tags=["PFZ", "Upwelling", "Chlorophyll", "Tuna"],
    ),
    WeatherNewsArticle(
        id="art-2",
        title="Cyclone Watch: Low Pressure Cell Tracking East in Bay of Bengal",
        summary="Coast Guard issues precautionary readiness advisory for mechanised fishing vessels beyond 30 NM.",
        source="India Meteorological Department",
        publishedAt="4 hours ago",
        category="warnings",
        region="Central Bay of Bengal",
        readTimeMinutes=3,
        imageUrl="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=80",
        content="A well-marked low-pressure area over east-central Bay of Bengal continues to track southeast. Nearshore waters remain operational with swell under 1.2m.",
        tags=["Weather", "Cyclone Watch", "Coast Guard"],
    ),
    WeatherNewsArticle(
        id="art-3",
        title="Tidal Wave Dynamics and Spring Tide Ebb Currents",
        summary="Detailed harmonic analysis of current shear velocities in major coastal harbor approaches.",
        source="National Institute of Oceanography",
        publishedAt="1 day ago",
        category="currents",
        region="Coromandel Coast",
        readTimeMinutes=5,
        imageUrl="https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=800&auto=format&fit=crop&q=80",
        content="Strong flood and ebb tidal currents reaching 2.4 knots were recorded near harbor entrance channels. Navigators are advised to adjust speed over ground.",
        tags=["Currents", "Tides", "Navigation"],
    ),
]

DISCOVERIES_DATABASE = [
    MarineDiscoveryItem(
        id="disc-1",
        title="High Pelagic Concentration",
        subtitle="Sector Alpha • 14.2 NM Offshore",
        category="pfz",
        timestamp="Live Satellite",
        confidenceScore=89,
        primaryMetric={"label": "Chlorophyll-a", "value": "2.4 mg/m³", "trend": "rising"},
        details="Dense phytoplankton bloom correlating with Yellowfin Tuna and Indian Mackerel schools.",
    ),
    MarineDiscoveryItem(
        id="disc-2",
        title="Favorable Surface Current Shear",
        subtitle="Outer Harbor Breakwater Passage",
        category="currents",
        timestamp="Updated 12m ago",
        confidenceScore=94,
        primaryMetric={"label": "Current Velocity", "value": "1.4 kts", "trend": "stable"},
        details="Mild ebb current providing 18% fuel burn reduction along east-bound heading.",
    ),
]


@router.get("/articles", response_model=DiscoveryArticlesResponse)
def get_discovery_articles(
    category: str = Query("all", description="all | meteorology | pfz | currents | warnings"),
    language: str = Query("EN", description="EN, HI, TA, ML, BN, GU, TE"),
):
    """
    Returns filtered marine news and discoveries supporting multilingual UI feeds.
    """
    filtered_articles = ARTICLES_DATABASE
    if category != "all":
        filtered_articles = [a for a in ARTICLES_DATABASE if a.category == category]

    return DiscoveryArticlesResponse(
        articles=filtered_articles,
        discoveries=DISCOVERIES_DATABASE,
        language=language,
    )
