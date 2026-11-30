// The map pick on the character select (roadmap 11.13, 30 Nov), in a real browser:
//   1. a new player lands on "Hidden Cavern: Layered" (the default), drawn by the Blender board
//   2. tapping "Hidden Cavern: Classic" picks it, and a reload remembers it
//   3. Start battle plays the Classic layout (cavern_classic.json) on today's painted board
//   4. the battle saves between turns; a reload offers Continue, and Continue comes back to Classic with the same fighters
//   5. back on the select, Layered again: the battle has the layered layout and the Blender board's pictures
// Photographs the select and each battle. Phone and desktop.
//   node dev/browser/mapselect.cjs <out dir> [phone|desktop|both]      (preview running on 4173)
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = process.argv[2] || 'mapselect_out';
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
  try {
    await page.goto(URL, { waitUntil: 'load', timeout: 120000 });
    await page.evaluate(() => { try { ['fabien.map', 'fabien.lineup', 'fabien.testMode', 'fabien.save.v1'].forEach((k) => localStorage.removeItem(k)); } catch (e) {} });
    await page.reload({ waitUntil: 'load' });
    await sleep(2500);
    check(tag + 'the story leads to the character select', await toSelect());
    await sleep(800);
    check(tag + '1. a new player starts on Hidden Cavern: Layered', (await selectMap()) === 'cavern', await selectMap());
    check(tag + '   both map buttons are on the screen', !!(await spot('map:classic')) && !!(await spot('map:cavern')));
    await page.screenshot({ path: path.join(out, view + '_select_layered.png') });
    await tap('map:classic');
    check(tag + '2. tapping Classic picks it', (await selectMap()) === 'classic' && (await stored()) === 'classic', (await selectMap()) + ' / ' + (await stored()));
    await page.screenshot({ path: path.join(out, view + '_select_classic.png') });
    await page.reload({ waitUntil: 'load' }); await sleep(2500);
    await toSelect(); await sleep(800);
    check(tag + '   a reload remembers Classic', (await selectMap()) === 'classic', await selectMap());
    await tap('Start battle');
    check(tag + '3. Start battle opens the battle', await waitBattle());
    await sleep(2500);
    let info = await battleInfo();
    check(tag + '   it is the Classic map on the painted board', info.map === 'classic' && !info.blender, JSON.stringify({ map: info.map, blender: info.blender }));
    check(tag + '   with the Classic layout (cavern_classic.json heights)', (await sameHeights(classic)) === true);
    await page.screenshot({ path: path.join(out, view + '_battle_classic.png') });
    // 4. play on until the battle has saved after the first turn, then reload and Continue
    for (let i = 0; i < 80; i++) { const s = await page.evaluate(() => { try { const v = JSON.parse(localStorage.getItem('fabien.save.v1')); return v && v.turnCount; } catch (e) { return null; } }); if (s >= 1) break; await page.evaluate(() => { const b = window.__game.scene.getScene('BattleScene'); if (b.activeUnit && b.activeUnit.side === 'hero' && !b.busy) b.endTurn(); }); await sleep(500); }
    const saved = await page.evaluate(() => { try { return JSON.parse(localStorage.getItem('fabien.save.v1')); } catch (e) { return null; } });
    check(tag + '4. the battle saved, with its map', !!saved && saved.map === 'classic', saved ? saved.map + ' turn ' + saved.turnCount : 'no save');
    await page.reload({ waitUntil: 'load' }); await sleep(3000);
    let cont = null;
    for (let i = 0; i < 40 && !cont; i++) { cont = await page.evaluate(() => { const s = window.__game.scene.getScene('StartScene'); if (!s || !s.continueButton) return null; const b = s.continueButton, c = s.game.canvas.getBoundingClientRect(); return { x: c.left + b.x * c.width / s.scale.width, y: c.top + b.y * c.height / s.scale.height }; }); if (!cont) await sleep(250); }
    check(tag + '   the title offers Continue', !!cont);
    // (the title is laid out on its own fixed canvas size; its Continue button is pressed through its own handler)
    if (cont) await page.evaluate(() => window.__game.scene.getScene('StartScene').continueButton.emit('pointerdown'));
    await sleep(1500);
    console.log('   (scenes now: ' + (await page.evaluate(() => window.__game.scene.getScenes(true).map((s) => s.sys.settings.key).join(','))) + ')');
    await page.screenshot({ path: path.join(out, view + '_after_continue_tap.png') });
    check(tag + '   Continue opens the battle', await waitBattle());
    await sleep(2500);
    info = await battleInfo();
    check(tag + '   it comes back on Classic, same fighters, resumed', info.map === 'classic' && info.resumed && !info.blender && info.units === [...saved.lineUp.hero, ...saved.lineUp.enemy].sort().join(','), JSON.stringify({ map: info.map, resumed: info.resumed, units: info.units }));
    check(tag + '   with the Classic layout', (await sameHeights(classic)) === true);
    await page.screenshot({ path: path.join(out, view + '_continue_classic.png') });
    // 5. Layered again from the select
    await page.evaluate(() => { try { localStorage.removeItem('fabien.save.v1'); } catch (e) {} });
    await page.reload({ waitUntil: 'load' }); await sleep(2500);
    await toSelect(); await sleep(800);
    await tap('map:cavern');
    check(tag + '5. tapping Layered picks it', (await selectMap()) === 'cavern' && (await stored()) === 'cavern');
    await tap('Start battle');
    check(tag + '   Start battle opens the battle', await waitBattle());
    await sleep(3500);
    info = await battleInfo();
    check(tag + '   it is the Layered map on the Blender board', info.map === 'cavern' && info.blender, JSON.stringify({ map: info.map, blender: info.blender }));
    check(tag + '   with the layered layout (cavern.json heights)', (await sameHeights(layered)) === true);
    await page.screenshot({ path: path.join(out, view + '_battle_layered.png') });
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
