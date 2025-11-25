"""
Monitoring and Metrics Collection.
Tracks API performance, errors, and resource usage.
"""

import time
import logging
from typing import Dict, Any, List, Optional
from datetime import datetime, timedelta
from collections import defaultdict
from dataclasses import dataclass, field
import asyncio

logger = logging.getLogger(__name__)


@dataclass
class RequestMetric:
    """Single request metric."""
    endpoint: str
    method: str
    status_code: int
    duration_ms: float
    timestamp: datetime
    error: Optional[str] = None


@dataclass
class ServiceHealth:
    """Service health status."""
    name: str
    status: str  # healthy, degraded, unhealthy
    last_check: datetime
    latency_ms: Optional[float] = None
    error_rate: float = 0.0


class MetricsCollector:
    """
    Collects and aggregates application metrics.

    Tracks:
    - Request counts and latencies
    - Error rates
    - Service health
    - AI model performance
    """

    def __init__(self, retention_minutes: int = 60):
        self._metrics: List[RequestMetric] = []
        self._retention = timedelta(minutes=retention_minutes)
        self._counters: Dict[str, int] = defaultdict(int)
        self._service_health: Dict[str, ServiceHealth] = {}
        self._lock = asyncio.Lock()
        self._start_time = time.time()

    async def record_request(
        self,
        endpoint: str,
        method: str,
        status_code: int,
        duration_ms: float,
        error: Optional[str] = None
    ):
        """Record a request metric."""
        async with self._lock:
            metric = RequestMetric(
                endpoint=endpoint,
                method=method,
                status_code=status_code,
                duration_ms=duration_ms,
                timestamp=datetime.utcnow(),
                error=error
            )
            self._metrics.append(metric)

            # Update counters
            self._counters["total_requests"] += 1
            self._counters[f"requests_{status_code // 100}xx"] += 1

            if error:
                self._counters["errors"] += 1

            # Cleanup old metrics
            self._cleanup_old_metrics()

    def _cleanup_old_metrics(self):
        """Remove metrics older than retention period."""
        cutoff = datetime.utcnow() - self._retention
        self._metrics = [m for m in self._metrics if m.timestamp > cutoff]

    async def update_service_health(
        self,
        service_name: str,
        status: str,
        latency_ms: Optional[float] = None,
        error_rate: float = 0.0
    ):
        """Update service health status."""
        async with self._lock:
            self._service_health[service_name] = ServiceHealth(
                name=service_name,
                status=status,
                last_check=datetime.utcnow(),
                latency_ms=latency_ms,
                error_rate=error_rate
            )

    def get_summary(self) -> Dict[str, Any]:
        """Get metrics summary."""
        if not self._metrics:
            return {
                "total_requests": 0,
                "error_rate": 0.0,
                "avg_latency_ms": 0.0,
                "uptime_seconds": time.time() - self._start_time
            }

        # Calculate stats
        total = len(self._metrics)
        errors = sum(1 for m in self._metrics if m.error)
        avg_latency = sum(m.duration_ms for m in self._metrics) / total

        # P95 latency
        sorted_latencies = sorted(m.duration_ms for m in self._metrics)
        p95_index = int(len(sorted_latencies) * 0.95)
        p95_latency = sorted_latencies[p95_index] if sorted_latencies else 0

        # Requests per endpoint
        endpoint_counts = defaultdict(int)
        for m in self._metrics:
            endpoint_counts[m.endpoint] += 1

        return {
            "total_requests": self._counters["total_requests"],
            "recent_requests": total,
            "error_count": errors,
            "error_rate": errors / max(1, total),
            "avg_latency_ms": round(avg_latency, 2),
            "p95_latency_ms": round(p95_latency, 2),
            "requests_by_status": {
                "2xx": self._counters["requests_2xx"],
                "4xx": self._counters["requests_4xx"],
                "5xx": self._counters["requests_5xx"]
            },
            "requests_by_endpoint": dict(endpoint_counts),
            "uptime_seconds": round(time.time() - self._start_time, 2),
            "service_health": {
                name: {
                    "status": health.status,
                    "latency_ms": health.latency_ms,
                    "error_rate": health.error_rate,
                    "last_check": health.last_check.isoformat()
                }
                for name, health in self._service_health.items()
            }
        }

    def get_prometheus_metrics(self) -> str:
        """Export metrics in Prometheus format."""
        lines = []

        # Counter metrics
        lines.append(f"# HELP ai_service_requests_total Total requests")
        lines.append(f"# TYPE ai_service_requests_total counter")
        lines.append(f'ai_service_requests_total {self._counters["total_requests"]}')

        lines.append(f"# HELP ai_service_errors_total Total errors")
        lines.append(f"# TYPE ai_service_errors_total counter")
        lines.append(f'ai_service_errors_total {self._counters["errors"]}')

        # Calculate current latency
        if self._metrics:
            recent = self._metrics[-100:]  # Last 100 requests
            avg_latency = sum(m.duration_ms for m in recent) / len(recent)
            lines.append(f"# HELP ai_service_latency_ms Average latency")
            lines.append(f"# TYPE ai_service_latency_ms gauge")
            lines.append(f"ai_service_latency_ms {round(avg_latency, 2)}")

        # Uptime
        lines.append(f"# HELP ai_service_uptime_seconds Service uptime")
        lines.append(f"# TYPE ai_service_uptime_seconds gauge")
        lines.append(f"ai_service_uptime_seconds {round(time.time() - self._start_time, 2)}")

        return "\n".join(lines)


def timer():
    """Context manager for timing operations."""
    class Timer:
        def __init__(self):
            self.start = None
            self.end = None
            self.duration_ms = 0

        def __enter__(self):
            self.start = time.time()
            return self

        def __exit__(self, *args):
            self.end = time.time()
            self.duration_ms = (self.end - self.start) * 1000

    return Timer()


# Decorator for timing async functions
def track_latency(endpoint_name: str):
    """Decorator to track function latency."""
    def decorator(func):
        async def wrapper(*args, **kwargs):
            start = time.time()
            error = None
            status = 200

            try:
                result = await func(*args, **kwargs)
                return result
            except Exception as e:
                error = str(e)
                status = 500
                raise
            finally:
                duration_ms = (time.time() - start) * 1000
                logger.debug(f"{endpoint_name}: {duration_ms:.2f}ms")

        return wrapper
    return decorator
