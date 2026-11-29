// Clash 2.0 (roadmap Phase 20, Baiyee 29 Nov): the clash rebuilt as the heart of the game.
// Everything here sits behind the "Clash 2.0" Settings row (src/look2.js, Off until Baiyee approves); with it Off the
// clash plays exactly as before. BattleScene calls clash2Frame every frame and the beat hooks below at the right moments.
import Phaser from 'phaser';
import { lookOn } from './look2.js';
import { fxMode, sandImpact, clashShock, speedStreak, lightningStrike, earthBurst, flameBurst, sonicRing, decisiveBurst, clashSparks } from './spellArt.js';
import finishers from './data/finishers.json';
import { hitSpark, screenShake } from './effects.js';
import { energyWaves, elementOf } from './fxLayers.js';
import { play, clashDrums, heartbeat } from './audio.js';
import { answerStance } from './engagement.js';
import { styleOf } from './aiStyle.js';
import engagementRules from './data/engagement.json';
import { isGifPair, startClashLoop } from './clashGif.js';

export function clash2On() {
  return lookOn('clash2');
}

// The locked pairs on the board now: [{ a, b, eng }] (each pair once).
export function lockedPairs(units) {
  const seen = new Set();
  const out = [];
  for (const a of units || []) {
    const b = a.engagedWith;
    if (!b || !a.alive || !b.alive || b.engagedWith !== a) continue;
    const eng = a.engagement || b.engagement;
    if (!eng || seen.has(eng)) continue;
    seen.add(eng);
    out.push({ a, b, eng });
  }
  return out;
}

// ---------- every frame ----------
// ms is the frame's time on the battle's clock (a hit-stop or the slow motion slows it).
export function clash2Frame(scene, ms) {
  const on = clash2On();
  const pairs = on ? lockedPairs(scene.units) : [];
  // 20.1: Suleiman's GIF loops on a GIF pair for the whole clash
  scene.clashLoops = scene.clashLoops || [];
  for (const p of pairs) {
    if (!isGifPair(p.a, p.b) || scene.clashLoops.some((l) => l.eng === p.eng)) continue;
    const loop = startClashLoop(scene, p.a, p.b);
    if (loop) scene.clashLoops.push({ eng: p.eng, loop });
  }
  scene.clashLoops = scene.clashLoops.filter(({ eng, loop }) => {
    const still = pairs.some((p) => p.eng === eng);
    if (!still || !loop.running) { loop.stop(); return false; }
    loop.update(ms);
    return true;
  });
  stageFrame(scene);
  rigFrame(scene, pairs, ms);
  heartFrame(scene, pairs);
}

// The loop playing for this unit's clash, or null.
export function loopFor(scene, unit) {
  return (scene.clashLoops || []).find(({ loop }) => loop.gaha === unit || loop.bull === unit) || null;
}

// ---------- 20.2 The clash takes the stage ----------
// While a beat plays, the rest of the board steps back: a soft dark spotlight round the pair (a picture, so it works on
// every phone and on Effects Light), and on WebGL with Effects Full a light blur outside the spotlight too (one small
// shader on the battlefield camera; the HUD has its own camera). The camera eases in (BattleScene.playBeat), and the
// opening's face-off banners are cut to half a second (BattleScene.bannerClash).
const STAGE_DIM = 0.5;       // how dark the board away from the pair goes
const STAGE_CLEAR = 175;     // the lit circle round the middle of the pair, in board pixels (two fighters and their sparks)
const SPOT = 512, SPOT_IN = 20, SPOT_OUT = 64; // the spotlight picture: clear to SPOT_IN, dark from SPOT_OUT (pixels of the picture)

const STAGE_FRAG = `
#define SHADER_NAME FABIEN_STAGE_FS
precision mediump float;
uniform sampler2D uMainSampler;
uniform vec2 uTexel;
uniform vec2 uCenter;   // the pair, 0 to 1 across the screen
uniform float uRadius;  // the clear circle, as a share of the screen's height
uniform float uAspect;  // width over height
uniform float uAmount;  // 0 to 1
varying vec2 outTexCoord;
vec3 at(vec2 o) { return texture2D(uMainSampler, outTexCoord + o * uTexel).rgb; }
void main () {
  vec4 base = texture2D(uMainSampler, outTexCoord);
  vec2 d = (outTexCoord - uCenter) * vec2(uAspect, 1.0);
  float far = smoothstep(uRadius, uRadius * 1.9, length(d)) * uAmount;
  vec3 blur = vec3(0.0);
  for (int i = 0; i < 6; i++) {
    float a = float(i) * 1.0471976;
    blur += at(vec2(cos(a), sin(a)) * 2.6 * far);
  }
  gl_FragColor = vec4(mix(base.rgb, (blur + base.rgb * 2.0) / 8.0, far), base.a);
}`;

class StagePipeline extends Phaser.Renderer.WebGL.Pipelines.PostFXPipeline {
  constructor(game) {
    super({ game, name: 'FabienStage', fragShader: STAGE_FRAG });
    this.amount = 0; this.center = [0.5, 0.5]; this.radius = 0.2;
  }
  onPreRender() {
    const w = this.renderer.width, h = this.renderer.height;
    this.set2f('uTexel', 1 / w, 1 / h);
    this.set2f('uCenter', this.center[0], 1 - this.center[1]);
    this.set1f('uRadius', this.radius);
    this.set1f('uAspect', w / h);
    this.set1f('uAmount', this.amount);
  }
}

function spotTexture(scene) {
  if (scene.textures.exists('clash2:spot')) return 'clash2:spot';
  const tex = scene.textures.createCanvas('clash2:spot', SPOT, SPOT);
  const ctx = tex.getContext();
  const g = ctx.createRadialGradient(SPOT / 2, SPOT / 2, SPOT_IN, SPOT / 2, SPOT / 2, SPOT_OUT);
  g.addColorStop(0, 'rgba(6,4,3,0)');
  g.addColorStop(1, 'rgba(6,4,3,1)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SPOT, SPOT);
  tex.refresh();
  return 'clash2:spot';
}

// (20.11: a slow phone skips the blur, the costliest piece: only while the game keeps 50 frames a second or more)
function blurOn(scene) {
  const fps = scene.game && scene.game.loop ? scene.game.loop.actualFps : 60;
  return fxMode() !== 'light' && !!(scene.renderer && scene.renderer.gl) && fps >= 50;
}

// The stage comes up round two fighters (a and b) over ms.
export function stageIn(scene, a, b, ms = 320) {
  if (!clash2On() || !a.view || !b.view) return;
  const st = (scene.stage = scene.stage || { amount: 0 });
  st.a = a; st.b = b; st.on = true;
  if (!st.spot || !st.spot.active) {
    st.spot = scene.add.image(0, 0, spotTexture(scene)).setDepth(79).setAlpha(0); // (under the beat's words, 80 and up, and the clash meter, 85)
    st.spot.setScale(STAGE_CLEAR / SPOT_IN);
  }
  if (blurOn(scene) && !st.pipe) {
    const pipes = scene.renderer.pipelines;
    if (!pipes.postPipelineClasses.has('FabienStage')) pipes.addPostPipeline('FabienStage', StagePipeline);
    scene.cameras.main.setPostPipeline('FabienStage');
    const p = scene.cameras.main.getPostPipeline('FabienStage');
    st.pipe = Array.isArray(p) ? p[0] : p;
  }
  scene.tweens.killTweensOf(st);
  scene.tweens.add({ targets: st, amount: 1, duration: ms, ease: 'Sine.easeOut' });
  stageFrame(scene);
}

// ...and goes down again (the beat is over).
export function stageOut(scene, ms = 300) {
  const st = scene.stage;
  if (!st || !st.on) return;
  st.on = false;
  scene.tweens.killTweensOf(st);
  scene.tweens.add({
    targets: st, amount: 0, duration: ms, ease: 'Sine.easeIn',
    onComplete: () => {
      if (st.on) return; // (a new beat brought it up again)
      if (st.spot) { st.spot.destroy(); st.spot = null; }
      if (st.pipe) { scene.cameras.main.removePostPipeline('FabienStage'); st.pipe = null; }
    },
  });
}

// Every frame: the spotlight and the blur follow the pair (and the camera easing in).
function stageFrame(scene) {
  const st = scene.stage;
  if (!st || (!st.spot && !st.pipe)) return;
  const a = st.a, b = st.b;
  if (!a || !b || !a.view || !b.view) return;
  const x = (a.view.x + b.view.x) / 2;
  const y = (a.view.y - a.centerY + b.view.y - b.centerY) / 2;
  if (st.spot && st.spot.active) st.spot.setPosition(x, y).setAlpha(STAGE_DIM * st.amount);
  if (st.pipe) {
    const cam = scene.cameras.main;
    const v = cam.worldView;
    st.pipe.center = [(x - v.x) / v.width, (y - v.y) / v.height];
    st.pipe.radius = (STAGE_CLEAR / v.height) * 0.9;
    st.pipe.amount = st.amount;
  }
}

// ---------- 20.3 Living poses and 20.4 the tug of war ----------
// A "rig" per locked pair moves only the figures' pictures inside their views (never the views: a fighter's tile and
// everything measured from it stay put; the bot's OFF TILE check reads the views). Every frame, on the battle's clock:
//   - 20.4 the meter moves the fighters: both slide along the line between them by TUG_PX a point of momentum, the
//     leader forward and the loser back across the tile (at 3 points, about a third of a tile). A change of the meter is
//     a shove: it springs over about 150 ms, kicks up dust at the loser's feet, and a big one (2 points at once, or up to
//     the last point) cracks the ground under it. With his GIF on the pair, the painting moves instead.
//   - 20.3 pairs without a GIF hold their clash poses (BattleScene.clashHoldPose) and push-and-strain: both lean into the
//     other from the feet in a slow rhythm, trembling a little at the peak. The sway rests while a beat plays (the beat
//     has its own moves) and comes back after it. Never a constant: nothing stands frozen.
const TUG_PX = 11;          // board pixels the pair slides per point of momentum
const STRAIN_MS = 1500;     // one push-and-strain breath
const LEAN_DEG = [1.2, 4];  // the lean from the feet: at rest, at the peak of the push
const PRESS_PX = 2.5;       // and how far the body presses in at the peak

function rigFrame(scene, pairs, ms) {
  scene.clashRigs = scene.clashRigs || [];
  const now = scene.time.now;
  for (const p of pairs) if (!scene.clashRigs.some((r) => r.eng === p.eng)) scene.clashRigs.push(newRig(scene, p));
  scene.clashRigs = scene.clashRigs.filter((rig) => {
    if (!pairs.some((p) => p.eng === rig.eng)) { releaseRig(scene, rig); return false; }
    stepRig(scene, rig, ms, now);
    return true;
  });
}

function newRig(scene, { a, b, eng }) {
  const rig = { eng, a, b, shift: 0, target: null, sway: 0, poseAt: 0, base: new Map() };
  for (const u of [a, b]) if (u.sprite) rig.base.set(u, { x: 0, y: u.restY !== undefined ? u.restY : u.sprite.y });
  return rig;
}

// the fighter the meter counts from (its track is "first"'s lead) and the other
function sidesOf(rig) {
  const first = rig.eng.first && (rig.eng.first === rig.a || rig.eng.first === rig.b) ? rig.eng.first : rig.a;
  return { first, other: first === rig.a ? rig.b : rig.a };
}

function stepRig(scene, rig, ms, now) {
  const { first, other } = sidesOf(rig);
  const track = Math.max(-3, Math.min(3, rig.eng.track || 0));
  // 20.4: a change of the meter is a shove
  if (rig.target === null) { rig.target = track; rig.shift = track; }
  if (track !== rig.target) {
    const delta = track - rig.target;
    rig.target = track;
    const loser = delta > 0 ? other : first;
    const winner = loser === first ? other : first;
    shoveFx(scene, winner, loser, Math.abs(delta) >= 2 || Math.abs(track) === 3);
  }
  rig.shift += (rig.target - rig.shift) * Math.min(1, ms / 70);
  // the line from first to other on the screen
  let ux = other.view.x - first.view.x, uy = other.view.y - first.view.y;
  const len = Math.hypot(ux, uy) || 1;
  ux /= len; uy /= len;
  const tug = { x: ux * rig.shift * TUG_PX, y: uy * rig.shift * TUG_PX };
  const loop = (scene.clashLoops || []).find((l) => l.eng === rig.eng);
  if (loop) { loop.loop.shift = tug; return; } // his painting slides instead (its figures are hidden)
  // 20.3: the sway rests while a beat plays, and comes back after it
  const idle = !scene.busy && !scene.inCinematic;
  rig.sway += ((idle ? 1 : 0) - rig.sway) * Math.min(1, ms / 220);
  const breath = 0.5 - 0.5 * Math.cos((now / STRAIN_MS) * Math.PI * 2); // 0 to 1 and back
  const tremble = breath > 0.8 ? Math.sin(now / 23) * 0.7 * (breath - 0.8) * 5 : 0;
  if (idle && now >= rig.poseAt) { rig.poseAt = now + 250; scene.clashHoldPose(first); scene.clashHoldPose(other); }
  for (const u of [first, other]) {
    const s = u.sprite;
    if (!s || !s.active || u.knock) continue;
    const base = rig.base.get(u) || { x: 0, y: s.y };
    const toFoe = (u === first ? 1 : -1) * Math.sign(ux || 1); // which way across the screen its foe is
    let lean = (LEAN_DEG[0] + (LEAN_DEG[1] - LEAN_DEG[0]) * breath) * rig.sway;
    let side = 0;
    // 20.6: a fighter showing a tell leans into it: forward hard for a Press, back and set for a Guard, weight
    // shifting from foot to foot for a Slip
    const tell = tellFor(scene, u);
    if (tell) {
      if (tell.shown === 'press') lean += 4 * rig.sway;
      else if (tell.shown === 'guard') lean = -(1.5 + breath) * rig.sway;
      else if (tell.shown === 'slip') side = Math.sin(now / 210) * 5 * rig.sway;
    }
    s.setAngle(toFoe * lean);
    if (scene.tweens.isTweening(s)) continue; // a beat's own move on the picture (a recoil, a lunge) plays out first
    s.x = base.x + tug.x + toFoe * (PRESS_PX * breath + tremble) * rig.sway + side;
    s.y = (u.restY !== undefined ? u.restY : base.y) + tug.y;
  }
}

// The pair is no longer locked: the pictures go back to the middle of their views, upright.
function releaseRig(scene, rig) {
  for (const u of [rig.a, rig.b]) {
    const s = u.sprite;
    if (!s || !s.active) continue;
    const base = rig.base.get(u) || { x: 0, y: s.y };
    s.setAngle(0);
    s.x = base.x;
    if (!u.knock) s.y = u.restY !== undefined ? u.restY : base.y;
    if (u.alive && !u.engagedWith && !scene.busy) scene.showStanding(u);
  }
}

// A shove: dust at the loser's feet; a big one cracks the ground under it.
function shoveFx(scene, winner, loser, big) {
  if (!loser.view || !winner.view) return;
  const dir = loser.view.x >= winner.view.x ? 1 : -1;
  sandImpact(scene, loser.view.x, loser.view.y, dir);
  dustPuffs(scene, loser.view.x, loser.view.y, dir, big ? 9 : 5);
  if (big) groundCrack(scene, loser.view.x, loser.view.y, loser.view.depth - 0.2);
  scene.events.emit('clash2:shove', { winner, loser, big }); // (tests, and the sound in 20.9)
}

function dustPuffs(scene, x, y, dir, n) {
  if (!scene.textures.exists('fx-dot') || fxMode() === 'light') return; // (Effects Light, a slow phone: his sand picture alone)
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI - Math.PI / 2;
    const p = scene.add.image(x + Math.cos(a) * 8, y - 2, 'fx-dot').setTint(0xc9a06a).setAlpha(0.7).setScale(0.35 + (i % 3) * 0.12).setDepth(80);
    scene.tweens.add({
      targets: p, x: p.x + dir * (14 + (i % 4) * 7) + Math.cos(a) * 10, y: p.y - 10 - (i % 3) * 6,
      alpha: 0, scale: p.scale * 2.2, duration: 520 + (i % 3) * 120, ease: 'Quad.easeOut', onComplete: () => p.destroy(),
    });
  }
}

// Cracks in the floor: jagged dark lines out from the feet, flattened onto the tile (the board is seen at an angle),
// with a thin lit edge; they hold a moment and fade.
export function groundCrack(scene, x, y, depth) {
  const g = scene.add.graphics().setPosition(x, y).setDepth(depth);
  const arms = 6;
  for (let i = 0; i < arms; i++) {
    const ang = (i / arms) * Math.PI * 2 + Math.sin(i * 7.3) * 0.35;
    let px = 0, py = 0;
    const pts = [{ x: 0, y: 0 }];
    const segs = 3 + (i % 2);
    for (let k = 1; k <= segs; k++) {
      const r = k * (11 + (i % 3) * 3);
      const wob = Math.sin(i * 3.1 + k * 5.7) * 0.4;
      px = Math.cos(ang + wob) * r; py = Math.sin(ang + wob) * r * 0.5;
      pts.push({ x: px, y: py });
    }
    g.lineStyle(3, 0x1c120a, 0.85).strokePoints(pts, false);
    g.lineStyle(1, 0xe0b878, 0.45).strokePoints(pts.map((p) => ({ x: p.x, y: p.y - 1.5 })), false);
  }
  g.setScale(0.4);
  scene.tweens.add({ targets: g, scale: 1, duration: 120, ease: 'Quad.easeOut' });
  scene.tweens.add({ targets: g, alpha: 0, delay: 1100, duration: 600, onComplete: () => g.destroy() });
  return g;
}

// ---------- 20.5 Every beat lands ----------
// Both choices slam in together: two plates (the stance, in its colour) fly in from either side over the pair and hit in
// the middle with a flash; then, at the contact, a short exchange for the matchup:
//   - two Presses collide: a shockwave (his clash shock, strong, and waves along the ground), both thrown back a little
//   - a Slip: the slipper sidesteps (off the line, then back) and counters with a strike
//   - a Guard: the blow lands on the guard in a shower of sparks, and the guard gives a little
// and on every one a short freeze (hit-stop), a light shake and layered sound.
export const STANCE_COLOR = { press: '#ff9a6a', guard: '#e8c690', slip: '#9fd4ff', break: '#cfe8ff' };
const STANCE_WORD = { press: 'PRESS', guard: 'GUARD', slip: 'SLIP', break: 'BREAK' };

// The two plates. a is the actor (its stance first), b the holder. Returns the moment (ms) they meet.
export function stancesSlam(scene, a, aStance, b, bStance, empowered) {
  const meet = 220;
  const midX = (a.view.x + b.view.x) / 2;
  const top = Math.min(a.view.y - a.topY, b.view.y - b.topY) - 26;
  const aLeft = a.view.x <= b.view.x;
  const plate = (stance, plus, fromLeft) => {
    const t = scene.add.text(0, 0, STANCE_WORD[stance] + (plus ? '+' : ''), { fontFamily: 'Georgia, serif', fontSize: '30px', fontStyle: 'bold', color: STANCE_COLOR[stance], stroke: '#1a1410', strokeThickness: 6 }).setOrigin(fromLeft ? 1 : 0, 0.5);
    const c = scene.add.container(midX + (fromLeft ? -150 : 150), top, [t]).setDepth(88).setAlpha(0).setScale(0.72);
    scene.tweens.add({ targets: c, x: midX + (fromLeft ? -4 : 4), alpha: 1, duration: meet, ease: 'Cubic.easeIn' });
    scene.tweens.add({ targets: c, alpha: 0, y: top - 14, delay: meet + 520, duration: 260, onComplete: () => c.destroy() });
    return c;
  };
  const pa = plate(aStance, empowered, aLeft);
  const pb = plate(bStance, false, !aLeft);
  scene.time.delayedCall(meet, () => {
    hitSpark(scene, midX, top, 0xfff0c8, 7);
    screenShake(scene, 0.003, 90);
    play('bash');
    for (const p of [pa, pb]) if (p.active) scene.tweens.add({ targets: p, scale: 0.86, duration: 80, yoyo: true });
  });
  return meet;
}

// Which exchange a matchup plays.
export function exchangeKind(aStance, bStance) {
  if (aStance === 'press' && bStance === 'press') return 'shock';
  if (aStance === 'slip' || bStance === 'slip') return 'slip';
  if (aStance === 'guard' || bStance === 'guard') return 'guard';
  return 'shock';
}

// The contact. beat is the resolved beat (actor, holder, their stances, winner). Returns the kind it played.
export function beatLands(scene, beat) {
  const a = beat.actor, b = beat.holder;
  if (!a.view || !b.view) return null;
  const kind = exchangeKind(beat.actorStance, beat.holderStance);
  const mid = { x: (a.view.x + b.view.x) / 2, y: (a.view.y - a.centerY + b.view.y - b.centerY) / 2 };
  const feet = { x: (a.view.x + b.view.x) / 2, y: (a.view.y + b.view.y) / 2 };
  scene.hitStop(kind === 'shock' ? 110 : 75); // the freeze on impact
  screenShake(scene, kind === 'shock' ? 0.006 : 0.004, 140);
  play('clash');
  if (kind === 'shock') {
    clashShock(scene, a, b, true);
    if (fxMode() !== 'light') energyWaves(scene, feet.x, feet.y, elementOf('fire').glow, { count: 3, size: 1.4, gap: 70 }); // (Light: his shock GIF alone)
    play('impact');
    for (const u of [a, b]) recoilPicture(scene, u, u === a ? b : a, 9);
  } else if (kind === 'slip') {
    play('whoosh');
    for (const u of [a, b]) {
      const st = u === a ? beat.actorStance : beat.holderStance;
      if (st !== 'slip') continue;
      const foe = u === a ? b : a;
      sidestepCounter(scene, u, foe);
    }
    scene.time.delayedCall(170, () => play('slash'));
  } else {
    const guard = beat.holderStance === 'guard' ? b : a;
    const striker = guard === a ? b : a;
    const at = { x: guard.view.x + (striker.view.x - guard.view.x) * 0.3, y: guard.view.y - guard.centerY };
    hitSpark(scene, at.x, at.y, 0xffe08a, 14);
    hitSpark(scene, at.x, at.y, 0xffffff, 6);
    scene.time.delayedCall(70, () => hitSpark(scene, at.x, at.y - 8, 0xffc070, 8));
    play('bash');
    recoilPicture(scene, guard, striker, 6);
  }
  scene.events.emit('clash2:exchange', { kind, beat }); // (tests)
  return kind;
}

// The picture gives a little, away from the foe, and comes back (x only, from its rest: never a relative y move).
function recoilPicture(scene, u, foe, px) {
  const s = u.sprite;
  if (!s || !s.active || u.knock) return;
  const dir = u.view.x >= foe.view.x ? 1 : -1;
  const x0 = s.x;
  scene.tweens.add({ targets: s, x: x0 + dir * px, duration: 90, ease: 'Quad.easeOut', yoyo: true, hold: 60, onComplete: () => { if (s.active) s.x = x0; } });
}

// A Slip: off the line to one side, then back in with a strike.
function sidestepCounter(scene, u, foe) {
  const s = u.sprite;
  if (!s || !s.active || u.knock) return;
  const dx = foe.view.x - u.view.x;
  const away = dx >= 0 ? -1 : 1;
  const x0 = s.x, y0 = u.restY !== undefined ? u.restY : s.y;
  scene.showPose(u, scene.hasPose(u, 'dodge') ? 'dodge' : 'ready', dx);
  scene.tweens.add({ targets: s, x: x0 + away * 14, y: y0 + 7, duration: 110, ease: 'Quad.easeOut' });
  scene.time.delayedCall(150, () => {
    if (!s.active) return;
    scene.showPose(u, scene.hasPose(u, 'slipStrike') ? 'slipStrike' : 'attack', dx);
    scene.tweens.add({ targets: s, x: x0 - away * 8, y: y0, duration: 90, ease: 'Quad.easeIn', yoyo: true, hold: 70, onComplete: () => { if (s.active) { s.x = x0; s.y = y0; } } });
  });
}

// ---------- 20.6 Tells ----------
// On a player's turn in a clash, the computer's fighter decides its answer at the start of the turn (by its class habits,
// exactly as it would have when the player picked) and leans into it where the player can read it: its pose (BattleScene
// clashHoldPose), its lean (the rig above) and a soft glow in the stance's colour at its feet. How often the tell is honest
// depends on its play style (aiStyles.json tellHonest); a bluff shows the stance whose counter its real choice beats, so a
// player who always trusts the tell gets caught. The beat then uses the planned answer. scene.tellStats counts them.
export function bluffFor(stance) {
  const beats = engagementRules.beats;
  return beats[beats[stance]] || stance;
}

// Plans the answer of "foe" (the computer's fighter) to "actor" this turn, and shows the tell. Returns the tell or null.
export function planTell(scene, actor, foe, ctx, random = Math.random) {
  if (!clash2On() || !foe || !foe.engagement || foe.engagedWith !== actor) return null;
  const stance = answerStance(foe, ctx);
  const honestChance = styleOf(foe).tellHonest !== undefined ? styleOf(foe).tellHonest : 0.75;
  const honest = random() < honestChance;
  const tell = { unit: foe, actor, stance, shown: honest ? stance : bluffFor(stance), honest, turn: scene.turnCount };
  foe.engagement.tell = tell;
  tellGlow(scene, foe, tell.shown);
  scene.events.emit('clash2:tell', tell);
  return tell;
}

// The planned answer for this beat (and the tell is used up), or null.
export function takeTell(scene, foe) {
  const eng = foe && foe.engagement;
  const tell = eng && eng.tell;
  if (!tell || tell.unit !== foe || tell.turn !== scene.turnCount) return null;
  eng.tell = null;
  if (tell.glow) tell.glow.destroy();
  scene.tellStats = scene.tellStats || { shown: 0, honest: 0 };
  scene.tellStats.shown++;
  if (tell.honest) scene.tellStats.honest++;
  return tell;
}

// The tell this fighter shows now, or null.
export function tellFor(scene, unit) {
  const eng = unit.engagement;
  const tell = eng && eng.tell;
  return tell && tell.unit === unit && tell.turn === scene.turnCount ? tell : null;
}

// A soft glow in the stance's colour at its feet, breathing.
function tellGlow(scene, unit, stance) {
  const color = Phaser.Display.Color.HexStringToColor(STANCE_COLOR[stance]).color;
  const g = scene.add.ellipse(0, 4, 64, 24, color, 0.32).setBlendMode(Phaser.BlendModes.ADD);
  unit.view.addAt(g, 0);
  scene.tweens.add({ targets: g, alpha: 0.12, scaleX: 1.15, scaleY: 1.15, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  const tell = unit.engagement.tell;
  tell.glow = g;
  // gone with the turn, whatever happens
  const turn = scene.turnCount;
  const check = scene.time.addEvent({ delay: 300, loop: true, callback: () => { if (scene.turnCount !== turn || !g.active || unit.engagedWith !== tell.actor) { if (g.active) g.destroy(); check.remove(false); } } });
}

// ---------- 20.7 Finishers ----------
// A fighter that wins a clash (a decisive beat) plays its signature finisher in slow motion: its wind-up pose (drawn back a
// little), its name in the lane under the turn strip, then the strike pose driving in with its effects on the foe; the
// game's own decisive strike lands in the same moment. Recipes in src/data/finishers.json (with what Suleiman could draw).
export function finisherOf(unit) {
  return { ...finishers.default, ...(finishers.fighters[unit.id] || {}) };
}

// winner, loser: the units. strikeIn: ms until the strike (the decisive hit lands then). Returns the recipe used.
export function playFinisher(scene, winner, loser, strikeIn = 230) {
  if (!winner.view || !loser.view || !winner.alive) return null;
  const f = finisherOf(winner);
  const gif = (scene.clashLoops || []).find(({ loop }) => loop.gaha === winner || loop.bull === winner);
  if (gif) gif.loop.pauseFor(1600); // his painting steps aside: the real fighters play the finisher
  const dx = loser.view.x - winner.view.x;
  const dir = dx >= 0 ? 1 : -1;
  const pose = (p, fallback) => (scene.hasPose(winner, p) ? p : fallback);
  scene.slowMotion(finishers.slowMo, finishers.slowMs);
  scene.showPose(winner, pose(f.windup, 'windup'), dx);
  const s = winner.sprite;
  const x0 = s && s.active ? s.x : 0;
  if (s && s.active) scene.tweens.add({ targets: s, x: x0 - dir * 8, duration: strikeIn * 0.8, ease: 'Sine.easeOut' });
  scene.floatText(winner, f.name, '#ffe08a', { pop: true });
  play('whoosh');
  scene.time.delayedCall(strikeIn, () => {
    if (!winner.view || !winner.alive) return;
    scene.showPose(winner, pose(f.strike, 'attack'), dx);
    if (s && s.active) scene.tweens.add({ targets: s, x: x0 + dir * f.dash, duration: 110, ease: 'Quad.easeOut', yoyo: true, hold: 220, onComplete: () => { if (s.active) s.x = x0; } });
    const lx = loser.view.x, ly = loser.view.y, cy = loser.view.y - loser.centerY;
    for (const fx of f.fx) {
      if (fx === 'sparks') clashSparks(scene, lx - dir * 10, cy, 82, true);
      else if (fx === 'burst') decisiveBurst(scene, lx, ly, loser.view.depth + 2);
      else if (fx === 'streak') speedStreak(scene, winner.view.x, winner.view.y - winner.centerY, dx);
      else if (fx === 'sonic') sonicRing(scene, lx - dir * 20, cy, dir > 0 ? 0 : 180, 1.2);
      else if (fx === 'earth') earthBurst(scene, lx, ly, 1.1, dir < 0);
      else if (fx === 'flame') flameBurst(scene, lx, ly);
      else if (fx === 'lightning') lightningStrike(scene, lx, ly, { big: true });
      else if (fx === 'crack') groundCrack(scene, lx, ly, loser.view.depth - 0.2);
      else if (fx.startsWith('waves:')) energyWaves(scene, lx, ly, elementOf(fx.slice(6)).glow, { count: 3, size: 1.3, gap: 70 });
    }
    play('impact');
    screenShake(scene, 0.008, 220);
  });
  scene.events.emit('clash2:finisher', { winner, loser, recipe: f }); // (tests)
  return f;
}

// ---------- 20.9 Sound ----------
// The drums lead into each beat (beatDrums, called as a beat starts), faster with each beat of that clash. The heartbeat
// plays while anyone locked in a clash is at or under HEART_AT of its health (faster under HEART_FAST_AT); it stops when
// no one is, when the battle ends or the switch goes off.
const HEART_AT = 0.25, HEART_FAST_AT = 0.12;

export function beatDrums(scene, a, b) {
  if (!clash2On()) return null;
  const eng = a.engagement || b.engagement;
  const n = eng ? (eng.beats = (eng.beats || 0) + 1) : 1;
  const d = clashDrums(n);
  scene.events.emit('clash2:drums', { beat: n, ...d });
  return d;
}

function heartFrame(scene, pairs) {
  let low = 1;
  if (!scene.battleOver) for (const p of pairs) for (const u of [p.a, p.b]) low = Math.min(low, u.hp / u.maxHp);
  const want = low <= HEART_AT;
  const fast = low <= HEART_FAST_AT;
  if (want !== !!scene.heartOn || (want && fast !== scene.heartFast)) {
    scene.heartOn = want; scene.heartFast = fast;
    heartbeat(want, fast);
    scene.events.emit('clash2:heart', { on: want, fast });
  }
}

// ---------- 20.10 Optional perfect timing ----------
// Its own Settings row, "Clash timing" (Off by default), and only with Clash 2.0 on. When the player picks a stance, a gold
// ring closes on the fighter's feet over TIMING.ms; the beat resolves the moment it closes. A tap (or Space) within
// TIMING.perfect ms of that moment is "Perfect!" and adds TIMING.bonus to the fighter's score for that beat. No tap: no
// bonus, nothing lost. The computer never gets it.
export const TIMING = { ms: 900, perfect: 110, bonus: 1, grace: 220 };

export function timingOn() {
  return clash2On() && lookOn('clashTiming');
}

// Shows the ring on "unit" and calls onResult({ bonus, dt, tapped }) once the beat resolves (dt: the tap's distance from
// the close, in ms; negative = early). While it runs, scene.timingRing.tap() is how a tap reaches it.
export function timingRing(scene, unit, onResult) {
  const R0 = 118, R1 = 30;
  const g = scene.add.graphics().setDepth(86);
  const t0 = scene.time.now;
  const closeAt = t0 + TIMING.ms;
  let tapped = null, done = false;
  const draw = () => {
    if (!g.active || !unit.view) return;
    const p = Math.min(1, (scene.time.now - t0) / TIMING.ms);
    const r = R0 + (R1 - R0) * p;
    g.clear().setPosition(unit.view.x, unit.view.y);
    g.lineStyle(3, 0xffe08a, 0.9).strokeEllipse(0, 0, R1 * 2, R1);   // the target
    g.lineStyle(4, 0xfff6e0, 0.35 + 0.6 * p).strokeEllipse(0, 0, r * 2, r); // the closing ring
  };
  const tick = scene.time.addEvent({ delay: 16, loop: true, callback: draw });
  draw();
  const finish = () => {
    if (done) return;
    done = true;
    tick.remove(false);
    scene.timingRing = null;
    const dt = tapped === null ? null : tapped - closeAt;
    const perfect = dt !== null && Math.abs(dt) <= TIMING.perfect;
    if (perfect) { play('select'); hitSpark(scene, unit.view.x, unit.view.y - 10, 0xffe08a, 10); scene.floatText(unit, 'Perfect!', '#ffe08a', { pop: true }); }
    else if (dt !== null) scene.floatText(unit, dt < 0 ? 'Early' : 'Late', '#cfc3a8');
    scene.tweens.add({ targets: g, alpha: 0, duration: 160, onComplete: () => g.destroy() });
    scene.events.emit('clash2:timing', { dt, perfect });
    onResult({ bonus: perfect ? TIMING.bonus : 0, dt, tapped: dt !== null });
  };
  scene.timingRing = {
    tap() {
      if (done || tapped !== null) return;
      tapped = scene.time.now;
      // a tap after the close resolves at once; a tap before it waits for the close (so the ring is seen to land)
      if (tapped >= closeAt) finish();
    },
    get closeAt() { return closeAt; },
  };
  scene.time.delayedCall(TIMING.ms, () => { if (tapped !== null) finish(); });
  scene.time.delayedCall(TIMING.ms + TIMING.grace, finish); // no tap: the beat goes on without a bonus
}
