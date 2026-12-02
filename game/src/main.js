// Emberfall wiring: the fixed-step loop, the title / play / game-over screens,
// and the ?shot= scenes the screenshots are taken from. The game runs from
// static files only and makes no network request.
import { FIELD, RULES } from './config.js';
import { playStart, toggleMute, unlockAudio } from './audio.js';
import { bindInput, drainPresses, moveDirection, pointerTarget, wasPressed } from './input.js';
import { createWorld, resetWorld, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, renderGame } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '7', 10);
const seed = Number.isFinite(seedParam) ? seedParam : 7;
const shotName = params.get('shot');

const world = createWorld(seed);
let screen = SCREEN_TITLE;
let paused = false;
let staged = false;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  const width = Math.max(320, Math.floor(FIELD.width * scale));
  const height = Math.max(240, Math.floor(FIELD.height * scale));
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
}

function announce() {
  if (statusLine === null) return;
  statusLine.textContent = screen === SCREEN_OVER
    ? `Game over. Final score ${world.score}. Wave ${world.wave}.`
    : `Score ${world.score}. Wave ${world.wave}. Lives ${world.lives}.`;
}

function startRun() {
  resetWorld(world);
  world.seed = seed;
  screen = SCREEN_PLAY;
  paused = false;
  drainPresses();
  unlockAudio();
  playStart();
  announce();
}

function showTitle() {
  resetWorld(world);
  world.seed = seed;
  screen = SCREEN_TITLE;
  drainPresses();
  announce();
}

bindInput(canvas);
fitCanvas();
window.addEventListener('resize', fitCanvas);

if (shotName !== null) {
  const stagedShot = stageShot(shotName, world);
  screen = stagedShot.screen;
  staged = true;
  announce();
}

let lastTime = performance.now();
let accumulator = 0;
let elapsed = 0;

function frame(now) {
  const delta = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  elapsed += delta;

  if (!staged) {
    if (wasPressed('mute')) {
      const muted = toggleMute();
      if (statusLine !== null) statusLine.textContent = muted ? 'Sound off.' : 'Sound on.';
    }
    if (screen === SCREEN_TITLE) {
      if (wasPressed('confirm') || wasPressed('restart')) startRun();
      accumulator = 0;
      stepWorld(world, RULES.step, 0, FIELD.width / 2);
    } else if (screen === SCREEN_PLAY) {
      if (wasPressed('pause')) paused = !paused;
      if (!paused) {
        accumulator += delta;
        while (accumulator >= RULES.step) {
          stepWorld(world, RULES.step, moveDirection(), pointerTarget());
          accumulator -= RULES.step;
          if (world.over) {
            screen = SCREEN_OVER;
            announce();
            break;
          }
        }
      }
      if (wasPressed('restart')) startRun();
    } else if (screen === SCREEN_OVER) {
      if (wasPressed('restart') || wasPressed('confirm')) startRun();
    }
    drainStalePresses();
  }

  renderGame(ctx, world, screen, elapsed, paused);
  if (screen === SCREEN_TITLE && !staged) {
    // Keep the title's falling shards moving behind the panel.
    // (Stepped above; nothing else to do here.)
  }
  window.__emberfallReady = true;
  requestAnimationFrame(frame);
}

function drainStalePresses() {
  // A press consumed by no screen this frame is dropped, so holding a key
  // across a screen change cannot fire the next screen's action twice.
  wasPressed('confirm');
  wasPressed('restart');
  wasPressed('pause');
}

requestAnimationFrame(frame);
