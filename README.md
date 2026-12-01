<div align="center">

![FastPicAPI](docs/banner.png)

**FastPic.org guest image hosting — REST API + web UI. No account, no API key.**

[![Node.js](https://img.shields.io/badge/Node.js-20-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![Express](https://img.shields.io/badge/Express-4.21-000000?logo=express&logoColor=white)](https://expressjs.com)
[![Version](https://img.shields.io/badge/version-1.2.0-2f66ff)](https://github.com/raihan-rifat07/FastPicAPI/releases/tag/v1.2.0)
[![No API key](https://img.shields.io/badge/API%20key-not%20required-067647)](#configuration)

[API Reference](#api-reference) · [Quick Start](#quick-start) · [Deploy](#deployment)

</div>

---

## Table of Contents

- [What it does](#what-it-does)
- [Features](#features)
- [Quick Start](#quick-start)
- [API Reference](#api-reference)
- [Upload Response](#upload-response)
- [Architecture](#architecture)
- [How it talks to FastPic](#how-it-talks-to-fastpic)
- [Configuration](#configuration)
- [Deployment](#deployment)
- [Testing](#testing)
- [Limitations & Responsible Use](#limitations--responsible-use)
- [Changelog](#changelog)
- [Contributing](#contributing)

---

## What it does

FastPicAPI is a polished, self-hostable interface and REST API for [FastPic.org](https://fastpic.org), built around its guest-upload workflow. Upload images, generate screenshots, extract video frames, and retrieve shareable image links — without creating a FastPic account or configuring an API key.

Every upload returns direct links plus ready-to-paste BBCode, HTML and Markdown embeds. The web UI mirrors the FastPic workflow (Sfile-style uploader) with Rules, About and FP Uploader pages, a bilingual English/Russian toggle, and persistent uploader settings saved in the browser.

---

## Features

### Uploads

| Feature | Details |
|---|---|
| Computer upload | Up to 30 images per request, drag-and-drop, per-file remove before upload |
| URL upload | Up to 30 images imported directly from image URLs |
| Formats | GIF, JPEG, PNG, WebP, BMP, AVIF, JXL |
| Size limits | 25 MB per computer upload · 10 MB per URL upload |
| Progress | Upload progress shown in the interface |

### FastPic upload options

| Option | Details |
|---|---|
| Preview caption | Size, text, filename, or none |
| Preview size | Configurable, up to 400 px |
| Resize | 150 / 320 / 500 / 640 / 800 px |
| Rotate | 0° / 90° / 180° / 270° |
| Optimize | Convert to JPEG (quality 1–99, default 75) |
| Poster mode | Unrestricted hotlinking |

### Generated links

Every uploaded image returns a direct image URL, thumbnail URL, view page, preview BBCode, full-image BBCode, HTML embed code, Markdown link, and a summary links block.

### Additional tools

| Tool | Details |
|---|---|
| Screenshot from URL | Renders a webpage in headless Chrome and uploads the screenshot |
| Video frame extraction | Extracts a frame from an uploaded video or a direct video URL (FFmpeg) |
| My uploads | Uploads linked to the current browser, kept for one week |
| Delete uploads | Select and delete previously uploaded images |
| Hotlink warning | Dismissible warning for image hotlinking |
| Bilingual UI | English / Russian toggle |

---

## Quick Start

### Requirements

- Node.js 20+
- npm
- Internet access (uploads go to fastpic.org)
- Headless Chrome — only for screenshot capture
- FFmpeg — only for video frame extraction

<details>
<summary><strong>Install & run</strong></summary>

```bash
git clone https://github.com/raihan-rifat07/FastPicAPI.git
cd FastPicAPI
npm install
npm start
```

Open `http://localhost:3000`. The API base is `http://localhost:3000/api/v1`.

```bash
npm test   # parser + resolver tests (see Testing)
```

</details>

---

## API Reference

Base URL: `http://localhost:3000/api/v1`

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/upload` | Upload images from computer (multipart `file[]`) |
| `POST` | `/upload/url` | Upload images from URLs |
| `POST` | `/screenshot` | Capture a webpage screenshot |
| `POST` | `/video-frame` | Extract and upload a video frame |
| `GET` | `/my` | Uploads from the last week (browser session) |
| `POST` | `/delete` | Delete an uploaded image |
| `GET` | `/limits` | Supported formats and limits |
| `GET` | `/hosts` | Upstream host info + endpoint map |
| `GET` | `/system/health` | Health check |

### Upload images

```http
POST /api/v1/upload
Content-Type: multipart/form-data
```

Multipart field `file[]` (max 30 files, 25 MB each). FastPic options can be sent as form fields: `check_thumb`, `thumb_text`, `thumb_size`, `check_orig_resize`, `orig_resize`, `check_orig_rotate`, `orig_rotate`, `check_optimization`, `jpeg_quality`, `check_poster`.

```bash
curl -F "file[]=@photo.jpg" http://localhost:3000/api/v1/upload
```

### Upload from URLs

```http
POST /api/v1/upload/url
Content-Type: application/json
```

```json
{
  "urls": [
    "https://example.com/image1.jpg",
    "https://example.com/image2.png"
  ]
}
```

Optional FastPic upload settings can be supplied alongside the URL list. Max 30 URLs per request, 10 MB per image.

### Capture a screenshot

```http
POST /api/v1/screenshot
Content-Type: application/json
```

```json
{
  "url": "https://example.com",
  "width": 1280,
  "height": 800,
  "fullPage": false
}
```

The server renders the page in headless Chrome and uploads the resulting screenshot. Returns `502` with a clear message when no headless Chrome is installed on the server.

### Extract a video frame

Send a video file as multipart field `video`, or a direct video URL as JSON:

```json
{
  "url": "https://example.com/video.mp4",
  "at": 1
}
```

`at` is the frame time in seconds. The URL must return a `video/*` content type — a share/page link is rejected with `400`.

### Retrieve your uploads

```http
GET /api/v1/my
```

Returns uploads associated with the current browser session. FastPic keeps this list for one week.

### Delete an image

```http
POST /api/v1/delete
Content-Type: application/json
```

```json
{
  "hash": "32-hex-image-id"
}
```

### Limits & hosts

```bash
curl http://localhost:3000/api/v1/limits
curl http://localhost:3000/api/v1/hosts
```

`GET /hosts` returns the upstream host (`fastpic.org`), the auth model ("none — guest upload, cookie identity only"), and a map of every endpoint.

### Health check

```bash
curl http://localhost:3000/api/v1/system/health
```

```json
{ "ok": true, "service": "fastpic-api", "version": "1.2.0", "timestamp": "2026-12-01T00:00:00.000Z" }
```

### Status codes & errors

| Status | Meaning |
|---|---|
| `200` | Success — `{ "ok": true, ... }` |
| `400` | Bad request (no file, bad URL, unsupported format, over the 30-file cap) |
| `413` | File over the 25 MB limit |
| `502` | FastPic upstream failed, or screenshot/video tooling unavailable |
| `500` | Unexpected server error |

All errors share one shape:

```json
{ "ok": false, "error": "no file uploaded (field name is file[])" }
```

---

## Upload Response

Each uploaded image returns an item with these fields:

| Field | Description |
|---|---|
| `hash` | FastPic image identifier |
| `server` | FastPic server information |
| `direct` | Direct image URL |
| `thumb` | Thumbnail URL |
| `view` | Image viewing page |
| `bbcode_thumb` | Preview BBCode |
| `bbcode_big` | Full-image BBCode |
| `html` | HTML embed code |
| `markdown` | Markdown link |
| `filename` | Original filename |

---

## Architecture

```mermaid
flowchart LR
    UI["Web UI<br/>public/index.html<br/>uploader · screenshot · video frame · my uploads"]
    API["Express server<br/>server.js<br/>multer · JSON · static"]
    CORE["src/fastpic.js<br/>upload · parse · delete<br/>session + cookies"]
    CAP["src/capture.js<br/>headless Chrome<br/>FFmpeg"]
    HIST["src/history.js<br/>local upload history"]
    UP["fastpic.org<br/>guest upload protocol<br/>POST /uploadmulti<br/>POST /upload_copy"]

    UI --> API
    API --> CORE
    API --> CAP
    API --> HIST
    CORE --> UP
    CAP --> UP
```

---

## How it talks to FastPic

Protocol verified against the live site on **2026-11-30**. FastPic has no public API — this project maps its guest-upload protocol:

| Upstream endpoint | Purpose |
|---|---|
| `POST /uploadmulti` | File uploads |
| `POST /upload_copy` | Uploads from URLs (`files` field = newline-separated URLs) |

Upload requests send `uploading=1` and `fp=not-loaded`. On success FastPic answers with an empty body and a `Refresh: 0;url=/session/...` header; the session page contains four code inputs per uploaded image, which the parser reads.

Session identity is cookie-based (`fp_n_uid`, `fp_uis`, `fp_sid`). Deletion posts to `/my.php?act=delete` with `pics[<hash>]=on`.

### Internals worth knowing

- **No API key, no account** — guest upload only; identity is the browser cookie jar.
- **Hotlink cap** — images over 512 KB (or 1.164 MP) can only be preview-embedded, not hotlinked directly; the UI warns about this.
- **Screenshot / video frame are server-side tools** — they need Chrome and FFmpeg installed where the server runs (the Docker image includes both).

---

## Configuration

No environment variables are required for the default setup.

| Variable | Default | Description |
|---|---|---|
| `FASTPIC_BASE_URL` | `https://fastpic.org` | FastPic upstream base URL |
| `PORT` | `3000` | Listen port |
| `CHROME_BIN` | — | Path to headless Chrome (set in the Docker image) |

```env
FASTPIC_BASE_URL=https://fastpic.org
```

---

## Deployment

### Render

`render.yaml` is included (Node env, health check `/api/v1/system/health`). Deploy from the Blueprint or create a web service with start command `node server.js`.

> No public live demo is linked here — the Render service for this repo was not reachable when this README was written (checked 2026-12-01). Deploy it yourself with the steps below.

### Docker

The image is based on `node:20-alpine` and bundles FFmpeg + Chromium so screenshot and video-frame features work out of the box.

```bash
docker build -t fastpicapi .
docker run -p 3000:3000 fastpicapi
# open http://localhost:3000
```

---

## Testing

```bash
npm test
```

`test/fastpic.test.js` — **8 tests**, all offline, based on real captured FastPic pages:

- `LIMITS` match the live site (formats, 30 files, 25 MB / 10 MB caps)
- Session parsing: single upload, multi upload (2 files), empty page
- My-uploads list parsing (`my.php`)
- URL resolution: real image URL resolves; share/page links and plain HTML pages are rejected instead of being silently passed to FastPic

---

## Limitations & Responsible Use

- FastPicAPI relies on FastPic.org's guest-upload behavior. If FastPic changes its upload flow, session handling, or deletion endpoint, uploads may break until the parser is updated.
- URL uploads need directly accessible image URLs; share/page links are rejected.
- Screenshot capture depends on headless Chrome; video frame extraction depends on FFmpeg. Both return an honest `502` when the tooling is missing.
- Uploads are tied to a browser session and listed for one week — there is no permanent account or library.
- Only upload images and media you have the right to use. Do not use this to hotlink or re-host content you don't own, and respect FastPic.org's own rules (linked in the UI's Rules page).

---

## Changelog

- **v1.2.0** — Current. Polished Sfile-style UI, sileo toasts, gooey search tabs.
- **v1.1.0** — Polished Sfile-style UI (light bg, blue accent, serif hero).
- **v1.0.0** — Initial release: guest upload protocol, URL upload, screenshot, video frame, my-uploads, delete.

## Roadmap

No public roadmap is published yet. Suggestions and bug reports are welcome as GitHub issues — upstream FastPic changes and parser fixes take priority.

---

## Contributing

1. Fork the repo and create a branch for your change.
2. Keep the UI and the API in sync — every UI action should have a matching API route.
3. Add or update tests in `test/` using real captured FastPic pages, not invented responses.
4. Run `npm test` before opening a pull request.
5. Never commit credentials; the project needs none by design.

---

*FastPicAPI is an independent client for FastPic.org's guest-upload workflow. It is not affiliated with or endorsed by FastPic.org.*
