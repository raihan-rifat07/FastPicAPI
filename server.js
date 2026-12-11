import express from "express";
import multer from "multer";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  LIMITS, FastPicError, uploadFiles, uploadUrls, getMy, deletePic,
} from "./src/fastpic.js";
import { screenshotUrl, videoFrame, screenshotAvailable } from "./src/capture.js";
import { listHistory, addHistory, removeHistory } from "./src/history.js";
import { fetchGuarded, assertPublicHostname, SsrfError } from "./src/ssrf.js";
import { rateLimit } from "./src/ratelimit.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 3000);

// Frontend is served minified only: readable source lives in assets-src/
// (outside public/, so express.static can never serve it) and is minified
// into public/dist/ at build time. If a deploy skipped the build step,
// generate dist/ once here so the UI never 404s.
if (!fs.existsSync(path.join(__dirname, "public", "dist", "app.min.js")) ||
    !fs.existsSync(path.join(__dirname, "public", "dist", "styles.min.css"))) {
  try {
    execFileSync(process.execPath, ["scripts/minify.mjs"], { cwd: __dirname, stdio: "inherit" });
  } catch {
    console.error("WARNING: frontend minify step failed — /dist assets may be missing");
  }
}

app.use(express.json({ limit: "1mb" }));
app.use("/api/v1", rateLimit({ windowMs: 60_000, max: 120 }));
app.use(express.static(path.join(__dirname, "public")));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: LIMITS.maxBytes, files: LIMITS.maxFiles },
});

function optsFromBody(body = {}) {
  const o = {
    check_thumb: ["size", "text", "filename", "no"].includes(body.check_thumb) ? body.check_thumb : "size",
    thumb_text: typeof body.thumb_text === "string" ? body.thumb_text.slice(0, 80) : "Enlarge",
    thumb_size: Math.min(400, Math.max(1, Number(body.thumb_size) || 150)),
    check_thumb_size_vertical: body.check_thumb_size_vertical === true || body.check_thumb_size_vertical === "1",
    check_orig_resize: body.check_orig_resize === true || body.check_orig_resize === "1",
    orig_resize: [150, 320, 500, 640, 800].includes(Number(body.orig_resize)) ? Number(body.orig_resize) : 500,
    check_orig_rotate: body.check_orig_rotate === true || body.check_orig_rotate === "1",
    orig_rotate: [0, 90, 180, 270].includes(Number(body.orig_rotate)) ? Number(body.orig_rotate) : 0,
    check_optimization: body.check_optimization === true || body.check_optimization === "1",
    jpeg_quality: Math.min(99, Math.max(1, Number(body.jpeg_quality) || 75)),
    check_poster: body.check_poster === true || body.check_poster === "1",
  };
  return o;
}

function extOf(name) {
  return (name.split(".").pop() || "").toLowerCase();
}

// Extension is attacker-controlled; verify magic bytes for the formats
// fastpic accepts so e.g. HTML renamed .png is rejected here instead of
// being forwarded upstream (where it hangs/rejects opaquely).
function sniffImage(buf) {
  if (!buf || buf.length < 12) return null;
  const ascii = (a, b) => buf.toString("ascii", a, b);
  if (buf[0] === 0x89 && ascii(1, 4) === "PNG") return "png";
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (ascii(0, 6) === "GIF87a" || ascii(0, 6) === "GIF89a") return "gif";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
  if (ascii(0, 2) === "BM") return "bmp";
  if (ascii(4, 8) === "ftyp" && (ascii(8, 12).startsWith("avif") || ascii(8, 12).startsWith("avis"))) return "avif";
  if (buf[0] === 0xff && buf[1] === 0x0a) return "jxl";
  if (ascii(4, 8) === "JXL ") return "jxl";
  return null;
}

app.get("/api/v1/system/health", (_req, res) => {
  res.json({ ok: true, service: "fastpic-api", version: "1.2.1", timestamp: new Date().toISOString() });
});

app.get("/api/v1/limits", (_req, res) => {
  res.json({ ok: true, ...LIMITS });
});

app.get("/api/v1/hosts", (_req, res) => {
  res.json({
    ok: true,
    host: "fastpic.org",
    auth: "none — guest upload, cookie identity only",
    endpoints: {
      upload_files: "POST /api/v1/upload (multipart file[], max 30)",
      upload_urls: "POST /api/v1/upload/url { urls: [] }",
      screenshot: "POST /api/v1/screenshot { url, width?, height?, fullPage? }",
      video_frame: "POST /api/v1/video-frame (multipart video, or { url, at? })",
      my_uploads: "GET /api/v1/my",
      delete: "POST /api/v1/delete { hash }",
    },
    limits: LIMITS,
  });
});

// POST /api/v1/upload — multipart file[] (up to 30) + fastpic options as fields.
app.post("/api/v1/upload", (req, res, next) => {
  upload.array("file[]", LIMITS.maxFiles)(req, res, async (err) => {
    if (err) return next(err);
    try {
      const files = req.files || [];
      if (!files.length) return res.status(400).json({ ok: false, error: "no file uploaded (field name is file[])" });
      for (const f of files) {
        if (!LIMITS.formats.includes(extOf(f.originalname))) {
          return res.status(400).json({ ok: false, error: `unsupported format .${extOf(f.originalname)} — allowed: ${LIMITS.formats.join(", ")}` });
        }
        if (!sniffImage(f.buffer)) {
          return res.status(400).json({ ok: false, error: `"${f.originalname}" is not a real image (${LIMITS.formats.join(", ")})` });
        }
      }
      const opts = optsFromBody(req.body);
      const result = await uploadFiles(
        files.map((f) => ({ buffer: f.buffer, filename: f.originalname, mimetype: f.mimetype })),
        opts,
      );
      result.items.forEach((it, i) => { it.filename = files[i]?.originalname || null; });
      addHistory(result.items.map((i) => ({ ...i, source: "file" })));
      res.json({ ok: true, count: result.items.length, sessionUrl: result.sessionUrl, items: result.items });
    } catch (e) { next(e); }
  });
});

// POST /api/v1/screenshot — { url, width?, height?, fullPage?, waitMs? }
// Renders the page in headless Chrome, captures a PNG, uploads it to fastpic.
app.post("/api/v1/screenshot", rateLimit({ windowMs: 60_000, max: 30 }), async (req, res, next) => {
  try {
    const url = String(req.body?.url || "");
    if (!/^https?:\/\//.test(url)) return res.status(400).json({ ok: false, error: "url must be an http(s) page URL" });
    await assertPublicHostname(new URL(url).hostname);
    if (!screenshotAvailable()) return res.status(502).json({ ok: false, error: "screenshot capture is not available on this server (no headless Chrome installed)" });
    const shot = await screenshotUrl(url, {
      width: Math.min(2560, Math.max(320, Number(req.body?.width) || 1280)),
      height: Math.min(4320, Math.max(240, Number(req.body?.height) || 800)),
      fullPage: req.body?.fullPage === true,
      waitMs: Math.min(15000, Math.max(1000, Number(req.body?.waitMs) || 3000)),
    });
    const result = await uploadFiles([shot], optsFromBody(req.body));
    result.items.forEach((it) => { it.filename = "screenshot.png"; it.source_url = url; });
    addHistory(result.items.map((i) => ({ ...i, source: "screenshot" })));
    res.json({ ok: true, count: result.items.length, sessionUrl: result.sessionUrl, items: result.items });
  } catch (e) {
    if (!(e instanceof FastPicError) && !(e instanceof SsrfError)) console.error("screenshot failed:", e);
    next(e instanceof FastPicError || e instanceof SsrfError ? e : new FastPicError("screenshot failed — the page may have blocked the capture"));
  }
});

// POST /api/v1/video-frame — multipart video file (field "video") or JSON { url, at? }
// Extracts one frame with ffmpeg and uploads it to fastpic.
const videoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 250 * 1024 * 1024, files: 1 },
});
app.post("/api/v1/video-frame", rateLimit({ windowMs: 60_000, max: 30 }), (req, res, next) => {
  videoUpload.single("video")(req, res, async (err) => {
    if (err) return next(err);
    try {
      const fs = await import("node:fs");
      const os = await import("node:os");
      const path = await import("node:path");
      let tmp = null;
      let at = req.body?.at != null && req.body?.at !== "" ? Number(req.body.at) : null;
      if (at != null && (!Number.isFinite(at) || at < 0 || at > 86400)) {
        return res.status(400).json({ ok: false, error: "at must be a number of seconds between 0 and 86400" });
      }
      if (req.file) {
        const ext = ["mp4", "webm", "mov", "mkv", "avi", "m4v"].includes(extOf(req.file.originalname)) ? extOf(req.file.originalname) : "mp4";
        tmp = path.join(os.tmpdir(), `fp-vid-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`);
        fs.writeFileSync(tmp, req.file.buffer);
      } else if (typeof req.body?.url === "string" && /^https?:\/\//.test(req.body.url)) {
        const dl = await fetchGuarded(req.body.url, { maxBytes: 250 * 1024 * 1024, timeoutMs: 120000, headers: { "User-Agent": "Mozilla/5.0" } });
        if (!dl.contentType.startsWith("video/")) return res.status(400).json({ ok: false, error: `that URL is not a direct video (${dl.contentType || "not a video"}) — use a direct .mp4/.webm link` });
        tmp = path.join(os.tmpdir(), `fp-vid-${Date.now()}.mp4`);
        fs.writeFileSync(tmp, dl.buffer);
      } else {
        return res.status(400).json({ ok: false, error: "send a video file (field \"video\") or a direct video URL { \"url\" }" });
      }
      try {
        const frame = await videoFrame(tmp, { atSeconds: at });
        const result = await uploadFiles([frame], optsFromBody(req.body));
        result.items.forEach((it) => { it.filename = "video-frame.jpg"; it.at_seconds = frame.atSeconds; });
        addHistory(result.items.map((i) => ({ ...i, source: "video-frame" })));
        res.json({ ok: true, count: result.items.length, sessionUrl: result.sessionUrl, items: result.items });
      } finally {
        try { fs.unlinkSync(tmp); } catch { /* ignore */ }
      }
    } catch (e) {
      if (!(e instanceof FastPicError) && !(e instanceof SsrfError)) console.error("video frame failed:", e);
      next(e instanceof FastPicError || e instanceof SsrfError ? e : new FastPicError("video frame failed — unsupported video, or the timestamp is past the end"));
    }
  });
});

// POST /api/v1/upload/url — { urls: ["https://..."], ...options }
app.post("/api/v1/upload/url", rateLimit({ windowMs: 60_000, max: 30 }), async (req, res, next) => {
  try {
    const urls = Array.isArray(req.body?.urls) ? req.body.urls.filter((u) => typeof u === "string" && /^https?:\/\//.test(u)) : [];
    if (!urls.length) return res.status(400).json({ ok: false, error: "urls must be a non-empty array of http(s) URLs" });
    if (urls.length > LIMITS.maxFiles) return res.status(400).json({ ok: false, error: `max ${LIMITS.maxFiles} URLs at once` });
    const result = await uploadUrls(urls, optsFromBody(req.body));
    result.items.forEach((it, i) => {
      try { it.filename = decodeURIComponent(new URL(urls[i]).pathname.split("/").pop()) || null; } catch { it.filename = null; }
    });
    addHistory(result.items.map((i) => ({ ...i, source: "url" })));
    res.json({ ok: true, count: result.items.length, sessionUrl: result.sessionUrl, items: result.items });
  } catch (e) { next(e); }
});

// GET /api/v1/my — live fastpic list + local history (with full links).
app.get("/api/v1/my", async (_req, res, next) => {
  try {
    const [live, history] = await Promise.all([
      getMy().catch(() => []),
      Promise.resolve(listHistory()),
    ]);
    const liveHashes = new Set(live.map((p) => p.hash));
    const merged = [
      ...history.filter((h) => liveHashes.has(h.hash)),
      ...live.filter((p) => !history.some((h) => h.hash === p.hash)),
    ];
    res.json({ ok: true, count: merged.length, items: merged, note: "My uploads shows the last week (fastpic keeps the list for 7 days after upload)." });
  } catch (e) { next(e); }
});

// POST /api/v1/delete — { hash }
app.post("/api/v1/delete", async (req, res, next) => {
  try {
    const hash = String(req.body?.hash || "");
    if (!/^[0-9a-f]{32}$/i.test(hash)) return res.status(400).json({ ok: false, error: "hash must be the 32-hex image id" });
    const result = await deletePic(hash);
    if (result.ok) removeHistory(hash);
    res.json({ ok: result.ok, hash: result.hash, deleted: result.ok });
  } catch (e) { next(e); }
});

app.use("/api", (_req, res) => {
  res.status(404).json({ ok: false, error: "no such endpoint" });
});

app.use((err, _req, res, _next) => {
  if (err && err.type === "entity.parse.failed") {
    return res.status(400).json({ ok: false, error: "request body is not valid JSON" });
  }
  if (err && err.type === "entity.too.large") {
    return res.status(413).json({ ok: false, error: "request body is too large" });
  }
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") return res.status(413).json({ ok: false, error: `file too big — fastpic limit is ${LIMITS.maxBytes / 1024 / 1024} MB per image` });
    if (err.code === "LIMIT_FILE_COUNT") return res.status(400).json({ ok: false, error: `max ${LIMITS.maxFiles} files per upload` });
    return res.status(400).json({ ok: false, error: err.message });
  }
  const status = err instanceof FastPicError ? err.status : err instanceof SsrfError ? err.status : 500;
  if (status === 500) console.error("unhandled error:", err);
  res.status(status).json({ ok: false, error: status === 500 ? "internal error" : (err.message || "internal error") });
});

app.listen(PORT, () => console.log(`FastPicAPI 1.2.1 listening on :${PORT}`));
