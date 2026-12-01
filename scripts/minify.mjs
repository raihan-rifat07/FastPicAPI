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

const jsSrc = fs.readFileSync(path.join(root, "assets-src", "js", "app.js"), "utf8");
const js = await minify(jsSrc, { compress: true, mangle: true, format: { comments: false } });
if (js.error) throw js.error;
fs.writeFileSync(path.join(outDir, "app.min.js"), js.code);

const cssSrc = fs.readFileSync(path.join(root, "assets-src", "css", "styles.css"), "utf8");
const css = new CleanCSS({ level: 2 }).minify(cssSrc);
if (css.errors.length) throw new Error(css.errors.join("\n"));
fs.writeFileSync(path.join(outDir, "styles.min.css"), css.styles);

console.log(`minified: app.min.js ${jsSrc.length} -> ${js.code.length} B, styles.min.css ${cssSrc.length} -> ${css.styles.length} B`);
