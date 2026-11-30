// The waterfalls on the Blender board (roadmap 11.14, 30 Nov): photographs the pool with its falls on Hidden
// Cavern: Layered, on every camera turn, with Gaha standing in the pool right in front of a fall (he must cover
// it) and Sudeen on the ground beside its rock. Checks the loops play and sit under the fighter in front.
//   node dev/browser/falls3d.cjs <out dir> [phone|desktop] [port]      (preview running; port 4173 by default)
// Run it on an older build (another port) for the before picture.
const fs = require('fs');
const path = require('path');
const { openBattle } = require('./lib/play.cjs');
const out = process.argv[2] || 'falls_out';
const view = process.argv[3] || 'desktop';
if (process.argv[4]) process.env.PORT = process.argv[4];
fs.mkdirSync(out, { recursive: true });
let fails = 0;
const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  [' + x + ']' : '')); if (!ok) fails++; };
(async () => {
  const { browser, page, errors } = await openBattle(view, { mapName: 'cavern', map: 'blender' }); // (map: 'blender' so an older build, before 11.13, shows its Blender board too)
  await page.waitForTimeout(2500);
  for (let turn = 0; turn < 4; turn++) {
    const info = await page.evaluate(async () => {
      const b = window.__game.scene.getScene('BattleScene');
      b.endTurn = () => {}; b.runEnemyTurn = () => {};
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const gaha = b.units.find((u) => u.id === 'h2'), sudeen = b.units.find((u) => u.id === 'h1');
      let k = 0;
      for (const u of b.units) if (u !== gaha && u !== sudeen) b.placeUnit(u, [0, 10, 0, 10, 1, 9, 1, 9][k] ?? 0, [0, 0, 10, 10, 0, 0, 10, 10][k++] ?? 0);
      b.placeUnit(gaha, 3, 5); b.placeUnit(sudeen, 2, 4);
      b.showStanding(gaha); b.showStanding(sudeen);
      const cam = b.cameras.main;
      cam.stopFollow && cam.stopFollow();
      cam.centerOn(gaha.view.x, gaha.view.y - 60);
      await sleep(900);
      // the falls drawn now: those with a texture from the Blender board's falls, or the painted ones
      const falls = b.children.list.filter((o) => o.texture && /^board3d:fall|^water:waterfall/.test(o.texture.key) && o.visible);
      const f0 = falls.map((f) => f.frame.name).join();
      await sleep(400);
      const f1 = falls.map((f) => f.frame.name).join();
      return { n: falls.length, keys: [...new Set(falls.map((f) => f.texture.key.split(':').slice(0, 2).join(':')))].join(','), moving: f0 !== f1, under: falls.filter((f) => !f.fallTile || (f.fallTile[0] === 2 && f.fallTile[1] === 5)).every((f) => f.depth < gaha.view.depth), gahaDepth: gaha.view.depth, depths: falls.map((f) => f.depth).join(',') };
    });
    await page.screenshot({ path: path.join(out, view + '_turn' + turn + '.png') });
    console.log('turn ' + turn + ': ' + info.n + ' falls (' + info.keys + ')');
    if (info.n) {
      check('turn ' + turn + ': the falls play', info.moving);
      check('turn ' + turn + ': the fall into his pool tile is drawn under Gaha standing in it', info.under, info.depths + ' vs ' + info.gahaDepth);
    }
    // the next camera turn
    await page.evaluate(() => { const b = window.__game.scene.getScene('BattleScene'); b.busy = false; b.rotateCamera(1); });
    await page.waitForTimeout(2200);
  }
  check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close();
  console.log(fails ? 'FAILED' : 'ALL PASSED (pictures in ' + out + ')');
  process.exit(fails ? 1 : 0);
})();
