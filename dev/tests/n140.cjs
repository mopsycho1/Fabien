// 20.9 (Clash 2.0): sound. A drum roll leads into every clash beat, faster with each beat of that clash (more hits, shorter
// gaps); a heartbeat plays while anyone locked in a clash is at or under a quarter of its health, faster under 12%, and
// stops when no one is. Off: neither. (jsdom has no sound card: the test reads what the game asked for.)
// Run:  FABIEN_MAP=cavern FABIEN_BENCH= node n140.cjs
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
  const drums = []; b.events.on('clash2:drums', (d) => drums.push(d));
  const beat = async () => { sudeen.engagement.track = 0; sudeen.hp = sudeen.maxHp; tayo.hp = tayo.maxHp; b.activeUnit = sudeen; sudeen.hasActed = false; let done = false; b.busy = true; b.duelBeat(sudeen, 'guard', tayo, 'guard', false, false, () => { done = true; b.busy = false; }); const t = Date.now(); while (!done && Date.now() - t < 8000) await sleep(30); };

  w.__look2.setLook('clash2', false);
  check('Off: the clash opens', await lock());
  await beat();
  check('Off: no drum roll', drums.length === 0);
  sudeen.hp = 3; await sleep(200);
  check('Off: no heartbeat', !b.heartOn);
  sudeen.hp = sudeen.maxHp;

  w.__look2.setLook('clash2', true);
  drums.length = 0;
  check('On: the clash opens', await lock());
  for (let k = 0; k < 3 && sudeen.engagedWith === tayo; k++) await beat();
  check('a drum roll leads into each beat', drums.length >= 3, drums.length);
  const ok = drums.every((d, k) => k === 0 || (d.hits >= drums[k - 1].hits && d.gap <= drums[k - 1].gap)) && drums[drums.length - 1].gap < drums[0].gap && drums[drums.length - 1].hits > drums[0].hits;
  check('... faster with each beat (more hits, shorter gaps)', ok, drums.map((d) => d.hits + 'x' + Math.round(d.gap * 1000)).join(' '));

  if (sudeen.engagedWith !== tayo) await lock();
  const hearts = []; b.events.on('clash2:heart', (h) => hearts.push(h));
  await sleep(200);
  check('no heartbeat while both are well', !b.heartOn);
  tayo.hp = Math.floor(tayo.maxHp * 0.2); await sleep(200);
  check('a heartbeat when Tayo is close to falling', b.heartOn && !b.heartFast, JSON.stringify(hearts));
  tayo.hp = 1; await sleep(200);
  check('... faster when he is very close', b.heartOn && b.heartFast);
  tayo.hp = tayo.maxHp; await sleep(200);
  check('it stops when no one is close any more', !b.heartOn);
  tayo.hp = 2; await sleep(200);
  for (const u of [sudeen, tayo]) { u.engagedWith = null; u.engagement = null; } await sleep(200);
  check('it stops when the clash ends', !b.heartOn);
  w.__look2.setLook('clash2', false);
  const real = errors.filter((e) => !e.includes('focus()'));
  check('no page errors', real.length === 0, real.slice(0, 3).join(' | '));
  console.log(fails ? 'FAILED ' + fails : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})();
