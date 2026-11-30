// 30 Nov, roadmap 1.131: every fighter starts a battle facing the other side.
// Run with FABIEN_MAP=cavern FABIEN_NEW=1 FABIEN_KINGS=1 FABIEN_BENCH= (everyone on the board).
//   1. every fighter in units.json has its two start pictures read by eye in dev/tools/start_facing.json
//      (up-right for a hero's start, down-left for an enemy's), and art.json still draws exactly those, with those bytes
//   2. in a real battle each fighter starts in that facing and that picture (heroes up-right, enemies down-left)
const fs = require('fs'); const path = require('path'); const crypto = require('crypto');
const { start, battle } = require('./boot.cjs');
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  [' + x + ']' : '')); if (!ok) fails++; };
const ROOT = path.join(__dirname, '../..');
const art = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/art.json'), 'utf8'));
const units = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/units.json'), 'utf8'));
const table = JSON.parse(fs.readFileSync(path.join(ROOT, 'dev/tools/start_facing.json'), 'utf8')).fighters;
const OPP = { upRight: 'upLeft', upLeft: 'upRight', downLeft: 'downRight', downRight: 'downLeft' };
// the picture the game draws for a facing: its own, else the other side's mirrored
const view = (st, f) => (st[f] ? { file: st[f].file, flip: !!st[f].flip } : { file: st[OPP[f]].file, flip: !st[OPP[f]].flip });
(async () => {
  for (const u of units) {
    const t = table[u.id];
    if (!t) { check('1.131 ' + u.id + ' has its start pictures read by eye (dev/tools/start_facing.json)', false); continue; }
    for (const f of ['upRight', 'downLeft']) {
      const v = view(art[u.id].standing, f);
      const sha = crypto.createHash('sha1').update(fs.readFileSync(path.join(ROOT, 'public/art', v.file))).digest('hex').slice(0, 12);
      const ok = v.file === t[f].file && v.flip === t[f].flip && sha === t[f].sha1;
      check('1.131 ' + u.id + ' ' + u.name + ' ' + f + ' is the picture read by eye', ok, ok ? v.file + (v.flip ? ' mirrored' : '') : 'now ' + JSON.stringify(v) + ' ' + sha + ', read ' + JSON.stringify(t[f]));
    }
  }
  const { game } = await start();
  const b = await battle(game);
  check('everyone is on the board', b.units.length === units.length, b.units.length + ' of ' + units.length);
  for (const u of b.units) {
    const want = u.side === 'hero' ? 'upRight' : 'downLeft';
    const t = table[u.id] && table[u.id][want];
    const key = u.sprite.texture.key;
    const ok = u.facing === want && t && key === u.id + ':' + t.file && !!u.sprite.flipX === t.flip;
    check('1.131 ' + u.id + ' (' + u.side + ') starts facing ' + want + ' in its read picture', ok, u.facing + ' ' + key + (u.sprite.flipX ? ' mirrored' : ''));
  }
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})();
