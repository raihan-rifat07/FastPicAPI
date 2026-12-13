// Upload queue — port of file-upload-web's useUploadQueue.ts to vanilla JS.
// Validates files, uploads them one at a time (sequential, like the
// source), keeps per-file progress in a Map, and supports retry / remove /
// reset. No animation lives here; the dropzone component renders state.
(function () {
  var NS = (window.FastPicDropzone = window.FastPicDropzone || {});

  function formatSize(bytes) {
    if (bytes >= 1048576) return (bytes / 1048576).toFixed(1) + " MB";
    return Math.max(1, Math.round(bytes / 1024)) + " KB";
  }
  NS.formatSize = formatSize;

  // "1.6 of 4.2 MB" while a file is going up.
  NS.formatSent = function (fraction, bytes) {
    if (bytes >= 1048576) {
      return ((bytes * fraction) / 1048576).toFixed(1) + " of " + (bytes / 1048576).toFixed(1) + " MB";
    }
    return Math.round((bytes * fraction) / 1024) + " of " + Math.max(1, Math.round(bytes / 1024)) + " KB";
  };

  function createQueue(onChange) {
    var items = []; // { id, file, name, size, thumb, status, error, progress, result }
    var progress = new Map(); // id -> 0..1 (read by the renderer)
    var aborts = new Map(); // id -> { aborted, onAbort }
    var nextId = 0;
    var batch = 0; // bumped on reset so stale uploads are ignored
    var phase = "empty"; // empty | uploading | attention | done
    var pumping = false;

    function emit() { if (onChange) onChange(items.slice(), phase); }

    function setPhase(p) {
      if (phase === p) return;
      phase = p;
      emit();
    }

    function patch(id, change) {
      var it = items.find(function (i) { return i.id === id; });
      if (it) Object.assign(it, change);
      emit();
    }

    function settle() {
      if (items.some(function (i) { return i.status === "queued" || i.status === "uploading"; })) return;
      var valid = items.filter(function (i) { return i.status !== "rejected"; });
      if (!valid.length) { setPhase(items.length ? "attention" : "empty"); return; }
      if (valid.some(function (i) { return i.status === "failed"; })) { setPhase("attention"); return; }
      if (phase === "done") return;
      setPhase("done");
    }

    // Upload the next queued file; called after every add / retry / remove.
    function pump(getOptions, onFileDone) {
      if (pumping) return;
      var next = items.find(function (i) { return i.status === "queued"; });
      if (!next) { settle(); return; }
      pumping = true;
      setPhase("uploading");
      var b = batch;
      var abortState = { aborted: false, fns: [], onAbort: function (fn) { this.fns.push(fn); } };
      aborts.set(next.id, abortState);
      progress.set(next.id, 0);
      patch(next.id, { status: "uploading", error: undefined });
      NS.uploadFile(
        next.file,
        getOptions(),
        function (p) { progress.set(next.id, p); emit(); },
        abortState,
      ).then(
        function (result) {
          pumping = false;
          aborts.delete(next.id);
          if (b !== batch) return;
          progress.set(next.id, 1);
          patch(next.id, { status: "done", result: result });
          if (onFileDone) onFileDone(result, next);
          pump(getOptions, onFileDone);
        },
        function (err) {
          pumping = false;
          aborts.delete(next.id);
          if (b !== batch) return;
          if (err && err.code === "aborted") { pump(getOptions, onFileDone); return; }
          patch(next.id, { status: "failed", error: (err && err.message) || "Upload failed" });
          pump(getOptions, onFileDone);
        },
      );
    }

    return {
      get items() { return items; },
      get phase() { return phase; },
      progress: progress,

      // Overall 0–1 progress across valid files (done = 1, in-flight = its
      // fraction). Drives the cloud liquid and the status pill fill.
      overall: function () {
        var valid = items.filter(function (i) { return i.status !== "rejected"; });
        if (!valid.length) return 0;
        var sum = valid.reduce(function (n, i) { return n + (progress.get(i.id) || 0); }, 0);
        return sum / valid.length;
      },

      // Start uploading queued files (called by the Upload button / pill).
      start: function (getOptions, onFileDone) { pump(getOptions, onFileDone); },
      add: function (files) {
        if (phase === "done") this.reset();
        var fresh = [];
        files.forEach(function (file) {
          if (items.some(function (e) { return e.name === file.name && e.size === file.size && e.status !== "rejected"; })) return;
          var id = "f" + ++nextId;
          var validCount = items.filter(function (i) { return i.status !== "rejected"; }).length
            + fresh.filter(function (f) { return f.status !== "rejected"; }).length;
          var error = NS.validateFile(file);
          if (!error && validCount >= NS.MAX_FILES) error = "Only " + NS.MAX_FILES + " files per upload";
          fresh.push({
            id: id, file: file, name: file.name, size: file.size,
            thumb: file.type.indexOf("image/") === 0 ? URL.createObjectURL(file) : null,
            status: error ? "rejected" : "queued", error: error, result: null,
          });
        });
        if (!fresh.length) return fresh;
        items = items.concat(fresh);
        emit();
        if (!fresh.some(function (f) { return f.status === "queued"; })) settle();
        return fresh;
      },

      retry: function (id, getOptions, onFileDone) {
        var target = items.find(function (i) { return i.status === "failed" && (!id || i.id === id); });
        if (!target) return false;
        progress.set(target.id, 0);
        patch(target.id, { status: "queued", error: undefined });
        setPhase("uploading");
        pump(getOptions, onFileDone);
        return true;
      },

      remove: function (id) {
        var abortState = aborts.get(id);
        if (abortState) { abortState.aborted = true; abortState.fns.forEach(function (fn) { fn(); }); }
        aborts.delete(id);
        progress.delete(id);
        var item = items.find(function (i) { return i.id === id; });
        if (item && item.thumb) URL.revokeObjectURL(item.thumb);
        items = items.filter(function (i) { return i.id !== id; });
        emit();
        if (!items.length) { setPhase("empty"); return; }
      },

      reset: function () {
        batch++;
        aborts.forEach(function (a) { a.aborted = true; a.fns.forEach(function (fn) { fn(); }); });
        aborts.clear();
        progress.clear();
        items.forEach(function (i) { if (i.thumb) URL.revokeObjectURL(i.thumb); });
        items = [];
        pumping = false;
        setPhase("empty");
      },
    };
  }
  NS.createQueue = createQueue;
})();
