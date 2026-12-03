// ai.js — the eight rival drivers: corner braking from road curvature, rubber-band pacing
// that keeps the field close, and overtaking that picks the free side of the road.

import { MAX_SPEED, increase, findSegment } from './road.js';
import { SEGMENT_LENGTH } from './tracks.js';
import { CAR_CLASSES, RIVAL_NAMES, RIVAL_COLORS } from './cars.js';

export function makeRivals(seed) {
  const rivals = [];
  for (let i = 0; i < 8; i++) {
    const cls = CAR_CLASSES[i % CAR_CLASSES.length];
    rivals.push({
      name: RIVAL_NAMES[i],
      classId: cls.id,
      colors: RIVAL_COLORS[i],
      z: 0,
      offset: 0,
      speed: 0,
      skill: 0.8 + ((seed * (i + 3) * 37) % 11) / 100, // 0.80 .. 0.90
      laneBias: ((i * 53 + seed) % 7 - 3) / 4,
      progress: 0,
      lap: 1,
      checkpoint: 0,
      finished: false,
      finishTime: 0,
      wobble: (i * 1.7 + seed) % 6.28,
    });
  }
  return rivals;
}

// Place the field on the start grid, two abreast behind the line, player last.
export function gridPositions() {
  const slots = [];
  for (let row = 0; row < 5; row++) {
    slots.push({ back: 500 + row * 620, offset: -0.45 });
    slots.push({ back: 500 + row * 620, offset: 0.45 });
  }
  return slots;
}

// The fastest speed a rival dares carry through the road ahead, from its sharpest curve.
function cornerTargetSpeed(segments, z) {
  let worst = 0;
  const seg = findSegment(segments, z);
  for (let i = 4; i < 16; i++) {
    const c = Math.abs(segments[(seg.index + i) % segments.length].curve);
    if (c > worst) worst = c;
  }
  const factor = 1 - Math.min(0.5, worst * 0.075);
  return MAX_SPEED * factor;
}

export function updateRival(rival, dt, world) {
  const { segments, trackLength, playerProgress, timeMs } = world;
  if (rival.finished) {
    rival.speed = Math.max(0, rival.speed - 3000 * dt);
  } else {
    const cls = CAR_CLASSES.find((c) => c.id === rival.classId);
    let target = Math.min(MAX_SPEED * cls.topSpeed * rival.skill, cornerTargetSpeed(segments, rival.z) * (0.9 + rival.skill * 0.1));
    // Rubber band: stragglers find pace, runaways ease off, so the pack stays a race.
    const gap = playerProgress - rival.progress;
    if (gap > 4000) target *= 1.06;
    else if (gap > 1800) target *= 1.03;
    else if (gap < -6000) target *= 0.93;
    else if (gap < -2800) target *= 0.97;
    const accel = target > rival.speed ? 3300 * cls.accel : 8000;
    rival.speed += Math.sign(target - rival.speed) * Math.min(Math.abs(target - rival.speed), accel * dt);
    // Steering: hold a racing line through curves, drift to the free side to overtake.
    const seg = findSegment(segments, rival.z);
    let want = rival.laneBias * 0.5 - seg.curve * 0.05 + Math.sin(timeMs / 1400 + rival.wobble) * 0.08;
    for (const other of world.rivals) {
      if (other === rival) continue;
      let dz = other.z - rival.z;
      if (dz < -trackLength / 2) dz += trackLength;
      if (dz > trackLength / 2) dz -= trackLength;
      if (dz > 0 && dz < 900 && Math.abs(other.offset - rival.offset) < 0.5) {
        want = other.offset > 0 ? -0.62 : 0.62;
        if (dz < 350) rival.speed = Math.min(rival.speed, other.speed * 0.97);
      }
    }
    // Avoid the player's car the same way.
    let pdz = world.playerZ - rival.z;
    if (pdz < -trackLength / 2) pdz += trackLength;
    if (pdz > trackLength / 2) pdz -= trackLength;
    if (pdz > 0 && pdz < 800 && Math.abs(world.playerX - rival.offset) < 0.5) {
      want = world.playerX > 0 ? -0.62 : 0.62;
    }
    rival.offset += Math.sign(want - rival.offset) * Math.min(Math.abs(want - rival.offset), dt * 1.4);
    rival.offset = Math.max(-0.85, Math.min(0.85, rival.offset));
  }
  rival.z = increase(rival.z, rival.speed * dt, trackLength);
  rival.progress += rival.speed * dt;
  void SEGMENT_LENGTH;
}

export function rivalSegmentIndex(rival) {
  return Math.floor(rival.z / SEGMENT_LENGTH);
}
