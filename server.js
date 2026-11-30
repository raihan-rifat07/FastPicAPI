import express from "express";
import multer from "multer";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  LIMITS, FastPicError, uploadFiles, uploadUrls, getMy, deletePic,
} from "./src/fastpic.js";
import { listHistory, addHistory, removeHistory } from "./src/history.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.json({ limit: "1mb" }));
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

app.get("/api/v1/system/health", (_req, res) => {
  res.json({ ok: true, service: "fastpic-api", version: "1.1.0", timestamp: new Date().toISOString() });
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

// POST /api/v1/upload/url — { urls: ["https://..."], ...options }
app.post("/api/v1/upload/url", async (req, res, next) => {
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

app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") return res.status(413).json({ ok: false, error: `file too big — fastpic limit is ${LIMITS.maxBytes / 1024 / 1024} MB per image` });
    if (err.code === "LIMIT_FILE_COUNT") return res.status(400).json({ ok: false, error: `max ${LIMITS.maxFiles} files per upload` });
    return res.status(400).json({ ok: false, error: err.message });
  }
  const status = err instanceof FastPicError ? err.status : 500;
  res.status(status).json({ ok: false, error: err.message || "internal error" });
});

app.listen(PORT, () => console.log(`FastPicAPI 1.0.0 listening on :${PORT}`));
