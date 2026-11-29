// 20.5 (Clash 2.0): every beat lands. Both choices slam in together (two plates meet over the pair), then a short
// exchange per matchup: a shockwave when two Presses collide, a sidestep and counter on a Slip, sparks on a Guard; a short
// freeze on impact. Off: the old floating words, no exchange. The beat still hands back in about the same time.
// Run:  FABIEN_MAP=cavern FABIEN_BENCH= node n136.cjs
const { start, battle } = require('./boot.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  [' + x + ']' : '')); if (!ok) fails++; };
(async () => {
  const { w, game, errors } = await start();
  const b = await battle(game); await sleep(600);
  const U = (id) => b.units.find((u) => u.id === id);
  const sudeen = U('h1'), tayo = U('e1');
  b.endTurn = () => {}; b.runEnemyTurn = () => {}; b.enemyWrapUp = () => {}; b.enemySecondWalk = false;
  b.time.removeAllEvents(); b.tweens.killAll(); await sleep(300); b.busy = false; b.watchStalls();
  let i = 0; for (const u of b.units) if (u !== sudeen && u !== tayo) b.placeUnit(u, i++ % 11, 0);
  const lock = async () => {
    for (let k = 0; k < 8; k++) {
      for (const u of [sudeen, tayo]) { u.hp = u.maxHp; u.engagedWith = null; u.engagement = null; u.status = { ...(u.status || {}), offBalance: false }; }
      b.placeUnit(sudeen, 5, 6); b.placeUnit(tayo, 5, 5);
      b.activeUnit = sudeen; sudeen.hasActed = false; let done = false; b.busy = true;
      b.performEngage(sudeen, tayo, () => { done = true; b.busy = false; });
      const t = Date.now(); while (!done && Date.now() - t < 15000) await sleep(30);
      if (sudeen.engagedWith === tayo) return true;
    }
    return false;
  };
  const kinds = []; b.events.on('clash2:exchange', (e) => kinds.push(e.kind));
  let lastDecisive = false; const pb0 = b.playBeat.bind(b); b.playBeat = (o, op, d) => { lastDecisive = !!o.beat.decisive || !!o.ended; return pb0(o, op, d); };
  const stops = []; const hs = b.hitStop.bind(b); b.hitStop = (ms) => { stops.push(ms); return hs(ms); };
  const texts = () => b.children.list.filter((o) => o.type === 'Container' && o.depth === 88 && o.list && o.list[0] && o.list[0].type === 'Text').map((c) => c.list[0].text);
  // one beat: Sudeen plays "mine", Tayo answers "theirs"; returns what showed
  const beat = async (mine, theirs) => {
    if (sudeen.engagedWith !== tayo && !(await lock())) return null;
    sudeen.engagement.track = 0;
    kinds.length = 0; stops.length = 0;
    b.activeUnit = sudeen; sudeen.hasActed = false; let done = false; b.busy = true;
    const t0 = Date.now(); const seen = new Set();
    b.duelBeat(sudeen, mine, tayo, theirs, false, false, () => { done = true; b.busy = false; });
    while (!done && Date.now() - t0 < 8000) { for (const x of texts()) seen.add(x); await sleep(15); }
    return { kinds: [...kinds], stops: [...stops], plates: [...seen], ms: Date.now() - t0, decisive: lastDecisive };
  };
  w.__look2.setLook('clash2', false);
  check('Off: the clash opens', await lock());
  let r = await beat('press', 'press');
  check('Off: no exchange, no stance plates', r && r.kinds.length === 0 && r.plates.length === 0, JSON.stringify(r));
  // the time a plain (not decisive) beat takes: dice decide, so a few tries
  const plainMs = async () => { for (let k = 0; k < 8; k++) { const q = await beat('guard', 'press'); if (q && !q.decisive) return q.ms; } return null; };
  const offMs = await plainMs();
  w.__look2.setLook('clash2', true);
  r = await beat('press', 'press');
  check('On: both choices slam in together (PRESS and PRESS)', r && r.plates.filter((p) => p === 'PRESS').length >= 1, JSON.stringify(r && r.plates));
  check('On: two Presses collide: a shockwave', r && r.kinds[0] === 'shock', r && r.kinds.join(','));
  check('... with a freeze on impact', r && r.stops.length >= 1, r && r.stops.join(','));
  const onMs = await plainMs();
  check('a plain beat still hands back in about the same time (within 0.25 s of before)', onMs && offMs && Math.abs(onMs - offMs) < 250, onMs + ' vs ' + offMs);
  r = await beat('slip', 'press');
  check('a Slip: sidestep and counter', r && r.kinds[0] === 'slip', r && r.kinds.join(',') + ' ' + r.ms + ' ms');
  check('... the plates say SLIP and PRESS', r && r.plates.includes('SLIP') && r.plates.includes('PRESS'), r && r.plates.join(','));
  r = await beat('press', 'guard');
  check('a Guard: sparks on the guard', r && r.kinds[0] === 'guard', r && r.kinds.join(',') + ' ' + r.ms + ' ms');
  r = await beat('guard', 'guard');
  check('two Guards: sparks too', r && r.kinds[0] === 'guard', r && r.kinds.join(','));
  // nobody left off its rest after all of that
  await sleep(600);
  check('the pictures are back in place after the exchanges', [sudeen, tayo].every((u) => Math.abs(u.sprite.x) < 40 && Math.abs(u.sprite.y - (u.restY !== undefined ? u.restY : 6)) < 25), sudeen.sprite.x.toFixed(1) + ',' + sudeen.sprite.y.toFixed(1));
  w.__look2.setLook('clash2', false);
  const real = errors.filter((e) => !e.includes('focus()'));
  check('no page errors', real.length === 0, real.slice(0, 3).join(' | '));
  console.log(fails ? 'FAILED ' + fails : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})();
