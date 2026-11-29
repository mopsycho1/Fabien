// Clash 2.0 (roadmap Phase 20, Baiyee 29 Nov): the clash rebuilt as the heart of the game.
// Everything here sits behind the "Clash 2.0" Settings row (src/look2.js, Off until Baiyee approves); with it Off the
// clash plays exactly as before. BattleScene calls clash2Frame every frame and the beat hooks below at the right moments.
import { lookOn } from './look2.js';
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
}

// The loop playing for this unit's clash, or null.
export function loopFor(scene, unit) {
  return (scene.clashLoops || []).find(({ loop }) => loop.gaha === unit || loop.bull === unit) || null;
}
