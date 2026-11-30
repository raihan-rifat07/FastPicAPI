import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseSession, parseMy, LIMITS, resolveImageUrl } from "../src/fastpic.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test("limits match the live site", () => {
  assert.deepEqual(LIMITS.formats, ["gif", "jpeg", "jpg", "png", "webp", "bmp", "avif", "jxl"]);
  assert.equal(LIMITS.maxFiles, 30);
  assert.equal(LIMITS.maxBytes, 25 * 1024 * 1024);
  assert.equal(LIMITS.maxUrlBytes, 10 * 1024 * 1024);
  assert.equal(LIMITS.maxPreviewPx, 400);
});

test("parseSession: single upload (real captured page)", () => {
  const html = fs.readFileSync(path.join(__dirname, "fixture-session-single.html"), "utf8");
  const items = parseSession(html);
  assert.equal(items.length, 1);
  const it = items[0];
  assert.equal(it.hash, "f10a63b996add78c2c7d1f776e7d418d");
  assert.equal(it.server, 129);
  assert.equal(it.direct, "https://i129.fastpic.org/big/2026/1130/8d/f10a63b996add78c2c7d1f776e7d418d.png");
  assert.equal(it.thumb, "https://i129.fastpic.org/thumb/2026/1130/8d/f10a63b996add78c2c7d1f776e7d418d.jpeg");
  assert.equal(it.view, "https://fastpic.org/view/129/2026/1130/f10a63b996add78c2c7d1f776e7d418d.png.html");
  assert.match(it.bbcode_thumb, /^\[URL=.*\[IMG\]https:\/\/i129\.fastpic\.org\/thumb\//);
  assert.match(it.html, /^<a href="https:\/\/fastpic\.org\/view\//);
  assert.ok(it.html.includes('<img src="https://i129.fastpic.org/thumb/'));
  assert.match(it.markdown, /^\[!\[FastPic\.Org\]\(https:\/\/i129\.fastpic\.org\/thumb\//);
});

test("parseSession: multi upload (2 files, real captured page)", () => {
  const html = fs.readFileSync(path.join(__dirname, "fixture-session-multi.html"), "utf8");
  const items = parseSession(html);
  assert.equal(items.length, 2);
  assert.equal(items[0].hash, "c2c411a9fefa3efc6a38c0eb2616fe63");
  assert.equal(items[1].hash, "93d1c57e8bec48201c62de079f24dc43");
  for (const it of items) {
    assert.ok(it.direct && it.thumb && it.view && it.bbcode_thumb && it.bbcode_big && it.html && it.markdown);
  }
});

test("parseMy: my.php list (real captured page)", () => {
  const html = fs.readFileSync(path.join(__dirname, "fixture-my.html"), "utf8");
  const items = parseMy(html);
  assert.equal(items.length, 3);
  assert.deepEqual(items.map((i) => i.hash), [
    "93d1c57e8bec48201c62de079f24dc43",
    "c2c411a9fefa3efc6a38c0eb2616fe63",
    "f10a63b996add78c2c7d1f776e7d418d",
  ]);
  assert.equal(items[0].thumb, "https://i129.fastpic.org/thumb/2026/1130/43/93d1c57e8bec48201c62de079f24dc43.jpeg");
  assert.equal(items[0].view, "https://fastpic.org/view/129/2026/1130/93d1c57e8bec48201c62de079f24dc43.png.html");
});

test("parseSession: empty page -> no items", () => {
  assert.deepEqual(parseSession("<html><body>no pics here</body></html>"), []);
});

test("resolveImageUrl: real image URL resolves", async () => {
  const r = await resolveImageUrl("https://i129.fastpic.org/big/2026/1130/8d/f10a63b996add78c2c7d1f776e7d418d.png");
  assert.equal(r.contentType, "image/png");
  assert.ok(r.url.startsWith("https://i129.fastpic.org/"));
});

test("resolveImageUrl: share/page link is rejected (not silently passed to fastpic)", async () => {
  // share.google redirects to a Google/Britannica page (403 from this VM's IP,
  // HTML from a normal browser) — either way it must NOT reach fastpic as an
  // image URL, and the error must say why.
  await assert.rejects(
    () => resolveImageUrl("https://share.google/uJx8xW3HBbFMpqPZo"),
    (e) => e.status === 400 && (/not a direct image|returned HTTP|redirects to a page/.test(e.message)),
  );
});

test("resolveImageUrl: plain HTML page is rejected as not-an-image", async () => {
  await assert.rejects(
    () => resolveImageUrl("https://example.com/"),
    (e) => /not a direct image/.test(e.message),
  );
});
