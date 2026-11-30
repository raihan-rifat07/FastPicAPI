# FastPicAPI v1.2.0

FastPic (fastpic.org) guest image hosting — full reverse engineering, **no API key, no account**. Polished Sfile-style UI, EN/RU toggle.

## What it does

- **Upload from computer** — up to 30 images at once (gif, jpeg, png, webp, bmp, avif, jxl; max 25 MB each)
- **Upload from URL** — paste up to 30 image links (max 10 MB each)
- **All fastpic options** — preview caption (size/text/filename/none), preview size, resize (150–800), rotate, optimize to JPEG, **Poster** (hotlink without restrictions)
- **Result codes per image** — direct link, preview BBCode, full-image BBCode, **HTML embed**, Markdown + summary links block (like the site)
- **Drag & drop** upload, per-file remove, progress bar, settings saved in the browser (like the site's cookie), dismissible hotlink warning
- **Screenshot from URL** — paste a page URL, we render it in headless Chrome and upload the screenshot
- **Video frame** — upload a video (or paste a direct video link), we grab one frame with ffmpeg and upload it
- **My uploads** — your uploads from this browser (site keeps the list 1 week), select & delete
- **Rules / About / FP Uploader** pages, API docs section

## API

```
POST /api/v1/upload        multipart file[] (max 30) + options
POST /api/v1/upload/url    {"urls": ["https://..."], ...options}
POST /api/v1/screenshot    {"url": "https://...", "width": 1280, "height": 800, "fullPage": false}
POST /api/v1/video-frame   multipart video file, or {"url": "https://...mp4", "at": 1}
GET  /api/v1/my            my uploads (last week)
POST /api/v1/delete        {"hash": "32-hex image id"}
GET  /api/v1/limits        limits & formats
GET  /api/v1/system/health health check
```

Each uploaded item: `{ hash, server, direct, thumb, view, bbcode_thumb, bbcode_big, html, markdown, filename }`.

## How fastpic works (mapped live 2026-11-30)

`POST /uploadmulti` (files) or `POST /upload_copy` (field `files` = newline-separated URLs) with `uploading=1`, `fp=not-loaded` and the option fields → **200 empty body + `Refresh: 0;url=/session/...`** → the session page holds 4 code inputs per image. Identity is cookie-based (`fp_n_uid`, `fp_uis`, `fp_sid`). Delete is `POST /my.php?act=delete` with `pics[<hash>]=on`.

Full protocol, limits and verification: see [`fastpic-reverse-engineering.md`](fastpic-reverse-engineering.md).

## Run

```bash
npm install
npm start   # :3000
npm test    # 5 parser tests on real captured pages
```

Deploy: `render.yaml` (Node, health check `/api/v1/system/health`) or `Dockerfile` included. No env vars required (`FASTPIC_BASE_URL` defaults to `https://fastpic.org`).
