"""
Application logging configuration for VARUNA Backend.
Provides structured logging suitable for development and production.
"""
import logging
import sys
from app.core.config import settings


def setup_logging() -> logging.Logger:
    """Configures application logger with appropriate formatting."""
    log_level = getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO)

    log_format = (
        "[%(asctime)s] [%(levelname)s] [%(name)s]: %(message)s"
        if settings.is_development
        else '{"time": "%(asctime)s", "level": "%(levelname)s", "logger": "%(name)s", "message": "%(message)s"}'
    )

    logging.basicConfig(
        level=log_level,
        format=log_format,
        datefmt="%Y-%m-%d %H:%M:%S",
        handlers=[logging.StreamHandler(sys.stdout)],
        force=True,
    )

    app_logger = logging.getLogger("varuna")
    app_logger.setLevel(log_level)
    return app_logger


logger = setup_logging()
