// physics.js — the per-frame simulation step: countdown, steering with centrifugal
// push, drift and boost, longitudinal speed, collisions, rival updates, and the snow
// spray / speed-streak particles that sell the pace. State lives in race-state.js.

import { G, H, W, checkpointOf, finishRace, lapOf, playerClass, rng, showMessage } from './race-state.js';
import { MAX_SPEED, PLAYER_Z, findSegment, increase } from './road.js';
import { updateRival } from './ai.js';
import { held } from './input.js';
import { formatTime } from './ui-kit.js';
import {
  playBoost, playCheckpoint, playCountBeep, playLapJingle, playScrape, updateEngine,
} from './audio.js';

// Keyboard and touch pedals merged into one input reading for this frame.
export function effectiveInput() {
  const pedals = new Set(G.pedalPointers.values());
  return {
    left: held.left || pedals.has('left'),
    right: held.right || pedals.has('right'),
    gas: held.gas || pedals.has('gas'),
    brake: held.brake || pedals.has('brake'),
    drift: held.drift || pedals.has('drift'),
    nitro: held.nitro,
  };
}

// Mean curvature of the road just ahead; drives braking hints and steering compensation.
export function curveAhead() {
  const seg = findSegment(G.road.segments, G.position + PLAYER_Z);
  let sum = 0;
  for (let i = 2; i < 12; i++) sum += G.road.segments[(seg.index + i) % G.road.segments.length].curve;
  return sum / 10;
}

export function updateRace(dt) {
  const road = G.road;
  const cls = playerClass();
  const input = effectiveInput();
  const speedPercent = G.speed / MAX_SPEED;
  const playerSegment = findSegment(road.segments, G.position + PLAYER_Z);
  const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);

  // Countdown: lights, then GO.
  if (G.phase === 'countdown') {
    G.countdownT += dt;
    const lit = Math.min(3, Math.floor(G.countdownT / 0.9));
    if (lit > G.countdownLit) {
      G.countdownLit = lit;
      playCountBeep(false);
    }
    if (G.countdownT >= 3.6) {
      G.phase = 'race';
      G.countdownLit = 4;
      playCountBeep(true);
      showMessage('GO!');
    }
    updateEngine(input.gas ? 0.35 : 0.05, true, false, false);
    return;
  }
  if (G.phase !== 'race') return;
  G.raceTimeMs += dt * 1000;
  G.messageT += dt;
  G.scrapeCooldown = Math.max(0, G.scrapeCooldown - dt);

  // Steering with centrifugal push: fast corners throw you wide unless you brake or drift.
  // Push grows with speed squared, so a hard bend (curve 6) demands braking to about 60%
  // speed, a medium bend (curve 4) to about 85%, and easy bends run flat out.
  const speedFactor = 0.35 + 0.65 * Math.min(1, Math.abs(speedPercent));
  // No lateral slide at a standstill: steering authority fades in with forward speed.
  const steerAuthority = 3.0 * speedFactor * cls.grip * Math.min(1, Math.abs(G.speed) / 2200);
  G.playerX += dt * (steer * steerAuthority - playerSegment.curve * speedPercent * speedPercent * 0.8);
  G.offroad = Math.abs(G.playerX) > 1.02;

  // Drift: handbrake while steering hard slides the tail out and charges the boost meter.
  const wasDrifting = G.drifting;
  G.drifting = input.drift && Math.abs(steer) > 0 && G.speed > 3400;
  if (G.drifting) {
    G.playerX += dt * steer * 1.15;
    G.driftCharge += dt * 38 * cls.driftCharge;
    G.boostMeter = Math.min(100, G.boostMeter + dt * 32 * cls.driftCharge);
    G.speed -= 500 * dt;
    spawnSpray(2, true);
  } else if (wasDrifting && G.driftCharge > 8) {
    G.boostTime = Math.min(2.2, G.driftCharge / 34);
    playBoost();
    G.driftCharge = 0;
  } else if (!input.drift) {
    G.driftCharge = 0;
  }

  // Longitudinal physics.
  const topSpeed = MAX_SPEED * cls.topSpeed * (G.boostTime > 0 || G.nitro ? 1.22 : 1);
  if (input.gas) G.speed += 5300 * cls.accel * dt * (1 - Math.max(0, G.speed) / (topSpeed * 1.6));
  else G.speed -= 1100 * dt;
  if (input.brake) G.speed -= (G.speed > 0 ? 9500 : 2600) * dt;
  G.nitro = input.nitro && G.boostMeter > 2 && G.speed > 1000;
  if (G.nitro) {
    G.boostMeter = Math.max(0, G.boostMeter - dt * 30);
    G.speed += 5200 * dt;
  }
  if (G.boostTime > 0) {
    G.boostTime -= dt;
    G.speed += 4600 * dt;
    spawnSpray(1, false);
  }
  if (G.offroad) {
    const limit = 3800 * (cls.offroad || 1);
    if (G.speed > limit) G.speed -= 4200 * dt;
    if (G.speed > 1500) spawnSpray(2, false);
    G.shake = Math.max(G.shake, 2.2);
  }
  G.speed = Math.max(-1800, Math.min(topSpeed, G.speed));

  // Move along the road.
  const prevLap = G.lap;
  const prevCheckpoint = G.checkpoint;
  G.position = increase(G.position, G.speed * dt, road.trackLength);
  G.totalDistance += G.speed * dt;
  G.lap = lapOf(G.totalDistance, road.trackLength);
  G.checkpoint = checkpointOf(G.totalDistance, road.trackLength);
  if (G.checkpoint > prevCheckpoint) {
    playCheckpoint();
    showMessage('CHECKPOINT');
  }
  if (G.lap > prevLap && G.lap <= G.track.laps) {
    G.lastLapMs = G.raceTimeMs - G.lapStartMs;
    G.lapStartMs = G.raceTimeMs;
    playLapJingle();
    showMessage(G.lap === G.track.laps ? 'FINAL LAP' : `LAP ${G.lap} · ${formatTime(G.lastLapMs)}`);
  }
  if (G.totalDistance >= road.trackLength * G.track.laps) {
    finishRace();
    return;
  }

  // Rivals, then collisions with them.
  for (const rival of G.rivals) {
    updateRival(rival, dt, {
      segments: road.segments,
      trackLength: road.trackLength,
      playerProgress: G.totalDistance,
      playerZ: G.position + PLAYER_Z,
      playerX: G.playerX,
      rivals: G.rivals,
      timeMs: G.timeMs,
    });
    if (!rival.finished && rival.progress >= road.trackLength * G.track.laps) {
      rival.finished = true;
      rival.finishTime = G.raceTimeMs;
    }
    const dz = rival.progress - G.totalDistance;
    if (Math.abs(dz) < 430 && Math.abs(rival.offset - G.playerX) < 0.52 && G.scrapeCooldown <= 0) {
      G.speed = Math.min(G.speed, rival.speed * 0.78);
      G.playerX += (G.playerX >= rival.offset ? 1 : -1) * 0.34;
      G.shake = 5;
      G.scrapeCooldown = 0.6;
      playScrape();
      spawnSpray(6, false);
    }
  }
  // Roadside collisions: pines and rocks bite.
  if (Math.abs(G.playerX) > 1.25) {
    for (const sprite of playerSegment.sprites) {
      if ((sprite.kind === 'pine' || sprite.kind === 'rock') && Math.abs(G.playerX - sprite.offset) < 0.34 && G.scrapeCooldown <= 0) {
        G.speed *= 0.5;
        G.playerX += (G.playerX > 0 ? -1 : 1) * 0.35; // bounce back toward the road
        G.shake = 6;
        G.scrapeCooldown = 0.7;
        playScrape();
      }
    }
  }
  G.playerX = Math.max(-2.6, Math.min(2.6, G.playerX));
  G.skyOffset += playerSegment.curve * speedPercent * dt * 26;
  G.hillOffset += playerSegment.curve * speedPercent * dt * 55;
  updateEngine(Math.min(1, Math.abs(speedPercent)), true, G.drifting, G.offroad);
  updateParticles(dt);
}

// ---- particles: tyre spray, falling snow / embers, and speed streaks ----
export function spawnSpray(count, drift) {
  const carY = H - 26;
  for (let i = 0; i < count; i++) {
    G.particles.push({
      x: W / 2 + (rng() - 0.5) * 260,
      y: carY - rng() * 8,
      vx: (rng() - 0.5) * 240 + (drift ? (rng() - 0.5) * 200 : 0),
      vy: -(40 + rng() * 160),
      life: 0.5 + rng() * 0.5,
      t: 0,
      r: 3 + rng() * 7,
    });
  }
  if (G.particles.length > 320) G.particles.splice(0, G.particles.length - 320);
}

export function updateParticles(dt) {
  for (const p of G.particles) {
    p.t += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 420 * dt;
    p.r += dt * 9;
  }
  G.particles = G.particles.filter((p) => p.t < p.life);
  const wind = (G.speed / MAX_SPEED) * 260;
  for (const f of G.flakes) {
    f.y += f.fall * dt;
    f.x += Math.sin(G.timeMs / 700 + f.drift) * 22 * dt - wind * dt;
    if (f.y > H + 4) { f.y = -4; f.x = rng() * W; }
    if (f.x < -6) f.x = W + 6;
  }
}

export function drawParticles(ctx) {
  const snow = G.track.id !== 'ember-coast';
  ctx.fillStyle = snow ? 'rgba(255,255,255,0.75)' : 'rgba(255,170,80,0.8)';
  for (const f of G.flakes) {
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const p of G.particles) {
    ctx.globalAlpha = Math.max(0, 0.65 * (1 - p.t / p.life));
    ctx.fillStyle = snow ? '#ffffff' : '#e8d8c8';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawSpeedStreaks(ctx) {
  const sp = G.speed / MAX_SPEED;
  if (sp < 0.5 || G.screen !== 'race') return;
  const strength = (sp - 0.5) * 2;
  ctx.strokeStyle = `rgba(255,255,255,${0.22 + strength * 0.3})`;
  ctx.lineWidth = 4;
  const t = G.timeMs;
  for (let i = 0; i < 18; i++) {
    const side = i % 2 === 0 ? 0 : 1;
    const y = ((i * 173 + t * (0.5 + strength)) % H + H) % H;
    const len = 60 + strength * 130;
    const x = side === 0 ? 8 + (i % 3) * 26 : W - 8 - (i % 3) * 26 - len;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y);
    ctx.stroke();
  }
}
