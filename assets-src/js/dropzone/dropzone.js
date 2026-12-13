// Dropzone component — vanilla-JS port of file-upload-web's FileUpload
// (mobile card) + Well (cloud dropzone) + QueueList (queue rows) +
// StatusPill, adapted to FastPic: images only, 30 files, 25 MB each,
// accent #2f66ff (this project's --blue). No React, no GSAP, no mock:
// uploads go through queue.js -> upload.js (real XHR to /api/v1/upload).
//
// Mounted by app.js: FastPicDropzone.mount("#dropzone", hooks). The
// component owns the file list; app.js reads results through hooks.
(function () {
  var NS = (window.FastPicDropzone = window.FastPicDropzone || {});

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // Mini file tile — port of parts.tsx FileTile at row size (32×41, half
  // of the 64×82 tile). Images show their thumbnail; anything else gets a
  // white page with a coloured extension badge.
  function tileHTML(item) {
    var ext = NS.extOf(item.name).toUpperCase().slice(0, 4) || "IMG";
    if (item.thumb) {
      return '<span class="fuw-tile fuw-tile--image"><img src="' + esc(item.thumb) + '" alt="" draggable="false">' +
        '<span class="fuw-ext fuw-ext--glass">' + esc(ext) + "</span></span>";
    }
    return '<span class="fuw-tile"><span class="fuw-fold"></span>' +
      '<span class="fuw-tile-lines"><i></i><i></i><i></i></span>' +
      '<span class="fuw-ext">' + esc(ext) + "</span></span>";
  }

  NS.mount = function (selector, hooks) {
    hooks = hooks || {};
    var root = document.querySelector(selector);
    if (!root) throw new Error("dropzone mount point not found: " + selector);
    root.classList.add("fuw-dropzone");
    root.innerHTML =
      '<div class="fuw" data-phase="empty">' +
      '<div class="fuw-well" role="button" tabindex="0" aria-label="Drop images here, or press Enter to browse">' +
      '<svg class="fuw-ring" aria-hidden="true"><rect data-part="ring" x="1.5" y="1.5" rx="24.5" /></svg>' +
      '<span class="fuw-corner fuw-corner-tl"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>Uploading to FastPic</span>' +
      '<span class="fuw-corner fuw-corner-bl">gif · jpeg · png · webp · bmp · avif · jxl</span>' +
      '<span class="fuw-corner fuw-corner-br">Up to 25 MB each</span>' +
      '<div class="fuw-well-inner">' +
      '<div class="fuw-cloud" data-part="cloud">' + NS.cloudSVG("fuw-cloud") + "</div>" +
      '<div class="fuw-tray" data-part="tray" aria-hidden="true"></div>' +
      '<div class="fuw-hint"><div class="fuw-hint-title" data-part="hint-title" data-i18n="dz_title">Drag &amp; drop images here</div>' +
      '<div class="fuw-hint-sub" data-i18n="dz_browse">or <button type="button" class="fuw-browse" data-part="browse">browse</button> from your device</div></div>' +
      "</div></div>" +
      '<div class="fuw-rows" data-part="rows"></div>' +
      '<button type="button" class="fuw-pill" data-part="pill" aria-label="Browse files"></button>' +
      '<input type="file" id="fileInput" accept="image/*" multiple hidden>' +
      '<div class="fuw-sr" aria-live="polite" data-part="announce"></div>' +
      "</div>";

    var well = root.querySelector(".fuw-well");
    var rowsEl = root.querySelector('[data-part="rows"]');
    var pill = root.querySelector('[data-part="pill"]');
    var hintTitle = root.querySelector('[data-part="hint-title"]');
    var tray = root.querySelector('[data-part="tray"]');
    var cloudBox = root.querySelector('[data-part="cloud"]');
    var input = root.querySelector("#fileInput");
    var announceEl = root.querySelector('[data-part="announce"]');
    var fuw = root.querySelector(".fuw");

    var queue = NS.createQueue(onQueueChange);
    var hover = false;
    var renderedSig = "";
    var waiter = null; // { resolve } for the in-flight uploadAll()
    var announceTimer = 0;

    function announce(msg) {
      announceEl.textContent = msg;
      clearTimeout(announceTimer);
      announceTimer = setTimeout(function () { announceEl.textContent = ""; }, 4000);
    }

    function rowView(item) {
      if (item.status === "rejected") return "rejected";
      if (item.status === "failed") return "failed";
      if (item.status === "done") return "done";
      if (item.status === "uploading") return "uploading";
      return "waiting";
    }

    function metaHTML(item, view) {
      if (view === "waiting") return esc(NS.formatSize(item.size)) + " · Up next";
      if (view === "uploading") {
        var p = queue.progress.get(item.id) || 0;
        return p > 0
          ? '<span data-row-meta="' + item.id + '">' + esc(NS.formatSent(p, item.size)) + "</span>"
          : esc(NS.formatSize(item.size)) + " · Connecting…";
      }
      if (view === "done") return esc(NS.formatSize(item.size)) + " · Uploaded";
      return '<span class="fuw-row-err">' + esc(item.error || "Upload failed") + "</span>";
    }

    function rightHTML(item, view) {
      if (view === "uploading") {
        return '<span class="fuw-pct" data-row-pct="' + item.id + '">0%</span>';
      }
      if (view === "done") {
        return '<span class="fuw-done-dot"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
      }
      if (view === "failed") {
        return '<button type="button" class="fuw-row-btn" data-retry="' + item.id + '">↻ Retry</button>';
      }
      if (view === "rejected") {
        return '<button type="button" class="fuw-icon-btn" data-remove="' + item.id + '" aria-label="Remove ' + esc(item.name) + '"><span class="fuw-alert">!</span></button>';
      }
      return '<button type="button" class="fuw-icon-btn" data-remove="' + item.id + '" aria-label="Remove ' + esc(item.name) + '">✕</button>';
    }

    // Empty state — port of parts.tsx EmptyInfo (FastPic limits).
    function emptyHTML() {
      return '<div class="fuw-empty">' +
        '<div class="fuw-empty-tiles"><span class="fuw-tile fuw-tile--tilt-l"><span class="fuw-fold"></span><span class="fuw-ext">JPG</span></span>' +
        '<span class="fuw-tile fuw-tile--tilt-r"><span class="fuw-fold"></span><span class="fuw-ext">PNG</span></span></div>' +
        '<div class="fuw-empty-title">Photos and images</div>' +
        '<div class="fuw-empty-sub">Up to 25 MB each · <b>30 files</b> at a time</div></div>';
    }

    function renderRows(items) {
      if (!items.length) { rowsEl.innerHTML = emptyHTML(); return; }
      rowsEl.innerHTML = items.map(function (item) {
        var view = rowView(item);
        var p = queue.progress.get(item.id) || 0;
        return '<div class="fuw-row" data-row="' + item.id + '" data-view="' + view + '" style="--p:' + p + '">' +
          '<span class="fuw-mini-tile">' + tileHTML(item) + "</span>" +
          '<div class="fuw-row-main"><div class="fuw-row-name">' + esc(item.name) + "</div>" +
          '<div class="fuw-row-meta">' + metaHTML(item, view) + "</div></div>" +
          '<div class="fuw-row-side">' + rightHTML(item, view) + "</div></div>";
      }).join("");
    }

    // In-place progress updates (no full re-render: XHR fires often).
    function updateProgress(items) {
      items.forEach(function (item) {
        var row = rowsEl.querySelector('[data-row="' + item.id + '"]');
        if (!row) return;
        var p = queue.progress.get(item.id) || 0;
        row.style.setProperty("--p", p);
        var pct = row.querySelector('[data-row-pct="' + item.id + '"]');
        if (pct) pct.textContent = Math.round(p * 100) + "%";
        var meta = row.querySelector('[data-row-meta="' + item.id + '"]');
        if (meta) meta.textContent = NS.formatSent(p, item.size);
      });
    }

    // Status pill — port of parts.tsx StatusPill. Idle: browse / upload;
    // uploading: accent fill grows with overall progress; attention: retry;
    // done: reset. The label is drawn twice (dark over the track, white
    // over the fill) so it inverts exactly where the fill passes.
    function renderPill(items, phase) {
      var valid = items.filter(function (i) { return i.status !== "rejected"; });
      var failed = items.filter(function (i) { return i.status === "failed"; });
      var doneCount = valid.filter(function (i) { return i.status === "done"; }).length;
      var total = queue.overall();
      var label = "Browse files";
      var mode = "idle";
      var pct = "";
      if (phase === "done") {
        mode = "done"; label = "Done";
      } else if (phase === "attention" && failed.length) {
        mode = "attention"; label = failed.length + (failed.length === 1 ? " upload failed" : " uploads failed");
      } else if (phase === "uploading") {
        mode = "uploading";
        label = "Uploading " + Math.min(valid.length, doneCount + 1) + " of " + valid.length;
        pct = Math.round(total * 100) + "%";
      } else if (valid.length) {
        label = "Upload " + valid.length + (valid.length === 1 ? " file" : " files");
      }
      var icon = mode === "done"
        ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>'
        : mode === "attention"
          ? "↻ Retry"
          : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/><path d="M12 11v6"/><path d="M9 14l3-3 3 3"/></svg>';
      var inner = '<span class="fuw-pill-inner">' + icon + "<span>" + esc(label) + "</span>" +
        (pct ? '<span class="fuw-pill-pct" data-part="pill-pct">' + pct + "</span>" : "") + "</span>";
      pill.className = "fuw-pill fuw-pill--" + mode;
      pill.disabled = mode === "uploading";
      pill.setAttribute("aria-label", label);
      pill.style.setProperty("--total", total);
      pill.innerHTML = '<span class="fuw-pill-label">' + inner + "</span>" +
        (mode === "idle" || mode === "done" ? "" : '<span class="fuw-pill-fill"><span class="fuw-pill-label fuw-pill-label--over">' + inner + "</span></span>");
      // The over-label must be exactly pill-wide (not fill-wide) so both
      // labels line up; the fill's overflow clips it as it grows.
      var over = pill.querySelector(".fuw-pill-label--over");
      if (over) over.style.width = pill.clientWidth + "px";
    }

    function renderTray(items) {
      var shown = items.filter(function (i) { return i.status !== "rejected"; }).slice(0, 4);
      tray.innerHTML = shown.map(function (item, i) {
        return '<span class="fuw-tray-tile" style="--rot:' + ([-9, 7, -4, 10][i] || 0) + 'deg;--off:' + (i * 14 - 21) + 'px">' + tileHTML(item) + "</span>";
      }).join("") + (items.length > 4
        ? '<span class="fuw-tray-badge">' + items.length + "</span>" : "");
    }

    function onQueueChange(items, phase) {
      var sig = items.map(function (i) { return i.id + ":" + i.status; }).join("|") + "#" + phase;
      if (sig !== renderedSig) {
        renderedSig = sig;
        renderRows(items);
        renderTray(items);
        fuw.setAttribute("data-phase", phase);
        var valid = items.filter(function (i) { return i.status !== "rejected"; });
        if (phase === "done") {
          hintTitle.textContent = "All files uploaded";
          announce("All files uploaded");
        } else if (phase === "attention") {
          hintTitle.textContent = "Some uploads failed — retry below";
        } else if (items.length && valid.length) {
          hintTitle.textContent = "Uploading files";
        } else if (items.length) {
          hintTitle.textContent = "Nothing to upload";
        } else {
          hintTitle.textContent = hover ? "Release to upload" : "Drag & drop images here";
        }
      }
      updateProgress(items);
      renderPill(items, phase);
      NS.updateCloud(cloudBox, queue.overall(), phase === "done");
      if (hooks.onOverall) hooks.onOverall(queue.overall(), phase);
      // Resolve a waiting uploadAll() once the batch has settled.
      if (waiter && (phase === "done" || phase === "attention")) {
        var w = waiter; waiter = null;
        var doneItems = items.filter(function (i) { return i.status === "done" && i.result; }).map(function (i) { return i.result; });
        w.resolve({
          ok: true, count: doneItems.length, items: doneItems,
          failed: items.filter(function (i) { return i.status === "failed"; }).map(function (i) { return i.error || "Upload failed"; }),
        });
      }
    }

    function getOptions() { return hooks.getOptions ? hooks.getOptions() : {}; }

    function onFileDone(result) {
      if (hooks.onFileDone) hooks.onFileDone(result);
    }

    // ---- browse / drag & drop (port of useUploadFlow's wellProps) ----
    function browse() { input.click(); }
    function setHover(on, count) {
      if (hover === on) return;
      hover = on;
      well.classList.toggle("is-hover", on);
      well.style.setProperty("--wake", on ? 1 : 0);
      if (!queue.items.length) hintTitle.textContent = on ? (count ? "Release to add " + count + (count === 1 ? " file" : " files") : "Release to upload") : "Drag & drop images here";
    }
    // A click anywhere on the well opens the picker (the browse button
    // inside stops propagation so it does not fire twice; if i18n
    // rewrites the button, the click still bubbles here and browses).
    well.addEventListener("click", function () { browse(); });
    root.querySelector('[data-part="browse"]').addEventListener("click", function (e) {
      e.stopPropagation(); browse();
    });
    well.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); browse(); }
    });
    var depth = 0;
    well.addEventListener("dragenter", function (e) {
      if (!e.dataTransfer || Array.prototype.indexOf.call(e.dataTransfer.types, "Files") === -1) return;
      e.preventDefault(); depth++;
      setHover(true, e.dataTransfer.items ? e.dataTransfer.items.length : 0);
    });
    well.addEventListener("dragover", function (e) {
      if (!e.dataTransfer || Array.prototype.indexOf.call(e.dataTransfer.types, "Files") === -1) return;
      e.preventDefault(); e.dataTransfer.dropEffect = "copy";
    });
    well.addEventListener("dragleave", function () {
      depth = Math.max(0, depth - 1);
      if (!depth) setHover(false);
    });
    well.addEventListener("drop", function (e) {
      e.preventDefault(); depth = 0; setHover(false);
      addFiles(Array.from(e.dataTransfer.files || []));
    });
    input.addEventListener("change", function () {
      var list = Array.from(input.files || []);
      input.value = "";
      addFiles(list);
    });

    // ---- queue row buttons (event delegation) ----
    rowsEl.addEventListener("click", function (e) {
      var retryBtn = e.target.closest("[data-retry]");
      if (retryBtn) { queue.retry(retryBtn.getAttribute("data-retry"), getOptions, onFileDone); return; }
      var rmBtn = e.target.closest("[data-remove]");
      if (rmBtn) queue.remove(rmBtn.getAttribute("data-remove"));
    });

    // ---- pill actions ----
    pill.addEventListener("click", function () {
      var phase = queue.phase;
      var valid = queue.items.filter(function (i) { return i.status !== "rejected"; });
      if (phase === "done") { queue.reset(); return; }
      if (phase === "attention") {
        queue.items.filter(function (i) { return i.status === "failed"; })
          .forEach(function (i) { queue.retry(i.id, getOptions, onFileDone); });
        return;
      }
      if (valid.length) {
        var btn = document.getElementById("uploadButton");
        if (btn) btn.click(); // single upload flow, shared with the main button
        return;
      }
      browse();
    });

    function addFiles(fileList) {
      if (!fileList.length) return;
      if (queue.phase === "done") queue.reset();
      var created = queue.add(fileList);
      var ok = created.filter(function (c) { return c.status !== "rejected"; }).length;
      announce(ok + (ok === 1 ? " file" : " files") + " added" +
        (created.length > ok ? ", " + (created.length - ok) + " not allowed" : ""));
    }

    // Initial paint.
    renderRows([]);
    renderPill([], "empty");

    return {
      queue: queue,
      addFiles: addFiles,
      hasFiles: function () {
        return queue.items.some(function (i) { return i.status !== "rejected"; });
      },
      reset: function () { queue.reset(); },
      // Upload everything queued, with real per-file XHR progress.
      // Resolves when the batch settles: { ok, count, items, failed }.
      uploadAll: function () {
        if (!this.hasFiles()) return Promise.reject(new Error("Choose at least one image file."));
        if (waiter) return waiter.promise;
        // A re-click after failures re-queues the failed files first.
        queue.items.filter(function (i) { return i.status === "failed"; })
          .forEach(function (i) { queue.retry(i.id, getOptions, onFileDone); });
        var resolveFn;
        var promise = new Promise(function (resolve) { resolveFn = resolve; });
        waiter = { promise: promise, resolve: resolveFn };
        var queued = queue.items.filter(function (i) { return i.status === "queued"; });
        if (!queued.length && queue.phase !== "uploading") {
          // Nothing left to send (e.g. all already done) — settle at once.
          var w = waiter; waiter = null;
          w.resolve({
            ok: true,
            count: queue.items.filter(function (i) { return i.status === "done"; }).length,
            items: queue.items.filter(function (i) { return i.status === "done" && i.result; }).map(function (i) { return i.result; }),
            failed: [],
          });
          return promise;
        }
        queue.start(getOptions, onFileDone);
        return promise;
      },
    };
  };
})();
