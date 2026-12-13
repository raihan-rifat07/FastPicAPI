// Real uploader for the FastPic dropzone — port of file-upload-web's
// lib/upload.ts, with the mock replaced by a real XMLHttpRequest POST to
// this project's own endpoint (POST /api/v1/upload, multipart file[]).
// fetch() cannot report upload progress; XHR upload.onprogress can.
(function () {
  var NS = (window.FastPicDropzone = window.FastPicDropzone || {});

  // FastPic limits (mirror src/fastpic.js LIMITS + server.js validation).
  NS.MAX_BYTES = 25 * 1024 * 1024; // 25 MB per image
  NS.MAX_FILES = 30;
  NS.FORMATS = ["gif", "jpeg", "jpg", "png", "webp", "bmp", "avif", "jxl"];
  NS.ACCEPT = "image/*";

  function UploadError(message, code) {
    var e = new Error(message);
    e.name = "UploadError";
    e.code = code || "failed";
    return e;
  }
  NS.UploadError = UploadError;

  function extOf(name) {
    return (name.split(".").pop() || "").toLowerCase();
  }
  NS.extOf = extOf;

  // Client-side validation, same rules the server enforces (extension +
  // size). Returns an error string, or null when the file may upload.
  NS.validateFile = function (file) {
    var ext = extOf(file.name);
    if (NS.FORMATS.indexOf(ext) === -1) {
      return "Unsupported format ." + (ext || "?") + " — allowed: " + NS.FORMATS.join(", ");
    }
    if (file.size > NS.MAX_BYTES) {
      return "Too large · " + (file.size / 1048576).toFixed(0) + " MB (max 25 MB)";
    }
    if (file.size === 0) return "Empty file";
    return null;
  };

  // Upload one file. onProgress receives a 0–1 fraction from the real
  // XHR upload stream. Resolves with the server's per-image item
  // ({ direct, thumb, view, bbcode_*, html, markdown, hash, ... }).
  // signal is { aborted, onAbort(fn) } from the queue; aborting the XHR
  // rejects with code "aborted".
  NS.uploadFile = function (file, options, onProgress, signal) {
    return new Promise(function (resolve, reject) {
      var form = new FormData();
      form.append("file[]", file);
      Object.keys(options || {}).forEach(function (k) {
        form.set(k, String(options[k]));
      });

      var xhr = new XMLHttpRequest();
      var settled = false;
      function fail(err) {
        if (settled) return;
        settled = true;
        reject(err);
      }
      function done(value) {
        if (settled) return;
        settled = true;
        resolve(value);
      }

      xhr.open("POST", "/api/v1/upload");
      xhr.timeout = 120000;
      xhr.upload.onprogress = function (e) {
        if (e.lengthComputable && e.total > 0) onProgress(e.loaded / e.total);
      };
      xhr.onload = function () {
        var data = null;
        try { data = JSON.parse(xhr.responseText); } catch (err) { /* fall through */ }
        if (xhr.status >= 200 && xhr.status < 300 && data && data.ok && data.items && data.items.length) {
          var item = data.items[0];
          item.filename = file.name;
          onProgress(1);
          done(item);
        } else {
          fail(UploadError((data && data.error) || ("Upload failed (HTTP " + xhr.status + ")"), "failed"));
        }
      };
      xhr.onerror = function () { fail(UploadError("Connection lost", "connection_lost")); };
      xhr.ontimeout = function () { fail(UploadError("Upload timed out", "connection_lost")); };
      xhr.onabort = function () { fail(UploadError("Upload cancelled", "aborted")); };
      if (signal) {
        if (signal.aborted) { xhr.abort(); return; }
        signal.onAbort(function () { xhr.abort(); });
      }
      xhr.send(form);
    });
  };
})();
