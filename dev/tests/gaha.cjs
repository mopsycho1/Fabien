const path = require('path');
// Gaha's pictures: relaxed, battle stance, Verse looks, poses, hurt face.
const { start, battle } = require('./boot.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  [' + x + ']' : '')); if (!ok) fails++; };
(async () => {
  const { w, game, errors } = await start();
  const t0 = Date.now(); while (Date.now() - t0 < 8000 && !game.textures.exists('h2:gaha_down.png')) await sleep(50);
  const b = await battle(game);
  const St = w.__status;
  const U = (l) => b.units.find((u) => u.label === l);
  const Hm = require(path.join(__dirname, '../../src/data/maps/yoba.json')).heights;
  const put = (u, c, r) => { u.col = c; u.row = r; u.view.setPosition(360 + (c - r) * 43, 400 + (c + r) * 27 - Hm[r][c] * 22); u.view.setDepth((c + r) * 2 + 1); };
  const gaha = U('H2');
  check('Hero 2 is called Gaha', gaha.name === 'Gaha', gaha.name);
  const keys = game.textures.getTextureKeys().filter((k) => k.startsWith('h2:gaha_'));
  check('all 106 of his pictures (1.132, 30 Nov: his 3 old walk frames are no longer wired, 109 - 3; 1.106, 26 Nov: the 12 old skeleton-era thrust frames are retired, 121 - 12; 1.91, 22 Nov: the 2 old painted rooted pictures went; 6.72, 21 Nov: his new neutral and damaged sheets replace the old standing and weak pictures and the Lunge leap and attack add 8: 112 + 11; before that 1.66: 5 that faced the wrong way are now the other side mirrored; 15 Nov: the two concept-art clash-slip pictures are gone, 119 - 2; 15 Nov: his two single throw pictures went and his drawn wind-up and release came, four views each: 113 - 2 + 8; 13 Nov: and his 3 back-view fall pictures; 6.3: and the 12 thrust frames; 18.1: his 3 fall pictures; 18.2: the old knocked picture is gone, his in-the-air fall picture stands in) loaded (his isometric set, Sonic Javelin, Fury, rooted, Fury Dive, walk, throw, and since 1 Nov his clash close-ups and new Sonic Javelin)', keys.length === 106, keys.length);
  for (const u of b.units) put(u, 7, 7);
  put(U('H1'), 0, 7); put(U('H3'), 1, 7); put(U('E1'), 7, 0); put(U('E2'), 6, 0); put(U('E3'), 5, 0); put(gaha, 3, 6);
  b.faceNearestOpponent(gaha);
  check('far from enemies he stands relaxed', /gaha_(iso|n)_stand_/.test(gaha.sprite.texture.key), gaha.sprite.texture.key);
  put(U('E2'), 3, 4); b.faceNearestOpponent(gaha);
  check('an enemy 2 tiles away: battle stance', /gaha_iso_battle_/.test(gaha.sprite.texture.key), gaha.sprite.texture.key);
  St.applyBuff(gaha, 'stone'); b.showStanding(gaha);
  check('under Verse of Stone: the stone picture', /gaha_n6_stoneGuard_/.test(gaha.sprite.texture.key), gaha.sprite.texture.key);
  St.applyBuff(gaha, 'swiftness'); b.showStanding(gaha);
  check('under Verse of Swiftness: the swift picture', /gaha_n6_swiftStand_/.test(gaha.sprite.texture.key), gaha.sprite.texture.key);
  /* under Stone his attack is the stone attack picture (6.28) */
  St.applyBuff(gaha, 'stone'); b.showPose(gaha, 'attack', 1);
  check('under Verse of Stone: the stone attack picture', /gaha_n6_stoneAttack_/.test(gaha.sprite.texture.key), gaha.sprite.texture.key);
  gaha.status.buff = null; b.showStanding(gaha);
  check('Verse gone: back to normal', /gaha_iso_battle_/.test(gaha.sprite.texture.key), gaha.sprite.texture.key);
  for (const pose of ['windup', 'attack', 'ready', 'guard', 'dodge', 'hurt', 'knocked', 'down', 'victory']) {
    b.showPose(gaha, pose, 1);
    const isoName = { windup: 'battle', ready: 'battle' }[pose] || pose;
    if (!gaha.sprite.texture.key.endsWith('gaha_' + pose + '.png') && !new RegExp('gaha_(iso|n6)_' + isoName + '_').test(gaha.sprite.texture.key) && !(pose === 'dodge' && /gaha_cu_clashSlip_/.test(gaha.sprite.texture.key)) && !(pose === 'knocked' && /gaha_fall_air/.test(gaha.sprite.texture.key) /* 18.2 */) && !(pose === 'attack' && /gaha_n_lunge_/.test(gaha.sprite.texture.key) /* 1.106: his newest thrust */)) check('pose ' + pose, false, gaha.sprite.texture.key);
  }
  check('every action pose shows', true);
  b.showStanding(gaha);
  const art = require(path.join(__dirname, '../../src/data/art.json'));
  b.refreshCard(gaha, true);
  const calm = game.textures.getTextureKeys().filter((k) => k.startsWith('round:h2:') && k.endsWith('gaha_face.png'));
  gaha.hp = Math.floor(gaha.maxHp * 0.3); b.updateHpBar(gaha); b.refreshCard(gaha, true);
  const hurt = game.textures.getTextureKeys().filter((k) => k.startsWith('round:h2:') && k.endsWith('gaha_face_hurt.png'));
  check('badly hurt: the card shows his hurt face', calm.length > 0 && hurt.length > 0, calm.length + ' calm, ' + hurt.length + ' hurt');
  check('no errors', errors.filter((e) => !/focus/.test(e)).length === 0, errors.filter((e) => !/focus/.test(e)).slice(0, 2).join(' | '));
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); w.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
