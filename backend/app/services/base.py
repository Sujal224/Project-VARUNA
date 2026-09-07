"""
Base Service Definitions and Request-Local Result Containers.

Provides a generic ServiceResult wrapper to convey transport-relevant execution
metadata (such as cache hit/miss status) from the business service layer to the
API transport layer without polluting domain schemas or relying on shared mutable state.
"""
from dataclasses import dataclass
from typing import Any, Generic, TypeVar

T = TypeVar("T")


@dataclass(frozen=True)
class ServiceResult(Generic[T]):
    """
    Request-local result wrapper encapsulating service domain output alongside
    transport metadata (such as cache hit/miss) in a strictly immutable, concurrency-safe structure.

    Proxies attribute access to the underlying domain model for backward compatibility.
    """
    data: T
    cache_hit: bool = False

    def __getattr__(self, name: str) -> Any:
        # Prevent recursion if data is accessed during deserialization or before initialization
        if name in ("data", "cache_hit"):
            raise AttributeError(f"'{type(self).__name__}' object has no attribute '{name}'")
        try:
            data = object.__getattribute__(self, "data")
        except AttributeError:
            raise AttributeError(f"'{type(self).__name__}' object has no attribute '{name}'") from None
        return getattr(data, name)
