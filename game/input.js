// input.js — keyboard and on-screen pedals. Held keys are polled each frame; presses are
// queued as events so menus never miss a tap between frames.

export const held = {
  left: false, right: false, gas: false, brake: false, drift: false, nitro: false,
};

const pressQueue = [];

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'gas', KeyW: 'gas',
  ArrowDown: 'brake', KeyS: 'brake',
  Space: 'drift',
  ShiftLeft: 'nitro', ShiftRight: 'nitro', KeyN: 'nitro',
};

export function installInput(canvas, onPress, onPointer) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    const action = KEYMAP[e.code];
    if (action) held[action] = true;
    if (!e.repeat) {
      pressQueue.push(e.code);
      onPress(e.code);
    }
  });
  window.addEventListener('keyup', (e) => {
    const action = KEYMAP[e.code];
    if (action) held[action] = false;
  });
  window.addEventListener('blur', () => {
    for (const k of Object.keys(held)) held[k] = false;
  });
  // Pointer pedals and menu taps share one path: canvas coordinates in game pixels.
  const toGame = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    onPointer('down', toGame(e), e.pointerId);
  });
  canvas.addEventListener('pointerup', (e) => onPointer('up', toGame(e), e.pointerId));
  canvas.addEventListener('pointercancel', (e) => onPointer('up', toGame(e), e.pointerId));
}

export function drainPresses() {
  const out = pressQueue.slice();
  pressQueue.length = 0;
  return out;
}

// Pedal layout, shared by the renderer and the pointer hit test.
export function pedalZones(width, height) {
  return [
    { id: 'left', x: 24, y: height - 118, w: 84, h: 84, label: '◀' },
    { id: 'right', x: 122, y: height - 118, w: 84, h: 84, label: '▶' },
    { id: 'drift', x: width - 316, y: height - 118, w: 84, h: 84, label: 'DRIFT' },
    { id: 'brake', x: width - 218, y: height - 118, w: 84, h: 84, label: 'BRAKE' },
    { id: 'gas', x: width - 120, y: height - 118, w: 96, h: 84, label: 'GAS' },
  ];
}

export function pedalAt(zones, x, y) {
  for (const z of zones) {
    if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return z.id;
  }
  return null;
}
