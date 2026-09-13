"""
API v1 Router aggregation.
"""
from fastapi import APIRouter
from app.api.v1.auth import router as auth_router
from app.api.v1.health import router as health_router
from app.api.v1.map import router as map_router
from app.api.v1.marine import router as marine_router
from app.api.v1.pfz import router as pfz_router

v1_router = APIRouter()
v1_router.include_router(health_router)
v1_router.include_router(auth_router)
v1_router.include_router(marine_router)
v1_router.include_router(pfz_router)
v1_router.include_router(map_router)

__all__ = ["v1_router"]

