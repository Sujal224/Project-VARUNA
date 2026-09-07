"""
Application logging configuration for VARUNA Backend.
Provides structured logging suitable for development and production with correlation ID injection.
"""
import logging
import sys
from app.core.config import settings


class CorrelationFilter(logging.Filter):
    """Injects the active request correlation ID into every log record."""

    def filter(self, record: logging.LogRecord) -> bool:
        try:
            from app.middleware.correlation import get_current_request_id
            record.request_id = get_current_request_id() or "-"
        except Exception:
            record.request_id = "-"
        return True


def setup_logging() -> logging.Logger:
    """Configures application logger with correlation filter and appropriate formatting."""
    log_level = getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO)

    log_format = (
        "[%(asctime)s] [%(levelname)s] [%(name)s] [%(request_id)s]: %(message)s"
        if settings.is_development
        else '{"time": "%(asctime)s", "level": "%(levelname)s", "logger": "%(name)s", "request_id": "%(request_id)s", "message": "%(message)s"}'
    )

    handler = logging.StreamHandler(sys.stdout)
    handler.addFilter(CorrelationFilter())

    logging.basicConfig(
        level=log_level,
        format=log_format,
        datefmt="%Y-%m-%d %H:%M:%S",
        handlers=[handler],
        force=True,
    )

    app_logger = logging.getLogger("varuna")
    app_logger.setLevel(log_level)
    return app_logger


logger = setup_logging()
