/**
 * Shared in-memory sliding-window rate limiter by client IP.
 */
function createRateLimiter({
  windowMs = 5 * 60 * 1000,
  max = 40,
  message = 'Too many requests. Please wait a few minutes and try again.',
} = {}) {
  const buckets = new Map();

  return function rateLimiter(req, res, next) {
    const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    const ip = forwarded || req.ip || 'unknown';
    const now = Date.now();
    const entry = buckets.get(ip) || { count: 0, resetAt: now + windowMs };

    if (now > entry.resetAt) {
      entry.count = 0;
      entry.resetAt = now + windowMs;
    }

    entry.count += 1;
    buckets.set(ip, entry);

    if (entry.count > max) {
      return res.status(429).json({ error: message });
    }
    return next();
  };
}

module.exports = { createRateLimiter };
