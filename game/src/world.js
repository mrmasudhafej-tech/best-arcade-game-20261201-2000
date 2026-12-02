// Emberfall rules: what falls, what it is worth, and what ends a run.
// The world is a plain object stepped at a fixed rate, so the same seed
// always plays the same fall — that is how the staged screenshots are made.
import { BASKET, FALL, FIELD, RULES, SCORING, SPAWN } from './config.js';
import { playCatch, playGameOver, playGraze, playHit, playShield, playSunshard } from './audio.js';

export const KIND_SHARD = 'shard';
export const KIND_CINDER = 'cinder';
export const KIND_SUNSHARD = 'sunshard';
export const KIND_SHIELD = 'shield';

export const EVENT_OVER = 1;
export const EVENT_HIT = 2;
export const EVENT_CAUGHT = 4;

/** mulberry32: a tiny seeded generator, so staged scenes are repeatable. */
export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function createWorld(seed) {
  return {
    seed,
    random: seededRandom(seed),
    basketX: FIELD.width / 2 - BASKET.width / 2,
    items: [],
    particles: [],
    stars: makeStars(seededRandom(seed ^ 0x9e3779b9)),
    score: 0,
    best: loadBest(),
    lives: RULES.lives,
    wave: 1,
    caughtThisWave: 0,
    combo: 0,
    bestCombo: 0,
    shield: false,
    spawnTimer: 0.4,
    time: 0,
    shake: 0,
    flash: 0,
    over: false,
    deathReason: '',
    grazed: new Set(),
    catches: 0,
    grazes: 0,
  };
}

function makeStars(random) {
  const stars = [];
  for (let index = 0; index < 90; index += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      size: 1 + random() * 2,
      twinkle: random() * Math.PI * 2,
    });
  }
  return stars;
}

function loadBest() {
  try {
    const stored = window.localStorage.getItem('emberfall-best');
    const value = stored === null ? 0 : Number.parseInt(stored, 10);
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

function saveBest(world) {
  if (world.score <= world.best) return;
  world.best = world.score;
  try {
    window.localStorage.setItem('emberfall-best', String(world.best));
  } catch {
    // Private mode or no storage: the best score simply does not persist.
  }
}

/** Back to a fresh run, keeping the best score. */
export function resetWorld(world) {
  const best = world.best;
  const fresh = createWorld(world.seed);
  fresh.best = best;
  Object.assign(world, fresh);
}

function waveSpeed(world) {
  return Math.min(FALL.waveSpeedCap, FALL.waveSpeedGain * (world.wave - 1));
}

function spawnItem(world, forcedKind) {
  const random = world.random;
  const roll = forcedKind ?? pickKind(world);
  const speedBoost = waveSpeed(world);
  const x = 30 + random() * (FIELD.width - 60);
  const base = {
    x,
    y: -30,
    drift: (random() * 2 - 1) * FALL.driftMax,
    spin: random() * Math.PI * 2,
    spinSpeed: (random() * 2 - 1) * 2.4,
    active: true,
    id: world.time + random(),
  };
  if (roll === KIND_CINDER) {
    world.items.push({ ...base, kind: KIND_CINDER, size: 20 + random() * 8, speed: FALL.cinderSpeedMin + random() * (FALL.cinderSpeedMax - FALL.cinderSpeedMin) + speedBoost });
  } else if (roll === KIND_SUNSHARD) {
    world.items.push({ ...base, kind: KIND_SUNSHARD, size: 15, speed: FALL.sunshardSpeedMin + random() * (FALL.sunshardSpeedMax - FALL.sunshardSpeedMin) + speedBoost });
  } else if (roll === KIND_SHIELD) {
    world.items.push({ ...base, kind: KIND_SHIELD, size: 16, speed: FALL.shardSpeedMin + speedBoost * 0.5 });
  } else {
    world.items.push({ ...base, kind: KIND_SHARD, size: 13 + random() * 5, speed: FALL.shardSpeedMin + random() * (FALL.shardSpeedMax - FALL.shardSpeedMin) + speedBoost });
  }
}

function pickKind(world) {
  const random = world.random;
  const cinderChance = Math.min(SPAWN.cinderCap, SPAWN.cinderChance + SPAWN.cinderGain * (world.wave - 1));
  const roll = random();
  if (roll < SPAWN.shieldChance && !world.shield) return KIND_SHIELD;
  if (roll < SPAWN.shieldChance + SPAWN.sunshardChance) return KIND_SUNSHARD;
  if (roll < SPAWN.shieldChance + SPAWN.sunshardChance + cinderChance) return KIND_CINDER;
  return KIND_SHARD;
}

function burstParticles(world, x, y, color, count) {
  for (let index = 0; index < count; index += 1) {
    const angle = world.random() * Math.PI * 2;
    const speed = 60 + world.random() * 160;
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 40,
      life: 0.45 + world.random() * 0.3,
      age: 0,
      color,
      size: 2 + world.random() * 3,
    });
  }
}

function comboMultiplier(world) {
  return 1 + Math.min(world.combo, SCORING.comboCap) * 0.5;
}

function catchItem(world, item) {
  item.active = false;
  world.catches += 1;
  if (item.kind === KIND_SHIELD) {
    world.shield = true;
    playShield();
    burstParticles(world, item.x, item.y, '#7fe7c4', 14);
    return EVENT_CAUGHT;
  }
  world.combo += 1;
  world.bestCombo = Math.max(world.bestCombo, world.combo);
  const points = Math.round((item.kind === KIND_SUNSHARD ? SCORING.sunshard : SCORING.shard) * comboMultiplier(world));
  world.score += points;
  world.caughtThisWave += 1;
  if (item.kind === KIND_SUNSHARD) {
    playSunshard();
    burstParticles(world, item.x, item.y, '#ff9d2e', 22);
  } else {
    playCatch(world.combo);
    burstParticles(world, item.x, item.y, '#ffd94d', 10);
  }
  if (world.caughtThisWave >= SCORING.waveCatchTarget) {
    world.wave += 1;
    world.caughtThisWave = 0;
    world.score += SCORING.waveBonus;
    if (world.wave % RULES.stormEveryWaves === 0) {
      for (let index = 0; index < RULES.stormCount; index += 1) spawnItem(world, KIND_SHARD);
    }
  }
  return EVENT_CAUGHT;
}

function strikeBasket(world, item) {
  item.active = false;
  if (world.shield) {
    world.shield = false;
    world.deathReason = 'The lantern shield took the cinder!';
    burstParticles(world, item.x, item.y, '#7fe7c4', 20);
    playShield();
    return EVENT_HIT;
  }
  world.lives -= 1;
  world.combo = 0;
  world.shake = RULES.shakeSeconds;
  world.flash = RULES.flashSeconds;
  world.deathReason = 'A cinder struck the basket!';
  burstParticles(world, item.x, item.y, '#ff5a3c', 26);
  playHit();
  if (world.lives <= 0) {
    world.over = true;
    saveBest(world);
    playGameOver();
    return EVENT_HIT | EVENT_OVER;
  }
  return EVENT_HIT;
}

/**
 * Step the world by `step` seconds. `direction` is -1, 0 or 1 from the keys;
 * `pointerX` is the basket centre the mouse wants, or null. Returns event flags.
 */
export function stepWorld(world, step, direction, pointerX) {
  if (world.over) return 0;
  world.time += step;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - step);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - step);

  if (pointerX !== null) {
    const target = pointerX - BASKET.width / 2;
    const maxMove = BASKET.speed * step;
    world.basketX += Math.max(-maxMove, Math.min(maxMove, target - world.basketX));
  } else if (direction !== 0) {
    world.basketX += direction * BASKET.speed * step;
  }
  world.basketX = Math.max(0, Math.min(FIELD.width - BASKET.width, world.basketX));

  world.spawnTimer -= step;
  if (world.spawnTimer <= 0) {
    spawnItem(world);
    const interval = Math.max(SPAWN.minInterval, SPAWN.startInterval - SPAWN.intervalGain * (world.wave - 1));
    world.spawnTimer = interval * (0.7 + world.random() * 0.6);
  }

  let events = 0;
  const basketTop = BASKET.y;
  const basketBottom = BASKET.y + BASKET.height;
  const basketLeft = world.basketX;
  const basketRight = world.basketX + BASKET.width;
  for (const item of world.items) {
    if (!item.active) continue;
    item.y += item.speed * step;
    item.x += item.drift * step;
    item.spin += item.spinSpeed * step;
    if (item.x < 10) item.x = 10;
    if (item.x > FIELD.width - 10) item.x = FIELD.width - 10;

    const withinX = item.x + item.size > basketLeft - BASKET.catchBonus && item.x - item.size < basketRight + BASKET.catchBonus;
    const overlapsBasket = withinX && item.y + item.size > basketTop && item.y - item.size < basketBottom;
    if (overlapsBasket) {
      if (item.kind === KIND_CINDER) events |= strikeBasket(world, item);
      else events |= catchItem(world, item);
      continue;
    }
    // A cinder that whistles past the basket's edge earns a graze bonus: risk pays.
    if (item.kind === KIND_CINDER && !world.grazed.has(item.id)) {
      const nearX = item.x > basketLeft - RULES.grazeDistance - item.size && item.x < basketRight + RULES.grazeDistance + item.size;
      if (nearX && item.y > basketTop - 30 && item.y < basketBottom + 30) {
        world.grazed.add(item.id);
        world.score += SCORING.graze;
        world.grazes += 1;
        playGraze();
      }
    }
    if (item.y - item.size > FIELD.groundY) {
      item.active = false;
      if (item.kind === KIND_SHARD || item.kind === KIND_SUNSHARD) {
        if (RULES.comboOnMiss) world.combo = 0;
        world.deathReason = 'A star-shard hit the ground — combo lost!';
      }
    }
  }
  world.items = world.items.filter((item) => item.active);
  for (const particle of world.particles) {
    particle.age += step;
    particle.x += particle.vx * step;
    particle.y += particle.vy * step;
    particle.vy += 220 * step;
  }
  world.particles = world.particles.filter((particle) => particle.age < particle.life);
  return events;
}
