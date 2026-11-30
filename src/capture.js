// Screenshot-from-URL + video-frame capture, then upload the image to fastpic.
// Both tools are optional: if the binary is missing the endpoint returns 502
// with a clear message instead of crashing.
import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const CHROME = process.env.CHROME_BIN || findChrome();
const FFMPEG = process.env.FFMPEG_BIN || "ffmpeg";
const FFPROBE = process.env.FFPROBE_BIN || "ffprobe";

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
    "/home/hatch/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell",
    "/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux/chrome",
  ].filter(Boolean);
  for (const c of candidates) {
    try { if (fs.existsSync(c)) return c; } catch { /* next */ }
  }
  return null;
}

function tmpFile(ext) {
  return path.join(os.tmpdir(), `fp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`);
}

export function screenshotAvailable() { return !!CHROME; }
export function ffmpegAvailable() {
  try {
    if (process.env.FFMPEG_BIN) return fs.existsSync(FFMPEG);
    return fs.existsSync("/usr/bin/ffmpeg") || fs.existsSync("/usr/local/bin/ffmpeg");
  } catch { return false; }
}

/** Render a web page in headless Chrome and capture a PNG screenshot. */
export async function screenshotUrl(pageUrl, { width = 1280, height = 800, fullPage = false, waitMs = 3000 } = {}) {
  if (!CHROME) {
    throw new Error("no headless Chrome/Chromium on this server (set CHROME_BIN) — screenshot capture is unavailable here");
  }
  const out = tmpFile("png");
  const args = [
    "--headless", "--disable-gpu", "--no-sandbox", "--hide-scrollbars",
    `--screenshot=${out}`, `--window-size=${width},${height}`,
    `--virtual-time-budget=${Math.max(1000, Math.min(waitMs, 15000))}`,
  ];
  if (fullPage) args.push("--screenshot-full-page");
  args.push(pageUrl);
  try {
    await execFileAsync(CHROME, args, { timeout: 45000 });
    const buf = fs.readFileSync(out);
    if (!buf.length || buf.subarray(1, 4).toString() !== "PNG") {
      throw new Error("the page did not render a screenshot (it may have blocked the request)");
    }
    return { buffer: buf, filename: "screenshot.png", mimetype: "image/png" };
  } finally {
    try { fs.unlinkSync(out); } catch { /* ignore */ }
  }
}

async function videoDuration(file) {
  try {
    const { stdout } = await execFileAsync(FFPROBE, [
      "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", file,
    ], { timeout: 30000 });
    return Number(stdout.trim()) || 0;
  } catch { return 0; }
}

/** Extract one frame from a video file (local path) as a JPEG. */
export async function videoFrame(filePath, { atSeconds = null } = {}) {
  const duration = await videoDuration(filePath);
  const at = atSeconds != null ? atSeconds : (duration > 0 ? Math.min(duration / 2, 10) : 1);
  const out = tmpFile("jpg");
  try {
    await execFileAsync(FFMPEG, [
      "-y", "-v", "error", "-ss", String(at), "-i", filePath,
      "-frames:v", "1", "-q:v", "3", out,
    ], { timeout: 60000 });
    const buf = fs.readFileSync(out);
    if (!buf.length) throw new Error("ffmpeg produced no frame (unsupported video?)");
    return { buffer: buf, filename: "video-frame.jpg", mimetype: "image/jpeg", atSeconds: at, duration };
  } finally {
    try { fs.unlinkSync(out); } catch { /* ignore */ }
  }
}
