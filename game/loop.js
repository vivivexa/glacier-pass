// loop.js — the entry point: canvas setup, the render pass (road, player car, HUD),
// keyboard/pointer routing between screens, deterministic screenshot staging, and the
// requestAnimationFrame loop that ties state, physics and drawing together.

import { TRACKS } from './tracks.js';
import { buildRoad, findSegment, increase, renderRoad, PLAYER_Z, MAX_SPEED, kmhOf } from './road.js';
import { CAR_CLASSES } from './cars.js';
import { drawCarRear } from './car-sprites.js';
import { drawHud, drawPause, drawResults, drawSelect, drawTitle } from './hud.js';
import { installInput, pedalAt, pedalZones } from './input.js';
import { ensureAudio, isMuted, playClick, toggleMute } from './audio.js';
import {
  G, H, SEED, SHOT, W, finishRace, outlines, playerClass, playerPosition, rng,
  seedFlakes, setupRace, standings, trackMeters,
} from './race-state.js';
import {
  curveAhead, drawParticles, drawSpeedStreaks, effectiveInput, spawnSpray,
  updateParticles, updateRace,
} from './physics.js';

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');

function assignCarsToSegments() {
  for (const seg of G.road.segments) seg.cars.length = 0;
  for (const rival of G.rivals) {
    findSegment(G.road.segments, rival.z).cars.push(rival);
  }
}

function render() {
  const road = G.road || buildRoad(G.track, SEED);
  if (!G.road) G.road = road;
  assignCarsToSegments();
  const shakeX = G.shake > 0 ? (rng() - 0.5) * G.shake * 2 : 0;
  const shakeY = G.shake > 0 ? (rng() - 0.5) * G.shake * 1.4 : 0;
  G.shake = Math.max(0, G.shake - 0.35);
  ctx.save();
  ctx.translate(shakeX, shakeY);
  const attract = G.screen === 'title' || G.screen === 'select' || G.screen === 'results';
  const position = attract ? G.attractZ : G.position;
  const playerX = attract ? Math.sin(G.timeMs / 2600) * 0.3 : G.playerX;
  renderRoad(ctx, {
    width: W, height: H, palette: G.track.palette, segments: road.segments,
    trackLength: road.trackLength, position, playerX,
    skyOffset: G.skyOffset, hillOffset: G.hillOffset, timeMs: G.timeMs,
    drawCarAt: (car, cx, cy, scale) => {
      // A rival's pixel width is its world width (about 680 units) projected by the segment scale.
      const w = scale * W * 0.5 * 680;
      if (w < 4) return;
      drawCarRear(ctx, car.classId, car.colors, cx, cy, w, { timeMs: G.timeMs });
    },
  });
  if (!attract) {
    // The player's car, large in the foreground.
    const input = effectiveInput();
    const steer = G.shotFrozen ? G.shotSteer : (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const bounce = Math.sin(G.timeMs / 55) * Math.min(1, G.speed / MAX_SPEED) * 2.2 + (G.offroad ? Math.sin(G.timeMs / 30) * 2 : 0);
    drawCarRear(ctx, playerClass().id, playerClass().colors, W / 2, H - 14, 372, {
      steer, drift: G.drifting ? steer : 0, bounce,
      boost: G.boostTime > 0 || G.nitro, timeMs: G.timeMs,
    });
    drawParticles(ctx);
    drawSpeedStreaks(ctx);
  }
  ctx.restore();

  if (G.screen === 'title') drawTitle(ctx, { width: W, height: H });
  else if (G.screen === 'select') {
    drawSelect(ctx, {
      width: W, height: H, tracks: TRACKS, outlines, trackMeters,
      cars: CAR_CLASSES, selectedTrack: G.selectedTrack, selectedCar: G.selectedCar,
    });
  } else if (G.screen === 'race' || G.screen === 'pause') {
    const rows = standings();
    drawHud(ctx, {
      width: W, height: H,
      lap: G.lap, totalLaps: G.track.laps,
      pos: rows.findIndex((r) => r.isPlayer) + 1, fieldSize: 9,
      raceTimeMs: G.raceTimeMs,
      standings: rows,
      outline: outlines[G.selectedTrack],
      mapRacers: [
        { fraction: (G.totalDistance % road.trackLength) / road.trackLength, color: '#ffffff', isPlayer: true },
        ...G.rivals.map((r) => ({ fraction: (r.progress % road.trackLength) / road.trackLength, color: r.colors.body, isPlayer: false })),
      ],
      trackName: G.track.name,
      speedKmh: kmhOf(Math.max(0, G.speed)),
      boostMeter: G.boostMeter,
      boosting: G.boostTime > 0 || G.nitro,
      message: G.messageT < 2.2 ? G.message : '',
      messageT: G.messageT,
      wrongWay: G.speed < -300,
      countdown: G.phase === 'countdown' ? G.countdownLit : G.phase === 'race' && G.raceTimeMs < 700 ? 4 : null,
      pedalActive: G.shotFrozen && SHOT === 'cover'
        ? { left: true, right: false, gas: true, brake: false, drift: true }
        : {
          left: effectiveInput().left, right: effectiveInput().right,
          gas: effectiveInput().gas, brake: effectiveInput().brake, drift: effectiveInput().drift,
        },
    });
    if (G.screen === 'pause') drawPause(ctx, { width: W, height: H });
  } else if (G.screen === 'results') {
    drawResults(ctx, { width: W, height: H, results: G.results, resultsTitle: G.resultsTitle });
  }
}

function exposeState() {
  const sp = Math.min(1, Math.abs(G.speed) / MAX_SPEED);
  const ca = G.road ? curveAhead() : 0;
  const sf = 0.35 + 0.65 * sp;
  // The steer input that would hold the car centred through the bend ahead: cancel the
  // centrifugal push, and pull playerX back toward the middle of the road.
  const authority = 3.0 * sf * Math.min(1, Math.abs(G.speed) / 2200);
  const steerHint = authority < 0.2
    ? Math.max(-1, Math.min(1, -G.playerX))
    : Math.max(-1, Math.min(1, (ca * sp * sp * 0.8 - G.playerX * 2.4) / authority));
  window.__raceState = {
    screen: G.screen,
    phase: G.phase,
    lap: G.lap,
    checkpoint: G.checkpoint,
    pos: G.road ? playerPosition() : 9,
    speedKmh: kmhOf(Math.max(0, G.speed)),
    steerHint,
    // Braking is needed exactly when the bend's centrifugal push beats full steering lock.
    brakeHint: Math.abs(ca) * sp * sp * 0.8 > 2.85 * sf,
    drifting: G.drifting,
    boost: G.boostTime > 0 || G.nitro,
    boostMeter: Math.round(G.boostMeter),
    offroad: G.offroad,
    selectedTrack: G.selectedTrack,
    selectedCar: G.selectedCar,
    muted: isMuted(),
    raceTimeMs: Math.round(G.raceTimeMs),
    resultsCount: G.results.length,
  };
}

function onPress(code) {
  ensureAudio();
  if (code === 'KeyM') { toggleMute(); return; }
  if (G.screen === 'title') {
    if (code === 'Enter' || code === 'Space') { G.screen = 'select'; playClick(); }
    return;
  }
  if (G.screen === 'select') {
    if (code === 'ArrowLeft' || code === 'KeyA') { G.selectedTrack = (G.selectedTrack + 2) % 3; G.track = TRACKS[G.selectedTrack]; G.road = buildRoad(G.track, SEED + G.selectedTrack * 101); playClick(); }
    if (code === 'ArrowRight' || code === 'KeyD') { G.selectedTrack = (G.selectedTrack + 1) % 3; G.track = TRACKS[G.selectedTrack]; G.road = buildRoad(G.track, SEED + G.selectedTrack * 101); playClick(); }
    if (code === 'ArrowUp' || code === 'KeyW') { G.selectedCar = (G.selectedCar + 2) % 3; playClick(); }
    if (code === 'ArrowDown' || code === 'KeyS') { G.selectedCar = (G.selectedCar + 1) % 3; playClick(); }
    if (code === 'Enter') { setupRace(G.selectedTrack, G.selectedCar); playClick(); }
    return;
  }
  if (G.screen === 'race') {
    if (code === 'KeyP' || code === 'Escape') { G.screen = 'pause'; playClick(); }
    if (code === 'KeyR') { setupRace(G.selectedTrack, G.selectedCar); playClick(); }
    return;
  }
  if (G.screen === 'pause') {
    if (code === 'KeyP' || code === 'Escape') { G.screen = 'race'; playClick(); }
    if (code === 'KeyR') { setupRace(G.selectedTrack, G.selectedCar); playClick(); }
    if (code === 'Enter') { G.screen = 'select'; playClick(); }
    return;
  }
  if (G.screen === 'results') {
    if (code === 'Enter') {
      const next = (G.selectedTrack + 1) % 3;
      setupRace(next, G.selectedCar);
      playClick();
    }
    if (code === 'KeyR') { setupRace(G.selectedTrack, G.selectedCar); playClick(); }
  }
}

function onPointer(kind, point, pointerId) {
  ensureAudio();
  if (kind === 'down') {
    if (G.screen === 'title') { G.screen = 'select'; playClick(); return; }
    if (G.screen === 'select') {
      const cardW = 392;
      const startX = (W - cardW * 3 - 32) / 2;
      for (let i = 0; i < 3; i++) {
        const x = startX + i * (cardW + 16);
        if (point.x >= x && point.x <= x + cardW && point.y >= 112 && point.y <= 364) {
          if (G.selectedTrack === i) { setupRace(i, G.selectedCar); } else { G.selectedTrack = i; G.track = TRACKS[i]; G.road = buildRoad(G.track, SEED + i * 101); }
          playClick();
          return;
        }
        if (point.x >= x && point.x <= x + cardW && point.y >= 388 && point.y <= 614) {
          G.selectedCar = i;
          playClick();
          return;
        }
      }
      if (point.y > 640) { setupRace(G.selectedTrack, G.selectedCar); playClick(); }
      return;
    }
    if (G.screen === 'results') {
      if (point.y > 640) { setupRace((G.selectedTrack + 1) % 3, G.selectedCar); playClick(); }
      return;
    }
    if (G.screen === 'race') {
      const zone = pedalAt(pedalZones(W, H), point.x, point.y);
      if (zone) G.pedalPointers.set(pointerId, zone);
    }
  } else {
    G.pedalPointers.delete(pointerId);
  }
}

installInput(canvas, onPress, onPointer);

// ---- deterministic shot staging ----
function stageShot() {
  if (!SHOT) return;
  G.shotFrozen = true;
  if (SHOT === 'select') {
    G.screen = 'select';
    G.selectedTrack = 0;
    G.selectedCar = 0;
    G.track = TRACKS[0];
    G.road = buildRoad(G.track, SEED);
    seedFlakes();
    return;
  }
  if (SHOT === 'results') {
    setupRace(0, 0);
    G.phase = 'race';
    G.raceTimeMs = 96400;
    G.totalDistance = G.road.trackLength * 3;
    G.rivals.forEach((r, i) => {
      r.progress = G.road.trackLength * 3 - 900 - i * 1400;
      r.finished = i < 2;
      r.finishTime = 97800 + i * 1600;
      r.speed = 8000;
    });
    finishRace();
    return;
  }
  if (SHOT === 'start') {
    setupRace(0, 0);
    const L = G.road.trackLength;
    G.countdownLit = 2;
    G.countdownT = 1.9;
    G.position = increase(0, -5200 - PLAYER_Z, L);
    G.totalDistance = -5200;
    G.rivals.forEach((r, i) => {
      const back = 500 + Math.floor(i / 2) * 620;
      r.z = increase(0, -back, L);
      r.progress = -back;
      r.offset = i % 2 === 0 ? -0.45 : 0.45;
    });
    return;
  }
  // Cover: lap 2 on Ember Coast, mid-sweeper with the pack tight around the player.
  // The left-hand bend bends the road ribbon across the frame, chevrons line its outside,
  // the player drifts on the inside with boost lit, and the FINISH gantry waits beyond
  // the bend. Tower gaps span -9m to -60m: a field still fighting, not strung out.
  setupRace(1, 0);
  const L = G.road.trackLength;
  G.phase = 'race';
  G.countdownLit = 4;
  G.raceTimeMs = 71400;
  G.lapStartMs = 34200;
  const playerSeg = 1360; // mid-sweeper on the left bend, gantry ~60 segments ahead past the bend exit
  const lapDist = playerSeg * 200;
  G.totalDistance = L + lapDist;
  G.lap = 2;
  G.checkpoint = 2;
  G.position = increase(0, lapDist - PLAYER_Z, L);
  G.playerX = -0.32; // on the inside of the bend
  G.speed = MAX_SPEED * 0.8; // 170 km/h
  G.boostMeter = 68;
  G.boostTime = 1.6;
  G.drifting = true;
  G.driftCharge = 42;
  G.shotSteer = -1; // steering into the left bend, tail out
  G.skyOffset = 140;
  G.hillOffset = 260;
  // Chevron boards along the outside of the bend, receding toward the gantry. Pines on
  // that verge are thinned for the shot so the boards read instead of hiding in foliage.
  const segs = G.road.segments;
  // Ember Coast's hill recipe ends 4000 units above its start height, so the start
  // segment projects below the crest line and its gantry is culled on approach. For
  // this shot only, lift the opening segments to the closing height so the road runs
  // continuously under the gantry; the shot road is rebuilt by setupRace, so gameplay
  // geometry is untouched.
  for (let i = 0; i <= 120; i++) {
    segs[i].p1.world.y += 4000;
    segs[i].p2.world.y += 4000;
  }
  for (let k = 4; k <= 24; k++) {
    const seg = segs[(playerSeg + k) % segs.length];
    seg.sprites = seg.sprites.filter((s) => !(s.kind === 'pine' && s.offset > 0));
  }
  for (const ahead of [10, 20, 30, 40]) {
    segs[(playerSeg + ahead) % segs.length].sprites.push(
      { kind: 'chevron', offset: 1.45, dir: -1, scale: 1.8 },
    );
  }
  // Four rivals in view (leader centred ahead, one alongside right), four close behind.
  const pack = [
    [1400, -0.3], [1000, -0.78], [800, -0.15], [300, 0.1],
    [-420, 0.75], [-850, -0.8], [-1250, 0.6], [-1600, -0.5],
  ];
  G.rivals.forEach((r, i) => {
    r.progress = G.totalDistance + pack[i][0];
    r.z = increase(0, (r.progress % L + L) % L, L);
    r.offset = pack[i][1];
    r.speed = MAX_SPEED * 0.78;
  });
  for (let i = 0; i < 80; i++) spawnSpray(1, i % 3 !== 0);
  for (const p of G.particles) { p.t = p.life * (0.15 + rng() * 0.55); p.y -= rng() * 30; }
}

stageShot();
if (!G.road) {
  G.road = buildRoad(G.track, SEED);
  seedFlakes();
}

let lastTs = 0;
let shotFrames = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.033, lastTs ? (ts - lastTs) / 1000 : 0.016);
  lastTs = ts;
  G.timeMs += dt * 1000;
  if (!G.shotFrozen) {
    if (G.screen === 'title' || G.screen === 'select') {
      G.attractZ = increase(G.attractZ, 5200 * dt, G.road.trackLength);
      const seg = findSegment(G.road.segments, G.attractZ + PLAYER_Z);
      G.skyOffset += seg.curve * dt * 12;
      G.hillOffset += seg.curve * dt * 26;
      updateParticles(dt);
    } else if (G.screen === 'race') {
      updateRace(dt);
    }
  }
  render();
  exposeState();
  if (SHOT) {
    shotFrames++;
    if (shotFrames === 3) {
      window.__shotState = { shot: SHOT, lap: G.lap, pos: playerPosition(), speedKmh: kmhOf(Math.max(0, G.speed)), screen: G.screen };
      window.__shotReady = true;
    }
  }
}
requestAnimationFrame(frame);
