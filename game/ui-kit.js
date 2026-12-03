// ui-kit.js — the shared 2D overlay toolkit: panel shapes, text drawing, the colour
// palette every HUD widget uses, and race-clock formatting. No game state lives here.

export const INK = '#f4f8ff';
export const PANEL = 'rgba(7,13,24,0.74)';
export const PANEL_EDGE = 'rgba(180,220,255,0.35)';
export const ACCENT = '#2fd4c4';
export const GOLD = '#ffd23f';

// A rounded translucent panel with a pale edge; every HUD widget sits on one.
export function panel(ctx, x, y, w, h, r = 14) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function text(ctx, str, x, y, size, color = INK, align = 'left', weight = 800) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// Race clock as m:ss.t, the format the lap panel and results table share.
export function formatTime(ms) {
  const total = Math.max(0, ms / 1000);
  const m = Math.floor(total / 60);
  const s = total - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}
