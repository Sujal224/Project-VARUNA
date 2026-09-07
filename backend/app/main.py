"""
VARUNA Marine Intelligence API - Main Application Entry Point.
"""
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.v1 import v1_router
from app.core.config import settings
from app.core.logging import logger
from app.core.firebase import firebase_manager
from app.middleware import CorrelationIdMiddleware, RequestLoggingMiddleware


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Manages application startup and shutdown lifecycle events."""
    logger.info(
        f"Starting {settings.PROJECT_NAME} v{settings.VERSION} "
        f"[{settings.ENVIRONMENT}] on {settings.HOST}:{settings.PORT}"
    )
    # Initialize Firebase Admin & Firestore AsyncClient singleton
    await firebase_manager.initialize()

    yield

    # Gracefully close Firestore AsyncClient
    await firebase_manager.close()
    logger.info(f"Shutting down {settings.PROJECT_NAME}")



# Initialize FastAPI application
app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description=settings.DESCRIPTION,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan,
)

# ------------------------------------------------------------------------------
# Request Correlation & Logging Middleware
# ------------------------------------------------------------------------------
app.add_middleware(RequestLoggingMiddleware)
app.add_middleware(CorrelationIdMiddleware)

# ------------------------------------------------------------------------------
# CORS Middleware Configuration
# ------------------------------------------------------------------------------
# In development mode, development origins (Expo web, Metro, local ports)
# are allowed. For production, explicit origins must be configured.
cors_origins = (
    settings.CORS_ORIGINS
    if isinstance(settings.CORS_ORIGINS, list)
    else [settings.CORS_ORIGINS]
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ------------------------------------------------------------------------------
# Application Exception Handlers
# ------------------------------------------------------------------------------
@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException) -> JSONResponse:
    """Handles standard HTTPExceptions with a consistent JSON envelope."""
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "data": None,
            "message": exc.detail,
        },
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    request: Request, exc: RequestValidationError
) -> JSONResponse:
    """Handles schema validation errors with structured issue details."""
    return JSONResponse(
        status_code=422,
        content={
            "success": False,
            "data": None,
            "message": "Request validation failed",
            "errors": exc.errors(),
        },
    )


@app.exception_handler(Exception)
async def generic_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Catch-all exception handler to avoid leaking tracebacks in responses."""
    logger.error(f"Unhandled exception on {request.method} {request.url.path}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={
            "success": False,
            "data": None,
            "message": "Internal server error",
        },
    )


# ------------------------------------------------------------------------------
# Root and Versioned API Routes
# ------------------------------------------------------------------------------
@app.get(
    "/",
    summary="Root Service Information",
    description="Identifies the VARUNA service and directs consumers to interactive documentation.",
)
async def root() -> dict:
    """Returns basic service descriptor and documentation location."""
    return {
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "status": "running",
        "docs_url": "/docs",
        "api_v1": settings.API_V1_PREFIX,
    }


# Mount API v1 router under the configured prefix (default: /api/v1)
app.include_router(v1_router, prefix=settings.API_V1_PREFIX)

