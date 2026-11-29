// 20.3 and 20.4 (Clash 2.0): living poses and the tug of war.
//   - a locked pair without a GIF holds its clash poses and leans into each other in a slow push-and-strain: never frozen
//   - the meter moves the fighters: the leader forward, the loser back across its tile; a change is a shove with dust,
//     and a big one cracks the ground. With the GIF the painting slides instead.
//   - only the pictures move: the fighters' views stay on their tiles; when the clash ends they stand upright in the middle
//   - Off: nothing of this
// Run:  FABIEN_MAP=cavern FABIEN_BENCH= node n135.cjs
const { start, battle } = require('./boot.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  [' + x + ']' : '')); if (!ok) fails++; };
(async () => {
  const { w, game, errors } = await start();
  const b = await battle(game); await sleep(600);
  const U = (id) => b.units.find((u) => u.id === id);
  const sudeen = U('h1'), tayo = U('e1'), gaha = U('h2'), bull = U('e2');
  b.endTurn = () => {}; b.runEnemyTurn = () => {}; b.enemyWrapUp = () => {}; b.enemySecondWalk = false;
  b.time.removeAllEvents(); b.tweens.killAll(); await sleep(300); b.busy = false; b.watchStalls();
  let i = 0; for (const u of b.units) if (![sudeen, tayo, gaha, bull].includes(u)) b.placeUnit(u, i++ % 11, 0);
  b.placeUnit(sudeen, 3, 6); b.placeUnit(tayo, 3, 5); b.placeUnit(gaha, 7, 6); b.placeUnit(bull, 7, 5);
  const T = w.__grid.tileToScreen;
  // engage, again if the opening beat already ended the clash (a decisive push); every fighter back on its own tile first
  const homes = new Map([[sudeen, [3, 6]], [tayo, [3, 5]], [gaha, [7, 6]], [bull, [7, 5]]]);
  const engage = async (h, e) => {
    for (let k = 0; k < 8; k++) {
      for (const u of [h, e]) { u.hp = u.maxHp; u.alive = true; u.status = { ...(u.status || {}), offBalance: false }; b.placeUnit(u, ...homes.get(u)); }
      b.activeUnit = h; h.hasActed = false; let done = false; b.busy = true;
      b.performEngage(h, e, () => { done = true; b.busy = false; });
      const t = Date.now(); while (!done && Date.now() - t < 15000) await sleep(30);
      await sleep(400);
      if (h.engagedWith === e) return true;
      for (const u of [h, e]) { u.engagedWith = null; u.engagement = null; }
    }
    return false;
  };
  const unlock = (x, y) => { for (const u of [x, y]) { u.engagedWith = null; u.engagement = null; } };
  const sample = async (u, ms) => { const a = [], xs = []; const t = Date.now(); while (Date.now() - t < ms) { a.push(u.sprite.angle); xs.push(u.sprite.x); await sleep(25); } return { aMin: Math.min(...a), aMax: Math.max(...a), xMin: Math.min(...xs), xMax: Math.max(...xs) }; };
  const onTile = (u) => { const p = T(u.col, u.row); return Math.abs(u.view.x - p.x) < 1.5 && Math.abs(u.view.y - b.bodyHome(u).y) < 1.5; };

  // ---------- Off ----------
  w.__look2.setLook('clash2', false);
  check('Off: the clash opens', await engage(sudeen, tayo));
  let s = await sample(tayo, 1600);
  check('Off: no lean, no sway', s.aMin === 0 && s.aMax === 0, JSON.stringify(s));
  unlock(sudeen, tayo); await sleep(300);

  // ---------- On: living poses ----------
  w.__look2.setLook('clash2', true);
  sudeen.hp = sudeen.maxHp; tayo.hp = tayo.maxHp;
  check('On: the clash opens', await engage(sudeen, tayo));
  // the last stances: Sudeen pressed in (the opening), Tayo answered; hold Guard for Tayo
  sudeen.engagement.lastStance = { [sudeen.id]: 'press', [tayo.id]: 'guard' };
  await sleep(400);
  check('Tayo holds his Guard pose between beats', tayo.heldPose === 'guard', tayo.heldPose);
  check('Sudeen holds his Press pose (his wind-up)', sudeen.heldPose === 'windup', sudeen.heldPose);
  s = await sample(tayo, 1700);
  check('they lean into each other in a push-and-strain (never frozen)', s.aMax - s.aMin > 1.5 && s.xMax - s.xMin > 1, JSON.stringify(s));
  const leanS = (await sample(sudeen, 200)).aMax, leanT = (await sample(tayo, 200)).aMin;
  const sRight = tayo.view.x > sudeen.view.x;
  check('each leans toward its foe', sRight ? leanS > 0 && leanT < 0 : leanS < 0 && leanT > 0, leanS.toFixed(1) + ' ' + leanT.toFixed(1));
  check('their views stay on their tiles', onTile(sudeen) && onTile(tayo));
  // a hurt fighter keeps the weak look
  tayo.hp = Math.floor(tayo.maxHp * 0.3); tayo.heldPose = null; b.showStanding(tayo); await sleep(400);
  check('a hurt fighter is not forced into a clash pose (1.32)', tayo.heldPose === null, tayo.heldPose);
  tayo.hp = tayo.maxHp;

  // ---------- the tug of war ----------
  const eng = sudeen.engagement; const first = eng.first, other = first === sudeen ? tayo : sudeen;
  const shoves = []; b.events.on('clash2:shove', (e) => shoves.push(e));
  eng.track = 0; await sleep(300);
  const base = { f: (await sample(first, 1500)), o: (await sample(other, 1500)) };
  shoves.length = 0; // (setting it to 0 was a shove too)
  eng.track = 2; await sleep(400);
  const now = { f: (await sample(first, 1500)), o: (await sample(other, 1500)) };
  const ux = Math.sign(other.view.x - first.view.x);
  const moved = (n, o) => ((n.xMin + n.xMax) / 2 - (o.xMin + o.xMax) / 2) * ux;
  check('the meter at +2 moves the pair toward the loser (2 x 11 px along the slanted line: about 15 across)', moved(now.f, base.f) > 8 && moved(now.o, base.o) > 8, moved(now.f, base.f).toFixed(1) + ' ' + moved(now.o, base.o).toFixed(1));
  check('a 2-point change is a big shove: dust and a crack under the loser', shoves.length === 1 && shoves[0].loser === other && shoves[0].big, shoves.map((e) => e.loser.id + (e.big ? ' big' : '')).join(','));
  eng.track = 1; await sleep(300);
  check('a 1-point change is a small shove, the other way', shoves.length === 2 && shoves[1].loser === first && !shoves[1].big);
  check('views still on their tiles', onTile(sudeen) && onTile(tayo));
  // the clash ends: upright, in the middle
  unlock(sudeen, tayo); await sleep(300);
  check('the clash ends: both stand upright in the middle of their views', [sudeen, tayo].every((u) => u.sprite.angle === 0 && Math.abs(u.sprite.x) < 0.01), sudeen.sprite.angle + ' ' + sudeen.sprite.x);

  // ---------- the GIF pair: the painting slides ----------
  let t = Date.now(); while (b.load.isLoading() && Date.now() - t < 30000) await sleep(100);
  check('Gaha and the Bull lock', await engage(gaha, bull));
  const loop = (b.clashLoops || [])[0];
  check('the painting loops', !!loop);
  if (loop) {
    const e2 = gaha.engagement; e2.track = 0; await sleep(300); const x0 = loop.loop.img.x;
    e2.track = 3; await sleep(400);
    const dir = Math.sign((e2.first === gaha ? bull : gaha).view.x - e2.first.view.x);
    check('the meter slides the painting toward the loser', (loop.loop.img.x - x0) * dir > 20, (loop.loop.img.x - x0).toFixed(1));
  }
  unlock(gaha, bull); await sleep(300);
  w.__look2.setLook('clash2', false);
  const real = errors.filter((e) => !e.includes('focus()'));
  check('no page errors', real.length === 0, real.slice(0, 3).join(' | '));
  console.log(fails ? 'FAILED ' + fails : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})();
