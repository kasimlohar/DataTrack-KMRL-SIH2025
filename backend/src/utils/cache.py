"""
Redis Cache Service.
Provides caching for AI responses to reduce API calls and latency.
"""

import json
import hashlib
import logging
from typing import Optional, Any, Dict
from functools import lru_cache

from ..config.settings import get_settings

logger = logging.getLogger(__name__)


class CacheService:
    """
    Async Redis cache service.

    Features:
    - Async operations
    - Automatic serialization
    - TTL support
    - Hash-based keys
    """

    _instance: Optional['CacheService'] = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance._initialized = False
        return cls._instance

    def __init__(self):
        if self._initialized:
            return

        self.settings = get_settings()
        self._redis = None
        self._enabled = self.settings.CACHE_ENABLED
        self._default_ttl = self.settings.CACHE_TTL
        self._initialized = True

    async def _get_client(self):
        """Get or create Redis client."""
        if self._redis is None and self._enabled:
            try:
                import redis.asyncio as redis
                self._redis = redis.from_url(
                    self.settings.REDIS_URL,
                    encoding="utf-8",
                    decode_responses=True
                )
                logger.info("Redis cache connected")
            except Exception as e:
                logger.warning(f"Redis connection failed: {e}")
                self._enabled = False
        return self._redis

    async def get(self, key: str) -> Optional[Any]:
        """
        Get value from cache.

        Args:
            key: Cache key

        Returns:
            Cached value or None
        """
        if not self._enabled:
            return None

        try:
            client = await self._get_client()
            if client:
                value = await client.get(key)
                if value:
                    return json.loads(value)
        except Exception as e:
            logger.warning(f"Cache get error: {e}")

        return None

    async def set(
        self,
        key: str,
        value: Any,
        ttl: Optional[int] = None
    ) -> bool:
        """
        Set value in cache.

        Args:
            key: Cache key
            value: Value to cache (must be JSON serializable)
            ttl: Time to live in seconds

        Returns:
            Success status
        """
        if not self._enabled:
            return False

        try:
            client = await self._get_client()
            if client:
                serialized = json.dumps(value, default=str)
                await client.set(
                    key,
                    serialized,
                    ex=ttl or self._default_ttl
                )
                return True
        except Exception as e:
            logger.warning(f"Cache set error: {e}")

        return False

    async def delete(self, key: str) -> bool:
        """Delete key from cache."""
        if not self._enabled:
            return False

        try:
            client = await self._get_client()
            if client:
                await client.delete(key)
                return True
        except Exception as e:
            logger.warning(f"Cache delete error: {e}")

        return False

    async def ping(self) -> bool:
        """Check cache connectivity."""
        try:
            client = await self._get_client()
            if client:
                await client.ping()
                return True
        except Exception:
            pass
        return False

    async def clear_pattern(self, pattern: str) -> int:
        """Clear all keys matching pattern."""
        if not self._enabled:
            return 0

        try:
            client = await self._get_client()
            if client:
                keys = await client.keys(pattern)
                if keys:
                    return await client.delete(*keys)
        except Exception as e:
            logger.warning(f"Cache clear error: {e}")

        return 0

    @staticmethod
    def generate_key(prefix: str, *args, **kwargs) -> str:
        """
        Generate a cache key from arguments.

        Args:
            prefix: Key prefix
            *args: Positional arguments to hash
            **kwargs: Keyword arguments to hash

        Returns:
            Cache key string
        """
        # Create a deterministic string from args
        key_data = json.dumps({"args": args, "kwargs": kwargs}, sort_keys=True, default=str)
        key_hash = hashlib.md5(key_data.encode()).hexdigest()[:16]
        return f"{prefix}:{key_hash}"


# In-memory fallback cache for when Redis is unavailable
class MemoryCache:
    """Simple in-memory LRU cache fallback."""

    def __init__(self, maxsize: int = 1000):
        self._cache: Dict[str, tuple[Any, float]] = {}
        self._maxsize = maxsize

    async def get(self, key: str) -> Optional[Any]:
        import time
        if key in self._cache:
            value, expiry = self._cache[key]
            if expiry > time.time():
                return value
            else:
                del self._cache[key]
        return None

    async def set(self, key: str, value: Any, ttl: int = 3600) -> bool:
        import time
        # Evict oldest if at capacity
        if len(self._cache) >= self._maxsize:
            oldest = min(self._cache.items(), key=lambda x: x[1][1])
            del self._cache[oldest[0]]

        self._cache[key] = (value, time.time() + ttl)
        return True

    async def delete(self, key: str) -> bool:
        if key in self._cache:
            del self._cache[key]
            return True
        return False

    async def ping(self) -> bool:
        return True


# Global cache instance
_cache_instance: Optional[CacheService] = None
_memory_fallback: Optional[MemoryCache] = None


async def get_cache() -> CacheService:
    """Get cache service instance with fallback."""
    global _cache_instance, _memory_fallback

    if _cache_instance is None:
        _cache_instance = CacheService()

    # Check if Redis is working
    if await _cache_instance.ping():
        return _cache_instance

    # Fall back to memory cache
    if _memory_fallback is None:
        _memory_fallback = MemoryCache()
        logger.info("Using in-memory cache fallback")

    return _memory_fallback
