import { RateLimitHit } from '../models/RateLimitHit.js';
import { HttpError } from './errorHandler.js';

export function rateLimit({ max, windowMs, keyFn }) {
  return async function rateLimitMiddleware(req, _res, next) {
    // TODO:
    // Hint: compute windowStart = floor(now / windowMs) * windowMs.
    // Use findOneAndUpdate with { upsert: true, new: true } and $inc: { count: 1 } on { key, windowStart }.
    // If returned count > max, throw HttpError(429). Otherwise next().
    // See: docs/API.md "Rate limiting", tester/tests/bonus-rate-limit.test.js
    // throw new Error('not implemented');
    try {
      const key = keyFn(req);
      const now = Date.now();
      const windowStart = Math.floor(now / windowMs) * windowMs;
      const record = await RateLimit.findOneAndUpdate(
        { key, windowStart },
        { $inc: { count: 1 } },
        { upsert: true, new: true }
      );
      if (record.count > max) {
        return res.status(429).json({
          message: 'Too many requests',
        });
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}

export function clientIp(req) {
  // TODO:
  // Hint: prefer x-forwarded-for (first IP before comma) — required behind proxies/serverless.
  // Fall back to req.socket.remoteAddress, then 'unknown'.
  const xff = req.headers['x-forwarded-for'];
  if (xff) {
    return xff.split(',')[0].trim();
  }
  if (req.socket && req.socket.remoteAddress) {
    return req.socket.remoteAddress;
  }
  return 'unknown';
}
