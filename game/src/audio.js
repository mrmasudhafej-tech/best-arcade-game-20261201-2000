// Emberfall sound: every effect is a short WebAudio oscillator phrase made
// up on the spot, so the game ships no audio files and makes no request.
// The context is created on the first player gesture, as browsers require.
let context = null;
let muted = false;

function ensureContext() {
  if (context !== null) return context;
  const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
  if (AudioContextClass === undefined) return null;
  context = new AudioContextClass();
  return context;
}

function tone(frequency, seconds, kind, gainValue, slideTo) {
  if (muted) return;
  const audio = ensureContext();
  if (audio === null) return;
  if (audio.state === 'suspended') void audio.resume();
  const now = audio.currentTime;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = kind;
  oscillator.frequency.setValueAtTime(frequency, now);
  if (slideTo !== undefined) oscillator.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
  gain.gain.setValueAtTime(gainValue, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.start(now);
  oscillator.stop(now + seconds);
}

/** A bright rising chime when a shard lands in the basket. Higher combos chime higher. */
export function playCatch(combo) {
  const base = 520 + Math.min(combo, 8) * 60;
  tone(base, 0.12, 'sine', 0.16, base * 1.5);
  tone(base * 2, 0.09, 'triangle', 0.06);
}

/** A warm low thud for a sunshard, the rare fast prize. */
export function playSunshard() {
  tone(340, 0.2, 'triangle', 0.2, 880);
  tone(680, 0.16, 'sine', 0.12, 1320);
}

/** A harsh buzz when a cinder strikes the basket. */
export function playHit() {
  tone(180, 0.25, 'sawtooth', 0.18, 70);
  tone(90, 0.3, 'square', 0.08, 50);
}

/** A soft tick for a graze: a cinder that nearly hit. */
export function playGraze() {
  tone(1200, 0.05, 'sine', 0.07, 1600);
}

/** A short shield shimmer when the lantern shield is picked up. */
export function playShield() {
  tone(440, 0.14, 'sine', 0.12, 660);
  tone(660, 0.14, 'sine', 0.1, 990);
}

/** The descending phrase for game over. */
export function playGameOver() {
  tone(392, 0.22, 'triangle', 0.16, 392);
  setTimeout(() => tone(311, 0.22, 'triangle', 0.16, 311), 160);
  setTimeout(() => tone(233, 0.4, 'triangle', 0.16, 180), 320);
}

/** A click for starting and restarting. */
export function playStart() {
  tone(523, 0.08, 'triangle', 0.12, 784);
}

export function unlockAudio() {
  ensureContext();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}
