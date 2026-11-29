// Clash 2.0 (roadmap Phase 20) in the real browser: node dev/browser/clash2.cjs <out dir> [phone|desktop|both] [off]
// (with the preview running on port 4173). Clash 2.0 is switched on (add "off" for the old clash, to compare).
// Starts a clash between Gaha and the Bull (the GIF pair) and one between Sudeen and Tayo (no GIF), plays beats, and
// photographs the face-off, a beat on the stage and the time between beats. Checks: no page errors, the GIF loops on
// its pair, the stage (spotlight, and the blur on WebGL) comes up for a beat and goes. Ends with ALL PASSED or FAILED.
const { openBattle } = require('./lib/play.cjs');
const fs = require('fs');
const out = process.argv[2] || '.';
const views = process.argv[3] === 'both' || !process.argv[3] ? ['phone', 'desktop'] : [process.argv[3]];
const on = process.argv[4] !== 'off';
fs.mkdirSync(out, { recursive: true });
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  [' + x + ']' : '')); if (!ok) fails++; };
(async () => {
  for (const view of views) {
    const { browser, page, errors } = await openBattle(view, { looks: { clash2: on } });
    if (on) await page.waitForFunction(() => { const b = window.__game.scene.getScene('BattleScene'); return b.textures.exists('clashgif:dance:9') && b.textures.exists('clashgif:strike:8') && b.textures.exists('clashgif:duel:6'); }, null, { timeout: 60000 }).catch(() => {});
    // set up a clash between two fighters on the real board, with every other fighter out of the way
    const setUp = (ids) => page.evaluate(([x, y]) => {
      const b = window.__game.scene.getScene('BattleScene');
      const U = (id) => b.units.find((u) => u.id === id);
      for (const u of b.units) { if (u.engagedWith) { u.engagedWith = null; u.engagement = null; } }
      b.runEnemyTurn = () => {}; b.endTurn = () => {};
      let i = 0; for (const u of b.units) if (u.id !== x && u.id !== y) b.placeUnit(u, i++ % 11, 0);
      const h = U(x), e = U(y);
      b.placeUnit(h, 5, 6); b.placeUnit(e, 5, 5);
      b.focusCamera((h.view.x + e.view.x) / 2, (h.view.y + e.view.y) / 2 - 40, 1.0, 0);
      b.activeUnit = h; h.hasActed = false; h.hasMoved = false; b.busy = false; b.battleOver = false; b.cancelMode(); b.refreshButtons(); b.refreshCard(h);
      b.onEngageButton(); b.handleTap(e.col, e.row); b.handleTap(e.col, e.row);
    }, ids);
    const state = () => page.evaluate(() => {
      const b = window.__game.scene.getScene('BattleScene');
      const st = b.stage;
      return { busy: b.busy, loops: (b.clashLoops || []).length, spot: st && st.spot && st.spot.active ? +st.spot.alpha.toFixed(2) : 0, blur: !!(st && st.pipe), webgl: !!(b.renderer && b.renderer.gl) };
    });
    const beat = (stance) => page.evaluate((s) => {
      const b = window.__game.scene.getScene('BattleScene');
      const h = b.units.find((u) => u.side === 'hero' && u.engagedWith);
      if (!h) return false;
      b.activeUnit = h; h.hasActed = false; b.busy = false; b.cancelMode();
      b.onStance(s);
      return true;
    }, stance);
    const waitIdle = async () => { for (let i = 0; i < 100; i++) { const s = await state(); if (!s.busy) return; await page.waitForTimeout(100); } };
    for (const [tag, ids] of [['gif', ['h2', 'e2']], ['plain', ['h1', 'e1']]]) {
      await setUp(ids);
      await page.waitForTimeout(300);
      await page.screenshot({ path: out + '/' + view + '_' + tag + '_1_faceoff.png' });
      await page.waitForTimeout(700);
      const mid = await state();
      await page.screenshot({ path: out + '/' + view + '_' + tag + '_2_beat.png' });
      await waitIdle(); await page.waitForTimeout(900);
      const between = await state();
      await page.screenshot({ path: out + '/' + view + '_' + tag + '_3_between.png' });
      await page.waitForTimeout(700);
      await page.screenshot({ path: out + '/' + view + '_' + tag + '_3b_between.png' }); // (20.3: the sway, 0.7 s later)
      // 20.4: a big shove (the meter jumps two points): dust and a crack
      const shoved = await page.evaluate(() => { const b = window.__game.scene.getScene('BattleScene'); const h = b.units.find((u) => u.side === 'hero' && u.engagedWith); if (!h) return false; const e = h.engagement; e.track = (e.track || 0) >= 0 ? Math.max(-3, (e.track || 0) - 2) : Math.min(3, e.track + 2); return true; });
      await page.waitForTimeout(160);
      if (shoved) await page.screenshot({ path: out + '/' + view + '_' + tag + '_3c_shove.png' });
      await page.waitForTimeout(600);
      for (const s of ['guard', 'slip', 'press']) {
        await beat(s); await page.waitForTimeout(+(process.env.SHOT_MS || 650));
        await page.screenshot({ path: out + '/' + view + '_' + tag + '_4_' + s + '.png' });
        await waitIdle(); await page.waitForTimeout(400);
      }
      if (on) {
        check(view + ' ' + tag + ': the stage comes up in a beat (spotlight)', mid.spot > 0.3, JSON.stringify(mid));
        check(view + ' ' + tag + ': ... with the blur on WebGL', !mid.webgl || mid.blur, JSON.stringify(mid));
        check(view + ' ' + tag + ': between beats the board is back', between.spot === 0, JSON.stringify(between));
        if (tag === 'gif') check(view + ': the GIF loops on Gaha and the Bull between beats', between.loops === 1, JSON.stringify(between));
      }
    }
    check(view + ': no page errors', errors.length === 0, errors.slice(0, 3).join(' || '));
    await browser.close();
  }
  console.log(fails ? 'FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})();
