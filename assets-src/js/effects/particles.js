// particles.js — original sakura-petal and snowflake behaviour.
//
// Each particle is a plain object; spawn() creates one just above the
// viewport, step() advances it one frame (fall + wind + sway), draw()
// paints it. Both kinds share the same fall/sway physics with different
// sizes, speeds and shapes, so the engine in engine.js stays generic.
//
// Wind: a slow global gust that drifts back and forth over time, plus a
// per-particle sway (sine of its own phase) so neighbours never move in
// lockstep.
function windAt(t) {
  return Math.sin(t * 0.00035) * 14; // px/s, gusts left/right over ~18s
}

function makeBase(w, h, fallMin, fallMax, sizeMin, sizeMax) {
  return {
    x: Math.random() * w,
    y: -20 - Math.random() * 40,
    size: sizeMin + Math.random() * (sizeMax - sizeMin),
    fall: fallMin + Math.random() * (fallMax - fallMin),
    phase: Math.random() * Math.PI * 2,
    swaySpeed: 0.6 + Math.random() * 1.2,
    swayAmp: 12 + Math.random() * 26,
    rot: Math.random() * Math.PI * 2,
    rotSpeed: (Math.random() - 0.5) * 1.6,
    opacity: 0.55 + Math.random() * 0.45,
    t: Math.random() * 1000, // stagger the sway so the field looks organic
  };
}

function stepParticle(p, dt, w, h) {
  p.t += dt;
  p.y += p.fall * dt;
  // Sway (own sine) + wind (shared gust) both push x; wrap at the edges.
  p.x += (Math.sin(p.phase + p.t * p.swaySpeed) * p.swayAmp + windAt(performance.now())) * dt;
  p.rot += p.rotSpeed * dt;
  if (p.y > h + 24) {
    // Recycle to the top with a fresh x so the density stays constant.
    p.y = -24;
    p.x = Math.random() * w;
  }
  if (p.x < -30) p.x = w + 20;
  else if (p.x > w + 30) p.x = -20;
}

// ---- sakura petal: soft pink, drawn as a notched petal shape ----
function spawnPetal(w, h) {
  const p = makeBase(w, h, 28, 62, 6, 12);
  p.fill = Math.random() < 0.5 ? "#ffb7c9" : "#ffc9d6";
  return p;
}

function drawPetal(ctx, p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);
  ctx.globalAlpha = p.opacity;
  ctx.fillStyle = p.fill;
  const s = p.size;
  // Petal: two quadratic curves meeting at a point, with a small notch.
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.quadraticCurveTo(s * 0.9, -s * 0.2, 0, s);
  ctx.quadraticCurveTo(-s * 0.9, -s * 0.2, 0, -s);
  ctx.fill();
  ctx.restore();
}

// ---- snowflake: white, soft circle with a faint halo ----
function spawnFlake(w, h) {
  const p = makeBase(w, h, 22, 55, 1.5, 4.5);
  p.swayAmp *= 0.6; // snow drifts less sideways than petals
  return p;
}

function drawFlake(ctx, p) {
  ctx.save();
  ctx.globalAlpha = p.opacity;
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "rgba(255,255,255,0.8)";
  ctx.shadowBlur = 4;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
