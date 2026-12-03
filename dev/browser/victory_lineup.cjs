// The victory screen with the score on the side (roadmap 18.39, Suleiman 16 Nov), in a real browser:
//   desktop: every hero still standing is drawn large in a victory pose on the left (front view), the champion in the
//            middle and biggest, none of them under the score band on the right; the board's own figures step back.
//   phone:   the score stays in its framed panel (no room to share), with the champion above it as before (6.85).
// Photographs both.  node dev/browser/victory_lineup.cjs <out dir> [phone|desktop|both]   (preview running on 4173)
const fs = require('fs');
const path = require('path');
const { openBattle } = require('./lib/play.cjs');
(async () => {
  const out = process.argv[2] || '.'; fs.mkdirSync(out, { recursive: true });
  const which = process.argv[3] || 'both';
  let fails = 0;
  const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  [' + x + ']' : '')); if (!ok) fails++; };
  for (const view of which === 'both' ? ['phone', 'desktop'] : [which]) {
    const { browser, page, errors } = await openBattle(view, {});
    try {
      await page.waitForFunction(() => { const b = window.__game.scene.getScene('BattleScene'); return b.activeUnit && !b.busy; }, null, { timeout: 60000 });
      const standing = await page.evaluate(() => {
        const b = window.__game.scene.getScene('BattleScene'); b.runEnemyTurn = () => {}; b.endTurn = () => {};
        const foes = b.units.filter((u) => u.side === 'enemy');
        const heroes = b.units.filter((u) => u.side === 'hero');
        // one hero falls, the others win
        for (const u of [...foes, heroes[heroes.length - 1]]) { b.landHit(u, u.hp); b.defeat(u); b.playDefeat(u, 1); }
        b.turnCount = 40; b.battleOver = true; b.showResult('victory');
        return heroes.length - 1;
      });
      await page.waitForTimeout(3600);
      const r = await page.evaluate(() => {
        const b = window.__game.scene.getScene('BattleScene');
        const figs = (b.resultLineup || []).map((f) => { const bb = f.getBounds(); return { x: Math.round(bb.x), r: Math.round(bb.right), h: Math.round(f.displayHeight), a: f.alpha, key: f.texture.key }; });
        const col = Math.min(...b.children.list.filter((o) => o.word === 'Victory').map((o) => o.x - o.width / 2));
        const c = b.resultChampion;
        return { wide: b.resultWide, figs, colLeft: Math.round(col), W: b.scale.width, H: b.scale.height, champ: c ? { place: c.place, h: Math.round(c.image.displayHeight), key: c.key } : null };
      });
      const shot = path.join(out, 'victory_lineup_' + view + '.png');
      await page.screenshot({ path: shot });
      if (r.wide) {
        check(view + ': every hero still standing stands in the line-up', r.figs.length === Math.min(standing, 5), r.figs.length + ' of ' + standing);
        check(view + ': drawn large (the champion over a quarter of the screen tall)', r.champ && r.champ.place === 'lineup' && r.champ.h > r.H * 0.25, JSON.stringify(r.champ));
        check(view + ': all in their victory poses, fully shown', r.figs.every((f) => /_victory/.test(f.key) && f.a > 0.95), r.figs.map((f) => f.key.split(':')[1]).join(' '));
        check(view + ': none of them under the score', r.figs.every((f) => f.r < r.colLeft - 10 && f.x > 0), JSON.stringify(r.figs.map((f) => [f.x, f.r])) + ' score from ' + r.colLeft);
      } else {
        check(view + ': a tall screen keeps the framed panel (no line-up)', r.figs.length === 0, r.figs.length);
      }
      check(view + ': no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
    } catch (e) {
      check(view + ': ran without a crash', false, e.message.split('\n')[0]);
    } finally { await browser.close(); }
  }
  console.log(fails ? 'FAILED (' + fails + ')' : 'ALL PASSED (pictures in ' + out + ')');
  process.exit(fails ? 1 : 0);
})();
