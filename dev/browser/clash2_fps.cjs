// Clash 2.0 (20.11): do phones stay smooth? node dev/browser/clash2_fps.cjs [throttle=4]   (preview on port 4173)
// A phone (390 x 844) with its CPU slowed THROTTLE times (Chrome's own throttling) plays the same clash beats with Clash 2.0
// Off and On, the GIF pair and a plain pair, and prints the frame rate through the beats (average and the worst 10%).
// Fails if On is more than 15% slower than Off on average, or its worst 10% of frames are more than 25% slower than Off's
// (compared, not a fixed number: a throttled CPU on a busy Mac moves both).
const { openBattle } = require('./lib/play.cjs');
const throttle = +(process.argv[2] || 4);
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  [' + x + ']' : '')); if (!ok) fails++; };
const run = async (on) => {
  const { browser, page, errors } = await openBattle('phone', { looks: { clash2: on } });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  if (on) await page.waitForFunction(() => window.__game.scene.getScene('BattleScene').textures.exists('clashgif:duel:6'), null, { timeout: 60000 }).catch(() => {});
  const out = {};
  for (const [tag, ids] of [['gif', ['h2', 'e2']], ['plain', ['h1', 'e1']]]) {
    out[tag] = await page.evaluate(async ([x, y]) => {
      const b = window.__game.scene.getScene('BattleScene');
      const U = (id) => b.units.find((u) => u.id === id);
      for (const u of b.units) { u.engagedWith = null; u.engagement = null; }
      b.runEnemyTurn = () => {}; b.endTurn = () => {};
      let i = 0; for (const u of b.units) if (u.id !== x && u.id !== y) b.placeUnit(u, i++ % 11, 0);
      const h = U(x), e = U(y);
      const frames = []; let last = performance.now(), stop = false;
      const tick = (t) => { frames.push(t - last); last = t; if (!stop) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      for (let k = 0; k < 3; k++) {
        h.hp = h.maxHp; e.hp = e.maxHp; h.engagedWith = null; e.engagedWith = null; h.engagement = null; e.engagement = null;
        b.placeUnit(h, 5, 6); b.placeUnit(e, 5, 5);
        b.focusCamera((h.view.x + e.view.x) / 2, (h.view.y + e.view.y) / 2 - 40, 1.0, 0);
        b.activeUnit = h; h.hasActed = false; b.busy = true;
        await new Promise((r) => b.performEngage(h, e, () => { b.busy = false; r(); }));
        for (const s of ['guard', 'slip', 'press']) {
          if (h.engagedWith !== e) break;
          await wait(700);
          h.hasActed = false; b.busy = true;
          await new Promise((r) => b.duelBeat(h, s, e, 'press', false, false, () => { b.busy = false; r(); }));
        }
        await wait(800);
      }
      stop = true;
      const fps = frames.slice(5).map((d) => 1000 / d).sort((p, q) => p - q);
      const avg = fps.reduce((p, q) => p + q, 0) / fps.length;
      return { avg: Math.round(avg), low: Math.round(fps[Math.floor(fps.length * 0.1)]), frames: fps.length };
    }, ids);
  }
  await browser.close();
  return { out, errors };
};
(async () => {
  const off = await run(false), on = await run(true);
  for (const tag of ['gif', 'plain']) {
    console.log(tag + ': Off ' + JSON.stringify(off.out[tag]) + '  On ' + JSON.stringify(on.out[tag]));
    check(tag + ': Clash 2.0 at most 15% slower on average', on.out[tag].avg >= off.out[tag].avg * 0.85, on.out[tag].avg + ' vs ' + off.out[tag].avg);
    check(tag + ': its worst frames no more than 25% slower than Off', on.out[tag].low >= off.out[tag].low * 0.75, on.out[tag].low + ' vs ' + off.out[tag].low);
  }
  check('no page errors', off.errors.length + on.errors.length === 0, [...off.errors, ...on.errors].slice(0, 2).join(' | '));
  console.log(fails ? 'FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})();
