// The 3D Gaha (roadmap 6.102) next to the drawn one, in the real browser.
// Run with the preview up (npx vite build, then npx vite preview --port 4173):
//   node dev/browser/gaha3d.cjs <out dir> [phone|desktop|both]
// For each look (drawn = today's game, painted = ?gfx=2, plain = ?gfx=2&g3d=plain) it opens a battle and
//   - photographs Gaha close up in his key poses (standing, battle stance, wind-up, leap, thrust, hurt, dodge, landing),
//     each held on its last frame, as <look>_<view>_<pose>.png (the sheet is made by gaha3d_sheet.py)
//   - checks his size: the body (the standing picture drawn on screen) is within 6 percent of the drawn Gaha's
//   - checks his feet stand on the middle of his tile in every pose (within 3 game pixels)
//   - counts frames for 3 seconds with his walk and Lunge playing (frame rate)
//   - lists page errors.
// Ends with ALL PASSED or FAILED.
const fs = require('fs');
const { openBattle } = require('./lib/play.cjs');

const out = process.argv[2] || 'gaha3d_out';
const which = process.argv[3] || 'both';
const views = which === 'both' ? ['phone', 'desktop'] : [which];
fs.mkdirSync(out, { recursive: true });
const BASE = 'http://localhost:' + (process.env.PORT || 4173) + '/';
const LOOKS = { drawn: BASE, painted: BASE + '?gfx=2', plain: BASE + '?gfx=2&g3d=plain' };
const POSES = ['standing', 'battle', 'windup', 'lungeLeap', 'lungeAttack', 'hurt', 'dodge', 'fallLand'];

// where a world point is on the page
async function pagePoint(page, wx, wy) {
  const box = await page.locator('canvas').boundingBox();
  const p = await page.evaluate(([wx, wy]) => {
    const b = window.__game.scene.getScene('BattleScene');
    const cam = b.cameras.main;
    return { sx: (wx - cam.worldView.x) * cam.zoom + cam.x, sy: (wy - cam.worldView.y) * cam.zoom + cam.y, w: b.scale.width, h: b.scale.height, zoom: cam.zoom };
  }, [wx, wy]);
  return { x: box.x + (p.sx * box.width) / p.w, y: box.y + (p.sy * box.height) / p.h, k: (p.zoom * box.width) / p.w };
}

(async () => {
  let bad = 0;
  const sizes = {};
  for (const view of views) {
    for (const [look, url] of Object.entries(LOOKS)) {
      process.env.GAME_URL = url;
      const { browser, page, errors } = await openBattle(view, {});
      const tag = look + '_' + view;
      // stage: Gaha on the flat walkway, his foe two tiles down-right, nobody else close
      await page.evaluate(() => {
        const b = window.__game.scene.getScene('BattleScene');
        const g = b.units.find((u) => u.id === 'h2');
        const foe = b.units.find((u) => u.side !== g.side && u.alive);
        b.placeUnit(g, 4, 7);
        b.placeUnit(foe, 6, 7);
        g.facing = 'downRight';
        b.showStanding(g);
        b.cameras.main.centerOn(g.view.x, g.view.y - 40);
      });
      await page.waitForTimeout(700);
      const loaded = await page.evaluate(() => window.__game.scene.getScene('BattleScene').units.find((u) => u.id === 'h2').sprite.texture.key);
      const is3d = /gaha3d_/.test(loaded);
      const lookOk = look === 'drawn' ? !is3d : is3d && loaded.includes(look);
      if (!lookOk) bad++;
      console.log((lookOk ? 'PASS ' : 'FAIL ') + tag + ' shows ' + loaded);
      for (const pose of POSES) {
        const r = await page.evaluate((pose) => {
          const b = window.__game.scene.getScene('BattleScene');
          const g = b.units.find((u) => u.id === 'h2');
          const foe = b.units.find((u) => u.side !== g.side && u.alive);
          // relaxed with his foe far away, his battle stance with it two tiles off (isAlert)
          if (pose === 'standing') { b.placeUnit(foe, 9, 1); g.facing = 'downRight'; b.showStanding(g); }
          else if (pose === 'battle') { b.placeUnit(foe, 6, 7); g.facing = 'downRight'; b.showStanding(g); }
          else b.showPose(g, pose, 1);
          return true;
        }, pose);
        await page.waitForTimeout(650); // (its in-betweens play, then it holds its last picture)
        const m = await page.evaluate(() => {
          const b = window.__game.scene.getScene('BattleScene');
          const g = b.units.find((u) => u.id === 'h2');
          const s = g.sprite;
          const wm = s.getWorldTransformMatrix();
          // feet: the sprite's origin point in the world, against the tile middle (the unit's view)
          return { key: s.texture.key, feetX: wm.tx, feetY: wm.ty, tileX: g.view.x, tileY: g.view.y + 6, h: s.displayHeight, sy: s.scaleY, x: g.view.x, y: g.view.y };
        });
        const off = Math.hypot(m.feetX - m.tileX, m.feetY - m.tileY);
        const feetOk = off <= 3;
        if (!feetOk) bad++;
        if (!feetOk) console.log('FAIL ' + tag + ' ' + pose + ' feet ' + off.toFixed(1) + ' px from the tile middle');
        if (pose === 'standing') sizes[tag] = m.sy;
        const p = await pagePoint(page, m.x, m.y);
        const w = 150 * p.k, h = 150 * p.k;
        await page.screenshot({ path: `${out}/${tag}_${pose}.png`, clip: { x: Math.max(0, p.x - w * 0.62), y: Math.max(0, p.y - h * 0.95), width: w * 1.24, height: h * 1.15 } });
      }
      // frame rate: his walk and his Lunge, back and forth for 3 seconds
      const fps = await page.evaluate(() => new Promise((res) => {
        const b = window.__game.scene.getScene('BattleScene');
        const g = b.units.find((u) => u.id === 'h2');
        let n = 0; const t0 = performance.now();
        const poses = ['windup', 'lungeLeap', 'lungeAttack', 'hurt', 'dodge', 'battle'];
        let i = 0;
        const iv = setInterval(() => { const p = poses[i++ % poses.length]; if (p === 'battle') b.showStanding(g); else b.showPose(g, p, 1); }, 300);
        const tick = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(tick); else { clearInterval(iv); res(Math.round((n * 1000) / (performance.now() - t0))); } };
        requestAnimationFrame(tick);
      }));
      const fpsOk = fps >= 50;
      if (!fpsOk) bad++;
      console.log((fpsOk ? 'PASS ' : 'FAIL ') + tag + ' frame rate ' + fps);
      if (errors.length) { bad++; console.log('FAIL ' + tag + ' page errors: ' + errors.slice(0, 3).join(' | ')); }
      await browser.close();
    }
    // the 3D body against the drawn one: the drawn sprite's scale times its standing picture height is his body
    const d = sizes['drawn_' + view];
    for (const look of ['painted', 'plain']) {
      const r = sizes[look + '_' + view] / d;
      const ok = Math.abs(r - 1) <= 0.06;
      if (!ok) bad++;
      console.log((ok ? 'PASS ' : 'FAIL ') + look + '_' + view + ' drawn at ' + r.toFixed(3) + ' times the drawn Gaha\'s scale');
    }
  }
  console.log(bad ? 'FAILED' : 'ALL PASSED (photos in ' + out + ')');
  process.exit(bad ? 1 : 0);
})();
