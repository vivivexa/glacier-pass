// audio.js — every sound is synthesized live with WebAudio: engine, drift screech, boost,
// countdown beeps, checkpoint chime and the finish jingle. No audio files, no network.

let ctx = null;
let master = null;
let engineOsc = null;
let engineGain = null;
let skidGain = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

// Audio contexts may only start after a user gesture; call this from any key or tap.
export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return;
  }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    // Engine: a sawtooth through a lowpass, pitch follows speed.
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 60;
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 900;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(master);
    engineOsc.start();
    // Skid: looped filtered noise, gain follows drift and off-road slide.
    const noise = ctx.createBufferSource();
    const len = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    noise.buffer = buffer;
    noise.loop = true;
    const skidFilter = ctx.createBiquadFilter();
    skidFilter.type = 'bandpass';
    skidFilter.frequency.value = 1400;
    skidGain = ctx.createGain();
    skidGain.gain.value = 0;
    noise.connect(skidFilter);
    skidFilter.connect(skidGain);
    skidGain.connect(master);
    noise.start();
  } catch (err) {
    ctx = null; // A silent game is still a game.
  }
}

export function updateEngine(speedPercent, racing, drifting, offroad) {
  if (!ctx || !engineOsc) return;
  const t = ctx.currentTime;
  const freq = 55 + speedPercent * 185;
  engineOsc.frequency.setTargetAtTime(freq, t, 0.06);
  engineGain.gain.setTargetAtTime(racing ? 0.05 + speedPercent * 0.05 : 0.012, t, 0.08);
  skidGain.gain.setTargetAtTime(drifting ? 0.11 : offroad && speedPercent > 0.25 ? 0.05 : 0, t, 0.05);
}

function blip(freq, dur, type, gain, when = 0, slideTo = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g);
  g.connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export function playCountBeep(final) {
  blip(final ? 880 : 440, final ? 0.5 : 0.18, 'square', 0.12);
}

export function playCheckpoint() {
  blip(660, 0.12, 'triangle', 0.14);
  blip(990, 0.2, 'triangle', 0.14, 0.09);
}

export function playBoost() {
  blip(300, 0.35, 'sawtooth', 0.08, 0, 1200);
}

export function playScrape() {
  blip(180, 0.16, 'square', 0.1, 0, 90);
}

export function playClick() {
  blip(720, 0.06, 'triangle', 0.08);
}

export function playFinishJingle() {
  const notes = [523, 659, 784, 1046, 784, 1046];
  notes.forEach((n, i) => blip(n, 0.22, 'triangle', 0.13, i * 0.13));
}

export function playLapJingle() {
  blip(784, 0.12, 'triangle', 0.12);
  blip(1046, 0.18, 'triangle', 0.12, 0.1);
}
