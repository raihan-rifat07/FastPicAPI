// ParticleEngine — original zero-dependency canvas loop.
//
// Owns one full-viewport <canvas> and the requestAnimationFrame loop that
// drives it. The particle behaviour itself lives in particles.js; this file
// only handles the frame loop, DPR-aware sizing, and the pause rules:
//
//   - the tab is hidden (document.visibilityState) -> stop ticking, resume
//     automatically when it becomes visible again (no CPU/battery burn
//     in a background tab);
//   - prefers-reduced-motion -> never start at all.
//
// No third-party code, no npm packages.
function createParticleEngine(canvas) {
  const ctx = canvas.getContext("2d");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let rafId = 0;
  let running = false;
  let lastTs = 0;
  let width = 0;
  let height = 0;
  // Callbacks supplied by the caller (see particles.js):
  //   spawn(w, h) -> particle, step(p, dt, w, h), draw(ctx, p)
  let spawn = null;
  let step = null;
  let draw = null;
  let particles = [];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Keep existing particles inside the new viewport instead of
    // respawning them all (avoids a visible flash on resize).
    for (const p of particles) {
      if (p.x > width) p.x = width - 1;
      if (p.y > height) p.y = height - 1;
    }
  }

  function tick(ts) {
    if (!running) return;
    const dt = Math.min((ts - lastTs) / 1000 || 0, 0.05); // clamp tab-switch jumps
    lastTs = ts;
    ctx.clearRect(0, 0, width, height);
    for (const p of particles) {
      step(p, dt, width, height);
      draw(ctx, p);
    }
    rafId = requestAnimationFrame(tick);
  }

  function onVisibility() {
    if (document.hidden) {
      stopLoop();
    } else if (particles.length && !reducedMotion.matches) {
      startLoop();
    }
  }

  function startLoop() {
    if (running || reducedMotion.matches || document.hidden) return;
    running = true;
    lastTs = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  function stopLoop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    ctx.clearRect(0, 0, width, height);
  }

  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", onVisibility);
  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) stopLoop();
    else if (particles.length) startLoop();
  });
  resize();

  return {
    // (Re)build the particle set. count is clamped by the caller.
    // distribute=true scatters particles over the whole viewport so the
    // effect is visible immediately instead of trickling in from the top.
    setParticles(nextSpawn, nextStep, nextDraw, count, distribute) {
      spawn = nextSpawn;
      step = nextStep;
      draw = nextDraw;
      particles = [];
      for (let i = 0; i < count; i++) {
        const p = spawn(width, height);
        if (distribute) p.y = Math.random() * height;
        particles.push(p);
      }
      if (particles.length) startLoop();
      else stopLoop();
    },
    count() { return particles.length; },
    isRunning() { return running; },
  };
}
