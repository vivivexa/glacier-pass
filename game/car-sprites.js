// car-sprites.js — the rear-view car artwork: three silhouettes (rally hatch with a tall
// wing, low GT coupe, open-wheel buggy) told apart at a glance, plus boost flames.
// Pure drawing: class data lives in cars.js, nothing here reads game state.

// Draw one car from behind, centred at (x, y) with the tyres resting on y.
// w is the full body width in pixels; steer tilts the body, drift yaws it.
export function drawCarRear(ctx, classId, colors, x, y, w, opts = {}) {
  const steer = opts.steer || 0;
  const drift = opts.drift || 0;
  const bounce = opts.bounce || 0;
  const boost = !!opts.boost;
  const h = w * 0.52;
  ctx.save();
  ctx.translate(x, y + bounce);
  ctx.rotate(steer * 0.05 + drift * 0.22);
  ctx.transform(1, 0, -drift * 0.18, 1, 0, 0);
  // Ground shadow.
  ctx.fillStyle = 'rgba(10,18,30,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.02, w * 0.52, h * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();
  if (classId === 'rally') drawRally(ctx, colors, w, h);
  else if (classId === 'buggy') drawBuggy(ctx, colors, w, h);
  else drawGt(ctx, colors, w, h);
  if (boost) drawBoostFlame(ctx, w, h, opts.timeMs || 0);
  ctx.restore();
}

function wheels(ctx, w, h, ww, wh, spread) {
  ctx.fillStyle = '#14181f';
  const y = -wh;
  ctx.fillRect(-w * spread - ww / 2, y, ww, wh);
  ctx.fillRect(w * spread - ww / 2, y, ww, wh);
  ctx.fillStyle = '#39424f';
  ctx.fillRect(-w * spread - ww * 0.18, y + wh * 0.3, ww * 0.36, wh * 0.4);
  ctx.fillRect(w * spread - ww * 0.18, y + wh * 0.3, ww * 0.36, wh * 0.4);
}

function drawRally(ctx, c, w, h) {
  wheels(ctx, w, h, w * 0.14, h * 0.3, 0.42);
  // Boxy hatch body.
  ctx.fillStyle = c.body;
  roundRect(ctx, -w * 0.46, -h * 0.72, w * 0.92, h * 0.5, w * 0.06);
  ctx.fill();
  ctx.fillStyle = c.dark;
  ctx.fillRect(-w * 0.46, -h * 0.34, w * 0.92, h * 0.12);
  // Cabin and rear glass.
  ctx.fillStyle = c.body;
  roundRect(ctx, -w * 0.34, -h * 1.0, w * 0.68, h * 0.34, w * 0.07);
  ctx.fill();
  ctx.fillStyle = c.glass;
  roundRect(ctx, -w * 0.28, -h * 0.96, w * 0.56, h * 0.22, w * 0.05);
  ctx.fill();
  // Tall rear wing on two uprights — the rally tell.
  ctx.fillStyle = c.dark;
  ctx.fillRect(-w * 0.3, -h * 1.06, w * 0.07, h * 0.14);
  ctx.fillRect(w * 0.23, -h * 1.06, w * 0.07, h * 0.14);
  ctx.fillStyle = c.accent;
  roundRect(ctx, -w * 0.44, -h * 1.16, w * 0.88, h * 0.1, w * 0.03);
  ctx.fill();
  // Mudflaps, stripe, lights, plate.
  ctx.fillStyle = '#14181f';
  ctx.fillRect(-w * 0.5, -h * 0.3, w * 0.1, h * 0.3);
  ctx.fillRect(w * 0.4, -h * 0.3, w * 0.1, h * 0.3);
  ctx.fillStyle = c.accent;
  ctx.fillRect(-w * 0.07, -h * 0.72, w * 0.14, h * 0.5);
  ctx.fillStyle = '#ff2e4d';
  ctx.fillRect(-w * 0.42, -h * 0.52, w * 0.16, h * 0.09);
  ctx.fillRect(w * 0.26, -h * 0.52, w * 0.16, h * 0.09);
  ctx.fillStyle = '#f4f8ff';
  ctx.fillRect(-w * 0.11, -h * 0.3, w * 0.22, h * 0.1);
  exhausts(ctx, w, h, 0.3);
}

function drawGt(ctx, c, w, h) {
  wheels(ctx, w, h, w * 0.16, h * 0.28, 0.43);
  // Low, wide coupe haunches.
  ctx.fillStyle = c.body;
  ctx.beginPath();
  ctx.moveTo(-w * 0.48, -h * 0.22);
  ctx.quadraticCurveTo(-w * 0.5, -h * 0.62, -w * 0.36, -h * 0.66);
  ctx.lineTo(w * 0.36, -h * 0.66);
  ctx.quadraticCurveTo(w * 0.5, -h * 0.62, w * 0.48, -h * 0.22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = c.dark;
  ctx.fillRect(-w * 0.48, -h * 0.3, w * 0.96, h * 0.1);
  // Sloped glasshouse.
  ctx.fillStyle = c.glass;
  ctx.beginPath();
  ctx.moveTo(-w * 0.3, -h * 0.66);
  ctx.quadraticCurveTo(-w * 0.2, -h * 0.94, 0, -h * 0.95);
  ctx.quadraticCurveTo(w * 0.2, -h * 0.94, w * 0.3, -h * 0.66);
  ctx.closePath();
  ctx.fill();
  // Ducktail lip and full-width light bar.
  ctx.fillStyle = c.dark;
  ctx.fillRect(-w * 0.4, -h * 0.72, w * 0.8, h * 0.07);
  ctx.fillStyle = '#ff2e4d';
  ctx.fillRect(-w * 0.44, -h * 0.56, w * 0.88, h * 0.08);
  ctx.fillStyle = c.accent;
  ctx.fillRect(-w * 0.44, -h * 0.44, w * 0.88, h * 0.045);
  ctx.fillStyle = '#f4f8ff';
  ctx.fillRect(-w * 0.1, -h * 0.36, w * 0.2, h * 0.09);
  exhausts(ctx, w, h, 0.36);
}

function drawBuggy(ctx, c, w, h) {
  // Exposed wheels on arms, open cage, spare tyre on the back.
  wheels(ctx, w, h, w * 0.17, h * 0.38, 0.47);
  ctx.strokeStyle = '#14181f';
  ctx.lineWidth = Math.max(2, w * 0.03);
  ctx.beginPath();
  ctx.moveTo(-w * 0.47, -h * 0.3);
  ctx.lineTo(-w * 0.16, -h * 0.42);
  ctx.moveTo(w * 0.47, -h * 0.3);
  ctx.lineTo(w * 0.16, -h * 0.42);
  ctx.stroke();
  ctx.fillStyle = c.body;
  roundRect(ctx, -w * 0.3, -h * 0.58, w * 0.6, h * 0.34, w * 0.05);
  ctx.fill();
  ctx.fillStyle = c.dark;
  ctx.fillRect(-w * 0.3, -h * 0.32, w * 0.6, h * 0.09);
  // Roll cage over an open cockpit.
  ctx.strokeStyle = c.dark;
  ctx.lineWidth = Math.max(2, w * 0.035);
  ctx.beginPath();
  ctx.moveTo(-w * 0.24, -h * 0.58);
  ctx.lineTo(-w * 0.18, -h * 0.98);
  ctx.lineTo(w * 0.18, -h * 0.98);
  ctx.lineTo(w * 0.24, -h * 0.58);
  ctx.moveTo(-w * 0.18, -h * 0.98);
  ctx.lineTo(w * 0.24, -h * 0.58);
  ctx.stroke();
  // Driver helmet.
  ctx.fillStyle = c.accent;
  ctx.beginPath();
  ctx.arc(0, -h * 0.78, w * 0.085, 0, Math.PI * 2);
  ctx.fill();
  // Spare tyre and lights.
  ctx.fillStyle = '#14181f';
  ctx.beginPath();
  ctx.arc(0, -h * 0.44, w * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#39424f';
  ctx.beginPath();
  ctx.arc(0, -h * 0.44, w * 0.045, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff2e4d';
  ctx.fillRect(-w * 0.28, -h * 0.5, w * 0.1, h * 0.07);
  ctx.fillRect(w * 0.18, -h * 0.5, w * 0.1, h * 0.07);
  exhausts(ctx, w, h, 0.2);
}

function exhausts(ctx, w, h, spread) {
  ctx.fillStyle = '#20262f';
  ctx.fillRect(-w * spread - w * 0.035, -h * 0.16, w * 0.07, h * 0.09);
  ctx.fillRect(w * spread - w * 0.035, -h * 0.16, w * 0.07, h * 0.09);
}

function drawBoostFlame(ctx, w, h, timeMs) {
  const flicker = 0.75 + 0.25 * Math.sin(timeMs / 28);
  for (const sx of [-0.3, 0.3]) {
    const fx = w * sx;
    const fy = -h * 0.11;
    const len = h * 0.55 * flicker;
    const grad = ctx.createLinearGradient(fx, fy, fx, fy + len);
    grad.addColorStop(0, '#fff7d6');
    grad.addColorStop(0.35, '#ffb703');
    grad.addColorStop(0.7, '#ff6b00');
    grad.addColorStop(1, 'rgba(255,80,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(fx - w * 0.05, fy);
    ctx.lineTo(fx + w * 0.05, fy);
    ctx.lineTo(fx, fy + len);
    ctx.closePath();
    ctx.fill();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}
