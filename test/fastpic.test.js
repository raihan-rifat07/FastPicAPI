import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseSession, parseMy, LIMITS, resolveImageUrl } from "../src/fastpic.js";
import { isBlockedIp, assertPublicHostname, fetchGuarded, SsrfError } from "../src/ssrf.js";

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

test("resolveImageUrl: real image URL resolves", async (t) => {
  let r;
  try {
    r = await resolveImageUrl("https://i129.fastpic.org/big/2026/1130/8d/f10a63b996add78c2c7d1f776e7d418d.png");
  } catch (e) {
    // This VM's egress proxy fakes ALL DNS to 198.18/15, so the SSRF guard
    // (correctly) rejects every hostname here. Live fetch is untestable in
    // the VM; on Render (real DNS) this test runs for real.
    if (/non-public address/.test(e.message)) { t.skip("VM fake-DNS (198.18/15) — live fetch untestable here"); return; }
    throw e;
  }
  assert.equal(r.contentType, "image/png");
  assert.ok(r.url.startsWith("https://i129.fastpic.org/"));
});

test("resolveImageUrl: share/page link is rejected (not silently passed to fastpic)", async () => {
  // share.google redirects to a Google/Britannica page (403 from this VM's IP,
  // HTML from a normal browser) — either way it must NOT reach fastpic as an
  // image URL, and the error must say why. In this VM the SSRF guard rejects
  // even earlier (fake DNS -> non-public address); that 400 is also correct.
  await assert.rejects(
    () => resolveImageUrl("https://share.google/uJx8xW3HBbFMpqPZo"),
    (e) => e.status === 400 && (/not a direct image|returned HTTP|redirects to a page|non-public address|could not resolve/.test(e.message)),
  );
});

test("resolveImageUrl: plain HTML page is rejected as not-an-image", async () => {
  await assert.rejects(
    () => resolveImageUrl("https://example.com/"),
    (e) => /not a direct image|non-public address|could not resolve/.test(e.message),
  );
});

// --- SSRF guard (2026-12-04 fix) ---

test("isBlockedIp: private/loopback/link-local/reserved -> true, public -> false", () => {
  for (const ip of ["127.0.0.1", "10.0.0.5", "172.16.0.1", "192.168.1.1", "169.254.169.254",
    "::1", "fe80::1", "fc00::1", "::ffff:127.0.0.1", "0.0.0.0"]) {
    assert.equal(isBlockedIp(ip), true, ip);
  }
  for (const ip of ["8.8.8.8", "1.1.1.1", "93.184.216.34"]) {
    assert.equal(isBlockedIp(ip), false, ip);
  }
});

test("assertPublicHostname('localhost') rejects", async () => {
  await assert.rejects(() => assertPublicHostname("localhost"), SsrfError);
});

test("fetchGuarded('http://169.254.169.254/') rejects before any network call to the target", async () => {
  await assert.rejects(
    () => fetchGuarded("http://169.254.169.254/", { maxBytes: 1024 }),
    (e) => e instanceof SsrfError && /not a public address/.test(e.message),
  );
});

test("resolveImageUrl('file:///etc/passwd') rejects (non-http scheme)", async () => {
  await assert.rejects(
    () => resolveImageUrl("file:///etc/passwd"),
    (e) => e.status === 400 && /only http\(s\)/.test(e.message),
  );
});

test("fetchGuarded: redirect + streaming cap + redirect-to-private blocked (stubbed fetch)", async () => {
  const origFetch = globalThis.fetch;
  try {
    let calls = 0;
    globalThis.fetch = async () => {
      calls++;
      if (calls === 1) return new Response(null, { status: 302, headers: { location: "http://93.184.216.34/final" } });
      return new Response("hello-image-bytes", { status: 200, headers: { "content-type": "image/png" } });
    };
    const r = await fetchGuarded("http://8.8.8.8/start", { maxBytes: 1024 });
    assert.equal(r.contentType, "image/png");
    assert.equal(r.finalUrl, "http://93.184.216.34/final");
    assert.equal(r.buffer.toString(), "hello-image-bytes");

    // Oversize body -> 400 mid-stream, never fully buffered past the cap.
    globalThis.fetch = async () => new Response("x".repeat(2000), { status: 200, headers: { "content-type": "image/png" } });
    await assert.rejects(
      () => fetchGuarded("http://8.8.8.8/big", { maxBytes: 1000 }),
      (e) => e instanceof SsrfError && /over the .* MB limit/.test(e.message),
    );

    // Redirect hop to a private IP is re-validated and blocked.
    globalThis.fetch = async () => new Response(null, { status: 302, headers: { location: "http://127.0.0.1/x" } });
    await assert.rejects(
      () => fetchGuarded("http://8.8.8.8/r", { maxBytes: 1000 }),
      (e) => e instanceof SsrfError && /not a public address/.test(e.message),
    );
  } finally {
    globalThis.fetch = origFetch;
  }
});
