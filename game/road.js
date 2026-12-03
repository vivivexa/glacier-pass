// road.js — the segment road itself: builds the circuit from a track recipe, projects
// it into the pseudo-3D view and renders the road surface with fog. Backdrop, sprites
// and gantries are scenery.js; this file owns geometry and projection only.

import { SEGMENT_LENGTH, RUMBLE_LENGTH, ROAD_WIDTH, checkpointSegments } from './tracks.js';
import { drawBackdrop, drawGantry, drawSprite } from './scenery.js';

export const CAMERA_HEIGHT = 1150;
export const FIELD_OF_VIEW = 100;
export const CAMERA_DEPTH = 1 / Math.tan(((FIELD_OF_VIEW / 2) * Math.PI) / 180);
export const PLAYER_Z = CAMERA_HEIGHT * CAMERA_DEPTH;
export const DRAW_DISTANCE = 170;
export const MAX_SPEED = 12000; // world units per second, about 212 km/h on the gauge

export function kmhOf(speed) {
  return Math.round((speed / MAX_SPEED) * 212);
}

function lastY(segments) {
  return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y;
}

function addSegment(segments, curve, y) {
  const n = segments.length;
  segments.push({
    index: n,
    curve,
    sprites: [],
    cars: [],
    p1: { world: { y: lastY(segments), z: n * SEGMENT_LENGTH }, camera: {}, screen: {} },
    p2: { world: { y, z: (n + 1) * SEGMENT_LENGTH }, camera: {}, screen: {} },
    fog: 0,
    clip: 0,
    looped: false,
  });
}

function easeInOut(a, b, percent) {
  return a + (b - a) * ((-Math.cos(percent * Math.PI) / 2) + 0.5);
}

function addRoad(segments, enter, hold, leave, curve, hill) {
  const startY = lastY(segments);
  const endY = startY + hill * SEGMENT_LENGTH;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++) {
    addSegment(segments, easeInOut(0, curve, n / enter), easeInOut(startY, endY, n / total));
  }
  for (let n = 0; n < hold; n++) {
    addSegment(segments, curve, easeInOut(startY, endY, (enter + n) / total));
  }
  for (let n = 0; n < leave; n++) {
    addSegment(segments, easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
  }
}

// Deterministic scatter so every visit to a track plants the same forest.
function scatterRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildRoad(track, seed) {
  const segments = [];
  for (const piece of track.recipe) {
    addRoad(segments, piece.enter, piece.hold, piece.leave, piece.curve, piece.hill);
  }
  // Flatten the start straight and the run home so the grid and gantry sit level.
  for (let i = 0; i < 6; i++) segments[i].curve = 0;
  const n = segments.length;
  const rnd = scatterRandom(seed * 7919 + n);
  const checkpoints = checkpointSegments(n);
  for (let i = 0; i < n; i++) {
    const seg = segments[i];
    seg.colorBand = Math.floor(i / RUMBLE_LENGTH) % 2;
    seg.isStart = i === 0;
    seg.isCheckpoint = checkpoints.includes(i);
    // Roadside dressing: pines and rocks, chevrons before hard corners, flags at the start.
    const aheadCurve = segments[(i + 14) % n].curve;
    if (Math.abs(aheadCurve) >= 4 && i % 6 === 0) {
      seg.sprites.push({ kind: 'chevron', offset: aheadCurve > 0 ? -1.7 : 1.7, dir: aheadCurve > 0 ? 1 : -1 });
    }
    if (i % 2 === 0 && rnd() < 0.82) {
      seg.sprites.push({ kind: 'pine', offset: -(1.35 + rnd() * 1.7), scale: 0.8 + rnd() * 0.9 });
    }
    if (i % 2 === 1 && rnd() < 0.8) {
      seg.sprites.push({ kind: 'pine', offset: 1.35 + rnd() * 1.9, scale: 0.8 + rnd() * 1.0 });
    }
    if (i % 5 === 2) seg.sprites.push({ kind: 'bank', offset: -1.22, scale: 0.9 + rnd() * 0.5 });
    if (i % 5 === 4) seg.sprites.push({ kind: 'bank', offset: 1.22, scale: 0.9 + rnd() * 0.5 });
    if (i % 17 === 5) seg.sprites.push({ kind: 'rock', offset: (rnd() < 0.5 ? -1 : 1) * (1.5 + rnd() * 1.4), scale: 0.7 + rnd() * 0.7 });
    if (i % 23 === 9) seg.sprites.push({ kind: 'sign', offset: rnd() < 0.5 ? -1.8 : 1.8, scale: 1 });
    if (i === 2 || i === n - 3) {
      seg.sprites.push({ kind: 'flag', offset: -1.5, scale: 1 });
      seg.sprites.push({ kind: 'flag', offset: 1.5, scale: 1 });
    }
  }
  return { segments, trackLength: n * SEGMENT_LENGTH, checkpoints };
}

export function findSegment(segments, z) {
  return segments[Math.floor(z / SEGMENT_LENGTH) % segments.length];
}

export function increase(start, increment, max) {
  let result = start + increment;
  while (result >= max) result -= max;
  while (result < 0) result += max;
  return result;
}

export function percentRemaining(n, total) {
  return (n % total) / total;
}

export function interpolate(a, b, percent) {
  return a + (b - a) * percent;
}

function project(p, cameraX, cameraY, cameraZ, width, height) {
  p.camera.x = (p.world.x || 0) - cameraX;
  p.camera.y = p.world.y - cameraY;
  p.camera.z = p.world.z - cameraZ;
  p.screen.scale = CAMERA_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(width / 2 + (p.screen.scale * p.camera.x * width) / 2);
  p.screen.y = Math.round(height / 2 - (p.screen.scale * p.camera.y * height) / 2);
  p.screen.w = Math.round((p.screen.scale * ROAD_WIDTH * width) / 2);
}

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
}

function renderSegment(ctx, width, palette, seg, x1, y1, w1, x2, y2, w2) {
  const ground = seg.colorBand ? palette.groundLight : palette.groundDark;
  const rumble = seg.colorBand ? palette.rumbleA : palette.rumbleB;
  const road = seg.colorBand ? palette.roadLight : palette.roadDark;
  const r1 = w1 / 5.5;
  const r2 = w2 / 5.5;
  const l1 = w1 / 32;
  const l2 = w2 / 32;
  ctx.fillStyle = ground;
  ctx.fillRect(0, y2, width, y1 - y2);
  polygon(ctx, x1 - w1 - r1, y1, x1 - w1, y1, x2 - w2, y2, x2 - w2 - r2, y2, rumble);
  polygon(ctx, x1 + w1 + r1, y1, x1 + w1, y1, x2 + w2, y2, x2 + w2 + r2, y2, rumble);
  polygon(ctx, x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2, road);
  if (seg.colorBand) {
    const lw1 = l1 * 2.2;
    const lw2 = l2 * 2.2;
    polygon(ctx, x1 - lw1 / 2, y1, x1 + lw1 / 2, y1, x2 + lw2 / 2, y2, x2 - lw2 / 2, y2, palette.lane);
  }
  // The finish line: a checker band across the road at segment zero.
  if (seg.isStart) {
    const cells = 10;
    const cw1 = (w1 * 2) / cells;
    const cw2 = (w2 * 2) / cells;
    for (let c = 0; c < cells; c++) {
      const col = c % 2 === 0 ? '#101318' : '#f8fbff';
      polygon(ctx, x1 - w1 + c * cw1, y1, x1 - w1 + (c + 1) * cw1, y1, x2 - w2 + (c + 1) * cw2, y2, x2 - w2 + c * cw2, y2, col);
    }
  }
}

function fogAlpha(distance, density) {
  const d = distance / DRAW_DISTANCE;
  return Math.min(1, 1 - Math.exp(-density * d * d * 2.2));
}

// Render the whole 3D view. drawCarAt is supplied by the caller so road.js stays free of car art.
export function renderRoad(ctx, view) {
  const { width, height, palette, segments, trackLength, position, playerX, skyOffset, hillOffset, timeMs, drawCarAt } = view;
  drawBackdrop(ctx, width, height, palette, skyOffset, hillOffset, timeMs);
  const baseSegment = findSegment(segments, position);
  const basePercent = percentRemaining(position, SEGMENT_LENGTH);
  const playerSegment = findSegment(segments, position + PLAYER_Z);
  const playerPercent = percentRemaining(position + PLAYER_Z, SEGMENT_LENGTH);
  const playerY = interpolate(playerSegment.p1.world.y, playerSegment.p2.world.y, playerPercent);
  let maxY = height;
  let x = 0;
  let dx = -(baseSegment.curve * basePercent);
  const drawn = [];
  for (let n = 0; n < DRAW_DISTANCE; n++) {
    const seg = segments[(baseSegment.index + n) % segments.length];
    seg.looped = seg.index < baseSegment.index;
    seg.fog = fogAlpha(n, palette.fogDensity);
    seg.clip = maxY;
    const camZ = position - (seg.looped ? trackLength : 0);
    project(seg.p1, playerX * ROAD_WIDTH - x, CAMERA_HEIGHT + playerY, camZ, width, height);
    project(seg.p2, playerX * ROAD_WIDTH - x - dx, CAMERA_HEIGHT + playerY, camZ, width, height);
    x += dx;
    dx += seg.curve;
    if (seg.p1.camera.z <= CAMERA_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) continue;
    renderSegment(ctx, width, palette, seg, seg.p1.screen.x, seg.p1.screen.y, seg.p1.screen.w, seg.p2.screen.x, seg.p2.screen.y, seg.p2.screen.w);
    if (seg.fog > 0.02) {
      ctx.globalAlpha = seg.fog * 0.85;
      ctx.fillStyle = palette.fog;
      ctx.fillRect(0, seg.p2.screen.y, width, seg.p1.screen.y - seg.p2.screen.y);
      ctx.globalAlpha = 1;
    }
    drawn.push(seg);
    maxY = seg.p1.screen.y;
  }
  // Sprites, arches and rival cars, far to near, clipped by the road crest in front of them.
  for (let n = drawn.length - 1; n >= 0; n--) {
    const seg = drawn[n];
    const scale = seg.p1.screen.scale;
    const clipH = seg.clip;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, clipH);
    ctx.clip();
    for (const sprite of seg.sprites) {
      const sx = seg.p1.screen.x + (scale * sprite.offset * ROAD_WIDTH * width) / 2;
      drawSprite(ctx, palette, sprite, sx, seg.p1.screen.y, scale, width);
    }
    if (seg.isStart) drawGantry(ctx, palette, seg, seg.p1.screen.x, seg.p1.screen.y, seg.p1.screen.w, scale, 'FINISH', '#e63946');
    else if (seg.isCheckpoint) drawGantry(ctx, palette, seg, seg.p1.screen.x, seg.p1.screen.y, seg.p1.screen.w, scale, 'CHECKPOINT', '#17a8b8');
    for (const car of seg.cars) {
      const cx = seg.p1.screen.x + (scale * car.offset * ROAD_WIDTH * width) / 2;
      drawCarAt(car, cx, seg.p1.screen.y, scale);
    }
    ctx.restore();
  }
  return { playerSegment, playerY };
}
