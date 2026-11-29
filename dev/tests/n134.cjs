// 20.2 (Clash 2.0): the clash takes the stage. The camera eases in, the rest of the board dims (a soft spotlight round the
// pair; the blur is WebGL only, not in this test), the face-off banners take half a second. Off: as before.
// Run:  FABIEN_MAP=cavern FABIEN_BENCH= node n134.cjs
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
  b.placeUnit(sudeen, 5, 6); b.placeUnit(tayo, 5, 5);
  const unlock = () => { for (const u of [sudeen, tayo]) { u.engagedWith = null; u.engagement = null; } };
  // times the face-off: from the engage to the first beat's animation
  const opening = async () => {
    const pb = b.playBeat.bind(b); let at = null; const t0 = Date.now();
    b.playBeat = (...x) => { at = at || Date.now() - t0; return pb(...x); };
    let done = false, dimMax = 0, zoomMax = 0;
    b.activeUnit = sudeen; sudeen.hasActed = false; b.busy = true;
    b.performEngage(sudeen, tayo, () => { done = true; b.busy = false; });
    while (!done && Date.now() - t0 < 15000) { const sp = b.stage && b.stage.spot; if (sp && sp.active) dimMax = Math.max(dimMax, sp.alpha); zoomMax = Math.max(zoomMax, b.cameras.main.zoom / b.home.zoom); await sleep(20); }
    b.playBeat = pb;
    await sleep(500);
    return { done, faceOff: at, dimMax, zoomMax, spotLeft: !!(b.stage && b.stage.spot && b.stage.spot.active) };
  };
  w.__look2.setLook('clash2', false);
  const off = await opening(); unlock();
  check('Off: the clash opens', off.done);
  check('Off: no dimming', off.dimMax === 0, off.dimMax);
  check('Off: the face-off banners take as long as before (0.8 to 1.3 s)', off.faceOff > 780, off.faceOff + ' ms');
  w.__look2.setLook('clash2', true);
  const on = await opening(); unlock();
  check('On: the clash opens', on.done);
  check('On: the face-off is about half a second', on.faceOff >= 400 && on.faceOff < 750, on.faceOff + ' ms');
  check('On: the rest of the board dims (spotlight up to half dark)', on.dimMax > 0.4 && on.dimMax <= 0.51, on.dimMax.toFixed(2));
  check('On: the camera eases in closer than before', on.zoomMax > off.zoomMax, on.zoomMax.toFixed(2) + ' vs ' + off.zoomMax.toFixed(2));
  check('On: after the beat the board comes back (no spotlight left)', !on.spotLeft);
  // the spotlight stands on the pair
  b.activeUnit = sudeen; sudeen.hasActed = false; let done = false; b.busy = true;
  b.performEngage(sudeen, tayo, () => { done = true; b.busy = false; });
  let t = Date.now(); while (!(b.stage && b.stage.spot && b.stage.spot.alpha > 0.3) && Date.now() - t < 5000) await sleep(20);
  const sp = b.stage.spot, mx = (sudeen.view.x + tayo.view.x) / 2;
  check('the lit circle is on the pair', sp && Math.abs(sp.x - mx) < 2, sp && Math.round(sp.x - mx));
  t = Date.now(); while (!done && Date.now() - t < 15000) await sleep(30);
  w.__look2.setLook('clash2', false);
  const real = errors.filter((e) => !e.includes('focus()'));
  check('no page errors', real.length === 0, real.slice(0, 3).join(' | '));
  console.log(fails ? 'FAILED ' + fails : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})();
