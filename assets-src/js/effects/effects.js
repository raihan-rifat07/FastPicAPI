// effects.js — sakura / snow toggle: state, persistence and header UI.
//
// One effect at a time: "off" | "sakura" | "snow". The choice and the
// density (particle count, 20-100) persist in localStorage under
// "fp-effects" and are restored on load. Default is OFF.
//
// The canvas is created here and lives behind the sticky nav (see
// effects.css); it never intercepts input (pointer-events: none).
// prefers-reduced-motion forces the effect off even if a choice was saved.
(function () {
  const STORAGE_KEY = "fp-effects";
  const EFFECTS = ["off", "sakura", "snow"];
  const DENSITY_MIN = 20;
  const DENSITY_MAX = 100;
  const DEFAULTS = { effect: "off", density: 50 };

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null") || {};
      return {
        effect: EFFECTS.includes(saved.effect) ? saved.effect : DEFAULTS.effect,
        density: clampDensity(saved.density),
      };
    } catch {
      return { ...DEFAULTS };
    }
  }

  function clampDensity(n) {
    const v = Number(n);
    if (!Number.isFinite(v)) return DEFAULTS.density;
    return Math.min(DENSITY_MAX, Math.max(DENSITY_MIN, Math.round(v)));
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch { /* storage unavailable (private mode) — effect still works */ }
  }

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const state = loadState();

  // ---- canvas + engine ----
  const canvas = document.createElement("canvas");
  canvas.id = "fx-canvas";
  canvas.className = "fx-canvas";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  const engine = createParticleEngine(canvas);

  function applyEffect() {
    if (state.effect === "sakura") {
      engine.setParticles(spawnPetal, stepParticle, drawPetal, state.density, true);
    } else if (state.effect === "snow") {
      engine.setParticles(spawnFlake, stepParticle, drawFlake, state.density, true);
    } else {
      engine.setParticles(null, null, null, 0, false);
    }
  }

  function setEffect(effect) {
    if (!EFFECTS.includes(effect)) return;
    state.effect = effect;
    saveState(state);
    applyEffect();
    syncMenu();
  }

  function setDensity(n) {
    state.density = clampDensity(n);
    saveState(state);
    if (state.effect !== "off") applyEffect(); // rebuild at the new count
    syncMenu();
  }

  // ---- header menu (markup lives in public/index.html) ----
  const gear = document.getElementById("fx-gear");
  const menu = document.getElementById("fx-menu");
  const densityInput = document.getElementById("fx-density");
  const densityValue = document.getElementById("fx-density-value");
  const reducedNote = document.getElementById("fx-reduced-note");

  function syncMenu() {
    menu.querySelectorAll('input[name="fx-effect"]').forEach((r) => {
      r.checked = r.value === state.effect;
    });
    densityInput.value = String(state.density);
    densityValue.textContent = String(state.density);
    gear.classList.toggle("fx-gear-active", state.effect !== "off");
    gear.setAttribute("aria-label", "Effects" + (state.effect === "off" ? "" : ": " + state.effect));
  }

  function closeMenu() {
    menu.hidden = true;
    gear.setAttribute("aria-expanded", "false");
  }

  gear.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = menu.hidden;
    menu.hidden = !open;
    gear.setAttribute("aria-expanded", String(open));
  });
  menu.addEventListener("click", (e) => e.stopPropagation());
  document.addEventListener("click", closeMenu);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeMenu();
  });
  menu.querySelectorAll('input[name="fx-effect"]').forEach((r) => {
    r.addEventListener("change", () => setEffect(r.value));
  });
  densityInput.addEventListener("input", () => setDensity(densityInput.value));

  if (reducedMotion.matches) {
    // Respect the OS setting: keep the saved choice, but never animate.
    reducedNote.hidden = false;
    menu.querySelectorAll('input[name="fx-effect"]:not([value="off"])').forEach((r) => {
      r.disabled = true;
    });
  } else {
    applyEffect();
  }
  syncMenu();

  // Test/debug hook (also lets the screenshot check drive it without UI).
  window.FastPicEffects = {
    setEffect,
    setDensity,
    getState: () => ({ ...state }),
    isRunning: () => engine.isRunning(),
    count: () => engine.count(),
  };
})();
