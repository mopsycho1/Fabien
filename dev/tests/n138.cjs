// 20.7 (Clash 2.0): finishers. Winning a clash (a decisive beat) plays the winner's signature finisher in slow motion:
// its wind-up pose, its name, the strike pose driving in with its effects, the decisive hit landing with it. Every fighter's
// recipe uses poses it really has. Off: no finisher. Slow motion ends by itself.
// Run:  FABIEN_MAP=cavern FABIEN_BENCH= FABIEN_KINGS=1 node n138.cjs
const { start, battle } = require('./boot.cjs');
const fin = require('../../src/data/finishers.json');
const art = require('../../src/data/art.json');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  [' + x + ']' : '')); if (!ok) fails++; };
(async () => {
  // every recipe: its poses exist, its effects are known, and it says what Suleiman could draw
  const known = ['sparks', 'burst', 'streak', 'sonic', 'earth', 'flame', 'lightning', 'crack'];
  const bad = [];
  for (const [id, f] of Object.entries(fin.fighters)) {
    const poses = (art[id] && art[id].poses) || {};
    if (!poses[f.windup] || !poses[f.strike]) bad.push(id + ' poses ' + f.windup + '/' + f.strike);
    if (!f.fx.every((x) => known.includes(x) || x.startsWith('waves:'))) bad.push(id + ' fx');
    if (!f.draw || !f.name) bad.push(id + ' name or draw note');
  }
  check('every finisher uses poses the fighter has, known effects, and has a name and a note for Suleiman', bad.length === 0, bad.join('; '));
  const playable = Object.keys(art).filter((k) => /^[he]\d$/.test(k));
  check('every fighter has its own finisher', playable.every((id) => fin.fighters[id]), playable.filter((id) => !fin.fighters[id]).join(','));

  const { w, game, errors } = await start();
  const b = await battle(game); await sleep(600);
  const U = (id) => b.units.find((u) => u.id === id);
  const gaha = U('h2'), tayo = U('e1');
  b.endTurn = () => {}; b.runEnemyTurn = () => {}; b.enemyWrapUp = () => {}; b.enemySecondWalk = false;
  b.time.removeAllEvents(); b.tweens.killAll(); await sleep(300); b.busy = false; b.watchStalls();
  let i = 0; for (const u of b.units) if (u !== gaha && u !== tayo) b.placeUnit(u, i++ % 11, 0);
  const finishes = []; b.events.on('clash2:finisher', (e) => finishes.push(e));
  // a decisive beat won by Gaha: lock, push the meter to 2 his way, then a beat he wins
  const decisive = async () => {
    for (let k = 0; k < 12; k++) {
      for (const u of [gaha, tayo]) { u.hp = u.maxHp; u.alive = true; u.engagedWith = null; u.engagement = null; u.status = { ...(u.status || {}), offBalance: false }; if (u.view) u.view.setVisible(true); }
      b.placeUnit(gaha, 5, 6); b.placeUnit(tayo, 5, 5);
      b.activeUnit = gaha; gaha.hasActed = false; let done = false; b.busy = true;
      b.performEngage(gaha, tayo, () => { done = true; b.busy = false; });
      let t = Date.now(); while (!done && Date.now() - t < 15000) await sleep(30);
      if (gaha.engagedWith !== tayo) continue;
      finishes.length = 0; // (only this try's finisher counts)
      const e = gaha.engagement; e.track = e.first === gaha ? 2 : -2;
      const real = w.Math.random; let n = 0; w.Math.random = () => { n++; return n % 2 ? 0.97 : 0.03 + (n % 7) * 0.001; }; // (varied numbers, never one constant)
      let seenSlow = 1, beat = null; const pb = b.playBeat.bind(b); b.playBeat = (o, op, d) => { beat = o.beat; return pb(o, op, d); };
      gaha.hasActed = false; done = false; b.busy = true;
      b.duelBeat(gaha, 'press', tayo, 'slip', false, false, () => { done = true; b.busy = false; });
      w.Math.random = real; b.playBeat = pb;
      t = Date.now(); while (!done && Date.now() - t < 10000) { seenSlow = Math.min(seenSlow, b.speed.finish === undefined ? 1 : b.speed.finish); await sleep(15); }
      if (beat && beat.decisive && beat.winner === gaha) return { seenSlow, done };
    }
    return null;
  };
  w.__look2.setLook('clash2', false);
  let r = await decisive();
  check('Off: a decisive beat Gaha wins', !!r);
  check('Off: no finisher, no slow motion', r && finishes.length === 0 && r.seenSlow === 1);
  w.__look2.setLook('clash2', true);
  finishes.length = 0;
  r = await decisive();
  check('On: a decisive beat Gaha wins', !!r);
  check('On: his signature finisher plays (Piercing Lunge)', finishes.length === 1 && finishes[0].winner === gaha && finishes[0].recipe.name === 'Piercing Lunge', finishes.map((f) => f.recipe.name).join(','));
  check('... in slow motion', r && r.seenSlow < 0.5, r && r.seenSlow);
  await sleep(800);
  check('the slow motion has ended by itself', (b.speed.finish === undefined ? 1 : b.speed.finish) === 1 && b.time.timeScale === 1, b.time.timeScale);
  check('his picture is back in place', Math.abs(gaha.sprite.x) < 20, gaha.sprite.x.toFixed(1));
  // the GIF pair: the painting steps aside for the finisher
  const bull = U('e2');
  let t = Date.now(); while (b.load.isLoading() && Date.now() - t < 30000) await sleep(100);
  b.placeUnit(tayo, 0, 0); b.placeUnit(gaha, 7, 6); b.placeUnit(bull, 7, 5);
  for (let k = 0; k < 8 && gaha.engagedWith !== bull; k++) { // (again if the opening beat already ended it: dice)
    for (const u of [gaha, bull]) { u.hp = u.maxHp; u.alive = true; u.engagedWith = null; u.engagement = null; u.status = { ...(u.status || {}), offBalance: false }; if (u.view) u.view.setVisible(true); }
    b.placeUnit(gaha, 7, 6); b.placeUnit(bull, 7, 5);
    b.activeUnit = gaha; gaha.hasActed = false; let dn = false; b.busy = true;
    b.performEngage(gaha, bull, () => { dn = true; b.busy = false; });
    t = Date.now(); while (!dn && Date.now() - t < 15000) await sleep(30); await sleep(400);
  }
  const gl = (b.clashLoops || [])[0];
  if (gaha.engagedWith === bull && gl) {
    w.__clash2.playFinisher(b, gaha, bull, 150);
    await sleep(350);
    check('with his GIF on the pair, the painting steps aside for the finisher', gl.loop.paused && gaha.sprite.alpha > 0.5, gl.loop.paused + ' ' + gaha.sprite.alpha.toFixed(2));
    await sleep(2200);
    check('... and comes back after it', !gl.loop.paused && gl.loop.img.alpha > 0.9 && gaha.sprite.alpha < 0.1, gl.loop.img.alpha.toFixed(2));
  } else check('the GIF pair locks for the finisher check', false);
  w.__look2.setLook('clash2', false);
  const real = errors.filter((e) => !e.includes('focus()'));
  check('no page errors', real.length === 0, real.slice(0, 3).join(' | '));
  console.log(fails ? 'FAILED ' + fails : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})();
