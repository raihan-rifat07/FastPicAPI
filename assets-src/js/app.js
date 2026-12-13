const I18N = {
  en: {
    nav_upload: "Upload", nav_my: "My uploads", nav_rules: "Rules", nav_about: "About", nav_uploader: "FP Uploader",
    nav_cta: "Upload an image", hero_eyebrow: "free image hosting",
    hero_h1a: "Upload an image.", hero_h1b: "Share it anywhere.",
    hero_sub: "FastPic is a specialized host for screenshots, posters and photos you share on forums, blogs and messengers. No account, no API key — pick a file and get a link.",
    badge_noacc: "No account", badge_nokey: "No API key",
    hero_my: "My uploads →", hero_rules: "Rules →",
    upload_title: "Upload", card_note: "up to 30 files",
    from_pc: "From computer", from_url: "From URL", from_shot: "Screenshot", from_video: "Video frame",
    url_note: "Each link must be a direct image (ends in .jpg / .png / .webp …). Share or gallery pages won't work — the server checks each link first and tells you which one isn't an image.",
    shot_hint: "Paste a web page URL — we render it in a browser, take a screenshot and upload that image.",
    shot_full: "Full page",
    video_hint: "Pick a video file, or paste a direct video link — we grab one frame and upload it as an image.",
    video_at: "Frame at (seconds)",
    dz_title: "Drop images here, or click to browse", dz_sub: "gif, jpeg, png, webp, bmp, avif, jxl · max 25 MB each",
    dz_browse: 'or <button type="button" class="fuw-browse" data-part="browse">browse</button> from your device',
    url_hint: "Enter up to 30 links, one per line",
    add_field: "[ add field ]", view_limits: "[ view limits ]", off_effects: "[ turn off all effects ]",
    limits_formats: "Supported formats:", limits_count: "Maximum number of files per upload:",
    limits_url: "Maximum file size for «from URL» upload:", limits_size: "Maximum size of an uploaded image:",
    limits_preview: "Maximum preview size:",
    limits_hotlink: "If the resulting image is larger than 512 KB or its total pixel count is above 1.164 megapixels, it can be embedded only through the preview link.",
    hotlink_warn: "Big images can only be embedded through a preview link — tick Poster below for hotlinking without restrictions.",
    opts_title: "Upload settings",
    preview: "Preview", pv_size: "Print image dimensions", pv_caption: "Caption", pv_filename: "Print file name",
    pv_none: "No caption", pv_size_px: "Preview size", pv_height: "by height",
    image: "Image", img_resize: "Resize down to", img_rotate: "Rotate by", img_opt: "Optimize to JPEG",
    img_quality: "quality",
    poster_tip: "Hotlink without restrictions — the image is scaled down to fit the limits. Not remembered for later uploads.",
    upload_btn: "Upload", summary_title: "Summary links", my_title: "My uploads",
    my_note: "Images uploaded from this browser, kept for a week after upload. Select and delete the ones you no longer need.",
    rules_title: "Rules of use", about_title: "About the service",
    f1t: "Fast by design", f1b: "Built for forums: small files, quick links, and a hotlink limit that keeps pages light.",
    f2t: "Every code you need", f2b: "Direct link, forum BBCode (preview or full image), HTML embed and Markdown — ready to paste.",
    f3t: "Poster mode", f3b: "Need a hotlink without the size limit? Poster scales the image down to the limits and lifts the restriction.",
    f4t: "Your uploads, for a week", f4b: "My uploads lists everything from this browser for 7 days — select and delete in one click.",
  },
  ru: {
    nav_upload: "Загрузка", nav_my: "Мои загрузки", nav_rules: "Правила", nav_about: "О сервисе", nav_uploader: "FP Uploader",
    nav_cta: "Загрузить изображение", hero_eyebrow: "бесплатный хостинг изображений",
    hero_h1a: "Загрузите изображение.", hero_h1b: "Делитесь им везде.",
    hero_sub: "FastPic — узкоспециализированный хостинг скриншотов, постеров и фотографий для форумов, блогов и мессенджеров. Без регистрации и API-ключа — выберите файл и получите ссылку.",
    badge_noacc: "Без регистрации", badge_nokey: "Без API-ключа",
    hero_my: "Мои загрузки →", hero_rules: "Правила →",
    upload_title: "Загрузка", card_note: "до 30 файлов",
    from_pc: "С компьютера", from_url: "По ссылке", from_shot: "Скриншот", from_video: "Кадр из видео",
    url_note: "Каждая ссылка должна быть прямой ссылкой на изображение (оканчивается на .jpg / .png / .webp …). Страницы обмена и галереи не подойдут — сервер сначала проверит каждую ссылку и скажет, какая из них не изображение.",
    shot_hint: "Вставьте ссылку на веб-страницу — мы откроем её в браузере, сделаем скриншот и загрузим его как изображение.",
    shot_full: "Вся страница",
    video_hint: "Выберите видеофайл или вставьте прямую ссылку на видео — мы возьмём один кадр и загрузим его как изображение.",
    video_at: "Кадр на (секундах)",
    dz_title: "Перетащите изображения сюда или нажмите для выбора", dz_sub: "gif, jpeg, png, webp, bmp, avif, jxl · до 25 МБ каждое",
    dz_browse: 'или <button type="button" class="fuw-browse" data-part="browse">выберите</button> на устройстве',
    url_hint: "Введите до 30 ссылок, по одной в строке",
    add_field: "[ добавить поле ]", view_limits: "[ посмотреть ограничения ]", off_effects: "[ отключить все эффекты ]",
    limits_formats: "Поддерживаемые форматы:", limits_count: "Максимальное количество для одновременной загрузки:",
    limits_url: "Максимальный размер файлов для загрузки «по ссылке»:", limits_size: "Максимальный размер загружаемого изображения:",
    limits_preview: "Максимальный размер превью:",
    limits_hotlink: "Если у итогового изображения размер будет больше 512 KB или произведение сторон будет больше 1.164 мегапикселя, то вставить изображение можно будет только через превью ссылки.",
    hotlink_warn: "Большие изображения можно вставить только через превью ссылку — поставьте галочку «Постер» ниже для хотлинка без ограничений.",
    opts_title: "Настройки загрузки",
    preview: "Превью", pv_size: "Написать размер изображения", pv_caption: "Надпись", pv_filename: "Написать имя файла",
    pv_none: "Без надписи", pv_size_px: "Размер превью", pv_height: "по высоте",
    image: "Изображение", img_resize: "Уменьшить до", img_rotate: "Повернуть на", img_opt: "Оптимизировать в JPEG",
    img_quality: "качество",
    poster_tip: "Хотлинк без ограничений — изображение будет уменьшено до лимитов. Не сохраняется для следующих загрузок.",
    upload_btn: "Загрузить", summary_title: "Суммарные коды ссылок", my_title: "Мои загрузки",
    my_note: "Изображения, загруженные из этого браузера, хранятся неделю со дня загрузки. Выберите и удалите ненужные.",
    rules_title: "Правила использования сервиса", about_title: "О сервисе",
    f1t: "Быстрый по задумке", f1b: "Сделан для форумов: маленькие файлы, быстрые ссылки и хотлинк-лимит, который не перегружает страницы.",
    f2t: "Все коды, какие нужны", f2b: "Прямая ссылка, BBCode для форума (превью или полное изображение), HTML-вставка и Markdown — готовы к копированию.",
    f3t: "Режим «Постер»", f3b: "Нужен хотлинк без лимита размера? «Постер» уменьшает изображение до лимитов и снимает ограничение.",
    f4t: "Ваши загрузки — неделю", f4b: "«Мои загрузки» показывают всё из этого браузера за 7 дней — выберите и удалите в один клик.",
  },
};

let lang = localStorage.getItem("fp-lang") || "en";
function applyLang() {
  const d = I18N[lang];
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const k = el.dataset.i18n;
    if (d[k]) el.innerHTML = d[k];
  });
  document.getElementById("lang-en").className = lang === "en" ? "fp-lang-cur" : "fp-lang-alt";
  document.getElementById("lang-ru").className = lang === "ru" ? "fp-lang-cur" : "fp-lang-alt";
  document.getElementById("thumb_text").value = lang === "ru" ? "Увеличить" : "Enlarge";
  document.documentElement.lang = lang;
  // keep the gooey tab labels in the same language (setTabs preserves the active tab)
  if (window.modeTabs) window.modeTabs.setTabs(modeTabLabels());
}
document.getElementById("lang-en").onclick = (e) => { e.preventDefault(); lang = "en"; localStorage.setItem("fp-lang", lang); applyLang(); };
document.getElementById("lang-ru").onclick = (e) => { e.preventDefault(); lang = "ru"; localStorage.setItem("fp-lang", lang); applyLang(); };

// ---- settings persistence (like fastpic's fp_form_param cookie) ----
const SETTINGS_KEY = "fp-settings";
function saveSettings() {
  const o = options();
  localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...o, poster: false }));
}
function loadSettings() {
  try {
    const o = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "null");
    if (!o) return;
    document.querySelector(`input[name="check_thumb"][value="${o.check_thumb}"]`).checked = true;
    document.getElementById("thumb_text").value = o.thumb_text || "Enlarge";
    document.getElementById("thumb_size").value = o.thumb_size || 150;
    document.getElementById("thumb_vertical").checked = !!o.check_thumb_size_vertical;
    document.getElementById("check_resize").checked = !!o.check_orig_resize;
    document.getElementById("orig_resize").value = o.orig_resize || 500;
    document.getElementById("resize_helper").value = String(o.orig_resize || 500);
    document.getElementById("check_rotate").checked = !!o.check_orig_rotate;
    document.getElementById("orig_rotate").value = String(o.orig_rotate ?? 0);
    document.getElementById("check_opt").checked = !!o.check_optimization;
    document.getElementById("jpeg_quality").value = o.jpeg_quality || 75;
  } catch { /* ignore corrupt settings */ }
}
document.querySelectorAll("#upload input, #upload select").forEach((el) => el.addEventListener("change", saveSettings));

// hotlink banner: dismiss once (localStorage), like the site's cookie
if (localStorage.getItem("fp-no-hotlink-msg") === "1") document.getElementById("hotlinkBanner").style.display = "none";
document.getElementById("hotlinkDismiss").onclick = () => {
  localStorage.setItem("fp-no-hotlink-msg", "1");
  document.getElementById("hotlinkBanner").style.display = "none";
};

let mode = "file"; // file | url | shot | video
let myItems = []; // last /api/v1/my payload — the search box filters this
const $ = (s) => document.querySelector(s);
const statusEl = $("#uploadStatus");

function setStatus(msg, kind) {
  statusEl.textContent = msg || "";
  statusEl.className = "status" + (kind ? " " + kind : "");
}

// ---- sileo toasts (window.sileo, /vendor/sileo-toast.js) ----
// theme 'light' gives the dark pill (sileo inverts the theme fill), which
// reads well on this light page. Every toast gets a unique id — the lib
// defaults id to 'sileo-default', so toasts without one replace each other
// instead of stacking.
if (window.sileo) window.sileo.init({ position: "top-right", theme: "light" });
let toastSeq = 0;
function toast(type, title, description) {
  if (!window.sileo) return;
  window.sileo[type]({ title, description, id: "fp-" + Date.now() + "-" + (++toastSeq) });
}

function setMode(m) {
  mode = m;
  for (const [id, mm] of [["switch_to_upload", "file"], ["switch_to_copy", "url"], ["switch_to_shot", "shot"], ["switch_to_video", "video"]]) {
    document.getElementById(id).classList.toggle("active", m === mm);
  }
  $("#dropzone").style.display = m === "file" ? "block" : "none";
  $("#urlInputs").style.display = m === "url" ? "block" : "none";
  $("#shotInputs").style.display = m === "shot" ? "block" : "none";
  $("#videoInputs").style.display = m === "video" ? "block" : "none";
}
$("#switch_to_copy").onclick = (e) => { e.preventDefault(); setMode("url"); };
$("#switch_to_upload").onclick = (e) => { e.preventDefault(); setMode("file"); };
$("#switch_to_shot").onclick = (e) => { e.preventDefault(); setMode("shot"); };
$("#switch_to_video").onclick = (e) => { e.preventDefault(); setMode("video"); };

// ---- gooey search tabs: the real mode switcher ----
// Tabs = the 4 real upload modes (onTabChange switches the real sections
// via setMode). The search input is real too: it live-filters "My uploads"
// below (by direct/view link or hash); Enter jumps to that section.
function modeTabLabels() {
  const d = I18N[lang];
  return [
    { label: d.from_pc, value: "file" },
    { label: d.from_url, value: "url" },
    { label: d.from_shot, value: "shot" },
    { label: d.from_video, value: "video" },
  ];
}
function filterMyUploads(q) {
  const query = (q || "").trim().toLowerCase();
  if (!myItems.length) return;
  if (!query) { renderMy(myItems); return; }
  const hits = myItems.filter((it) =>
    [it.direct, it.view, it.hash, it.filename].filter(Boolean).join(" ").toLowerCase().includes(query));
  renderMy(hits, `No uploads match “${q.trim()}”.`);
}
if (window.GooeySearchTabs) {
  window.modeTabs = GooeySearchTabs.mount("#modeSearchTabs", {
    tabs: modeTabLabels(),
    placeholder: "Search my uploads…",
    preset: "smooth",
    gooey: true,
    gooeyIntensity: 0.5,
    theme: "light",
    searchPosition: "left",
    onTabChange: (value) => setMode(value),
    onChange: (value) => filterMyUploads(value),
    onSearch: (value) => {
      filterMyUploads(value);
      document.getElementById("my").scrollIntoView({ behavior: "smooth" });
    },
  });
}
$("#add_field").onclick = (e) => {
  e.preventDefault();
  const inp = document.createElement("input");
  inp.type = "file"; inp.accept = "image/*";
  inp.style.cssText = "display:block;margin:8px auto";
  inp.onchange = () => { if (inp.files[0]) dropzone.addFiles([inp.files[0]]); };
  $("#dropzone").appendChild(inp);
};

// ---- FileUploadWeb dropzone port (assets-src/js/dropzone/) ----
// The component owns the file queue and uploads each file with real XHR
// progress (POST /api/v1/upload). lastResults accumulates per-file results
// so a Retry after a partial failure appends to the same results block.
let lastResults = null;
const dropzone = FastPicDropzone.mount("#dropzone", {
  getOptions: () => options(),
  onOverall: (p) => {
    const prog = document.getElementById("progress");
    if (prog && prog.style.display !== "none") {
      document.getElementById("progressBar").style.width = `${30 + p * 60}%`;
    }
  },
  onFileDone: (item) => {
    if (!lastResults) lastResults = { ok: true, count: 0, items: [] };
    if (!lastResults.items.some((i) => i.direct === item.direct)) {
      lastResults.items.push(item);
      lastResults.count = lastResults.items.length;
    }
    renderResults(lastResults, false);
    setStatus(`Uploaded ${lastResults.count} image${lastResults.count > 1 ? "s" : ""}.`, "ok");
  },
});
$("#limitsToggle").onclick = (e) => {
  e.preventDefault();
  const p = $("#uploadLimits");
  p.style.display = p.style.display === "none" ? "block" : "none";
};
$("#offEffects").onclick = (e) => {
  e.preventDefault();
  document.querySelector('input[name="check_thumb"][value="no"]').checked = true;
  $("#check_resize").checked = false; $("#check_rotate").checked = false;
  $("#check_opt").checked = false; $("#check_poster").checked = false;
  saveSettings();
};
$("#resize_helper").onchange = (e) => { $("#orig_resize").value = e.target.value; };

function options() {
  return {
    check_thumb: document.querySelector('input[name="check_thumb"]:checked').value,
    thumb_text: $("#thumb_text").value,
    thumb_size: $("#thumb_size").value,
    check_thumb_size_vertical: $("#thumb_vertical").checked,
    check_orig_resize: $("#check_resize").checked,
    orig_resize: $("#orig_resize").value,
    check_orig_rotate: $("#check_rotate").checked,
    orig_rotate: $("#orig_rotate").value,
    check_optimization: $("#check_opt").checked,
    jpeg_quality: $("#jpeg_quality").value,
    check_poster: $("#check_poster").checked,
  };
}

function esc(s) { return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

function codeRow(label, value) {
  if (!value) return "";
  return `<label>${label}</label><div class="code-row"><input type="text" readonly value="${esc(value)}"><button class="btn-copy" data-copy="${esc(value)}">Copy</button></div>`;
}

function renderResults(data, scroll = true) {
  const box = $("#results");
  box.innerHTML = data.items.map((it) => `
    <div class="picinfo">
      ${it.filename ? `<h3>${esc(it.filename)}</h3>` : ""}
      <div class="thumb-row">
        ${it.thumb ? `<a href="${it.view || it.direct}" target="_blank" rel="noreferrer"><img src="${it.thumb}" alt=""></a>` : ""}
        <div class="codes">
          ${codeRow("Direct link", it.direct)}
          ${codeRow("Preview — BBCode", it.bbcode_thumb)}
          ${codeRow("Full image — BBCode", it.bbcode_big)}
          ${codeRow("HTML embed", it.html)}
          ${codeRow("Markdown", it.markdown)}
          ${codeRow("View page", it.view)}
        </div>
      </div>
    </div>`).join("");
  box.querySelectorAll(".btn-copy").forEach((b) => {
    b.onclick = async () => {
      try {
        await navigator.clipboard.writeText(b.dataset.copy);
        b.textContent = "Copied!";
        toast("success", "Link copied", "Copied to clipboard.");
      } catch {
        toast("error", "Copy failed", "Your browser blocked clipboard access — select the text manually.");
      }
      setTimeout(() => (b.textContent = "Copy"), 1200);
    };
  });
  const groups = [
    ["Direct links", data.items.map((i) => i.direct).join("\n")],
    ["Preview — BBCode", data.items.map((i) => i.bbcode_thumb || "").filter(Boolean).join(" ")],
    ["Full images — BBCode", data.items.map((i) => i.bbcode_big || "").filter(Boolean).join("\n")],
    ["HTML embeds", data.items.map((i) => i.html || "").filter(Boolean).join("\n")],
    ["Markdown", data.items.map((i) => i.markdown || "").filter(Boolean).join("\n")],
  ];
  $("#summaryList").innerHTML = groups.filter(([, v]) => v).map(([name, v]) => `
    <li><b>${name}</b><textarea readonly onclick="this.select()">${esc(v)}</textarea></li>`).join("");
  $("#summaryLinks").style.display = "block";
  if (scroll) $("#results").scrollIntoView({ behavior: "smooth" });
}

$("#uploadButton").onclick = async () => {
  const btn = $("#uploadButton");
  btn.disabled = true;
  const bar = $("#progressBar");
  $("#progress").style.display = "block";
  bar.style.width = "30%";
  setStatus("Uploading…");
  const modeTitles = {
    file: ["Uploading…", "Upload failed", "Uploaded"],
    url: ["Uploading…", "Upload failed", "Uploaded"],
    shot: ["Taking screenshot…", "Screenshot failed", "Screenshot uploaded"],
    video: ["Grabbing video frame…", "Video frame failed", "Video frame uploaded"],
  };
  const [loadingTitle, failTitle, okTitle] = modeTitles[mode];
  const loadingId = "fp-loading-" + Date.now();
  if (window.sileo) window.sileo.show({ type: "loading", title: loadingTitle, duration: null, id: loadingId });
  try {
    let res;
    if (mode === "shot") {
      const url = $("#shotUrl").value.trim();
      if (!url) throw new Error("Enter a page URL to screenshot.");
      res = await fetch("/api/v1/screenshot", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, width: $("#shotWidth").value, height: $("#shotHeight").value, fullPage: $("#shotFull").checked, ...options() }),
      });
    } else if (mode === "video") {
      const form = new FormData();
      const vf = $("#videoInput").files[0];
      if (vf) form.append("video", vf);
      const vu = $("#videoUrl").value.trim();
      if (vu) form.set("url", vu);
      const at = $("#videoAt").value.trim();
      if (at) form.set("at", at);
      for (const [k, v] of Object.entries(options())) form.set(k, String(v));
      if (!vf && !vu) throw new Error("Choose a video file or paste a video URL.");
      res = await fetch("/api/v1/video-frame", { method: "POST", body: form });
    } else if (mode === "url") {
      const urls = $("#urlTextarea").value.split(/\n+/).map((s) => s.trim()).filter(Boolean);
      if (!urls.length) throw new Error("Enter at least one image URL.");
      res = await fetch("/api/v1/upload/url", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls, ...options() }),
      });
    } else {
      // File mode: the dropzone uploads one file at a time with real XHR
      // progress (see assets-src/js/dropzone/). A fresh click starts a
      // fresh results block; per-file results stream in via onFileDone.
      if (!dropzone.hasFiles()) throw new Error("Choose at least one image file.");
      lastResults = null;
      const data = await dropzone.uploadAll();
      if (!data.count) throw new Error(data.failed[0] || "Upload failed");
      lastResults = { ok: true, count: data.count, items: data.items };
      res = { ok: true, json: async () => lastResults };
    }
    bar.style.width = "80%";
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || "Upload failed");
    bar.style.width = "100%";
    setStatus(`Uploaded ${data.count} image${data.count > 1 ? "s" : ""}.`, "ok");
    toast("success", `${okTitle} — ${data.count} image${data.count > 1 ? "s" : ""}`, data.items[0]?.direct || "");
    renderResults(data);
    loadMy();
  } catch (e) {
    setStatus(e.message, "error");
    toast("error", failTitle, e.message);
  } finally {
    if (window.sileo) window.sileo.dismiss(loadingId);
    btn.disabled = false;
    setTimeout(() => { $("#progress").style.display = "none"; bar.style.width = "0"; }, 600);
  }
};

function renderMy(items, emptyMsg) {
  const grid = $("#myGrid");
  if (!items.length) { grid.innerHTML = `<p class="muted">${emptyMsg || "No uploads found."}</p>`; return; }
  grid.innerHTML = items.map((it) => `
    <div class="my-item">
      <div><label><input type="checkbox" class="my-check" data-hash="${it.hash || ""}"> select</label></div>
      <a href="${it.view || it.direct}" target="_blank" rel="noreferrer"><img src="${it.thumb || it.direct}" alt="" loading="lazy"></a>
      <div class="my-links">
        ${it.direct ? `<a href="${it.direct}" target="_blank" rel="noreferrer">direct</a>` : ""}
        ${it.view ? `<a href="${it.view}" target="_blank" rel="noreferrer">view</a>` : ""}
      </div>
    </div>`).join("");
}

async function loadMy() {
  try {
    const res = await fetch("/api/v1/my");
    const data = await res.json();
    myItems = data.items || [];
    renderMy(myItems);
  } catch {
    $("#myGrid").innerHTML = `<p class="muted">Could not load My uploads.</p>`;
  }
}
$("#refresh_my").onclick = (e) => { e.preventDefault(); loadMy(); };
$("#check_all").onclick = (e) => { e.preventDefault(); document.querySelectorAll(".my-check").forEach((c) => (c.checked = true)); };
$("#uncheck_all").onclick = (e) => { e.preventDefault(); document.querySelectorAll(".my-check").forEach((c) => (c.checked = false)); };
$("#delete_checked").onclick = async (e) => {
  e.preventDefault();
  const hashes = [...document.querySelectorAll(".my-check:checked")].map((c) => c.dataset.hash).filter(Boolean);
  if (!hashes.length) {
    toast("warning", "Nothing selected", "Tick the uploads you want to delete first.");
    return;
  }
  for (const h of hashes) {
    await fetch("/api/v1/delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ hash: h }) });
  }
  toast("success", `Deleted ${hashes.length} upload${hashes.length > 1 ? "s" : ""}`, "");
  loadMy();
};

applyLang();
loadSettings();
loadMy();
