// 1.140 (Suleiman 2 Dec: "the spirit changing position when you change the camera"). Turning the camera puts every
// figure back on its tile (placeEveryone); Kofi's spirits, the Thief's traps and Smoke Bomb clouds were left where they
// stood on the screen (the trap's marker was even destroyed with the board). Each must sit on its own tile's new place.
// Run:  FABIEN_MAP=cavern FABIEN_NEW=1 FABIEN_BENCH=e1 node n144.cjs
const { start, battle } = require('./boot.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  [' + x + ']' : '')); if (!ok) fails++; };
(async () => {
  const { game, errors, w } = await start();
  let b = await battle(game); await sleep(600);
  const U = (id) => b.units.find((u) => u.id === id);
  const kofi = U('h4'), thief = U('e6');
  check('Kofi and the Thief are in the battle', !!(kofi && thief));
  b.endTurn = () => {}; b.enemySecondWalk = false; b.runEnemyTurn = () => {}; b.enemyWrapUp = () => {};
  b.time.removeAllEvents(); b.tweens.killAll(); await sleep(300); b.busy = false;
  b.placeUnit(kofi, 2, 9);
  const sp = b.addSpirit(kofi, 'stone', { col: 3, row: 9 });
  b.castTrap(thief, { col: 6, row: 2 }, {}, () => {});
  const trap = b.traps[b.traps.length - 1];
  b.smokes.push({ owner: thief, col: 8, row: 8, cloud: { moved: null, moveTo(x, y) { this.moved = { x, y }; } } });
  const smoke = b.smokes[b.smokes.length - 1];
  await sleep(200);
  for (const turn of [1, 1, -1]) {
    b.busy = false; b.rotating = false; b.inCinematic = false;
    b.rotateCamera(turn);
    const t0 = Date.now(); while (b.rotating && Date.now() - t0 < 4000) await sleep(30);
    await sleep(100);
    const at = (c, r) => w.__grid.tileToScreen(c, r);
    const ps = at(sp.col, sp.row), pt = at(trap.col, trap.row), pm = at(8, 8);
    check('turn ' + turn + ': the spirit stands on its tile', Math.abs(sp.view.x - ps.x) < 0.5 && Math.abs(sp.view.y - ps.y) < 0.5, [sp.view.x, sp.view.y, ps.x, ps.y].map(Math.round).join(' '));
    check('turn ' + turn + ': the trap marker is still there, on its tile', trap.view.active && Math.abs(trap.view.x - pt.x) < 0.5 && Math.abs(trap.view.y - pt.y) < 0.5);
    check('turn ' + turn + ': the smoke cloud is moved to its tile', smoke.cloud.moved && Math.abs(smoke.cloud.moved.x - pm.x) < 0.5 && Math.abs(smoke.cloud.moved.y - pm.y) < 0.5);
  }
  // 19.12: the Thief's Detection counts only ground a fighter can stand on (the level 5 rocks made it unreachable)
  b.highest = undefined; b.detectThieves(kofi);
  check('19.12: the highest ground is the highest a fighter can stand on (3 on the layered cavern, never a rock)', b.highest === (process.env.FABIEN_MAP === 'cavern' ? 3 : b.highest) && b.highest < w.__grid.ROCK_LEVEL, b.highest);
  const real = errors.filter((e) => !e.includes('focus()')); /* (jsdom has no window.focus) */
  check('no page errors', real.length === 0, real.slice(0, 2).join(' | '));
  console.log(fails ? 'FAILED ' + fails : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})();
