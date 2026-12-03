// Start positions on the character select (roadmap 18.67, 3 Dec), in a real browser:
//   1. a new player has "Start: Standard" picked (the default) and both pills are on the screen
//   2. tapping "Start: Opposite sides" picks it, and a reload remembers it
//   3. Start battle (Layered): every fighter stands on its map's startsOpposite tile, heroes on the left flank, each facing the foe
//   4. the same on Classic (its own startsOpposite)
//   5. "Start: Standard" again: the fighters stand on the map's usual start tiles
// Photographs the select and each battle. Phone and desktop.
//   node dev/browser/startpos.cjs <out dir> [phone|desktop|both]      (preview running on 4173)
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = process.argv[2] || 'startpos_out';
const which = process.argv[3] || 'both';
fs.mkdirSync(out, { recursive: true });
const ROOT = path.join(__dirname, '../..');
const classic = require(path.join(ROOT, 'src/data/maps/cavern_classic.json'));
const layered = require(path.join(ROOT, 'src/data/maps/cavern.json'));
let fails = 0;
const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  [' + x + ']' : '')); if (!ok) fails++; };

async function run(view) {
  const desktop = view === 'desktop';
  const browser = await chromium.launch({ args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext(desktop ? { viewport: { width: 1440, height: 900 } } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const tag = '[' + view + '] ';
  const URL = 'http://localhost:' + (process.env.PORT || 4173) + '/';
  const press = async (p) => { if (desktop) await page.mouse.click(p.x, p.y); else await page.touchscreen.tap(p.x, p.y); await sleep(400); };
  const active = (name) => page.evaluate((n) => window.__game.scene.isActive(n), name);
  const toSelect = async () => {
    const box = await page.locator('canvas').boundingBox();
    for (let i = 0; i < 240; i++) {
      if (await active('SelectScene')) return true;
      const x = box.x + box.width / 2, y = box.y + box.height * 0.3;
      if (desktop) await page.mouse.click(x, y); else await page.touchscreen.tap(x, y);
      await sleep(250);
    }
    return false;
  };
  // where a select button is on the page (by its label)
  const spot = (label) => page.evaluate((label) => {
    const s = window.__game.scene.getScene('SelectScene'), c = s.game.canvas.getBoundingClientRect(), cam = s.cameras.main;
    const h = [s.startButton, ...s.layer.list.filter((o) => o.label)].find((o) => o && o.label === label);
    if (!h) return null;
    const gx = h.x + h.width / 2 - cam.scrollX * h.scrollFactorX, gy = h.y + h.height / 2 - cam.scrollY * h.scrollFactorY;
    return { x: c.left + gx * c.width / s.scale.width, y: c.top + gy * c.height / s.scale.height };
  }, label);
  const tap = async (label) => { const p = await spot(label); if (!p) return false; await press(p); return true; };
  const selectMap = () => page.evaluate(() => window.__game.scene.getScene('SelectScene').mapName);
  const stored = () => page.evaluate(() => { try { return localStorage.getItem('fabien.map'); } catch (e) { return 'none'; } });
  const waitBattle = async () => { for (let i = 0; i < 120; i++) { if (await page.evaluate(() => { const b = window.__game.scene.getScene('BattleScene'); return !!(b && b.sys.isActive() && b.units && b.units.length && !b.busy); })) return true; await sleep(250); } return false; };
  // what the battle is: its map, whether its heights are that file's, and whether the Blender board's pictures are drawn
  const battleInfo = () => page.evaluate(() => {
    const b = window.__game.scene.getScene('BattleScene');
    const blender = b.textures.exists('board3d:base:0') && b.children.list.some((o) => o.texture && /^board3d:base/.test(o.texture.key));
    return { map: b.mapName, blender, units: b.units.map((u) => u.id).sort().join(','), turn: b.turnCount, resumed: !!b.resumeAsked, tiles: b.units.map((u) => [u.id, u.col, u.row]) };
  });
  const sameHeights = (map) => page.evaluate((h) => JSON.stringify(window.__game.scene.getScene('BattleScene').mapData.heights) === JSON.stringify(h), map.heights);
  const storedStarts = () => page.evaluate(() => { try { return localStorage.getItem('fabien.starts'); } catch (e) { return 'none'; } });
  const MAPFILE = { cavern: layered, classic };
  // every fighter on its tile from that map's starts (a fighter the map has no tile for is not counted)
  const onTiles = async (key) => {
    const info = await battleInfo();
    const st = MAPFILE[info.map][key];
    const wrong = info.tiles.filter(([id, c, r]) => st[id] && (st[id][0] !== c || st[id][1] !== r));
    return { ok: info.tiles.length > 0 && wrong.length === 0, wrong: JSON.stringify(wrong), map: info.map };
  };
  const facings = () => page.evaluate(() => window.__game.scene.getScene('BattleScene').units.map((u) => [u.side, u.facing]));
  const startOn = async (map) => {
    await page.evaluate(() => { try { localStorage.removeItem('fabien.save.v1'); } catch (e) {} });
    await page.reload({ waitUntil: 'load' }); await sleep(2500);
    await toSelect(); await sleep(800);
    if ((await selectMap()) !== map) await tap('map:' + map);
    await tap('Start battle');
    const ok = await waitBattle(); await sleep(2500);
    return ok;
  };
  try {
    await page.goto(URL, { waitUntil: 'load', timeout: 120000 });
    await page.evaluate(() => { try { ['fabien.map', 'fabien.starts', 'fabien.lineup', 'fabien.testMode', 'fabien.save.v1'].forEach((k) => localStorage.removeItem(k)); } catch (e) {} });
    await page.reload({ waitUntil: 'load' });
    await sleep(2500);
    check(tag + 'the story leads to the character select', await toSelect());
    await sleep(800);
    check(tag + '1. both Start pills are on the screen', !!(await spot('starts:standard')) && !!(await spot('starts:opposite')));
    check(tag + '   nothing stored yet: Standard is the pick', (await storedStarts()) === null);
    await page.screenshot({ path: path.join(out, view + '_select_standard.png') });
    await tap('starts:opposite');
    check(tag + '2. tapping Opposite sides picks it', (await storedStarts()) === 'opposite', await storedStarts());
    await page.screenshot({ path: path.join(out, view + '_select_opposite.png') });
    for (const map of ['cavern', 'classic']) {
      check(tag + '3. Start battle on ' + map + ' (Opposite sides remembered after a reload)', await startOn(map));
      const t = await onTiles('startsOpposite');
      check(tag + '   every fighter on its opposite-sides tile', t.ok && t.map === map, t.map + ' ' + t.wrong);
      const f = await facings();
      check(tag + '   heroes face right (toward the foe), enemies face left', f.every(([side, fc]) => (side === 'hero') === fc.endsWith('Right')), JSON.stringify(f));
      await page.screenshot({ path: path.join(out, view + '_battle_opposite_' + map + '.png') });
    }
    await page.evaluate(() => { try { localStorage.removeItem('fabien.save.v1'); } catch (e) {} });
    await page.reload({ waitUntil: 'load' }); await sleep(2500);
    await toSelect(); await sleep(800);
    await tap('starts:standard');
    check(tag + '5. tapping Standard picks it again', (await storedStarts()) === 'standard');
    check(tag + '   Start battle', await startOn('cavern'));
    const t = await onTiles('starts');
    check(tag + '   every fighter on its usual start tile', t.ok, t.wrong);
    await page.screenshot({ path: path.join(out, view + '_battle_standard.png') });
  } catch (e) {
    check(tag + 'ran without a crash', false, e.message.split('\n')[0]);
  }
  check(tag + 'no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close();
}

(async () => {
  for (const v of which === 'both' ? ['phone', 'desktop'] : [which]) await run(v);
  console.log(fails ? 'FAILED (' + fails + ')' : 'ALL PASSED (pictures in ' + out + ')');
  process.exit(fails ? 1 : 0);
})();
