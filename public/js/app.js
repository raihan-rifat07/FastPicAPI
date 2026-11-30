const I18N = {
  en: {
    nav_home: "Home", nav_rules: "Rules", nav_about: "About", nav_uploader: "FP Uploader", nav_my: "My uploads",
    upload_title: "Upload", add_field: "[ add field ]", from_pc: "[ from computer ]", from_url: "[ from URL ]",
    view_limits: "[ view limits ]", off_effects: "[ turn off all effects ]",
    limits_formats: "Supported formats:", limits_count: "Maximum number of files per upload:",
    limits_url: "Maximum file size for «from URL» upload:", limits_size: "Maximum size of an uploaded image:",
    limits_preview: "Maximum preview size:",
    limits_hotlink: "If the resulting image is larger than 512 KB or its total pixel count is above 1.164 megapixels, it can be embedded only through the preview link.",
    preview: "Preview", pv_size: "Print image dimensions", pv_caption: "Caption", pv_filename: "Print file name",
    pv_none: "No caption", pv_size_px: "Preview size", pv_height: "by height",
    image: "Image", img_resize: "Resize down to", img_rotate: "Rotate by", img_opt: "Optimize to JPEG",
    img_quality: "quality",
    poster_tip: "Check this if you want the resulting image to be available for hotlinking (without restrictions). The image will be scaled down to fit the limits.",
    upload_btn: "Upload", my_title: "My uploads",
    my_note: "Images uploaded from this browser, kept for a week after upload. Select and delete the ones you no longer need.",
    rules_title: "Rules of use", about_title: "About the service",
  },
  ru: {
    nav_home: "Главная", nav_rules: "Правила", nav_about: "О сервисе", nav_uploader: "FP Uploader", nav_my: "Мои загрузки",
    upload_title: "Загрузка", add_field: "[ добавить поле ]", from_pc: "[ с компьютера ]", from_url: "[ по ссылке ]",
    view_limits: "[ посмотреть ограничения ]", off_effects: "[ отключить все эффекты ]",
    limits_formats: "Поддерживаемые форматы:", limits_count: "Максимальное количество для одновременной загрузки:",
    limits_url: "Максимальный размер файлов для загрузки «по ссылке»:", limits_size: "Максимальный размер загружаемого изображения:",
    limits_preview: "Максимальный размер превью:",
    limits_hotlink: "Если у итогового изображения размер будет больше 512 KB или произведение сторон будет больше 1.164 мегапикселя, то вставить изображение можно будет только через превью ссылки.",
    preview: "Превью", pv_size: "Написать размер изображения", pv_caption: "Надпись", pv_filename: "Написать имя файла",
    pv_none: "Без надписи", pv_size_px: "Размер превью", pv_height: "по высоте",
    image: "Изображение", img_resize: "Уменьшить до", img_rotate: "Повернуть на", img_opt: "Оптимизировать в JPEG",
    img_quality: "качество",
    poster_tip: "Поставьте галочку, если вы хотите получить на выходе изображение, которое будет доступно по хотлинку (без ограничений). Изображение будет уменьшено до определённых лимитов.",
    upload_btn: "Загрузить", my_title: "Мои загрузки",
    my_note: "Изображения, загруженные из этого браузера, хранятся неделю со дня загрузки. Выберите и удалите ненужные.",
    rules_title: "Правила использования сервиса", about_title: "О сервисе",
  },
};

let lang = localStorage.getItem("fp-lang") || "en";
function applyLang() {
  const d = I18N[lang];
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const k = el.dataset.i18n;
    if (d[k]) el.textContent = d[k];
  });
  document.getElementById("lang-en").className = lang === "en" ? "fp-lang-cur" : "fp-lang-alt";
  document.getElementById("lang-ru").className = lang === "ru" ? "fp-lang-cur" : "fp-lang-alt";
  document.getElementById("thumb_text").value = lang === "ru" ? "Увеличить" : "Enlarge";
  document.documentElement.lang = lang;
}
document.getElementById("lang-en").onclick = (e) => { e.preventDefault(); lang = "en"; localStorage.setItem("fp-lang", lang); applyLang(); };
document.getElementById("lang-ru").onclick = (e) => { e.preventDefault(); lang = "ru"; localStorage.setItem("fp-lang", lang); applyLang(); };

let mode = "file"; // file | url
let files = [];
const $ = (s) => document.querySelector(s);
const statusEl = $("#uploadStatus");

function setStatus(msg, kind) {
  statusEl.textContent = msg || "";
  statusEl.className = "status" + (kind ? " " + kind : "");
}

$("#switch_to_copy").onclick = (e) => {
  e.preventDefault(); mode = "url";
  $("#fileInput").style.display = "none"; $("#fileList").style.display = "none";
  $("#urlInputs").style.display = "block";
};
$("#switch_to_upload").onclick = (e) => {
  e.preventDefault(); mode = "file";
  $("#fileInput").style.display = "block"; $("#fileList").style.display = "block";
  $("#urlInputs").style.display = "none";
};
$("#add_field").onclick = (e) => {
  e.preventDefault();
  const inp = document.createElement("input");
  inp.type = "file"; inp.accept = "image/*";
  inp.style.display = "block"; inp.style.margin = "6px auto";
  inp.onchange = () => { if (inp.files[0]) { files.push(inp.files[0]); renderFiles(); } };
  $("#fileInputs").insertBefore(inp, $("#fileList"));
};
$("#fileInput").onchange = (e) => { files = [...e.target.files]; renderFiles(); };
function renderFiles() {
  $("#fileList").innerHTML = files.slice(0, 30).map((f) => `<div>${f.name} — ${(f.size / 1024).toFixed(1)} KB</div>`).join("");
  if (files.length > 30) $("#fileList").innerHTML += `<div>Only the first 30 files will be uploaded.</div>`;
}
$("#limitsToggle").onclick = (e) => {
  e.preventDefault();
  const p = $("#uploadLimits");
  p.style.display = p.style.display === "none" ? "block" : "none";
};
$("#offEffects").onclick = (e) => {
  e.preventDefault();
  document.querySelectorAll('input[name="check_thumb"]')[3].checked = true;
  $("#check_resize").checked = false; $("#check_rotate").checked = false;
  $("#check_opt").checked = false; $("#check_poster").checked = false;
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

function codeRow(label, value) {
  return `<label>${label}</label><div class="code-row"><input type="text" readonly value="${value.replace(/"/g, "&quot;")}"><button class="btn-copy" data-copy="${value.replace(/"/g, "&quot;")}">Copy</button></div>`;
}

function renderResults(data) {
  const box = $("#results");
  box.innerHTML = data.items.map((it) => `
    <div class="picinfo">
      <div class="thumb-row">
        ${it.thumb ? `<a href="${it.view || it.direct}" target="_blank" rel="noreferrer"><img src="${it.thumb}" alt=""></a>` : ""}
        <div class="codes">
          ${codeRow("Direct link", it.direct)}
          ${it.bbcode_thumb ? codeRow("Preview — BBCode", it.bbcode_thumb) : ""}
          ${it.bbcode_big ? codeRow("Full image — BBCode", it.bbcode_big) : ""}
          ${it.markdown ? codeRow("Markdown", it.markdown) : ""}
          ${it.view ? codeRow("View page", it.view) : ""}
        </div>
      </div>
    </div>`).join("");
  box.querySelectorAll(".btn-copy").forEach((b) => {
    b.onclick = async () => {
      await navigator.clipboard.writeText(b.dataset.copy);
      b.textContent = "Copied!";
      setTimeout(() => (b.textContent = "Copy"), 1200);
    };
  });
  // summary links (like fastpic's own summary block)
  const groups = [
    ["Direct links", data.items.map((i) => i.direct).join("\n")],
    ["Preview — BBCode", data.items.map((i) => i.bbcode_thumb || "").filter(Boolean).join(" ")],
    ["Full images — BBCode", data.items.map((i) => i.bbcode_big || "").filter(Boolean).join("\n")],
    ["Markdown", data.items.map((i) => i.markdown || "").filter(Boolean).join("\n")],
  ];
  $("#summaryList").innerHTML = groups.filter(([, v]) => v).map(([name, v]) => `
    <li><b>${name}</b><textarea readonly onclick="this.select()">${v.replace(/</g, "&lt;")}</textarea></li>`).join("");
  $("#summaryLinks").style.display = "block";
  $("#summaryLinks").scrollIntoView({ behavior: "smooth" });
}

$("#uploadButton").onclick = async () => {
  const btn = $("#uploadButton");
  btn.disabled = true;
  setStatus("Uploading…");
  try {
    let res;
    if (mode === "url") {
      const urls = $("#urlTextarea").value.split(/\n+/).map((s) => s.trim()).filter(Boolean);
      if (!urls.length) throw new Error("Enter at least one image URL.");
      res = await fetch("/api/v1/upload/url", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls, ...options() }),
      });
    } else {
      if (!files.length) throw new Error("Choose at least one image file.");
      const form = new FormData();
      files.slice(0, 30).forEach((f) => form.append("file[]", f));
      for (const [k, v] of Object.entries(options())) form.set(k, String(v));
      res = await fetch("/api/v1/upload", { method: "POST", body: form });
    }
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || "Upload failed");
    setStatus(`Uploaded ${data.count} image${data.count > 1 ? "s" : ""}.`, "ok");
    renderResults(data);
    loadMy();
  } catch (e) {
    setStatus(e.message, "error");
  } finally {
    btn.disabled = false;
  }
};

async function loadMy() {
  try {
    const res = await fetch("/api/v1/my");
    const data = await res.json();
    const grid = $("#myGrid");
    if (!data.items.length) { grid.innerHTML = `<p class="muted">No uploads found.</p>`; return; }
    grid.innerHTML = data.items.map((it) => `
      <div class="my-item">
        <div><label><input type="checkbox" class="my-check" data-hash="${it.hash || ""}"> select</label></div>
        <a href="${it.view || it.direct}" target="_blank" rel="noreferrer"><img src="${it.thumb || it.direct}" alt="" loading="lazy"></a>
        <div class="my-links">
          ${it.direct ? `<a href="${it.direct}" target="_blank" rel="noreferrer">direct</a>` : ""}
          ${it.view ? `<a href="${it.view}" target="_blank" rel="noreferrer">view</a>` : ""}
        </div>
      </div>`).join("");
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
  if (!hashes.length) return;
  for (const h of hashes) {
    await fetch("/api/v1/delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ hash: h }) });
  }
  loadMy();
};

applyLang();
loadMy();
