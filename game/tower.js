// tower.js — the live position tower: all nine racers ranked with their gap to the
// leader in metres, the player's row highlighted so the fight is always legible.

import { panel, text } from './ui-kit.js';

// Draws the standings rows inside their panel at (x, y); width is fixed by the HUD layout.
export function drawTower(ctx, standings, x, y, w) {
  const towerH = standings.length * 24 + 14;
  panel(ctx, x, y, w, towerH, 12);
  standings.forEach((row, i) => {
    const ry = y + 20 + i * 24;
    if (row.isPlayer) {
      ctx.fillStyle = 'rgba(47,212,196,0.3)';
      ctx.fillRect(x + 6, ry - 10, w - 12, 21);
    }
    text(ctx, `${i + 1}`, x + 18, ry, 16, row.isPlayer ? '#ffffff' : '#9fc0e8', 'left', 900);
    text(ctx, row.name, x + 44, ry, 16, row.isPlayer ? '#ffffff' : '#d7e7fa', 'left', 800);
    text(ctx, row.gapText, x + w - 14, ry, 14, '#9fc0e8', 'right', 700);
  });
}
