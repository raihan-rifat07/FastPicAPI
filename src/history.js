import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FILE = path.join(__dirname, "..", "data", "history.json");
const MAX_ITEMS = 200;

function read() {
  try {
    const parsed = JSON.parse(fs.readFileSync(FILE, "utf8"));
    return Array.isArray(parsed) ? parsed.filter((x) => x && typeof x.hash === "string") : [];
  } catch {
    return [];
  }
}

function write(items) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(items, null, 2));
}

export function listHistory() {
  return read();
}

export function addHistory(entries) {
  const items = read();
  const now = new Date().toISOString();
  for (const e of entries) {
    if (!e.hash) continue;
    if (items.some((x) => x.hash === e.hash)) continue;
    items.unshift({ ...e, uploaded_at: now, source: e.source || "file" });
  }
  write(items.slice(0, MAX_ITEMS));
  return items;
}

export function removeHistory(hash) {
  const items = read().filter((x) => x.hash.toLowerCase() !== hash.toLowerCase());
  write(items);
  return items;
}
