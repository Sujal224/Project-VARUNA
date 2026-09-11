"""
VARUNA — Backend Main Application Entrypoint
FastAPI + Asynchronous Ocean Physics + Firebase + Gemini Marine Intelligence
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.firebase import initialize_firebase
from app.api.router import api_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Modern FastAPI Lifespan Context Manager.
    Handles startup resource initialization and clean shutdown.
    """
    # 1. Startup: Initialize Firebase
    initialize_firebase()
    yield
    # 2. Shutdown: Clean up background resources if needed
    pass


# Initialize FastAPI App
app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    openapi_url=f"{settings.API_V1_PREFIX}/openapi.json",
    docs_url=f"{settings.API_V1_PREFIX}/docs",
    redoc_url=f"{settings.API_V1_PREFIX}/redoc",
    lifespan=lifespan,
)

# Configure CORS Middleware for universal mobile & web access
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=settings.CORS_ORIGIN_REGEX,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root_endpoint():
    return {
        "status": "healthy",
        "service": "VARUNA API",
        "version": settings.VERSION,
        "docs": f"{settings.API_V1_PREFIX}/docs",
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "VARUNA API",
        "version": settings.VERSION,
    }


# Mount API v1 Routers
app.include_router(api_router, prefix=settings.API_V1_PREFIX)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host=settings.HOST, port=settings.PORT, reload=settings.DEBUG)
