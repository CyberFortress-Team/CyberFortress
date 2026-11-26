from collections import deque
import math
import threading
import time
from flask import jsonify, request


class SlidingWindowRateLimiter:
    """Thread-safe per-IP sliding-window rate limiter for failed attempts."""

    def __init__(self, max_attempts: int = 5, window_seconds: int = 60):
        self.max_attempts = max_attempts
        self.window_seconds = window_seconds
        self._failures: dict[tuple[str, str], deque[float]] = {}
        self._lock = threading.Lock()

    def _prune(self, bucket: deque[float], now: float) -> None:
        cutoff = now - self.window_seconds
        while bucket and bucket[0] <= cutoff:
            bucket.popleft()

    def check(self, scope: str, client_ip: str) -> tuple[bool, int]:
        """Return (is_allowed, retry_after_seconds) for the given scope and IP."""
        now = time.monotonic()
        key = (scope, client_ip)
        with self._lock:
            bucket = self._failures.get(key)
            if not bucket:
                return True, 0
            self._prune(bucket, now)
            if not bucket:
                self._failures.pop(key, None)
                return True, 0
            if len(bucket) >= self.max_attempts:
                retry_after = max(1, math.ceil(self.window_seconds - (now - bucket[0])))
                return False, retry_after
            return True, 0

    def record_failure(self, scope: str, client_ip: str) -> None:
        """Record a failed attempt timestamp in the sliding window."""
        now = time.monotonic()
        key = (scope, client_ip)
        with self._lock:
            bucket = self._failures.setdefault(key, deque())
            self._prune(bucket, now)
            bucket.append(now)

    def reset(self) -> None:
        """Clear all recorded failure windows."""
        with self._lock:
            self._failures.clear()


auth_rate_limiter = SlidingWindowRateLimiter(max_attempts=5, window_seconds=60)


def get_client_ip() -> str:
    """Resolve client IP from X-Forwarded-For or remote_addr."""
    forwarded = request.headers.get('X-Forwarded-For', '')
    if forwarded:
        return forwarded.split(',')[0].strip()
    return request.remote_addr or '127.0.0.1'


def rate_limit_response(retry_after: int):
    """Build standardized HTTP 429 JSON error response with Retry-After header."""
    response = jsonify({
        'status': 'error',
        'message': f'Too many failed attempts. Please retry after {retry_after} seconds.',
        'retry_after_seconds': retry_after
    })
    response.status_code = 429
    response.headers['Retry-After'] = str(retry_after)
    return response
