// Photos of the board for the side-by-side sheets of the layered cavern (roadmap 11.10).
//   node dev/browser/map2_shots.cjs <out dir> [drawn|blender]
// Writes phone_play.png, phone_whole.png, desktop_play.png, desktop_whole.png: the first turn view,
// then the whole board. GAME_URL=https://mopsycho1.github.io/Fabien/ photographs the live game
// (today's board); otherwise the local preview (port 4173).
const fs = require('fs');
const { openBattle } = require('./lib/play.cjs');

const out = process.argv[2] || '.';
const style = process.argv[3] || 'drawn';
fs.mkdirSync(out, { recursive: true });

(async () => {
  for (const view of ['phone', 'desktop']) {
    const { browser, page, errors } = await openBattle(view, { map: style });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/${view}_play.png` });
    await page.evaluate(() => { const b = window.__game.scene.getScene('BattleScene'); if (b.mode !== 'idle') b.cancelMode(); const cam = b.cameras.main; if (!(b.follow && cam.zoom <= b.home.zoom * 1.04)) b.toggleWholeBoard(); });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${out}/${view}_whole.png` });
    console.log(view + ' done' + (errors.length ? ' ERRORS ' + errors.slice(0, 2).join(' | ') : ''));
    await browser.close();
  }
})();
