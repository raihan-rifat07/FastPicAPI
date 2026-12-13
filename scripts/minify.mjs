// Build-time frontend minifier.
//
// Readable source lives in assets-src/ (never served over HTTP). This script
// emits minified bundles into public/dist/, which index.html references.
// Run via `npm run build` (render.yaml buildCommand / Dockerfile) or
// automatically at server boot if dist/ is missing (see server.js).
// No source maps are generated, so no readable source leaks via URL.
import { minify } from "terser";
import CleanCSS from "clean-css";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "public", "dist");
fs.mkdirSync(outDir, { recursive: true });

// Frontend source is split: the FileUploadWeb dropzone port lives in
// assets-src/js/dropzone/ (one file per concern, in dependency order)
// and is concatenated ahead of app.js, which mounts it; its styles in
// assets-src/css/dropzone/ are appended after styles.css so they win
// where they override the old dropzone shell.
const jsParts = [
  "dropzone/upload.js", // real XHR uploader (no mock)
  "dropzone/queue.js", // sequential queue state machine
  "dropzone/cloud.js", // cloud SVG + liquid level
  "dropzone/dropzone.js", // well + rows + pill component
  "effects/engine.js", // zero-dep canvas particle loop (sakura/snow)
  "effects/particles.js", // petal + flake spawn/step/draw
  "effects/effects.js", // effect state, persistence, header toggle
  "app.js",
];
const jsSrc = jsParts
  .map((p) => fs.readFileSync(path.join(root, "assets-src", "js", p), "utf8"))
  .join("\n;\n");
const js = await minify(jsSrc, { compress: true, mangle: true, format: { comments: false } });
if (js.error) throw js.error;
fs.writeFileSync(path.join(outDir, "app.min.js"), js.code);

const cssParts = ["styles.css", "dropzone/dropzone.css", "effects.css"];
const cssSrc = cssParts
  .map((p) => fs.readFileSync(path.join(root, "assets-src", "css", p), "utf8"))
  .join("\n");
const css = new CleanCSS({ level: 2 }).minify(cssSrc);
if (css.errors.length) throw new Error(css.errors.join("\n"));
fs.writeFileSync(path.join(outDir, "styles.min.css"), css.styles);

console.log(`minified: app.min.js ${jsSrc.length} -> ${js.code.length} B, styles.min.css ${cssSrc.length} -> ${css.styles.length} B`);
