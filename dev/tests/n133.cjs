// 20.1 (Clash 2.0): Suleiman's clash GIF loops for the whole clash, in place of Gaha and the Bull on their tiles.
//   - Clash 2.0 Off: nothing loops (the old one-time clip is the Clash films row's business)
//   - On: when the pair locks, the painting stands between them and loops; their figures step out, their health plates stay
//   - it is drawn just under the two fighters (the meter, words and hits show over it) and follows them when they move
//   - it keeps looping across beats and turns; the fighters come back when the clash ends
// Run:  FABIEN_MAP=cavern FABIEN_BENCH= node n133.cjs
const { start, battle } = require('./boot.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  [' + x + ']' : '')); if (!ok) fails++; };
(async () => {
  const { w, game, errors } = await start();
  const b = await battle(game); await sleep(600);
  const U = (id) => b.units.find((u) => u.id === id);
  const gaha = U('h2'), bull = U('e2');
  check('Gaha and the Bull are in the battle', !!(gaha && bull));
  b.endTurn = () => {}; b.runEnemyTurn = () => {}; b.enemyWrapUp = () => {}; b.enemySecondWalk = false;
  b.time.removeAllEvents(); b.tweens.killAll(); await sleep(300); b.busy = false; b.watchStalls();
  const L = w.__look2;
  // the pair side by side in the middle, everyone else away
  let i = 0; for (const u of b.units) if (u !== gaha && u !== bull) b.placeUnit(u, i++ % 11, 0);
  b.placeUnit(gaha, 5, 6); b.placeUnit(bull, 5, 5);
  const engage = async () => { b.activeUnit = gaha; gaha.hasActed = false; let done = false; b.busy = true; b.performEngage(gaha, bull, () => { done = true; b.busy = false; }); const t = Date.now(); while (!done && Date.now() - t < 15000) await sleep(30); return done; };
  const figureAlpha = (u) => u.sprite.alpha;

  // ---------- Off ----------
  L.setLook('clash2', false);
  check('Off: the clash opens', await engage());
  await sleep(400);
  check('Off: nothing loops, the figures stand', (b.clashLoops || []).length === 0 && figureAlpha(gaha) > 0.9 && figureAlpha(bull) > 0.9);
  const endClash = () => { const E = gaha.engagement; gaha.engagedWith = null; bull.engagedWith = null; gaha.engagement = null; bull.engagement = null; return E; };
  endClash(); await sleep(300);

  // ---------- On ----------
  L.setLook('clash2', true);
  if (b.load.isLoading()) await sleep(200);
  let t = Date.now(); while (b.load.isLoading() && Date.now() - t < 30000) await sleep(100);
  check('On: the GIF frames are loaded', b.textures.exists('clashgif:' + Object.keys(require('../../src/data/clashGifs.json').gifs)[0] + ':1'));
  const plateBefore = gaha.plate.alpha;
  check('On: the clash opens', await engage());
  await sleep(500);
  const loops = b.clashLoops || [];
  check('a painting loops on the pair', loops.length === 1 && loops[0].loop.running, loops.length);
  const lp = loops[0] && loops[0].loop;
  check('their figures have stepped out', figureAlpha(gaha) < 0.05 && figureAlpha(bull) < 0.05, figureAlpha(gaha).toFixed(2) + ' ' + figureAlpha(bull).toFixed(2));
  check('their health plates are left alone (shown or hidden as before)', gaha.plate.alpha === plateBefore, plateBefore + ' ' + gaha.plate.alpha);
  check('it is drawn just under the two fighters (bars, words, meter over it)', lp && lp.img.depth < Math.min(gaha.view.depth, bull.view.depth) && lp.img.depth > Math.min(gaha.view.depth, bull.view.depth) - 1, lp && lp.img.depth);
  // it loops: the frame changes over time, and goes round past its last frame
  const G = require('../../src/data/clashGifs.json').gifs[lp.name];
  const seen = new Set(); t = Date.now(); while (Date.now() - t < 4000) { seen.add(lp.img.texture.key); await sleep(20); }
  const one = (Array.isArray(G.ms) ? G.ms.reduce((x, y) => x + y, 0) : G.ms * G.frames);
  check('it plays every frame and goes round again', seen.size === G.frames && 4000 > one, seen.size + ' of ' + G.frames + ', one round ' + one + ' ms');
  // follows a fighter that moves
  const x0 = lp.img.x; gaha.view.x += 30; await sleep(60);
  check('it follows the fighters', Math.abs(lp.img.x - x0 - 15) < 2, (lp.img.x - x0).toFixed(1));
  gaha.view.x -= 30;
  // a beat later it is still the same loop
  b.activeUnit = gaha; gaha.hasActed = false; let done = false; b.busy = true;
  b.duelBeat(gaha, 'guard', bull, 'guard', false, false, () => { done = true; b.busy = false; });
  t = Date.now(); while (!done && Date.now() - t < 8000) await sleep(30);
  check('after a beat the same painting is still looping', done && (b.clashLoops || [])[0] && b.clashLoops[0].loop === lp && lp.running);
  check('... and the figures are still out', figureAlpha(gaha) < 0.05);
  // the clash ends: the fighters come back
  endClash(); await sleep(400);
  check('the clash ends: the painting goes', (b.clashLoops || []).length === 0 && !lp.running);
  check('... and the fighters come back', figureAlpha(gaha) > 0.9 && figureAlpha(bull) > 0.9, figureAlpha(gaha).toFixed(2));
  // a pair without a GIF never gets one
  const sudeen = U('h1'), tayo = U('e1');
  b.placeUnit(sudeen, 2, 6); b.placeUnit(tayo, 2, 5);
  b.activeUnit = sudeen; sudeen.hasActed = false; done = false; b.busy = true; b.performEngage(sudeen, tayo, () => { done = true; b.busy = false; });
  t = Date.now(); while (!done && Date.now() - t < 15000) await sleep(30);
  await sleep(300);
  check('a pair without a GIF: no painting, the figures stand', (b.clashLoops || []).length === 0 && figureAlpha(sudeen) > 0.9);
  L.setLook('clash2', false);
  const real = errors.filter((e) => !e.includes('focus()'));
  check('no page errors', real.length === 0, real.slice(0, 3).join(' | '));
  console.log(fails ? 'FAILED ' + fails : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})();
