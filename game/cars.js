// cars.js — the car roster as data: the three player classes with their handling stats
// and colours, plus the eight rivals' names and liveries. Artwork lives in car-sprites.js.

export const CAR_CLASSES = [
  {
    id: 'rally',
    name: 'RALLY HATCH',
    blurb: 'Featherweight · drifts easily, charges boost fast',
    topSpeed: 0.97, accel: 1.05, grip: 0.92, driftCharge: 1.3,
    colors: { body: '#e63946', dark: '#a11f2e', accent: '#ffd23f', glass: '#bfe8ff' },
  },
  {
    id: 'gt',
    name: 'GT COUPE',
    blurb: 'Balanced and planted — the all-rounder',
    topSpeed: 1.0, accel: 1.0, grip: 1.05, driftCharge: 1.0,
    colors: { body: '#1d6fe0', dark: '#123f7d', accent: '#f4f8ff', glass: '#cfeeff' },
  },
  {
    id: 'buggy',
    name: 'ICE BUGGY',
    blurb: 'Slow launch · shrugs off snow, fastest flat out',
    topSpeed: 1.06, accel: 0.9, grip: 0.98, driftCharge: 0.85, offroad: 1.5,
    colors: { body: '#ffb703', dark: '#b97d02', accent: '#101318', glass: '#e8fbff' },
  },
];

export const RIVAL_NAMES = ['PIKE', 'NOVA', 'HAZE', 'BRIO', 'TALO', 'MIRA', 'JUNO', 'SKYE'];
export const RIVAL_COLORS = [
  { body: '#7b2ff7', dark: '#4a1a99', accent: '#f4f8ff', glass: '#e6d9ff' },
  { body: '#06d6a0', dark: '#04805f', accent: '#101318', glass: '#d9fff2' },
  { body: '#ff7b00', dark: '#a34e00', accent: '#fff3e0', glass: '#ffe9c9' },
  { body: '#ef476f', dark: '#a12245', accent: '#ffd23f', glass: '#ffe0ea' },
  { body: '#118ab2', dark: '#0a5570', accent: '#f4f8ff', glass: '#d3f4ff' },
  { body: '#ffd60a', dark: '#bfa008', accent: '#101318', glass: '#fffbe0' },
  { body: '#3a86ff', dark: '#1c4f9e', accent: '#ffbe0b', glass: '#dbeeff' },
  { body: '#8338ec', dark: '#4d1f8f', accent: '#06d6a0', glass: '#eadcff' },
];
