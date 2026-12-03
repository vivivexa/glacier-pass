// tracks.js — the three championship circuits: shape recipes, biome palettes and minimap outlines.
// Each track is a list of road pieces (enter / hold / leave segments, curve, hill). The minimap
// outline is integrated from the same curve data the road is built from, so the shape on the
// minimap is the shape you drive.

export const SEGMENT_LENGTH = 200;
export const RUMBLE_LENGTH = 3;
export const ROAD_WIDTH = 2000;
export const TOTAL_LAPS = 3;

const LENGTH = { none: 0, short: 25, medium: 50, long: 80 };
const CURVE = { none: 0, easy: 2, medium: 4, hard: 6 };
const HILL = { none: 0, low: 20, medium: 40, high: 60 };

// A piece is [enter, hold, leave, curve, hill] in segments / curve units / hill units.
function pieces(list) {
  return list.map(([e, h, l, c, y]) => ({ enter: e, hold: h, leave: l, curve: c, hill: y }));
}

export const TRACKS = [
  {
    id: 'glacier-pass',
    name: 'GLACIER PASS',
    tagline: 'Alpine noon · snow, pines, glacier lake',
    laps: TOTAL_LAPS,
    palette: {
      skyTop: '#2e6fd8', skyMid: '#7db8f2', skyLow: '#cfe9ff',
      farPeak: '#8fb4dd', nearPeak: '#5d84b4', snowCap: '#ffffff',
      lake: '#2fd4c4', lakeDeep: '#17a8b8',
      groundLight: '#eef5fd', groundDark: '#dbe9f7',
      roadLight: '#46536a', roadDark: '#3e4b61',
      rumbleA: '#e63946', rumbleB: '#f4f8ff', lane: '#f8fbff',
      tree: '#14532d', treeDark: '#0b3d20', trunk: '#5b3a24',
      rock: '#7d8aa0', fog: '#dcefff', fogDensity: 3.2,
      sun: '#fff7d6',
    },
    // Long climb, a hairpin above the lake, an S-chicane, then the fast downhill home.
    recipe: pieces([
      [LENGTH.medium, LENGTH.medium, LENGTH.medium, CURVE.none, HILL.low],
      [LENGTH.medium, LENGTH.long, LENGTH.medium, CURVE.easy, HILL.medium],
      [LENGTH.short, LENGTH.medium, LENGTH.short, -CURVE.medium, HILL.low],
      [LENGTH.long, LENGTH.long, LENGTH.long, CURVE.hard, HILL.high],
      [LENGTH.medium, LENGTH.medium, LENGTH.medium, -CURVE.easy, -HILL.low],
      [LENGTH.short, LENGTH.short, LENGTH.short, CURVE.medium, HILL.none],
      [LENGTH.short, LENGTH.short, LENGTH.short, -CURVE.medium, HILL.none],
      [LENGTH.long, LENGTH.long, LENGTH.long, -CURVE.easy, -HILL.medium],
      [LENGTH.medium, LENGTH.long, LENGTH.medium, CURVE.easy, -HILL.high],
      [LENGTH.medium, LENGTH.medium, LENGTH.medium, CURVE.none, -HILL.low],
    ]),
  },
  {
    id: 'ember-coast',
    name: 'EMBER COAST',
    tagline: 'Dusk cliffs over a copper sea',
    laps: TOTAL_LAPS,
    palette: {
      skyTop: '#3b2a6b', skyMid: '#b84a6e', skyLow: '#ffb36b',
      farPeak: '#6e4a7a', nearPeak: '#4a3358', snowCap: '#ffd9a0',
      lake: '#ff9a5c', lakeDeep: '#e06a4a',
      groundLight: '#8a6a4e', groundDark: '#75583f',
      roadLight: '#4a4258', roadDark: '#423b50',
      rumbleA: '#ffb36b', rumbleB: '#fff3e0', lane: '#ffe9c9',
      tree: '#2e5d3a', treeDark: '#1d4028', trunk: '#6b4630',
      rock: '#8a6a5c', fog: '#f2a56b', fogDensity: 3.8,
      sun: '#ffd98a',
    },
    // A great coastal crescent: one long right sweeper, a tight kink, esses along the cliffs.
    recipe: pieces([
      [LENGTH.long, LENGTH.long, LENGTH.long, CURVE.medium, HILL.low],
      [LENGTH.medium, LENGTH.medium, LENGTH.medium, CURVE.easy, HILL.medium],
      [LENGTH.short, LENGTH.short, LENGTH.short, -CURVE.hard, HILL.none],
      [LENGTH.medium, LENGTH.long, LENGTH.medium, -CURVE.easy, -HILL.low],
      [LENGTH.short, LENGTH.medium, LENGTH.short, CURVE.medium, HILL.low],
      [LENGTH.short, LENGTH.medium, LENGTH.short, -CURVE.medium, HILL.none],
      [LENGTH.long, LENGTH.long, LENGTH.long, CURVE.easy, -HILL.medium],
      [LENGTH.medium, LENGTH.medium, LENGTH.medium, CURVE.none, HILL.low],
      [LENGTH.medium, LENGTH.long, LENGTH.medium, -CURVE.easy, -HILL.low],
    ]),
  },
  {
    id: 'pine-hollow',
    name: 'PINE HOLLOW',
    tagline: 'Dawn fog · switchbacks in the pines',
    laps: TOTAL_LAPS,
    palette: {
      skyTop: '#4a7a8c', skyMid: '#9fc4bd', skyLow: '#e8f3e4',
      farPeak: '#6d968c', nearPeak: '#47705f', snowCap: '#eef7ee',
      lake: '#7fc9b8', lakeDeep: '#4f9d8a',
      groundLight: '#5d8a5a', groundDark: '#4c774c',
      roadLight: '#4c5548', roadDark: '#434c40',
      rumbleA: '#f2e6c9', rumbleB: '#3f6b4f', lane: '#f6f2df',
      tree: '#1e4d2e', treeDark: '#12331d', trunk: '#4a3220',
      rock: '#6d7a6a', fog: '#d7e8d5', fogDensity: 5.2,
      sun: '#fff3c4',
    },
    // Tight forest switchbacks: brake early, drift the hairpins, mind the fog.
    recipe: pieces([
      [LENGTH.short, LENGTH.medium, LENGTH.short, CURVE.hard, HILL.low],
      [LENGTH.short, LENGTH.short, LENGTH.short, -CURVE.hard, HILL.medium],
      [LENGTH.medium, LENGTH.medium, LENGTH.medium, CURVE.medium, -HILL.low],
      [LENGTH.short, LENGTH.medium, LENGTH.short, -CURVE.medium, HILL.high],
      [LENGTH.short, LENGTH.short, LENGTH.short, CURVE.hard, -HILL.medium],
      [LENGTH.medium, LENGTH.long, LENGTH.medium, -CURVE.easy, HILL.low],
      [LENGTH.short, LENGTH.medium, LENGTH.short, CURVE.medium, -HILL.high],
      [LENGTH.medium, LENGTH.medium, LENGTH.medium, CURVE.none, HILL.none],
    ]),
  },
];

// Integrate the curve recipe into a closed 2D outline for the minimap and track cards.
// Heading turns with the curve; a closure correction spreads the end gap so the loop joins.
export function buildMinimapOutline(track) {
  // Two passes: first collect each segment's raw heading change (clamped, so one long
  // hard bend cannot swallow the whole loop), then scale them so the lap turns exactly
  // once — the outline closes like a real circuit and keeps each track's character.
  const changes = [];
  for (const piece of track.recipe) {
    const total = piece.enter + piece.hold + piece.leave;
    for (let i = 0; i < total; i++) {
      let curve = piece.curve;
      if (i < piece.enter) curve = piece.curve * (i / Math.max(1, piece.enter));
      else if (i >= piece.enter + piece.hold) {
        const t = (i - piece.enter - piece.hold) / Math.max(1, piece.leave);
        curve = piece.curve * (1 - t);
      }
      changes.push(Math.max(-0.02, Math.min(0.02, curve * 0.004)));
    }
  }
  const rawSum = changes.reduce((a, b) => a + b, 0);
  const scaleTurn = rawSum > 0.5 ? (Math.PI * 2) / rawSum : 1;
  // Low-pass the heading itself: a hard hairpin becomes a flowing loop turn on the
  // outline instead of a knot, while the track's overall character survives.
  const headings = [];
  let heading = 0;
  for (const change of changes) {
    heading += change * scaleTurn;
    headings.push(heading);
  }
  const win = 45;
  const smoothHeadings = headings.map((h, i) => {
    let sum = 0;
    let count = 0;
    for (let k = -win; k <= win; k++) {
      const j = i + k;
      if (j < 0 || j >= headings.length) continue;
      // Unwrap neighbours near the 2π seam so the average stays honest.
      let v = headings[j];
      while (v - h > Math.PI) v -= Math.PI * 2;
      while (v - h < -Math.PI) v += Math.PI * 2;
      sum += v;
      count++;
    }
    return sum / count;
  });
  const points = [];
  let x = 0;
  let y = 0;
  for (const h of smoothHeadings) {
    x += Math.sin(h);
    y -= Math.cos(h);
    points.push({ x, y, heading: h });
  }
  // Smooth the polyline so the outline reads as a circuit, not a scribble.
  for (let pass = 0; pass < 2; pass++) {
    const src = points.map((p) => ({ ...p }));
    for (let i = 0; i < points.length; i++) {
      const a = src[(i - 2 + points.length) % points.length];
      const b = src[(i + 2) % points.length];
      points[i].x = (a.x + src[i].x * 2 + b.x) / 4;
      points[i].y = (a.y + src[i].y * 2 + b.y) / 4;
    }
  }
  // Closure correction: walk the end gap back to the start, spread evenly.
  const gapX = x;
  const gapY = y;
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const t = (i + 1) / n;
    points[i].x -= gapX * t;
    points[i].y -= gapY * t;
  }
  // Normalise into a unit box, keeping the aspect ratio.
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of points) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  const w = Math.max(1, maxX - minX);
  const h = Math.max(1, maxY - minY);
  const scale = 1 / Math.max(w, h);
  const ox = (1 - w * scale) / 2;
  const oy = (1 - h * scale) / 2;
  return points.map((p) => ({ x: ox + (p.x - minX) * scale, y: oy + (p.y - minY) * scale }));
}

// The segment indices where the two checkpoint arches stand (one third and two thirds round).
export function checkpointSegments(segmentCount) {
  return [Math.floor(segmentCount / 3), Math.floor((segmentCount * 2) / 3)];
}

export function trackLengthMeters(segmentCount) {
  return Math.round((segmentCount * SEGMENT_LENGTH) / 50);
}
