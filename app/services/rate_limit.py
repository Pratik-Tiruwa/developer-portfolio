import math
import threading
import time
from collections import deque

from fastapi import Request

RATE_LIMIT_MAX_REQUESTS = 5
RATE_LIMIT_WINDOW_SECONDS = 600  # 10 minutes

_lock = threading.Lock()
_requests_by_ip: dict[str, deque[float]] = {}


def get_client_ip(request: Request) -> str:
    """Return the visitor IP, honoring reverse-proxy X-Forwarded-For."""
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded:
        first_ip = forwarded.split(",")[0].strip()
        if first_ip:
            return first_ip
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


def check_rate_limit(
    key: str,
    *,
    max_requests: int = RATE_LIMIT_MAX_REQUESTS,
    window_seconds: int = RATE_LIMIT_WINDOW_SECONDS,
) -> tuple[bool, int]:
    """Check sliding-window limit for a key. Returns (allowed, retry_after_seconds)."""
    now = time.monotonic()
    cutoff = now - window_seconds

    with _lock:
        bucket = _requests_by_ip.get(key)
        if bucket is None:
            bucket = deque()
            _requests_by_ip[key] = bucket

        while bucket and bucket[0] <= cutoff:
            bucket.popleft()

        if len(bucket) >= max_requests:
            retry_after = max(1, math.ceil(bucket[0] + window_seconds - now))
            return False, retry_after

        bucket.append(now)

        # Periodically prune idle IP buckets to keep memory bounded
        if len(_requests_by_ip) > 512:
            stale_keys = [
                ip for ip, timestamps in _requests_by_ip.items()
                if not timestamps or timestamps[-1] <= cutoff
            ]
            for ip in stale_keys:
                del _requests_by_ip[ip]

        return True, 0


def reset_rate_limits() -> None:
    """Clear stored rate-limit state (used by tests)."""
    with _lock:
        _requests_by_ip.clear()
