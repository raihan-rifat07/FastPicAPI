// SSRF guard: DNS-resolve + IP-range check before fetch, re-validate every
// redirect hop, streaming size cap, hard timeout. No new dependencies.
import dns from "node:dns/promises";
import net from "node:net";

export class SsrfError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

const BLOCKED_V4 = [
  [0x00000000, 8], [0x0a000000, 8], [0x64400000, 10], [0x7f000000, 8],
  [0xa9fe0000, 16], [0xac100000, 12], [0xc0000000, 24], [0xc0000200, 24],
  [0xc0a80000, 16], [0xc6120000, 15], [0xc6336400, 24], [0xcb007100, 24],
  [0xe0000000, 4], [0xf0000000, 4], [0xffffffff, 32],
];

function ipv4ToInt(ip) {
  const p = ip.split(".").map(Number);
  return ((p[0] << 24) | (p[1] << 16) | (p[2] << 8) | p[3]) >>> 0;
}

function isBlockedV4(ip) {
  const n = ipv4ToInt(ip);
  return BLOCKED_V4.some(([base, bits]) => (n >>> (32 - bits)) === (base >>> (32 - bits)));
}

function isBlockedV6(ip) {
  const low = ip.toLowerCase();
  if (low === "::1" || low === "::") return true;
  if (low.startsWith("fe8") || low.startsWith("fe9") || low.startsWith("fea") || low.startsWith("feb")) return true; // fe80::/10
  if (low.startsWith("fc") || low.startsWith("fd")) return true; // fc00::/7 ULA
  if (low.startsWith("2001:db8")) return true; // documentation
  if (low.startsWith("::ffff:")) { // IPv4-mapped: normalize and check as v4
    const v4 = low.slice("::ffff:".length);
    if (net.isIP(v4) === 4) return isBlockedV4(v4);
  }
  return false;
}

export function isBlockedIp(ip) {
  const v = net.isIP(ip);
  if (v === 4) return isBlockedV4(ip);
  if (v === 6) return isBlockedV6(ip);
  return true; // unparseable -> fail closed
}

/** Resolve hostname and reject if ANY resolved address is non-public. */
export async function assertPublicHostname(hostname) {
  const h = String(hostname || "").replace(/\.$/, "").toLowerCase();
  if (!h) throw new SsrfError("missing hostname");
  if (net.isIP(h)) {
    if (isBlockedIp(h)) throw new SsrfError("that host is not a public address");
    return;
  }
  let addrs;
  try {
    addrs = await dns.lookup(h, { all: true });
  } catch {
    throw new SsrfError("could not resolve that hostname", 400);
  }
  if (!addrs.length) throw new SsrfError("could not resolve that hostname", 400);
  for (const a of addrs) {
    if (isBlockedIp(a.address)) throw new SsrfError("that host resolves to a non-public address");
  }
}

function parseHttpUrl(raw) {
  let u;
  try { u = new URL(raw); } catch { throw new SsrfError("invalid URL"); }
  if (u.protocol !== "http:" && u.protocol !== "https:") {
    throw new SsrfError("only http(s) URLs are allowed");
  }
  if (u.username || u.password) throw new SsrfError("URLs with credentials are not allowed");
  return u;
}

/**
 * Guarded GET: validates scheme + DNS/IP before fetch and after every redirect
 * (manual redirect, maxRedirects hops), hard timeout, streaming byte cap.
 * Returns { buffer, contentType, finalUrl, status }.
 */
export async function fetchGuarded(rawUrl, { maxBytes, timeoutMs = 120000, maxRedirects = 5, headers = {} } = {}) {
  let current = parseHttpUrl(rawUrl);
  let redirects = 0;
  for (;;) {
    await assertPublicHostname(current.hostname);
    let res;
    try {
      res = await fetch(current.toString(), {
        headers: { "User-Agent": "Mozilla/5.0", ...headers },
        redirect: "manual",
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (e) {
      if (e?.name === "TimeoutError") throw new SsrfError("that URL timed out", 400);
      throw new SsrfError(`could not reach that URL (${e.message})`, 400);
    }
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) throw new SsrfError("redirect without a target", 400);
      if (++redirects > maxRedirects) throw new SsrfError("too many redirects", 400);
      try { current = new URL(loc, current.toString()); } catch { throw new SsrfError("bad redirect target", 400); }
      if (current.protocol !== "http:" && current.protocol !== "https:") {
        throw new SsrfError("redirect to a non-http(s) URL is not allowed");
      }
      continue;
    }
    if (!res.ok) throw new SsrfError(`that URL returned HTTP ${res.status}`, 400);
    // Stream with a hard byte cap — never buffer-then-check.
    const chunks = [];
    let total = 0;
    const reader = res.body.getReader();
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > maxBytes) throw new SsrfError(`that file is over the ${Math.round(maxBytes / 1024 / 1024)} MB limit`, 400);
        chunks.push(value);
      }
    } finally {
      try { reader.releaseLock(); } catch { /* ignore */ }
    }
    return {
      buffer: Buffer.concat(chunks),
      contentType: (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase(),
      finalUrl: current.toString(),
      status: res.status,
    };
  }
}
