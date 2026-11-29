// 20.10 (Clash timing, Off by default, with Clash 2.0 on): when the player picks a stance a ring closes on the fighter and
// the beat resolves as it closes; a tap within 110 ms of the close adds 1 to that beat's score ("Perfect!"); early or late
// or no tap: no bonus, nothing lost. Off: no ring, the beat starts at once. The AI never gets it.
// Run:  FABIEN_MAP=cavern FABIEN_BENCH= node n141.cjs
const { start, battle } = require('./boot.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  [' + x + ']' : '')); if (!ok) fails++; };
(async () => {
  const { w, game, errors } = await start();
  const b = await battle(game); await sleep(600);
  const T = w.__clash2.TIMING;
  const U = (id) => b.units.find((u) => u.id === id);
  const sudeen = U('h1'), tayo = U('e1');
  b.endTurn = () => {}; b.runEnemyTurn = () => {}; b.enemyWrapUp = () => {}; b.enemySecondWalk = false;
  b.time.removeAllEvents(); b.tweens.killAll(); await sleep(300); b.busy = false; b.watchStalls();
  let i = 0; for (const u of b.units) if (u !== sudeen && u !== tayo) b.placeUnit(u, i++ % 11, 0);
  const lock = async () => {
    for (let k = 0; k < 10; k++) {
      for (const u of [sudeen, tayo]) { u.hp = u.maxHp; u.alive = true; u.engagedWith = null; u.engagement = null; u.status = { ...(u.status || {}), offBalance: false }; }
      b.placeUnit(sudeen, 5, 6); b.placeUnit(tayo, 5, 5);
      b.activeUnit = sudeen; sudeen.hasActed = false; let done = false; b.busy = true;
      b.performEngage(sudeen, tayo, () => { done = true; b.busy = false; });
      const t = Date.now(); while (!done && Date.now() - t < 15000) await sleep(30);
      if (sudeen.engagedWith === tayo) return true;
    }
    return false;
  };
  let parts = null; const pb = b.playBeat.bind(b); b.playBeat = (o, op, d) => { parts = o.beat.actorParts; return pb(o, op, d); };
  // a player's beat; tapAt: ms after the ring closes to tap (null: no tap). Returns { parts, waited } (waited: ms until the beat)
  const playerBeat = async (tapAt) => {
    if (sudeen.engagedWith !== tayo && !(await lock())) return null;
    sudeen.engagement.track = 0; parts = null;
    b.activeUnit = sudeen; sudeen.hasActed = false; b.busy = false; b.cancelMode();
    const t0 = Date.now();
    b.onStance('guard');
    const ring = b.timingRing;
    if (ring && tapAt !== null) { while (b.time.now < ring.closeAt + tapAt) await sleep(2); ring.tap(); }
    while (!parts && Date.now() - t0 < 6000) await sleep(5);
    const waited = Date.now() - t0;
    while (b.busy && Date.now() - t0 < 9000) await sleep(30);
    return { parts, waited, hadRing: !!ring };
  };
  w.__look2.setLook('clash2', true); w.__look2.setLook('clashTiming', false);
  check('the clash opens', await lock());
  let r = await playerBeat(null);
  check('Clash timing Off: no ring, the beat starts at once, no bonus', r && !r.hadRing && r.waited < 500 && r.parts.timing === 0, r && r.waited + ' ms');
  w.__look2.setLook('clashTiming', true);
  r = await playerBeat(0);
  check('On: a ring closes on the fighter', r && r.hadRing);
  check('a tap right as it closes: +1 to the beat ("Perfect!")', r && r.parts && r.parts.timing === T.bonus, r && r.parts && r.parts.timing);
  r = await playerBeat(-300);
  check('a tap 0.3 s early: no bonus', r && r.parts && r.parts.timing === 0);
  r = await playerBeat(180);
  check('a tap 0.18 s late: no bonus', r && r.parts && r.parts.timing === 0);
  r = await playerBeat(null);
  check('no tap: the beat goes on by itself, no bonus', r && r.parts && r.parts.timing === 0 && r.waited < T.ms + T.grace + 600, r && r.waited + ' ms');
  check('the bonus is for one beat only', !sudeen.timingBonus);
  // the AI's own beat never waits for a ring
  if (sudeen.engagedWith !== tayo) await lock();
  b.activeUnit = tayo; tayo.hasActed = false; b.busy = false;
  b.enemyDuelTurn(tayo);
  check('the computer\'s beat has no ring', !b.timingRing);
  let t = Date.now(); while (b.busy && Date.now() - t < 8000) await sleep(30);
  // Clash 2.0 Off: Clash timing alone does nothing
  w.__look2.setLook('clash2', false);
  r = await playerBeat(null);
  check('with Clash 2.0 Off, Clash timing alone shows no ring', r && !r.hadRing);
  w.__look2.setLook('clashTiming', false);
  const real = errors.filter((e) => !e.includes('focus()'));
  check('no page errors', real.length === 0, real.slice(0, 3).join(' | '));
  console.log(fails ? 'FAILED ' + fails : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})();
