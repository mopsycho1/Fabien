// Clash 2.0 (roadmap Phase 20, Baiyee 29 Nov): the clash rebuilt as the heart of the game.
// Everything here sits behind the "Clash 2.0" Settings row (src/look2.js, Off until Baiyee approves); with it Off the
// clash plays exactly as before. BattleScene calls clash2Frame every frame and the beat hooks below at the right moments.
import Phaser from 'phaser';
import { lookOn } from './look2.js';
import { fxMode } from './spellArt.js';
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

function blurOn(scene) {
  return fxMode() !== 'light' && !!(scene.renderer && scene.renderer.gl);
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
