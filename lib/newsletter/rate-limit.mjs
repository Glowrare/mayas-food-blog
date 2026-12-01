export function createRateLimiter({
  limit = 5,
  windowMs = 60_000,
  now = Date.now,
} = {}) {
  let count = 0;
  let expiresAt = 0;
  return function take() {
    const time = now();
    if (time >= expiresAt) {
      count = 0;
      expiresAt = time + windowMs;
    }
    if (count >= limit)
      return {
        allowed: false,
        retryAfter: Math.max(1, Math.ceil((expiresAt - time) / 1000)),
      };
    count++;
    return { allowed: true };
  };
}
