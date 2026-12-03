// race-state.js — the mutable race world and its bookkeeping: the G state object, race
// setup on the grid, live standings with gaps, lap/checkpoint tracking, and the finish
// that turns progress into championship points. Physics steps live in physics.js.

import { TRACKS, buildMinimapOutline, trackLengthMeters } from './tracks.js';
import { buildRoad, increase, PLAYER_Z } from './road.js';
import { CAR_CLASSES } from './cars.js';
import { makeRivals, gridPositions } from './ai.js';
import { formatTime } from './ui-kit.js';
import { playFinishJingle } from './audio.js';

export const W = 1280;
export const H = 720;
export const POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2];

const params = new URLSearchParams(location.search);
export const SEED = Number(params.get('seed') || 7);
export const SHOT = params.get('shot');

export const outlines = TRACKS.map((t) => buildMinimapOutline(t));
export const trackMeters = TRACKS.map((t) => trackLengthMeters(t.recipe.reduce((a, p) => a + p.enter + p.hold + p.leave, 0)));
const championship = new Map(); // racer name -> total points this session

export const G = {
  screen: 'title', // title | select | race | pause | results
  phase: 'title', // countdown | race | finished
  selectedTrack: 0,
  selectedCar: 1,
  track: TRACKS[0],
  road: null,
  rivals: [],
  position: 0,
  playerX: 0,
  speed: 0,
  totalDistance: 0,
  gridBack: 0,
  lap: 1,
  checkpoint: 0,
  lapStartMs: 0,
  lastLapMs: 0,
  raceTimeMs: 0,
  countdownT: 0,
  countdownLit: 0,
  boostMeter: 0,
  driftCharge: 0,
  drifting: false,
  boostTime: 0,
  nitro: false,
  offroad: false,
  shake: 0,
  scrapeCooldown: 0,
  message: '',
  messageT: 99,
  skyOffset: 0,
  hillOffset: 0,
  attractZ: 0,
  results: [],
  resultsTitle: '',
  finishedAt: 0,
  particles: [],
  flakes: [],
  pedalPointers: new Map(),
  timeMs: 0,
  shotFrozen: false,
  shotSteer: 0, // staged steering for screenshot scenes, where no keys are held
};

function mulberry(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const rng = mulberry(SEED * 131 + 17);

export function playerClass() {
  return CAR_CLASSES[G.selectedCar];
}

export function setupRace(trackIndex, carIndex) {
  G.selectedTrack = trackIndex;
  G.selectedCar = carIndex;
  G.track = TRACKS[trackIndex];
  G.road = buildRoad(G.track, SEED + trackIndex * 101);
  G.rivals = makeRivals(SEED);
  const slots = gridPositions();
  G.rivals.forEach((rival, i) => {
    rival.z = increase(0, -slots[i].back, G.road.trackLength);
    rival.offset = slots[i].offset;
    rival.progress = -slots[i].back;
    rival.speed = 0;
    rival.finished = false;
    rival.finishTime = 0;
  });
  const playerSlot = slots[8];
  G.gridBack = playerSlot.back;
  G.position = increase(0, -playerSlot.back - PLAYER_Z, G.road.trackLength);
  G.playerX = playerSlot.offset;
  G.speed = 0;
  G.totalDistance = -playerSlot.back;
  G.lap = 1;
  G.checkpoint = 0;
  G.raceTimeMs = 0;
  G.lapStartMs = 0;
  G.lastLapMs = 0;
  G.boostMeter = 0;
  G.driftCharge = 0;
  G.drifting = false;
  G.boostTime = 0;
  G.nitro = false;
  G.message = '';
  G.messageT = 99;
  G.particles = [];
  G.phase = 'countdown';
  G.countdownT = 0;
  G.countdownLit = 0;
  G.screen = 'race';
  seedFlakes();
}

export function seedFlakes() {
  G.flakes = [];
  for (let i = 0; i < 110; i++) {
    G.flakes.push({ x: rng() * W, y: rng() * H, r: 1 + rng() * 2.6, drift: rng() * 6.28, fall: 14 + rng() * 30 });
  }
}

export function showMessage(msg) {
  G.message = msg;
  G.messageT = 0;
}

// Ranked rows for the tower and results: finishers by time, the rest by progress,
// each with its gap to the leader in metres.
export function standings() {
  const rows = [
    { name: 'YOU', isPlayer: true, progress: G.totalDistance, finished: G.phase === 'finished', finishTime: G.finishedAt },
    ...G.rivals.map((r) => ({ name: r.name, isPlayer: false, progress: r.progress, finished: r.finished, finishTime: r.finishTime })),
  ];
  rows.sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
  const leader = rows[0].progress;
  return rows.map((r) => ({
    ...r,
    gapText: r === rows[0] ? 'LEADER' : `-${Math.max(0, Math.round((leader - r.progress) / 50))}m`,
  }));
}

export function playerPosition() {
  return standings().findIndex((r) => r.isPlayer) + 1;
}

export function lapOf(distance, trackLength) {
  if (distance < 0) return 1;
  return Math.floor(distance / trackLength) + 1;
}

export function checkpointOf(distance, trackLength) {
  if (distance < 0) return 0;
  const inLap = distance % trackLength;
  if (inLap >= (trackLength * 2) / 3) return 2;
  if (inLap >= trackLength / 3) return 1;
  return 0;
}

// The player crossed the line: project unfinished rivals' times, award points, show results.
export function finishRace() {
  G.phase = 'finished';
  G.finishedAt = G.raceTimeMs;
  playFinishJingle();
  const L = G.road.trackLength * G.track.laps;
  const entries = [
    { name: 'YOU', isPlayer: true, classId: playerClass().id, colors: playerClass().colors, progress: G.totalDistance, time: G.finishedAt },
    ...G.rivals.map((r) => ({
      name: r.name, isPlayer: false, classId: r.classId, colors: r.colors, progress: r.progress,
      time: r.finished ? r.finishTime : G.finishedAt + ((L - r.progress) / Math.max(2500, r.speed)) * 1000,
    })),
  ];
  entries.sort((a, b) => a.time - b.time);
  G.results = entries.map((e, i) => {
    const total = (championship.get(e.name) || 0) + POINTS[i];
    championship.set(e.name, total);
    return {
      ...e,
      points: POINTS[i],
      total,
      timeText: i === 0 ? formatTime(e.time) : `+${((e.time - entries[0].time) / 1000).toFixed(1)}s`,
    };
  });
  const place = G.results.findIndex((r) => r.isPlayer) + 1;
  G.resultsTitle = `${G.track.name} — you finished P${place} of 9`;
  G.screen = 'results';
}
