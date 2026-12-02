// Emberfall tuning: every number that shapes how the game feels lives here,
// so balancing the fall speed, the scoring and the wave ramp never means
// hunting through the rules or the drawing code.
export const FIELD = {
  width: 960,
  height: 640,
  groundY: 600,
  hudHeight: 56,
};

export const BASKET = {
  width: 104,
  height: 26,
  y: 566,
  speed: 520,
  catchBonus: 14,
};

export const FALL = {
  shardSpeedMin: 130,
  shardSpeedMax: 210,
  cinderSpeedMin: 170,
  cinderSpeedMax: 260,
  sunshardSpeedMin: 300,
  sunshardSpeedMax: 360,
  driftMax: 46,
  waveSpeedGain: 16,
  waveSpeedCap: 420,
};

export const SPAWN = {
  startInterval: 0.72,
  minInterval: 0.30,
  intervalGain: 0.035,
  cinderChance: 0.30,
  cinderGain: 0.028,
  cinderCap: 0.55,
  sunshardChance: 0.07,
  shieldChance: 0.05,
};

export const SCORING = {
  shard: 10,
  sunshard: 50,
  graze: 15,
  comboStep: 5,
  comboCap: 8,
  waveCatchTarget: 18,
  waveBonus: 100,
};

export const RULES = {
  lives: 3,
  comboOnMiss: true,
  grazeDistance: 26,
  stormEveryWaves: 5,
  stormCount: 10,
  shakeSeconds: 0.28,
  flashSeconds: 0.22,
  step: 1 / 120,
};

export const PALETTE = {
  skyTop: '#0b1026',
  skyBottom: '#1c2a52',
  star: '#f5f0d8',
  shard: '#ffd94d',
  shardCore: '#fff7cc',
  sunshard: '#ff9d2e',
  cinder: '#ff5a3c',
  cinderCore: '#ffc46b',
  basket: '#7fe7c4',
  basketRim: '#eafff6',
  ground: '#2a1e3f',
  hud: '#ffffff',
  hudDim: '#aab4e8',
  danger: '#ff6b6b',
  panel: 'rgba(8, 12, 30, 0.82)',
};
