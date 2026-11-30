# FastPicAPI ⚡

**FastPic.org Guest Image Hosting API — Reverse Engineered, No API Key, No Account.**

A polished, self-hostable interface and REST API for [FastPic.org](https://fastpic.org), built around its guest-upload workflow. Upload images, generate screenshots, extract video frames, and retrieve shareable image links — without creating a FastPic account or configuring an API key.

<p align="center">
  **FastPicAPI v1.2.0**
  <br />
  Guest uploads · REST API · Screenshot capture · Video frames
</p>

---

## ✨ Features

### Image Uploads
- **Computer uploads** — Upload up to 30 images simultaneously.
- **URL uploads** — Import up to 30 images directly from image URLs.
- **Drag and drop** — Drop files into the uploader.
- **Per-file controls** — Remove individual files before uploading.
- **Upload progress** — Track upload progress through the interface.
- **Multiple formats** — GIF, JPEG, PNG, WebP, BMP, AVIF and JXL.
- **File size limits** — 25 MB per computer upload and 10 MB per URL upload.

### FastPic Upload Options
- Preview caption: size, text, filename or none.
- Configurable preview size.
- Image resizing from 150 to 800.
- Image rotation.
- Optimize images to JPEG.
- Poster mode for unrestricted hotlinking.

### Generated Links

Every uploaded image can return:

- Direct image URL
- Preview BBCode
- Full-image BBCode
- HTML embed code
- Markdown link
- Summary links block

### Additional Tools
- **Screenshot from URL** — Render a webpage using headless Chrome and upload its screenshot.
- **Video frame extraction** — Extract a frame from an uploaded video or direct video URL using FFmpeg.
- **My uploads** — View uploads associated with the current browser. The site keeps this list for one week.
- **Delete uploads** — Select and delete previously uploaded images.
- **Persistent settings** — Save uploader preferences in the browser.
- **Hotlink warning** — Dismissible warning for image hotlinking.
- **Bilingual interface** — English and Russian language toggle.

### Interface & Documentation
- Sfile-style uploader interface.
- Rules and About pages.
- FP Uploader page.
- Built-in API documentation section.

---

## 🚀 Quick Start

### Requirements

- Node.js
- npm
- Internet connection

### Installation

```bash
git clone <your-repository-url>
cd FastPicAPI
npm install
```

### Start the Server

```bash
npm start
```

The application starts on:

```text
http://localhost:3000
```

### Run Tests

```bash
npm test
```

The project includes 5 parser tests based on real captured FastPic pages.

---

## 📡 REST API

Base URL:

```text
http://localhost:3000/api/v1
```

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/upload` | Upload images from computer |
| `POST` | `/upload/url` | Upload images from URLs |
| `POST` | `/screenshot` | Capture a webpage screenshot |
| `POST` | `/video-frame` | Extract and upload a video frame |
| `GET` | `/my` | Retrieve uploads from the last week |
| `POST` | `/delete` | Delete an uploaded image |
| `GET` | `/limits` | Retrieve supported formats and limits |
| `GET` | `/system/health` | API health check |

### 1. Upload Images

```http
POST /api/v1/upload
Content-Type: multipart/form-data
```

Upload using the `file[]` multipart field, with optional upload settings.

- Maximum 30 images per request.
- Maximum 25 MB per image.

### 2. Upload from URLs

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

Optional FastPic upload settings can be supplied alongside the URL list.

### 3. Capture a Screenshot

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

The server renders the supplied webpage in headless Chrome and uploads the resulting screenshot.

### 4. Extract a Video Frame

Upload a video using multipart form data, or provide a direct video URL.

Example JSON request:

```http
POST /api/v1/video-frame
Content-Type: application/json
```

```json
{
  "url": "https://example.com/video.mp4",
  "at": 1
}
```

The `at` field specifies the frame extraction time in seconds.

### 5. Retrieve Your Uploads

```http
GET /api/v1/my
```

Returns the uploads associated with the current browser session. The FastPic upload list is retained for one week.

### 6. Delete an Image

```http
POST /api/v1/delete
Content-Type: application/json
```

```json
{
  "hash": "32-hex-image-id"
}
```

### 7. Retrieve Upload Limits

```http
GET /api/v1/limits
```

Returns supported formats and upload limits.

### 8. Health Check

```http
GET /api/v1/system/health
```

Use this endpoint to check whether the API service is responding.

---

## 📦 Upload Response

Each uploaded image returns an item with the following fields:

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

## 🔬 Reverse Engineering

FastPicAPI maps the guest-upload protocol used by FastPic.org.

**Protocol verified: November 30, 2026**

### Upload Workflow

FastPic uses two primary upload endpoints:

| Endpoint | Purpose |
|---|---|
| `POST /uploadmulti` | Upload files |
| `POST /upload_copy` | Upload images from URLs |

For URL uploads, the `files` field contains newline-separated image URLs.

The upload requests use the following fields:

```text
uploading=1
fp=not-loaded
```

After a successful upload, FastPic responds with:

```http
HTTP/1.1 200 OK
Refresh: 0;url=/session/...
```

The response body is empty. The generated session page contains four code inputs for each uploaded image.

### Session Identity

FastPic uses browser cookies for session identity:

```text
fp_n_uid
fp_uis
fp_sid
```

### Delete Workflow

Image deletion uses:

```http
POST /my.php?act=delete
```

The image identifier is submitted using:

```text
pics[<hash>]=on
```

For the complete protocol mapping, limits, and verification details, see:

[`fastpic-reverse-engineering.md`](fastpic-reverse-engineering.md)

---

## ⚙️ Configuration

No environment variables are required for the default setup.

| Variable | Default | Description |
|---|---|---|
| `FASTPIC_BASE_URL` | `https://fastpic.org` | FastPic upstream base URL |

Example:

```env
FASTPIC_BASE_URL=https://fastpic.org
```

---

## ☁️ Deployment

FastPicAPI includes deployment configurations for Render and Docker.

### Deploy on Render

The repository includes:

```text
render.yaml
```

The configured health-check endpoint is:

```text
/api/v1/system/health
```

Use the included Render configuration to deploy the Node.js application.

### Run with Docker

The repository also includes a `Dockerfile`.

Build the image:

```bash
docker build -t fastpicapi .
```

Run the container:

```bash
docker run -p 3000:3000 fastpicapi
```

Open:

```text
http://localhost:3000
```

---

## 📁 Project Overview

The project provides three main layers:

```text
FastPicAPI
│
├── Web Interface
│   ├── Image uploader
│   ├── URL uploader
│   ├── Screenshot capture
│   ├── Video frame extraction
│   └── My uploads
│
├── REST API
│   ├── Image upload
│   ├── URL upload
│   ├── Screenshot API
│   ├── Video frame API
│   ├── Upload management
│   └── Health and limits
│
└── FastPic Integration
    ├── Guest upload protocol
    ├── Session handling
    ├── Result parsing
    └── Image deletion
```

---

## 🧪 Testing

Run the included test suite:

```bash
npm test
```

The current test suite contains **5 parser tests** using real captured FastPic pages.

---

## ⚠️ Important Notes

- FastPicAPI relies on FastPic.org's guest-upload behavior.
- No FastPic API key or account is required.
- Upload limits and supported formats are determined by the mapped FastPic behavior.
- URL uploads require accessible image URLs.
- Screenshot capture depends on headless Chrome.
- Video frame extraction depends on FFmpeg.
- Upstream changes to FastPic may affect upload parsing, session handling, or deletion.
- Only upload images and media that you have the right to use.

---

## 📄 License

See the repository's license file for licensing terms.
