// hud.js — the overlay screens composed from the ui-kit widgets: the in-race HUD (lap,
// position, speed gauge, boost meter, pedals, start lights, plus the minimap and tower
// widgets), the title and track/car select screens, pause, and the results podium.

import { ACCENT, GOLD, INK, PANEL_EDGE, formatTime, panel, text } from './ui-kit.js';
import { drawMinimap } from './minimap.js';
import { drawTower } from './tower.js';
import { drawCarRear } from './car-sprites.js';
import { pedalZones } from './input.js';

export function drawHud(ctx, state) {
  const { width, height } = state;
  // Lap and position, big enough to read on a thumbnail.
  panel(ctx, 18, 16, 238, 118, 14);
  text(ctx, `LAP ${Math.min(state.lap, state.totalLaps)}/${state.totalLaps}`, 36, 52, 44, INK, 'left', 900);
  text(ctx, `POS ${state.pos}/${state.fieldSize}`, 36, 98, 32, GOLD, 'left', 900);
  text(ctx, formatTime(state.raceTimeMs), 238, 98, 22, '#bcd8f5', 'right', 700);
  // Position tower.
  drawTower(ctx, state.standings, 18, 146, 238);
  // Minimap, top right.
  drawMinimap(ctx, state.outline, state.mapRacers, width - 248, 16, 230, state.trackName);
  // Speed gauge, bottom right: a huge number with an arc, clear of the pedals below.
  const gx = width - 140;
  const gy = height - 208;
  panel(ctx, gx - 106, gy - 76, 222, 152, 16);
  ctx.beginPath();
  ctx.arc(gx, gy + 8, 62, Math.PI * 0.75, Math.PI * 2.25);
  ctx.strokeStyle = 'rgba(180,220,255,0.25)';
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(gx, gy + 8, 62, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * Math.min(1, state.speedKmh / 240));
  ctx.strokeStyle = state.boosting ? '#ff6b00' : ACCENT;
  ctx.lineWidth = 10;
  ctx.stroke();
  text(ctx, `${state.speedKmh}`, gx, gy + 2, 56, INK, 'center', 900);
  text(ctx, 'km/h', gx, gy + 40, 18, '#bcd8f5', 'center', 800);
  // Boost meter, bottom left above the pedals.
  panel(ctx, 18, height - 168, 252, 40, 10);
  text(ctx, 'BOOST', 30, height - 148, 16, state.boosting ? '#ff6b00' : ACCENT, 'left', 900);
  ctx.fillStyle = 'rgba(180,220,255,0.2)';
  ctx.fillRect(96, height - 156, 160, 16);
  ctx.fillStyle = state.boosting ? '#ff6b00' : GOLD;
  ctx.fillRect(96, height - 156, 160 * Math.min(1, state.boostMeter / 100), 16);
  // Centre message (checkpoint, lap, final lap).
  if (state.message) {
    const alpha = Math.min(1, state.messageT / 0.4, (2.2 - state.messageT) / 0.5 + 0.2);
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    text(ctx, state.message, width / 2, 92, 46, GOLD, 'center', 900);
    ctx.globalAlpha = 1;
  }
  if (state.wrongWay) text(ctx, 'WRONG WAY', width / 2, 150, 34, '#ff2e4d', 'center', 900);
  drawPedals(ctx, state);
  if (state.countdown !== null && state.countdown !== undefined) drawStartLights(ctx, state);
}

function drawPedals(ctx, state) {
  const zones = pedalZones(state.width, state.height);
  for (const z of zones) {
    const active = state.pedalActive && state.pedalActive[z.id];
    ctx.fillStyle = active ? 'rgba(47,212,196,0.55)' : 'rgba(7,13,24,0.5)';
    ctx.strokeStyle = PANEL_EDGE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(z.x, z.y, z.w, z.h, 14);
    ctx.fill();
    ctx.stroke();
    text(ctx, z.label, z.x + z.w / 2, z.y + z.h / 2, z.label.length > 2 ? 17 : 30, INK, 'center', 900);
  }
}

export function drawStartLights(ctx, state) {
  const { width } = state;
  const lit = state.countdown; // 0..3 reds lit, 4 = green GO
  panel(ctx, width / 2 - 170, 120, 340, 120, 16);
  for (let i = 0; i < 3; i++) {
    const cx = width / 2 - 90 + i * 90;
    ctx.beginPath();
    ctx.arc(cx, 168, 30, 0, Math.PI * 2);
    ctx.fillStyle = lit === 4 ? '#2ee66b' : i < lit ? '#ff2e4d' : 'rgba(180,220,255,0.18)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  text(ctx, lit === 4 ? 'GO!' : `${4 - lit}`, width / 2, 218, 30, lit === 4 ? '#2ee66b' : INK, 'center', 900);
}

export function drawTitle(ctx, state) {
  const { width, height } = state;
  ctx.fillStyle = 'rgba(5,10,20,0.34)';
  ctx.fillRect(0, 0, width, height);
  text(ctx, 'GLACIER PASS', width / 2, 150, 104, '#ffffff', 'center', 900);
  text(ctx, 'a racing game', width / 2, 214, 34, ACCENT, 'center', 700);
  text(ctx, 'Three alpine circuits · nine racers · drift to charge your boost', width / 2, 262, 22, '#d7e7fa', 'center', 700);
  panel(ctx, width / 2 - 320, 310, 640, 170, 16);
  text(ctx, 'PRESS ENTER TO RACE', width / 2, 348, 30, GOLD, 'center', 900);
  const lines = [
    'Arrows / WASD — drive      SPACE — drift (charges boost)',
    'SHIFT — nitro      P — pause      R — restart      M — mute',
    'Brake early for the yellow chevrons. Snowbanks drag — stay on the road!',
  ];
  lines.forEach((l, i) => text(ctx, l, width / 2, 392 + i * 30, 18, '#d7e7fa', 'center', 700));
  text(ctx, 'Championship points: 25 · 18 · 15 · 12 · 10 · 8 · 6 · 4 · 2', width / 2, 528, 18, '#9fc0e8', 'center', 700);
}

function statBar(ctx, x, y, w, label, value) {
  text(ctx, label, x, y, 14, '#9fc0e8', 'left', 800);
  ctx.fillStyle = 'rgba(180,220,255,0.2)';
  ctx.fillRect(x + 44, y - 6, w, 12);
  ctx.fillStyle = ACCENT;
  ctx.fillRect(x + 44, y - 6, w * Math.max(0.05, Math.min(1, value)), 12);
}

export function drawSelect(ctx, state) {
  const { width, height } = state;
  ctx.fillStyle = 'rgba(5,10,20,0.55)';
  ctx.fillRect(0, 0, width, height);
  text(ctx, 'CHOOSE YOUR RACE', width / 2, 48, 44, '#ffffff', 'center', 900);
  text(ctx, '◀ ▶ track      ▲ ▼ car      ENTER — start race', width / 2, 84, 19, '#bcd8f5', 'center', 700);
  // Track cards.
  const cardW = 392;
  const cardH = 252;
  const startX = (width - cardW * 3 - 32) / 2;
  state.tracks.forEach((track, i) => {
    const x = startX + i * (cardW + 16);
    const y = 112;
    panel(ctx, x, y, cardW, cardH, 16);
    if (i === state.selectedTrack) {
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(x, y, cardW, cardH, 16);
      ctx.stroke();
    }
    text(ctx, track.name, x + cardW / 2, y + 30, 27, i === state.selectedTrack ? GOLD : INK, 'center', 900);
    // Miniature circuit preview.
    const outline = state.outlines[i];
    const bx = x + 96;
    const by = y + 52;
    const bs = 150;
    ctx.beginPath();
    outline.forEach((p, j) => (j === 0 ? ctx.moveTo(bx + p.x * bs, by + p.y * bs) : ctx.lineTo(bx + p.x * bs, by + p.y * bs)));
    ctx.closePath();
    ctx.strokeStyle = '#0b1524';
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.strokeStyle = '#f4f8ff';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(bx + outline[0].x * bs, by + outline[0].y * bs, 5, 0, Math.PI * 2);
    ctx.fill();
    // Biome swatches.
    const pal = track.palette;
    [pal.skyMid, pal.lake, pal.tree, pal.rumbleA].forEach((c, j) => {
      ctx.fillStyle = c;
      ctx.fillRect(x + 268 + j * 26, y + 60, 20, 20);
    });
    text(ctx, track.tagline, x + cardW / 2, y + 196, 15, '#d7e7fa', 'center', 700);
    text(ctx, `${state.trackMeters[i]} m · ${track.laps} laps · 9 racers`, x + cardW / 2, y + 224, 16, '#9fc0e8', 'center', 800);
  });
  // Car cards.
  const carY = 388;
  const carH = 226;
  state.cars.forEach((car, i) => {
    const x = startX + i * (cardW + 16);
    panel(ctx, x, carY, cardW, carH, 16);
    if (i === state.selectedCar) {
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(x, carY, cardW, carH, 16);
      ctx.stroke();
    }
    drawCarRear(ctx, car.id, car.colors, x + cardW / 2, carY + 118, 190, {});
    text(ctx, car.name, x + cardW / 2, carY + 140, 24, i === state.selectedCar ? GOLD : INK, 'center', 900);
    statBar(ctx, x + 40, carY + 168, 120, 'SPD', car.topSpeed / 1.15);
    statBar(ctx, x + 40, carY + 190, 120, 'ACC', car.accel / 1.2);
    statBar(ctx, x + 220, carY + 168, 120, 'GRP', car.grip / 1.2);
    statBar(ctx, x + 220, carY + 190, 120, 'DRF', car.driftCharge / 1.5);
    text(ctx, car.blurb, x + cardW / 2, carY + 212, 13.5, '#d7e7fa', 'center', 700);
  });
  text(ctx, 'ENTER — START RACE', width / 2, height - 30, 26, GOLD, 'center', 900);
}

export function drawPause(ctx, state) {
  const { width, height } = state;
  ctx.fillStyle = 'rgba(5,10,20,0.62)';
  ctx.fillRect(0, 0, width, height);
  panel(ctx, width / 2 - 240, height / 2 - 150, 480, 300, 18);
  text(ctx, 'PAUSED', width / 2, height / 2 - 96, 48, '#ffffff', 'center', 900);
  const lines = ['P — resume', 'R — restart race', 'ENTER — back to track select', 'M — mute'];
  lines.forEach((l, i) => text(ctx, l, width / 2, height / 2 - 30 + i * 38, 22, '#d7e7fa', 'center', 800));
}

export function drawResults(ctx, state) {
  const { width, height } = state;
  ctx.fillStyle = 'rgba(5,10,20,0.64)';
  ctx.fillRect(0, 0, width, height);
  text(ctx, 'RACE RESULTS', width / 2, 54, 48, '#ffffff', 'center', 900);
  text(ctx, state.resultsTitle, width / 2, 96, 22, ACCENT, 'center', 800);
  // Podium, left.
  const rows = state.results;
  const podium = [rows[1], rows[0], rows[2]].filter(Boolean);
  const heights = [120, 180, 88];
  const places = [2, 1, 3];
  const baseY = 540;
  podium.forEach((row, i) => {
    const x = 120 + i * 180;
    const h = heights[i];
    ctx.fillStyle = places[i] === 1 ? GOLD : places[i] === 2 ? '#c9d6e8' : '#e0a878';
    ctx.fillRect(x, baseY - h, 150, h);
    text(ctx, `${places[i]}`, x + 75, baseY - h / 2, 54, '#101318', 'center', 900);
    drawCarRear(ctx, row.classId, row.colors, x + 75, baseY - h - 6, 138, {});
    text(ctx, row.name, x + 75, baseY - h - 112, 22, row.isPlayer ? GOLD : INK, 'center', 900);
  });
  // Full table, right.
  const tx = 700;
  panel(ctx, tx, 130, 520, rows.length * 38 + 56, 16);
  text(ctx, 'POS', tx + 36, 156, 16, '#9fc0e8', 'center', 900);
  text(ctx, 'RACER', tx + 110, 156, 16, '#9fc0e8', 'left', 900);
  text(ctx, 'TIME', tx + 330, 156, 16, '#9fc0e8', 'center', 900);
  text(ctx, 'PTS', tx + 420, 156, 16, '#9fc0e8', 'center', 900);
  text(ctx, 'TOTAL', tx + 480, 156, 16, '#9fc0e8', 'center', 900);
  rows.forEach((row, i) => {
    const ry = 186 + i * 38;
    if (row.isPlayer) {
      ctx.fillStyle = 'rgba(47,212,196,0.3)';
      ctx.fillRect(tx + 10, ry - 15, 500, 32);
    }
    text(ctx, `${i + 1}`, tx + 36, ry, 20, row.isPlayer ? '#ffffff' : '#d7e7fa', 'center', 900);
    text(ctx, row.name, tx + 110, ry, 20, row.isPlayer ? '#ffffff' : '#d7e7fa', 'left', 800);
    text(ctx, row.timeText, tx + 330, ry, 18, '#bcd8f5', 'center', 700);
    text(ctx, `${row.points}`, tx + 420, ry, 20, GOLD, 'center', 900);
    text(ctx, `${row.total}`, tx + 480, ry, 18, '#bcd8f5', 'center', 800);
  });
  text(ctx, 'ENTER — next race      R — retry this track', width / 2, height - 34, 24, GOLD, 'center', 900);
}
