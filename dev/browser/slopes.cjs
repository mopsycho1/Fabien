// Slopes and half steps (roadmap 12.1 to 12.3): photographs the ramps on Hidden Cavern: Layered with a move range
// spread over them, for looking at by eye (the shape of a ramp's tile is tested in dev/tests/n147.cjs).
//   node dev/browser/slopes.cjs <out dir> [phone|desktop|both]      (with the preview running)
// For each screen and each look (blender = the game's board, drawn = the painted one) the fighter whose turn it is
// stands at the top of the middle ramp (5,8), its move tiles show, and the camera looks at the ramp; a second photo
// from the enemies' side (5,2) above the ramp (5,3). Ends with ALL PASSED (no page errors) or FAILED.
const fs = require('fs');
const { openBattle } = require('./lib/play.cjs');

const out = process.argv[2] || '.';
const which = process.argv[3] || 'both';
const views = which === 'both' ? ['phone', 'desktop'] : [which];
fs.mkdirSync(out, { recursive: true });

(async () => {
  let bad = 0;
  for (const view of views) {
    for (const style of ['blender', 'drawn']) {
      const { browser, page, errors } = await openBattle(view, { map: style, mapName: 'cavern' });
      await page.waitForTimeout(800);
      for (const [tag, stand] of [['heroes', [5, 8]], ['enemies', [5, 2]]]) {
        const res = await page.evaluate((stand) => {
          const b = window.__game.scene.getScene('BattleScene');
          const u = b.activeUnit;
          // whoever stands on the tile moves out of the way, the active fighter stands there
          for (const o of b.units) if (o !== u && o.col === stand[0] && o.row === stand[1]) b.placeUnit(o, 10, 10);
          b.cancelMode();
          b.placeUnit(u, stand[0], stand[1]);
          u.stepsUsed = 0; u.hasMoved = false;
          b.startMove(true);
          const p = u.view;
          b.cameras.main.centerOn(p.x, p.y + 40);
          return { at: [u.col, u.row], mode: b.mode };
        }, stand);
        await page.waitForTimeout(700);
        await page.screenshot({ path: `${out}/${style}_${view}_${tag}.png` });
        console.log(`${style} ${view} ${tag}: fighter at ${res.at} mode ${res.mode}`);
      }
      const real = errors.filter((e) => !/favicon/.test(e));
      if (real.length) { bad++; console.log(`FAIL ${style} ${view} page errors: ${real.slice(0, 2).join(' | ')}`); }
      else console.log(`PASS ${style} ${view} no page errors`);
      await browser.close();
    }
  }
  console.log(bad ? 'FAILED' : `ALL PASSED (pictures in ${out})`);
  process.exit(bad ? 1 : 0);
})();
