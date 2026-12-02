// Emberfall screenshot scenes behind ?shot=start|play|end. Each scene steps
// the real rules forward from a fresh seeded world, steered by an autopilot,
// so every screenshot is a frame a real short game produces: the title over
// falling shards, a busy mid-game frame, and the game-over panel with its
// final score. The same seed always gives the same frames.
import { BASKET, FIELD, RULES } from './config.js';
import { KIND_CINDER, KIND_SHARD, KIND_SUNSHARD, createWorld, resetWorld, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 24;
const END_LIMIT_SECONDS = 480;
const STEP = RULES.step;

/** The x-centre of the lowest falling item of the wanted kinds, or null. */
function lowestTargetX(world, kinds) {
  let target = null;
  let lowestY = -Infinity;
  for (const item of world.items) {
    if (!item.active || !kinds.includes(item.kind)) continue;
    if (item.y > lowestY) {
      lowestY = item.y;
      target = item.x;
    }
  }
  return target;
}

/** Earliest seconds until a cinder lands on a basket centred at `centreX`, or Infinity. */
function dangerAt(world, centreX, horizon) {
  const left = centreX - BASKET.width / 2;
  const right = centreX + BASKET.width / 2;
  let earliest = Infinity;
  for (const item of world.items) {
    if (!item.active || item.kind !== KIND_CINDER) continue;
    const timeToBasket = (BASKET.y - item.y) / item.speed;
    if (timeToBasket < 0 || timeToBasket > horizon) continue;
    const landingX = item.x + item.drift * timeToBasket;
    if (landingX + item.size > left && landingX - item.size < right) earliest = Math.min(earliest, timeToBasket);
  }
  return earliest;
}

/**
 * Careful pilot: look ahead at where the basket could be, refuse any spot a
 * cinder will reach soon, and among the safe spots take the one nearest the
 * lowest shard. It plays the way a watchful player does, so the play scene
 * stays a mid-game frame with lives left.
 */
function carefulPilot(world) {
  const centre = world.basketX + BASKET.width / 2;
  const target = lowestTargetX(world, [KIND_SUNSHARD, KIND_SHARD]);
  let bestDirection = 0;
  let bestScore = -Infinity;
  for (const direction of [-1, 0, 1]) {
    const projected = Math.max(BASKET.width / 2, Math.min(FIELD.width - BASKET.width / 2, centre + direction * 150));
    const danger = dangerAt(world, projected, 1.3);
    const distance = target === null ? 0 : Math.abs(target - projected);
    const score = (danger === Infinity ? 1000 : danger * 220) - distance;
    if (score > bestScore) {
      bestScore = score;
      bestDirection = direction;
    }
  }
  if (bestDirection !== 0) return bestDirection;
  if (target === null) return 0;
  if (target > centre + 10) return 1;
  if (target < centre - 10) return -1;
  return 0;
}

/** Hurried pilot: chases shards and never looks up at the cinders. */
function hurriedPilot(world, stepIndex) {
  if (stepIndex % 2 === 0) return 0;
  const centre = world.basketX + BASKET.width / 2;
  const target = lowestTargetX(world, [KIND_SUNSHARD, KIND_SHARD]);
  if (target === null) return 0;
  if (target > centre + 14) return 1;
  if (target < centre - 14) return -1;
  return 0;
}

/**
 * Set `world` to the named scene and return the screen to draw and the best
 * score to show. Any other name stages the title scene.
 */
export function stageShot(name, world) {
  resetWorld(world);
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) stepWorld(world, STEP, 0, FIELD.width / 2);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const pilot = name === 'end' ? hurriedPilot : carefulPilot;
  for (let index = 0; index < limit / STEP; index += 1) {
    const direction = pilot(world, index);
    const events = stepWorld(world, STEP, direction, null);
    if (world.over) break;
    if (name === 'play' && index === Math.floor(PLAY_SECONDS / STEP) - 1) break;
    void events;
  }
  const over = world.over;
  if (name === 'play') {
    // A mid-game frame shows the night sky, not the red strike flash frozen
    // at the moment the staging stopped stepping.
    world.flash = 0;
    world.shake = 0;
  }
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.score };
}

export function createShotWorld(seed) {
  return createWorld(seed);
}
