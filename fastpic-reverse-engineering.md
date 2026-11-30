# FastPicAPI v1.2.0 — fastpic.org full reverse engineering

## v1.2.0 changes (2026-11-30)

User-reported bugs + new capture features:

- **Black form fields fixed** — on the user's phone/browser (dark mode) every text input, select and textarea rendered black with white text. Root cause: the CSS never set a background/color on form controls, so the browser's dark-mode defaults took over. Fixed with `color-scheme: light` on `:root` + explicit `background:#fff; color:#10131a` on all inputs/selects/textareas. Verified in the browser: computed colors are now white bg / dark text on all controls.
- **"No session link" error fixed + explained** — the user pasted `https://share.google/uJx8xW3HBbFMpqPZo` into From URL. Traced live: share.google 302s to `google.com/share.google?q=…` → 301 to `britannica.com/topic/Pinterest` (a web page, not an image; from this VM it answers 403). Fastpic silently returns its home page for a non-image URL, so the app used to show the cryptic "no session link" error. Now the server **resolves + validates every URL first** (`src/fastpic.js: resolveImageUrl` — follows redirects, checks `content-type: image/*`, checks the 10 MB limit) and returns a plain error ("that link is not a direct image — it returns … use a direct image link, not a share or gallery page"). A real image URL still uploads fine (verified). One real bug caught by the tests: `fetchWithTimeout` forced `redirect:"manual"`, which overrode the caller's `redirect:"follow"` and made `res.url` an object — fixed by letting callers pass `redirect`.
- **Screenshot from URL (new)** — `POST /api/v1/screenshot { url, width?, height?, fullPage?, waitMs? }` renders the page in headless Chrome (`CHROME_BIN` env, auto-detected; on Render add a Chrome binary or set it) and uploads the PNG to fastpic. New "Screenshot" mode tab in the UI (width/height/full-page controls). Verified live against a local page (VM browser can't reach the internet): screenshot uploaded, direct link returned; also via the UI.
- **Video frame (new)** — `POST /api/v1/video-frame` takes a video file (multipart `video`, up to 250 MB) or a direct video URL (`{ url, at? }`), extracts one frame with ffmpeg (default: middle of the video, max 10 s) and uploads it as JPEG. New "Video frame" mode tab in the UI. Verified live with a generated 3 s test video (frame at 1 s → direct link) and via the UI.
- Render note: screenshot needs a Chrome/Chromium binary on the server (`CHROME_BIN` env), video frame needs ffmpeg (`FFMPEG_BIN`/`FFPROBE_BIN` env). Both endpoints return a clear 502 when the tool is missing instead of crashing.

## v1.1.0

## v1.1.0 changes (2026-11-30)

Re-probed the site for missed features and polished the UI Sfile-style:

- **HTML embed code was missing** — the session page actually gives **5** code inputs per image, not 4: Direct, BBCode preview, BBCode big, **HTML** (`<a href="view"><img src="thumb">`), Markdown. The parser missed it twice: first it stepped 4 inputs (HTML uses single quotes), then the `<input>` tag regex broke on the `>` inside the embed value. Fixed with a quote-aware tag matcher; tests updated. `html` is now in every item + in the summary links.
- **Filename on result cards** — the site shows the file name above each image's codes; the API now returns `filename` (file uploads) or the URL basename (from-URL uploads).
- **Settings persistence** — the site saves upload settings in a `fp_form_param` cookie (Poster deliberately excluded, resize flag lives only for the session); this UI now saves them in localStorage the same way (Poster excluded too). Verified: resize survives a reload.
- **Hotlink warning** — the site shows a dismissible hotlink warning; added as a dismissible banner (localStorage, like the site's cookie).
- **UI rebuilt Sfile-style** — glass sticky nav, serif hero ("Upload an image. *Share it anywhere.*"), badges, upload card with drag & drop, mode pill tabs, progress bar, per-file remove, feature cards. All fastpic features kept (EN/RU, add field, from computer/URL, limits, turn off all effects, all Preview/Image options, summary links, My uploads, Rules, About, FP Uploader, API docs).
- **v2 / albums checked again** — `/ui/new` still 302s guests back to `/` even with guest cookies; registration + albums need an account, so they are out of scope for a no-key guest build (noted as a limit).

## v1.0.0

**Stack:** Node.js 20 / Express 4 / multer (no DB, no API key, no account)
**Live probe:** 2026-11-30, logged out, guest only
**Verified:** `npm test` 5/5 · live server: file upload, from-URL upload, My uploads, delete, UI upload (Playwright desktop + mobile, 0 page errors)

## What fastpic.org is

FastPic is a Russian image host for forums — screenshots, posters, photos. No registration in the classic version; identity is cookie-based (`fp_n_uid`, `fp_uis`, `fp_sid`). A new v2 exists behind `/ui/new` but it just 302s back to `/` for guests.

## Pages mapped

| Page | What it does |
|---|---|
| `/` (home, `?lang=en` / `?lang=ru`) | Upload form + Preview/Image settings + limits |
| `/uploadmulti` | File upload endpoint (POST multipart) |
| `/upload_copy` | From-URL upload endpoint (POST multipart, `files` field) |
| `/session/YYYY/MMDD/<id>.html` | Upload result page (4 code inputs per image) |
| `/view/<server>/<date>/<hash>.ext.html` | Image view page (interstitial, "Go to image" link) |
| `/my.php` | My uploads — thumbnails of this browser identity, 1-week window |
| `/my.php?act=delete` | Delete selected images (POST `pics[<hash>]=on`) |
| `/rules`, `/about`, `/fpuploader` | Rules (ed. 2026-08-04), about, FP Uploader desktop app |
| `/ads` | Advertising page |

## Upload protocol (verified live)

**File upload — `POST /uploadmulti`, multipart:**
- `file[]` × N (max 30, max 25 MB each; formats gif, jpeg, png, webp, bmp, avif, jxl)
- `uploading=1`, `fp=not-loaded` (fingerprint field; the site fills it with FingerprintJS — `not-loaded` works fine)
- Options (all optional, same names as the form):
  - `check_thumb=size|text|filename|no` — preview caption; `thumb_text` (default "Enlarge"), `thumb_size` (default 150, max 400), `check_thumb_size_vertical=1`
  - `check_orig_resize=1` + `orig_resize` (150/320/500/640/800) + `res_select` (same value)
  - `check_orig_rotate=1` + `orig_rotate` (0/90/180/270)
  - `check_optimization=on` + `jpeg_quality` (default 75)
  - `check_poster=on` — hotlink without restrictions; image is scaled down to the limits
- **Response: `200` with an EMPTY body + `Refresh: 0;url=/session/2026/1130/<id>.html`.** Follow the refresh header (do not let the client follow redirects — there is no 302).

**From-URL upload — `POST /upload_copy`, multipart:**
- `files` = newline-separated image URLs (max 10 MB per URL, max 30 links)
- Same `uploading`/`fp`/options fields. Same empty-200 + `Refresh` response.
- Wrong field name (`url`, `link`, `url[]`, `links`) is silently ignored — the site returns the home page again with no session link. The real field is `files`, discovered in the homepage's inline `switch_to_copy` handler.

**Result page — `GET /session/...`:**
Each image gets 4 `<input>` code fields, in order:
1. Direct big URL — `https://i<server>.fastpic.org/big/<date>/<xx>/<hash>.<ext>`
2. Preview BBCode — `[URL=<view>][IMG]<thumb>[/IMG][/URL]`
3. Full-image BBCode — same with the big URL
4. Markdown — `[![FastPic.Org](<thumb>)](<view>)`

Thumb URL: `https://i<server>.fastpic.org/thumb/<date>/<xx>/<hash>.jpeg` (always JPEG).
View page: `https://fastpic.org/view/<server>/<date>/<hash>.<ext>.html`.
Image id: 32-hex hash. `big/` path is `<YYYY>/<MMDD>/<first-2-hex-of-hash>/`.

**My uploads — `GET /my.php`:**
Thumbnails + view links for this cookie identity, with checkboxes `pics[<hash>]`. Kept for **1 week** after upload.

**Delete — `POST /my.php?act=delete`, `pics[<hash>]=on`:** 302 back to my.php; the item disappears from the list. The direct image URL returns 404 shortly after (CDN cache lag ~20 s — verified: 200 right after delete, 404 after 20 s).

**Cookies:** homepage sets `fp_n_uid` (HttpOnly) + `fp_uis`; upload sets `fp_sid`. All three must be sent on later calls (my.php, delete).

## Limits (from the live limits block)

- Formats: gif, jpeg, png, webp, bmp, avif, jxl
- Max 30 files per upload · max 25 MB per image · max 10 MB for from-URL
- Max preview size: 400 px
- **Hotlink limit:** if the result is larger than **512 KB** or above **1.164 megapixels**, it can only be embedded through the preview link. The **Poster** checkbox lifts this (image is scaled down to the limits).

## What this project adds (API + UI)

UI is a rebuild of fastpic.org's own look (light `#f4f4f7` page, white container, same navbar, same fieldsets, same `[ add field ] / [ from computer ] / [ from URL ]` toggles, same limits block, same result code boxes + summary-links textareas) with EN/RU toggle.

| Endpoint | What it does |
|---|---|
| `POST /api/v1/upload` | multipart `file[]` (≤30) + options → `{ count, sessionUrl, items[] }` |
| `POST /api/v1/upload/url` | `{"urls": [...]}` + options → same shape |
| `GET /api/v1/my` | live my.php merged with local history (full links) |
| `POST /api/v1/delete` | `{"hash": "32-hex"}` → verifies the item is really gone |
| `GET /api/v1/limits` | limits & formats |
| `GET /api/v1/hosts` | host info + endpoint list |
| `GET /api/v1/system/health` | health check |

Each item: `{ hash, server, direct, thumb, view, bbcode_thumb, bbcode_big, markdown }`.
Local history is kept in `data/history.json` (max 200) so My uploads shows full links even after the 1-week live window passes.

## Live verification (2026-11-30, local server port 3301)

- File upload (2 PNGs, caption "Enlarge", resize 500, Poster): **2 items** — direct/thumb/view/BBCode/Markdown all correct. Direct image GET 200. (Note: with Poster on, fastpic re-encoded the PNGs as `.jpeg` — real site behavior.)
- From-URL upload (re-upload of a fastpic direct URL): **1 item, new hash** — no dedupe collapse.
- My uploads: **3 items** merged (live + history).
- Delete via API: `{"ok":true,"deleted":true}`; item gone from My uploads; direct URL 404 after ~20 s CDN lag.
- Validation: `.txt` upload → 400, bad hash → 400, empty URL list → 400.
- Playwright UI: desktop 1280×800 + mobile 390×844 — upload from the UI works (result direct link + summary links shown), My uploads grid renders, **0 page errors**. (VM headless browser cannot reach external hosts at all, so thumbnails show as broken in screenshots only — curl/Node and real browsers load them fine.)

## Files

- `src/fastpic.js` — protocol client (cookie jar, upload, from-URL, session parser, my.php parser, delete)
- `src/history.js` — local upload history store
- `server.js` — Express API
- `public/` — fastpic-style UI (EN/RU toggle, upload, results, My uploads, Rules, About, FP Uploader, API docs)
- `test/fastpic.test.js` — 5 parser tests against real captured pages (`test/fixture-*.html`)
- `render.yaml`, `Dockerfile`, `.env.example`

## Known limits

- No account/album features — the new v2 (`/ui/new`) needs registration and 302s guests back to `/`.
- My uploads only covers the last week (site limit); older uploads stay in local history only.
- Delete needs the image to be in this server's cookie identity (uploads made through this API).
- Docker build unverified.

## Run

```bash
npm install
npm start            # :3000
npm test             # parser tests (5)
```
