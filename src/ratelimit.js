// In-memory per-IP sliding-window limiter (no new dependency).
// NOTE: identity is the leftmost X-Forwarded-For entry (Render appends the real
// client IP); a spoofed XFF only rotates the attacker's own bucket — same
// trade-off as the security-pack pattern used in the sibling repos.
export function clientIp(req) {
  const xff = (req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  return xff || req.socket?.remoteAddress || "unknown";
}

export function rateLimit({ windowMs, max }) {
  const buckets = new Map(); // ip -> array of timestamps
  return (req, res, next) => {
    const now = Date.now();
    const ip = clientIp(req);
    let hits = buckets.get(ip) || [];
    hits = hits.filter((t) => now - t < windowMs);
    if (hits.length >= max) {
      return res.status(429).json({ ok: false, error: "too many requests — slow down and retry" });
    }
    hits.push(now);
    buckets.set(ip, hits);
    if (buckets.size > 10000) { // evict oldest buckets only, never clear() the map
      for (const [k, v] of buckets) { if (!v.length || now - v[v.length - 1] > windowMs) buckets.delete(k); }
    }
    next();
  };
}
