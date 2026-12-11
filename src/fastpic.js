// FastPic (fastpic.org) client — guest upload, no API key, no account.
// Protocol mapped from the live site 2026-11-30:
//   POST /uploadmulti  (multipart: file[] x N, uploading=1, fp=not-loaded, options...)
//     -> 200 empty body + Refresh: 0;url=/session/YYYY/MMDD/<id>.html
//   POST /upload_copy  (multipart: files=<newline-separated URLs>, same options)
//     -> same Refresh redirect to a session page
//   GET  /session/...  -> result page; each uploaded image has 4 code inputs:
//     [0] direct big URL, [1] BBCode preview, [2] BBCode big, [3] Markdown
//   GET  /my.php       -> thumbnails of this browser identity's uploads (1 week window)
//   POST /my.php?act=delete (pics[<hash>]=on) -> 302, image gone (direct URL 404s)
// Identity is cookie-based: fp_n_uid + fp_uis from the homepage, fp_sid after upload.

import { fetchGuarded, SsrfError } from "./ssrf.js";

const BASE_URL = (process.env.FASTPIC_BASE_URL || "https://fastpic.org").replace(/\/$/, "");
const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";
const TIMEOUT_MS = Number(process.env.FASTPIC_TIMEOUT_MS || 120000);

export const LIMITS = {
  formats: ["gif", "jpeg", "jpg", "png", "webp", "bmp", "avif", "jxl"],
  maxFiles: 30,
  maxBytes: 25 * 1024 * 1024, // 25 MB per image
  maxUrlBytes: 10 * 1024 * 1024, // 10 MB for from-URL uploads
  maxPreviewPx: 400,
  hotlinkMaxBytes: 512 * 1024, // above this (or > 1.164 MP) only preview embedding works
  hotlinkMaxMp: 1.164,
};

export class FastPicError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.status = status;
  }
}

class CookieJar {
  constructor() { this.map = new Map(); }
  store(setCookie) {
    if (!setCookie) return;
    const list = Array.isArray(setCookie) ? setCookie : [setCookie];
    for (const c of list) {
      const m = /^([^=;]+)=([^;]*)/.exec(c || "");
      if (m) this.map.set(m[1].trim(), m[2].trim());
    }
  }
  header() {
    return [...this.map.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
  }
  get size() { return this.map.size; }
}

export const jar = new CookieJar();

async function fetchWithTimeout(url, opts = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    // redirect:"manual" is the default here (fastpic's Refresh header must be
    // read, not followed); callers that need following pass redirect:"follow".
    const { redirect = "manual", ...rest } = opts;
    return await fetch(url, { ...rest, signal: ctrl.signal, redirect });
  } finally {
    clearTimeout(t);
  }
}

function storeCookies(res) {
  const sc = typeof res.headers.getSetCookie === "function"
    ? res.headers.getSetCookie()
    : res.headers.get("set-cookie");
  jar.store(sc);
}

async function ensureIdentity() {
  if (jar.map.has("fp_n_uid")) return;
  const res = await fetchWithTimeout(`${BASE_URL}/?lang=en`, {
    headers: { "User-Agent": UA, Accept: "text/html,*/*" },
  }).catch((e) => { throw new FastPicError(`fastpic.org unreachable: ${e.message}`); });
  storeCookies(res);
  if (!jar.map.has("fp_n_uid")) throw new FastPicError("fastpic.org did not issue a guest identity cookie");
}

function refreshUrl(res) {
  const refresh = res.headers.get("refresh") || "";
  const m = /url=(.+)$/i.exec(refresh.trim());
  if (m) return m[1].trim();
  const loc = res.headers.get("location") || "";
  return loc || null;
}

function optionFields(opts = {}) {
  const f = {
    uploading: "1",
    fp: "not-loaded",
    check_thumb: opts.check_thumb || "size",
    thumb_size: String(opts.thumb_size || 150),
  };
  if (opts.check_thumb === "text") f.thumb_text = opts.thumb_text || "Enlarge";
  if (opts.check_thumb_size_vertical) f.check_thumb_size_vertical = "1";
  if (opts.check_orig_resize) {
    f.check_orig_resize = "1";
    f.orig_resize = String(opts.orig_resize || 500);
    f.res_select = String(opts.orig_resize || 500);
  }
  if (opts.check_orig_rotate) {
    f.check_orig_rotate = "1";
    f.orig_rotate = String(opts.orig_rotate ?? 0);
  }
  if (opts.check_optimization) {
    f.check_optimization = "on";
    f.jpeg_quality = String(opts.jpeg_quality || 75);
  }
  if (opts.check_poster) f.check_poster = "on";
  return f;
}

function appendFields(form, fields) {
  for (const [k, v] of Object.entries(fields)) form.set(k, v);
}

/** Parse a fastpic session result page into per-image link bundles. */
export function parseSession(html) {
  const values = [];
  // The HTML-embed input uses single quotes and its value contains '>' chars
  // (<a href="..."><img ...>), so match <input> tags quote-aware, not [^>]*>.
  for (const m of html.matchAll(/<input(?:\s+(?:[^>"']|"[^"]*"|'[^']*')*?)>/gi)) {
    const vm = /value=(?:"([^"]*)"|'([^']*)')/.exec(m[0]);
    const v = vm ? (vm[1] ?? vm[2] ?? "") : "";
    if (v.includes("fastpic")) values.push(v.replace(/&amp;/g, "&").replace(/&quot;/g, '"'));
  }
  const items = [];
  for (let i = 0; i + 4 < values.length; i += 5) {
    const [direct, bbThumb, bbBig, htmlEmbed, markdown] = values.slice(i, i + 5);
    if (!direct.startsWith("http")) continue;
    const thumbM = /https?:\/\/[a-z0-9]+\.fastpic\.(?:org|ru)\/thumb\/[^"'\s\][]+/.exec(bbThumb || "");
    const viewM = /https?:\/\/fastpic\.org\/view\/[^"'\s\]\)]+/.exec(markdown || bbThumb || "");
    const hashM = /\/([0-9a-f]{32})\.[a-z0-9]+$/i.exec(direct);
    const serverM = /^https?:\/\/i(\d+)\.fastpic\./.exec(direct);
    items.push({
      hash: hashM ? hashM[1] : null,
      server: serverM ? Number(serverM[1]) : null,
      direct,
      thumb: thumbM ? thumbM[0] : null,
      view: viewM ? viewM[0] : null,
      bbcode_thumb: bbThumb || null,
      bbcode_big: bbBig || null,
      html: htmlEmbed || null,
      markdown: markdown || null,
    });
  }
  return items;
}

/** Parse /my.php into the thumbnails + view links of this identity's uploads. */
export function parseMy(html) {
  const items = [];
  const re = /pics\[([0-9a-f]{32})\][\s\S]{0,600}?href="(https?:\/\/fastpic\.org\/view\/[^"]+)"[^>]*><img src="(https?:\/\/[a-z0-9]+\.fastpic\.(?:org|ru)\/thumb\/[^"]+)"/gi;
  for (const m of html.matchAll(re)) {
    items.push({ hash: m[1], view: m[2], thumb: m[3] });
  }
  return items;
}

async function followSession(res) {
  const sessionPath = refreshUrl(res);
  if (!sessionPath) {
    throw new FastPicError(
      "fastpic.org accepted the upload but returned no result link — the file may be too big, in the wrong format, or the image URL may not be a direct image link",
    );
  }
  const url = sessionPath.startsWith("http") ? sessionPath : `${BASE_URL}${sessionPath}`;
  const page = await fetchWithTimeout(url, {
    headers: { "User-Agent": UA, Accept: "text/html,*/*", Cookie: jar.header() },
  });
  storeCookies(page);
  if (!page.ok) throw new FastPicError(`fastpic.org session page returned HTTP ${page.status}`);
  const items = parseSession(await page.text());
  if (!items.length) throw new FastPicError("fastpic.org session page contained no image links");
  return { sessionUrl: url, items };
}

export async function uploadFiles(files, opts = {}) {
  await ensureIdentity();
  const form = new FormData();
  for (const f of files) {
    form.append("file[]", new Blob([f.buffer], { type: f.mimetype || "application/octet-stream" }), f.filename);
  }
  appendFields(form, optionFields(opts));
  const res = await fetchWithTimeout(`${BASE_URL}/uploadmulti`, {
    method: "POST",
    headers: { "User-Agent": UA, Cookie: jar.header() },
    body: form,
  }).catch((e) => { throw new FastPicError(`fastpic.org upload failed: ${e.message}`); });
  storeCookies(res);
  if (res.status !== 200) throw new FastPicError(`fastpic.org upload returned HTTP ${res.status}`);
  return followSession(res);
}

/** Resolve a URL to its final destination (follow redirects) and check it is
 *  really an image. Returns { url, contentType, size } or throws FastPicError
 *  with a plain-language reason. This is what makes from-URL uploads fail
 *  gracefully: a share link (Google share, Pinterest page, ...) is HTML, not
 *  an image, and fastpic silently returns the home page for it. */
export async function resolveImageUrl(input) {
  // Guarded fetch: DNS/IP check before fetch and on every redirect hop,
  // streaming 10 MB cap — the content-length header is NOT trusted.
  // NOTE residual caveat: uploadUrls() hands the validated URL to fastpic.org,
  // which re-fetches it itself — a DNS change between our probe and fastpic's
  // fetch can't be fully prevented from here.
  let dl;
  try {
    dl = await fetchGuarded(input, {
      maxBytes: LIMITS.maxUrlBytes,
      timeoutMs: TIMEOUT_MS,
      headers: { "User-Agent": UA, Accept: "image/*,*/*;q=0.8" },
    });
  } catch (e) {
    if (e instanceof SsrfError) throw new FastPicError(e.message, 400);
    throw e;
  }
  const url = dl.finalUrl;
  if (!dl.contentType.startsWith("image/")) {
    throw new FastPicError(
      `that link is not a direct image — it returns ${dl.contentType || "a web page"} (${url}). ` +
      `Use a direct image link (one that ends in .jpg / .png / .webp …), not a share or gallery page.`,
      400,
    );
  }
  return { url, contentType: dl.contentType, size: dl.buffer.byteLength };
}

export async function uploadUrls(urls, opts = {}) {
  // Resolve + validate each URL first so a share page (or private address)
  // gives a clear 400 instead of fastpic's silent "no session link" failure
  // — and so client errors aren't masked as 502 when fastpic is unreachable.
  const resolved = [];
  for (const u of urls) resolved.push((await resolveImageUrl(u)).url);
  await ensureIdentity();
  const form = new FormData();
  form.set("files", resolved.join("\n"));
  appendFields(form, optionFields(opts));
  const res = await fetchWithTimeout(`${BASE_URL}/upload_copy`, {
    method: "POST",
    headers: { "User-Agent": UA, Cookie: jar.header() },
    body: form,
  }).catch((e) => { throw new FastPicError(`fastpic.org upload failed: ${e.message}`); });
  storeCookies(res);
  if (res.status !== 200) throw new FastPicError(`fastpic.org upload returned HTTP ${res.status}`);
  return followSession(res);
}

export async function getMy() {
  await ensureIdentity();
  const res = await fetchWithTimeout(`${BASE_URL}/my.php`, {
    headers: { "User-Agent": UA, Accept: "text/html,*/*", Cookie: jar.header() },
  });
  if (!res.ok) throw new FastPicError(`fastpic.org my.php returned HTTP ${res.status}`);
  return parseMy(await res.text());
}

export async function deletePic(hash) {
  if (!/^[0-9a-f]{32}$/i.test(hash)) throw new FastPicError("bad image hash", 400);
  await ensureIdentity();
  // Only report success for an image this identity actually holds: an
  // unknown/already-deleted hash used to return deleted:true because it
  // was (trivially) absent from the list afterwards.
  const before = await getMy();
  if (!before.some((p) => p.hash.toLowerCase() === hash.toLowerCase())) {
    return { ok: false, hash: hash.toLowerCase() };
  }
  const form = new FormData();
  form.set(`pics[${hash.toLowerCase()}]`, "on");
  const res = await fetchWithTimeout(`${BASE_URL}/my.php?act=delete`, {
    method: "POST",
    headers: { "User-Agent": UA, Cookie: jar.header() },
    body: form,
  });
  storeCookies(res);
  // 302 back to my.php = accepted; verify the item is really gone.
  const remaining = await getMy();
  const gone = !remaining.some((p) => p.hash.toLowerCase() === hash.toLowerCase());
  return { ok: gone, hash: hash.toLowerCase() };
}
