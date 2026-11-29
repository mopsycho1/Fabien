// Sound effects and battle music, all made in code with the Web Audio API.
// There are no sound files: each sound is built from simple waves and noise.
//
// Browsers only allow sound after the player taps something, so the game
// calls startAudio() on the first tap (the title screen).
// If the browser has no Web Audio (or it fails), every function here quietly
// does nothing, so the game never breaks because of sound.

let ctx = null;        // the audio system
let master = null;     // overall volume
let sfxBus = null;     // volume for sound effects
let musicBus = null;   // volume for music
let noise = null;      // one second of random noise, reused for whooshes and hits
let muted = false;
let music = null;      // the running music loop, if any

const SETTINGS_KEY = 'fabien-sound-muted';

try {
  muted = localStorage.getItem(SETTINGS_KEY) === '1';
} catch (e) {
  muted = false;
}

// Call on the player's first tap.
export function startAudio() {
  try {
    if (!ctx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      ctx = new AudioContextClass();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.7;
      master.connect(ctx.destination);
      sfxBus = ctx.createGain();
      sfxBus.gain.value = 0.9;
      sfxBus.connect(master);
      musicBus = ctx.createGain();
      musicBus.gain.value = 0.32;
      musicBus.connect(master);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    unlockTracks();
  } catch (e) {
    ctx = null;
  }
}

export function isMuted() {
  return muted;
}

export function setMuted(value) {
  muted = value;
  try {
    localStorage.setItem(SETTINGS_KEY, value ? '1' : '0');
  } catch (e) {
    // no saved settings in this browser; that is fine
  }
  if (master) master.gain.setTargetAtTime(value ? 0 : 0.7, ctx.currentTime, 0.05);
}

// ---------- Building blocks ----------

function ready() {
  return !!ctx && ctx.state !== 'closed';
}

// A tone that starts at one pitch and slides to another, then fades out.
function tone({ type = 'sine', from = 440, to = from, start = 0, length = 0.2, volume = 0.3, bus = sfxBus, attack = 0.005 }) {
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + length);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(bus);
  osc.start(t);
  osc.stop(t + length + 0.05);
}

// A burst of noise through a filter: whooshes, hits, scrapes, sand.
function hiss({ start = 0, length = 0.2, volume = 0.3, filter = 'bandpass', from = 1000, to = from, q = 1, bus = sfxBus }) {
  const t = ctx.currentTime + start;
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const f = ctx.createBiquadFilter();
  f.type = filter;
  f.Q.value = q;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + length);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  src.connect(f).connect(gain).connect(bus);
  src.start(t, Math.random() * 0.5);
  src.stop(t + length + 0.05);
}

// ---------- Sound effects ----------
// Each one is a short recipe. play('clash') plays the sound called "clash".

const SOUNDS = {
  // Steel on steel: a bright noise burst with ringing metal overtones
  clash() {
    hiss({ length: 0.12, volume: 0.5, from: 4500, to: 2500, q: 2 });
    for (const [f, v] of [[1870, 0.12], [2730, 0.09], [4100, 0.06], [5230, 0.04]]) {
      tone({ type: 'sine', from: f, to: f * 0.985, length: 0.7, volume: v });
    }
    tone({ type: 'triangle', from: 160, to: 70, length: 0.18, volume: 0.25 });
  },
  // A blade cutting the air
  slash() {
    hiss({ length: 0.18, volume: 0.35, from: 900, to: 4200, q: 1.4 });
  },
  // The quick rush of air as a fighter dashes in
  whoosh() {
    hiss({ length: 0.14, volume: 0.32, from: 600, to: 2600, q: 0.9 });
  },
  // A blow that really lands: a deep punch, a crack, and a bright edge
  impact() {
    tone({ type: 'sine', from: 180, to: 42, length: 0.24, volume: 0.75 });
    tone({ type: 'square', from: 90, to: 50, length: 0.08, volume: 0.12 });
    hiss({ length: 0.07, volume: 0.45, filter: 'highpass', from: 2400, to: 900 });
    hiss({ start: 0.02, length: 0.16, volume: 0.3, filter: 'lowpass', from: 1500, to: 200 });
  },
  // A body crashing down, then embers crackling as it burns away
  crash() {
    tone({ type: 'sine', from: 110, to: 30, length: 0.55, volume: 0.8 });
    hiss({ length: 0.35, volume: 0.4, filter: 'lowpass', from: 900, to: 100 });
    for (let i = 0; i < 7; i++) hiss({ start: 0.45 + i * 0.09 + Math.random() * 0.05, length: 0.03, volume: 0.12, filter: 'highpass', from: 3500 });
  },
  // A blow landing on a body
  hit() {
    tone({ type: 'sine', from: 140, to: 48, length: 0.18, volume: 0.55 });
    hiss({ length: 0.08, volume: 0.25, filter: 'lowpass', from: 1800, to: 400 });
  },
  // A heavy shield or club blow
  bash() {
    tone({ type: 'sine', from: 95, to: 38, length: 0.3, volume: 0.7 });
    hiss({ length: 0.2, volume: 0.35, filter: 'lowpass', from: 900, to: 150 });
  },
  // A bowstring and the arrow leaving
  arrow() {
    tone({ type: 'triangle', from: 260, to: 180, length: 0.12, volume: 0.25 });
    hiss({ start: 0.02, length: 0.22, volume: 0.18, from: 2500, to: 6000, q: 3 });
  },
  // The Sage's crackling bolt
  spark() {
    tone({ type: 'sawtooth', from: 1200, to: 180, length: 0.22, volume: 0.12 });
    hiss({ length: 0.25, volume: 0.22, filter: 'highpass', from: 3000, to: 1200 });
  },
  // A spell landing: a rising chime
  spell() {
    [660, 880, 1320, 1760].forEach((f, i) => tone({ type: 'sine', from: f, start: i * 0.07, length: 0.6, volume: 0.12 }));
    hiss({ length: 0.6, volume: 0.06, filter: 'highpass', from: 5000, to: 8000 });
  },
  // A swing that misses
  miss() {
    hiss({ length: 0.22, volume: 0.25, from: 2200, to: 600, q: 1.2 });
  },
  // Feet on sand
  step() {
    hiss({ length: 0.06, volume: 0.12, filter: 'lowpass', from: 700, to: 300 });
  },
  // A fighter falling
  fall() {
    tone({ type: 'sine', from: 120, to: 40, length: 0.5, volume: 0.5 });
    hiss({ start: 0.12, length: 0.45, volume: 0.25, filter: 'lowpass', from: 600, to: 120 });
  },
  // Tapping a button
  click() {
    tone({ type: 'triangle', from: 540, to: 520, length: 0.06, volume: 0.12 });
  },
  // Choosing something on the board
  select() {
    tone({ type: 'sine', from: 760, to: 1040, length: 0.09, volume: 0.12 });
  },
  // Cancelling
  cancel() {
    tone({ type: 'sine', from: 520, to: 340, length: 0.1, volume: 0.1 });
  },
  // A unit's turn begins
  turn() {
    tone({ type: 'triangle', from: 392, length: 0.12, volume: 0.1 });
    tone({ type: 'triangle', from: 587, start: 0.08, length: 0.18, volume: 0.1 });
  },
  // The banner sweeping across for a cut-in
  cutin() {
    hiss({ length: 0.45, volume: 0.28, from: 300, to: 3000, q: 0.8 });
    tone({ type: 'sawtooth', from: 110, to: 220, length: 0.4, volume: 0.06 });
  },
  // Call Spirit (6.99): the runes cracking open in the ground, a low shimmer
  rune() {
    tone({ type: 'sine', from: 110, to: 165, length: 0.6, volume: 0.22 });
    hiss({ length: 0.5, volume: 0.12, from: 2000, to: 5000, q: 3 });
    [880, 1320].forEach((f, i) => tone({ type: 'sine', from: f, start: 0.1 + i * 0.12, length: 0.5, volume: 0.04 }));
  },
  // ...the sting as the spirit's name sweeps across: a drum and a rising chord
  sting() {
    tone({ type: 'sine', from: 160, to: 80, length: 0.4, volume: 0.5 });
    [392, 494, 587, 784].forEach((f, i) => tone({ type: 'triangle', from: f, start: 0.03 * i, length: 0.9, volume: 0.09 }));
    hiss({ length: 0.35, volume: 0.15, from: 400, to: 3500, q: 0.8 });
  },
  // ...and the quiet chime when Call Spirit is ready again
  chime() {
    tone({ type: 'sine', from: 1175, length: 0.7, volume: 0.07 });
    tone({ type: 'sine', from: 1568, start: 0.12, length: 0.9, volume: 0.06 });
  },
  // Fire catching (an Ember Spirit, a burn)
  fire() {
    hiss({ length: 0.5, volume: 0.25, filter: 'lowpass', from: 1200, to: 600, q: 0.7 });
    hiss({ length: 0.3, volume: 0.1, filter: 'highpass', from: 3000 });
  },
  // Water and healing (a Tide Spirit, Renewal)
  heal() {
    [523, 659, 784].forEach((f, i) => tone({ type: 'sine', from: f, to: f * 1.02, start: i * 0.07, length: 0.5, volume: 0.07 }));
  },
  // A big talking-drum hit
  drum() {
    tone({ type: 'sine', from: 180, to: 90, length: 0.35, volume: 0.6 });
    hiss({ length: 0.05, volume: 0.15, filter: 'highpass', from: 2000 });
  },
  // A gust of wind over the sand
  wind() {
    hiss({ length: 2.4, volume: 0.07, filter: 'bandpass', from: 300, to: 900, q: 0.6 });
  },
  // Winning
  victory() {
    [523, 659, 784, 1047].forEach((f, i) => tone({ type: 'triangle', from: f, start: i * 0.14, length: 0.5, volume: 0.18 }));
    tone({ type: 'triangle', from: 1047, start: 0.6, length: 1.2, volume: 0.2 });
    [0, 0.14, 0.28, 0.6].forEach((s) => hiss({ start: s, length: 0.05, volume: 0.12, filter: 'highpass', from: 3000 }));
  },
  // Losing
  defeat() {
    [392, 349, 311, 262].forEach((f, i) => tone({ type: 'sine', from: f, start: i * 0.3, length: 0.6, volume: 0.16 }));
  },
};

// ---------- Clash 2.0 sound (roadmap 20.9) ----------
// A drum roll leading into each clash beat, faster with each beat of the clash: beat 1 is 3 hits 210 ms apart, then one
// more hit and a shorter gap each beat (up to 7 hits, 90 ms apart). The last hit is the loudest.
export function clashDrums(beatNo = 1) {
  const n = Math.min(7, 2 + Math.max(1, beatNo));
  const gap = Math.max(0.09, 0.21 - (beatNo - 1) * 0.03);
  if (!ready() || muted) return { hits: n, gap };
  try {
    for (let i = 0; i < n; i++) {
      const last = i === n - 1;
      tone({ type: 'sine', from: last ? 170 : 210 + (i % 2) * 40, to: last ? 70 : 120, start: i * gap, length: last ? 0.38 : 0.16, volume: last ? 0.6 : 0.28 + i * 0.03 });
      hiss({ start: i * gap, length: 0.03, volume: 0.06, filter: 'highpass', from: 2500 });
    }
  } catch (e) { /* a sound failing never stops the game */ }
  return { hits: n, gap };
}

// A heartbeat (lub-dub) while someone in a clash is close to falling: faster the closer it is. on(false) stops it.
let heart = null;
export function heartbeat(on, fast = false) {
  const period = fast ? 620 : 860;
  if (!on) { if (heart) { clearInterval(heart.timer); heart = null; } return; }
  if (heart && heart.period === period) return;
  if (heart) clearInterval(heart.timer);
  const beat = () => {
    if (!ready() || muted) return;
    try {
      tone({ type: 'sine', from: 62, to: 40, length: 0.16, volume: 0.55 });
      tone({ type: 'sine', from: 58, to: 38, start: 0.17, length: 0.2, volume: 0.42 });
    } catch (e) { /* never stops the game */ }
  };
  beat();
  heart = { period, timer: setInterval(beat, period) };
}
export function heartbeatOn() {
  return !!heart;
}

export function play(name) {
  if (!ready() || muted) return;
  const recipe = SOUNDS[name];
  if (!recipe) return;
  try {
    recipe();
  } catch (e) {
    // a sound failing should never stop the game
  }
}

// ---------- Battle music ----------
// A looping rhythm: a deep drum, a talking drum answering it, a shaker, a low
// drone and a short plucked melody now and then. It is played by scheduling
// notes a little ahead of time.

const BPM = 100;
const STEP = 60 / BPM / 4; // one sixteenth note, in seconds
// 16 steps per bar. 1 = play on that step.
const KICK = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0];
const TALK = [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0];
const SHAKE = [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1];
const SCALE = [220, 247, 277, 330, 370, 440]; // a pentatonic scale on A

// The battle music made in code (drums, a drone, a few notes): played only
// if his battle track can't be loaded.
function startSynthMusic() {
  if (!ready() || music) return;
  let step = 0;
  let nextTime = ctx.currentTime + 0.1;
  let bar = 0;

  const drone = ctx.createOscillator();
  const droneGain = ctx.createGain();
  drone.type = 'sawtooth';
  drone.frequency.value = 55;
  const droneFilter = ctx.createBiquadFilter();
  droneFilter.type = 'lowpass';
  droneFilter.frequency.value = 220;
  droneGain.gain.value = 0.06;
  drone.connect(droneFilter).connect(droneGain).connect(musicBus);
  drone.start();

  const note = (fn, at) => {
    const offset = at - ctx.currentTime;
    fn(Math.max(0, offset));
  };

  const tick = () => {
    while (nextTime < ctx.currentTime + 0.25) {
      const s = step % 16;
      if (KICK[s]) note((o) => tone({ type: 'sine', from: 110, to: 45, start: o, length: 0.3, volume: 0.5, bus: musicBus }), nextTime);
      if (TALK[s]) note((o) => tone({ type: 'sine', from: 260 + (s % 3) * 40, to: 160, start: o, length: 0.16, volume: 0.22, bus: musicBus }), nextTime);
      if (SHAKE[s]) note((o) => hiss({ start: o, length: 0.04, volume: s % 4 === 0 ? 0.08 : 0.04, filter: 'highpass', from: 6000, bus: musicBus }), nextTime);
      // a short melody on some bars
      if (bar % 4 >= 2 && s % 4 === 0 && Math.random() < 0.7) {
        const f = SCALE[Math.floor(Math.random() * SCALE.length)];
        note((o) => tone({ type: 'triangle', from: f, start: o, length: 0.35, volume: 0.07, bus: musicBus }), nextTime);
      }
      nextTime += STEP;
      step += 1;
      if (step % 16 === 0) bar += 1;
    }
  };
  const timer = setInterval(tick, 60);
  music = { timer, drone, droneGain };
}

// ---------- Suleiman's music (roadmap A.1, 31 Oct) ----------
// His tracks in public/music. Each plays from an <audio> element, which
// starts playing while it is still downloading (a whole track decoded in
// memory would be far too big for a phone), and loops. The sound goes
// through the game's music channel, so the mute button works on it.
// Switching tracks fades one out and the other in.
const TRACKS = {
  theme: { file: './music/theme.mp3', volume: 0.5 }, // title and story screens (his 4-minute track)
  battle: { file: './music/battle.mp3', volume: 0.42 }, // battles (his 3-minute track)
  battle2: { file: './music/battle2.mp3', volume: 0.42 }, // his second battle track (16 Nov "New battle music", 1 minute; A.3)
};
// A.3 (Suleiman 16 Nov 17:32 and 22 Nov 17:46: "let's have the soundtracks on rotation, the battle one's starting to get to me"):
// the battle tracks take turns. Each plays once through (it does not loop) and crossfades into the next CROSSFADE seconds before
// its end; each new battle starts on the next one. Add a track here (and to TRACKS) to put it in the rotation.
const ROTATION = ['battle', 'battle2'];
const CROSSFADE = 3;
let rotationAt = 0; // which battle track plays next
const players = {}; // name -> { el, gain, failed }
let current = null; // the name of the track playing now

function player(name) {
  if (players[name]) return players[name];
  const el = new Audio(TRACKS[name].file);
  el.loop = !ROTATION.includes(name); // (battle tracks take turns, A.3; the theme loops)
  el.preload = 'auto';
  el.crossOrigin = 'anonymous';
  const p = { el, gain: null, failed: false };
  el.addEventListener('error', () => {
    p.failed = true;
    if (current === name && ROTATION.includes(name)) startSynthMusic(); // no file: the old drums instead
  });
  try {
    p.gain = ctx.createGain();
    p.gain.gain.value = 0;
    ctx.createMediaElementSource(el).connect(p.gain).connect(master); // straight to the master volume (the music channel is tuned for the quieter drums)
  } catch (e) {
    p.gain = null; // this browser can't route it: the element plays on its own volume
    el.volume = 0;
  }
  // A.3: near its end a battle track hands over to the next one in the rotation (a crossfade, not a gap)
  if (ROTATION.includes(name)) {
    const next = () => { if (current === name && ROTATION.includes(current)) playTrack(nextBattleTrack(), true); };
    el.addEventListener('timeupdate', () => { if (el.duration && el.duration - el.currentTime < CROSSFADE && !el.paused) next(); });
    el.addEventListener('ended', next);
  }
  players[name] = p;
  return p;
}

function nextBattleTrack() {
  const name = ROTATION[rotationAt % ROTATION.length];
  rotationAt += 1;
  return name;
}

// Phones only let a page start sound inside a tap, so on the first tap every
// track is started and paused at once; after that, the game may play them
// whenever it likes.
function unlockTracks() {
  if (!ready()) return;
  for (const name of Object.keys(TRACKS)) {
    const p = player(name);
    if (p.unlocked) continue;
    p.unlocked = true;
    const tryIt = p.el.play();
    if (tryIt && tryIt.then) tryIt.then(() => current !== name && p.el.pause()).catch(() => {});
  }
}

function fadeTo(p, target, seconds) {
  if (p.gain) {
    p.gain.gain.cancelScheduledValues(ctx.currentTime);
    p.gain.gain.setTargetAtTime(target, ctx.currentTime, seconds / 3);
  } else {
    p.el.volume = target;
  }
}

// Plays one of his tracks ('theme' or 'battle'). If it is already playing,
// nothing changes, so the music carries on from one story screen to the next.
export function playTrack(name, crossfade = false) {
  if (!ready() || !TRACKS[name]) return;
  if (current === name && !players[name].el.paused && !crossfade) return;
  if (current === name && crossfade) return; // (a rotation of one track: it just plays on)
  stopSynthMusic();
  for (const [other, p] of Object.entries(players)) {
    if (other === name) continue;
    fadeTo(p, 0, crossfade ? CROSSFADE : 0.8);
    setTimeout(() => current !== other && p.el.pause(), (crossfade ? CROSSFADE : 0.8) * 1000 + 100);
  }
  current = name;
  const p = player(name);
  if (p.failed) {
    if (ROTATION.includes(name)) startSynthMusic();
    return;
  }
  if (ROTATION.includes(name)) p.el.currentTime = 0; // a battle track always starts from the top
  const go = p.el.play();
  if (go && go.catch) go.catch(() => ROTATION.includes(name) && startSynthMusic());
  fadeTo(p, TRACKS[name].volume, crossfade ? CROSSFADE : 0.8);
}

// Battle music: his battle track, or the drums made in code if it can't play.
export function startBattleMusic() {
  if (current && ROTATION.includes(current) && players[current] && !players[current].el.paused) return; // (already playing: carry on)
  playTrack(nextBattleTrack()); // each battle starts on the next track in the rotation (A.3)
}

// Fades out whatever music is playing (his tracks and the old drums).
export function stopMusic() {
  stopSynthMusic();
  if (current && players[current]) {
    const p = players[current];
    fadeTo(p, 0, 0.6);
    setTimeout(() => current === null && p.el.pause(), 700);
  }
  current = null;
}

function stopSynthMusic() {
  if (!music) return;
  clearInterval(music.timer);
  try {
    music.droneGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.2);
    music.drone.stop(ctx.currentTime + 1);
  } catch (e) {
    // already stopped
  }
  music = null;
}

// For the test scripts (A.3): jumps the track playing now to a few seconds before its end, to see the rotation hand over.
export function musicSeekEnd(seconds = 4) {
  const p = current && players[current];
  if (p && p.el.duration) p.el.currentTime = Math.max(0, p.el.duration - seconds);
  return current;
}

// For the test scripts: which track is playing and how far in it is.
export function musicState() {
  const out = { current, rotation: ROTATION.slice(), next: ROTATION[rotationAt % ROTATION.length] };
  for (const [name, p] of Object.entries(players)) out[name] = { time: Math.round(p.el.currentTime * 10) / 10, paused: p.el.paused, failed: p.failed, loop: p.el.loop };
  return out;
}
