/**
 * Simple per-socket token-bucket rate limiter.
 * Default: 5 messages per 5 seconds.
 */

const MAX_MESSAGES = 5;
const WINDOW_MS = 5000;
const MAX_LENGTH = 500;

// socketId -> { count, resetAt }
const buckets = new Map();

function checkRateLimit(socketId) {
  const now = Date.now();
  let bucket = buckets.get(socketId);

  if (!bucket || now > bucket.resetAt) {
    bucket = { count: 0, resetAt: now + WINDOW_MS };
    buckets.set(socketId, bucket);
  }

  if (bucket.count >= MAX_MESSAGES) {
    return { allowed: false, reason: 'rate_limit', retryAfter: Math.ceil((bucket.resetAt - now) / 1000) };
  }

  bucket.count++;
  return { allowed: true };
}

function checkLength(content) {
  if (typeof content !== 'string') return { valid: false, reason: 'invalid_type' };
  const trimmed = content.trim();
  if (trimmed.length === 0) return { valid: false, reason: 'empty' };
  if (trimmed.length > MAX_LENGTH) return { valid: false, reason: 'too_long', maxLength: MAX_LENGTH };
  return { valid: true, content: trimmed };
}

function cleanupSocket(socketId) {
  buckets.delete(socketId);
}

module.exports = { checkRateLimit, checkLength, cleanupSocket, MAX_LENGTH };
