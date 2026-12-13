// The cloud — port of file-upload-web's Cloud.tsx to a vanilla SVG string.
// Pearl body, an accent liquid that rises inside it (clipped by the
// outline), and an upload-arrow glyph that becomes a check when the batch
// is done. Geometry (path, rim, glyph) is copied from layout.ts:
// three overlapping circles on a flat base, CLOUD_W 170 × CLOUD_H 112.
(function () {
  var NS = (window.FastPicDropzone = window.FastPicDropzone || {});

  var CLOUD_PATH = "M42 110 A30 30 0 1 1 42.05 50 A42 42 0 0 1 124.79 42.01 A34 34 0 0 1 124 110 Z";
  var CLOUD_RIM = "M12 80 A30 30 0 0 1 42.05 50 A42 42 0 0 1 124.79 42.01 A34 34 0 0 1 158 76";
  var ARROW_SHAFT = "M85 85 L85 50";
  var ARROW_HEAD = "M71.5 63 L85 49.5 L98.5 63";
  var CHECK = "M68.5 68 L80 79.5 L102 56.5";
  // Liquid surface height (cloud-local y) for a fill of 0–1, from layout.ts.
  function liquidY(fill) { return 113 - fill * 109; }

  NS.cloudSVG = function (uid) {
    var id = function (s) { return uid + "-" + s; };
    var url = function (s) { return "url(#" + id(s) + ")"; };
    var y0 = liquidY(0);
    return '' +
      '<svg class="fuw-cloud-svg" width="170" height="112" viewBox="0 0 170 112" overflow="visible" aria-hidden="true">' +
      '<defs>' +
      '<clipPath id="' + id("clip") + '"><path d="' + CLOUD_PATH + '"/></clipPath>' +
      '<clipPath id="' + id("above") + '"><rect data-part="glyph-above" x="-10" y="-10" width="190" height="' + (y0 + 10) + '"/></clipPath>' +
      '<clipPath id="' + id("below") + '"><rect data-part="glyph-below" x="-10" y="' + y0 + '" width="190" height="140"/></clipPath>' +
      '<linearGradient id="' + id("body") + '" x1="0" y1="0" x2="0.25" y2="1">' +
      '<stop offset="0" stop-color="#ffffff"/><stop offset="0.55" stop-color="#f3f5fb"/><stop offset="1" stop-color="#d3d9e8"/></linearGradient>' +
      '<linearGradient id="' + id("liquid") + '" x1="0" y1="8" x2="0" y2="112" gradientUnits="userSpaceOnUse">' +
      '<stop offset="0" stop-color="#8db4ff"/><stop offset="0.5" stop-color="#2f66ff"/><stop offset="1" stop-color="#1749d2"/></linearGradient>' +
      '<radialGradient id="' + id("shade") + '" cx="0.36" cy="0.18" r="1.02">' +
      '<stop offset="0.42" stop-color="#0a1446" stop-opacity="0"/><stop offset="1" stop-color="#0a1446" stop-opacity="0.34"/></radialGradient>' +
      '<linearGradient id="' + id("sheen") + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#ffffff" stop-opacity="0.78"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient>' +
      '<radialGradient id="' + id("spec") + '"><stop offset="0" stop-color="#ffffff" stop-opacity="0.95"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="' + id("rim") + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#ffffff" stop-opacity="1"/><stop offset="0.75" stop-color="#ffffff" stop-opacity="0"/></linearGradient>' +
      '<filter id="' + id("soft") + '" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.2"/></filter>' +
      '</defs>' +
      '<g clip-path="' + url("clip") + '">' +
      '<rect x="-6" y="-6" width="182" height="124" fill="' + url("body") + '"/>' +
      '<path data-part="liquid-body" d="M-6 ' + y0 + ' L176 ' + y0 + ' L176 130 L-6 130 Z" fill="' + url("liquid") + '"/>' +
      '<path data-part="liquid-line" d="M-6 ' + y0 + ' L176 ' + y0 + '" fill="none" stroke="#ffffff" stroke-opacity="0.7" stroke-width="1.6"/>' +
      '<rect x="-6" y="-6" width="182" height="124" fill="' + url("shade") + '"/>' +
      '<path d="' + CLOUD_PATH + '" fill="none" stroke="#ffffff" stroke-opacity="0.55" stroke-width="7" filter="' + url("soft") + '"/>' +
      '<ellipse cx="86" cy="114" rx="64" ry="12" fill="#ffffff" opacity="0.45" filter="' + url("soft") + '"/>' +
      '<ellipse cx="82" cy="26" rx="60" ry="23" fill="' + url("sheen") + '" opacity="0.85"/>' +
      '<ellipse cx="60" cy="33" rx="30" ry="12" fill="' + url("spec") + '" opacity="0.9" filter="' + url("soft") + '" transform="rotate(-16 60 33)"/>' +
      '<ellipse cx="51" cy="32" rx="10.5" ry="4.6" fill="#ffffff" opacity="0.95" transform="rotate(-26 51 32)"/>' +
      '<ellipse cx="129" cy="57" rx="9" ry="3.8" fill="#ffffff" opacity="0.6" transform="rotate(30 129 57)"/>' +
      '</g>' +
      '<path d="' + CLOUD_PATH + '" fill="none" stroke="#141c50" stroke-opacity="0.09" stroke-width="1"/>' +
      '<path d="' + CLOUD_RIM + '" fill="none" stroke="' + url("rim") + '" stroke-width="2.2" stroke-linecap="round" transform="translate(0 1)"/>' +
      '<g data-part="glyph">' +
      '<g clip-path="' + url("above") + '"><g fill="none" stroke="#2f66ff" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round">' +
      '<path data-part="arrow" d="' + ARROW_SHAFT + '" pathLength="1"/><path data-part="arrow" d="' + ARROW_HEAD + '" pathLength="1"/>' +
      '<path data-part="check" d="' + CHECK + '" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/></g></g>' +
      '<g clip-path="' + url("below") + '"><g fill="none" stroke="#ffffff" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round">' +
      '<path data-part="arrow" d="' + ARROW_SHAFT + '" pathLength="1"/><path data-part="arrow" d="' + ARROW_HEAD + '" pathLength="1"/>' +
      '<path data-part="check" d="' + CHECK + '" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/></g></g>' +
      '</g></svg>';
  };

  // Move the liquid surface to a fill of 0–1 and swap the glyph to a check
  // when done. Called on every queue change (cheap attribute writes).
  NS.updateCloud = function (root, fill, done) {
    var y = liquidY(Math.max(0, Math.min(1, fill)));
    root.querySelectorAll('[data-part="liquid-body"]').forEach(function (el) {
      el.setAttribute("d", "M-6 " + y + " L176 " + y + " L176 130 L-6 130 Z");
    });
    root.querySelectorAll('[data-part="liquid-line"]').forEach(function (el) {
      el.setAttribute("d", "M-6 " + y + " L176 " + y);
    });
    root.querySelectorAll('[data-part="glyph-above"]').forEach(function (el) {
      el.setAttribute("height", y + 10);
    });
    root.querySelectorAll('[data-part="glyph-below"]').forEach(function (el) {
      el.setAttribute("y", y);
    });
    root.classList.toggle("is-done", !!done);
  };
})();
