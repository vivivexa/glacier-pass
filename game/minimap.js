// minimap.js — the circuit map widget: the track outline with every racer plotted on it
// and the start point labelled FINISH, so the race reads at a glance in the corner.

import { ACCENT, GOLD, panel, text } from './ui-kit.js';

// The circuit outline with every racer on it; the start point carries the FINISH label.
export function drawMinimap(ctx, outline, racers, x, y, size, trackName) {
  panel(ctx, x, y, size, size + 30, 14);
  text(ctx, trackName, x + size / 2, y + 16, 15, ACCENT, 'center', 900);
  const pad = 16;
  const box = size - pad * 2;
  const top = y + 30;
  const px = (p) => x + pad + p.x * box;
  const py = (p) => top + p.y * box;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  outline.forEach((p, i) => (i === 0 ? ctx.moveTo(px(p), py(p)) : ctx.lineTo(px(p), py(p))));
  ctx.closePath();
  ctx.strokeStyle = '#0b1524';
  ctx.lineWidth = 11;
  ctx.stroke();
  ctx.strokeStyle = '#f4f8ff';
  ctx.lineWidth = 6;
  ctx.stroke();
  // Start / finish tick and label.
  const s0 = outline[0];
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(px(s0), py(s0), 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#101318';
  ctx.lineWidth = 2;
  ctx.stroke();
  const labelBelow = py(s0) < top + 44;
  text(ctx, 'FINISH', px(s0), py(s0) + (labelBelow ? 18 : -16), 13, GOLD, 'center', 900);
  for (const r of racers) {
    const idx = Math.floor(((r.fraction % 1) + 1) % 1 * (outline.length - 1));
    const p = outline[idx];
    ctx.fillStyle = r.color;
    ctx.beginPath();
    ctx.arc(px(p), py(p), r.isPlayer ? 7 : 5, 0, Math.PI * 2);
    ctx.fill();
    if (r.isPlayer) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
}
