// Emberfall input: keyboard arrows / A D steer the basket, the mouse steers
// it too (the basket follows the pointer's x), and one key restarts instantly.
// Every key press is edge-triggered through `pressed`, which the loop drains.
import { FIELD } from './config.js';

const keysDown = new Set();
const pressedKeys = new Set();
let pointerX = FIELD.width / 2;
let pointerActive = false;
let pointerUsed = false;

function keyName(event) {
  if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') return 'left';
  if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') return 'right';
  if (event.key === ' ' || event.key === 'Enter') return 'confirm';
  if (event.key === 'r' || event.key === 'R') return 'restart';
  if (event.key === 'p' || event.key === 'P') return 'pause';
  if (event.key === 'm' || event.key === 'M') return 'mute';
  return null;
}

export function bindInput(canvas) {
  window.addEventListener('keydown', (event) => {
    const name = keyName(event);
    if (name === null) return;
    if (name === 'left' || name === 'right') event.preventDefault();
    if (!event.repeat) pressedKeys.add(name);
    keysDown.add(name);
  });
  window.addEventListener('keyup', (event) => {
    const name = keyName(event);
    if (name !== null) keysDown.delete(name);
  });
  window.addEventListener('blur', () => {
    keysDown.clear();
    pointerActive = false;
  });
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointerX = ((event.clientX - rect.left) / rect.width) * FIELD.width;
    pointerActive = true;
    pointerUsed = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointerX = ((event.clientX - rect.left) / rect.width) * FIELD.width;
    pointerActive = true;
    pointerUsed = true;
    pressedKeys.add('confirm');
  });
}

/** -1, 0 or 1 from the held movement keys. */
export function moveDirection() {
  const left = keysDown.has('left') ? 1 : 0;
  const right = keysDown.has('right') ? 1 : 0;
  return right - left;
}

/** The pointer's field x when the mouse has steered recently, else null. */
export function pointerTarget() {
  return pointerActive ? pointerX : null;
}

export function pointerWasUsed() {
  return pointerUsed;
}

/** True once for each press of `name` since the last call; drains the press. */
export function wasPressed(name) {
  if (!pressedKeys.has(name)) return false;
  pressedKeys.delete(name);
  return true;
}

/** Drain every queued press (used when a screen changes, so a stale key cannot fire twice). */
export function drainPresses() {
  pressedKeys.clear();
}
