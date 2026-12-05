// 13.72 (decided by Baiyee 27 Nov): Kofi's Call Spirit replaces Infuse. Since 13.83 (5 Dec) his Reading picks the spirit, on a
// tile next to him, and each spirit is a unit (n148); this test keeps the kit, the ground's elements, Spirit Swap, the AI's
// call and Claim (10.56). The old notes follow.
//   Kofi: Haunt, Call Spirit, Spirit Swap. The tile picks the spirit: by a lamp Ember, water Tide, sand or rubble Stone,
//   high ground Gale, plain floor what he reads. Each spirit is a small ally on its tile with one move (when it comes, then
//   at the start of his next 2 turns), then it fades; foes can break it; it goes when he falls; one at a time.
//   Alagara: Claim from the ground was removed on 28 Nov (10.56: Claim draws from spirits, n130).
// Run:  FABIEN_MAP=cavern FABIEN_BENCH= FABIEN_KINGS=1 node n124.cjs
const { start, battle } = require('./boot.cjs');
const spells = require('../../src/data/spells.json');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  [' + x + ']' : '')); if (!ok) fails++; };
const dist = (a, c) => Math.abs(a.col - c.col) + Math.abs(a.row - c.row);
(async () => {
  const { game, errors, w } = await start();
  const b = await battle(game); await sleep(600);
  const St = w.__status;
  const CLASSIC = process.env.FABIEN_MAP === 'classic'; // Hidden Cavern: Classic has the layout before 11.10
  const U = (id) => b.units.find((u) => u.id === id);
  const kofi = U('h4'), gaha = U('h2'), sudeen = U('h1'), layra = U('h3'), ala = U('h5'), bull = U('e2'), rabdul = U('e4');
  check('Kofi, Alagara, Gaha, Sudeen, the Bull and Rabdul are in the battle', !!(kofi && ala && gaha && sudeen && bull && rabdul));
  b.endTurn = () => {}; b.enemySecondWalk = false; b.runEnemyTurn = () => {}; b.enemyWrapUp = () => {};
  b.time.removeAllEvents(); b.tweens.killAll(); await sleep(300); b.busy = false;
  const fresh = () => ({ offBalance: false, buff: null, hex: null, cooldowns: {}, exposed: null, used: {} });
  const park = () => {
    b.time.removeAllEvents(); b.tweens.killAll(); b.busy = false;
    for (const sp of [...(b.spirits || [])]) b.removeSpirit(sp);
    let i = 0;
    for (const u of b.units) { u.engagedWith = null; u.engagement = null; u.status = fresh(); u.hidden = false; u.alive = true; u.hp = u.maxHp; u.hasActed = false; u.hasMoved = false; u.stepsUsed = 0; u.spiritSwapped = false; if (u.view) u.view.setAlpha(1); b.placeUnit(u, i % 11, i < 11 ? 10 : 0); i++; }
    kofi.mp = kofi.maxMp;
  };
  const waitDone = async (go) => { let done = false; go(() => { done = true; }); const t = Date.now(); while (!done && Date.now() - t < 9000) await sleep(30); await sleep(250); return done; };

  // ---------- Kofi's kit and the ground ----------
  check("Kofi's kit: Haunt, Call Spirit, Spirit Swap (no Infuse)", ['haunt', 'callSpirit', 'spiritSwap'].every((s) => kofi.spells.includes(s)) && !kofi.spells.includes('infuse'), kofi.spells.join(','));
  if (CLASSIC) { check('the ground: by a lamp (4,4 and next to it) is fire', b.natureAt({ col: 4, row: 4 }) === 'fire' && b.natureAt({ col: 4, row: 3 }) === 'fire'); } else { check('the ground: by a lamp (0,5 and next to it) is fire', b.natureAt({ col: 0, row: 5 }) === 'fire' && b.natureAt({ col: 1, row: 5 }) === 'fire'); } // (11.13: Classic keeps its tiles from before 11.10)
  if (CLASSIC) { check('...a water tile (3,3) is water', b.natureAt({ col: 3, row: 3 }) === 'water', b.natureAt({ col: 3, row: 3 })); } else { check('...a water tile (3,4) is water', b.natureAt({ col: 3, row: 4 }) === 'water', b.natureAt({ col: 3, row: 4 })); } // (11.13: Classic keeps its tiles from before 11.10)
  check('...a sand tile (1,1) is earth', b.natureAt({ col: 1, row: 1 }) === 'earth', b.natureAt({ col: 1, row: 1 }));
  check('...high plain floor (2,0, 2 levels up) is storm', b.natureAt({ col: 2, row: 0 }) === 'storm', b.natureAt({ col: 2, row: 0 }));
  if (CLASSIC) { check('...low plain floor (5,2) is nothing (Kofi falls back on his Reading)', b.natureAt({ col: 5, row: 2 }) === null, b.natureAt({ col: 5, row: 2 })); } else { check('...low plain floor (5,3) is nothing (Kofi falls back on his Reading)', b.natureAt({ col: 5, row: 3 }) === null, b.natureAt({ col: 5, row: 3 })); } // (11.13: Classic keeps its tiles from before 11.10)
  check('the spirit pictures load with Kofi', ['ember', 'tide', 'stone', 'gale'].every((k) => b.textures.exists('sp_' + k + ':sp_' + k + '_f1.png')));

  // (13.83, 5 Dec: the four old one-move spirits and the ground picking them are gone; each spirit's kit is tested in n148)

  // ---------- Spirit Swap ----------
  park(); b.placeUnit(kofi, 5, 1); b.activeUnit = kofi;
  const swT = b.spiritTiles(kofi)[0];
  await waitDone((d) => b.castSpell(kofi, swT, 'callSpirit', d)); await sleep(600);
  check('Spirit Swap is a free skill', spells.spiritSwap.free === true);
  kofi.hasActed = false; b.cancelMode();
  b.chooseSpell('spiritSwap'); await sleep(700);
  const sw = b.spiritOf(kofi);
  check('...Kofi and the spirit trade places', kofi.col === swT.col && kofi.row === swT.row && sw.col === 5 && sw.row === 1, kofi.col + ',' + kofi.row + ' / ' + sw.col + ',' + sw.row);
  check('...it took no action', !kofi.hasActed);
  check('...once a turn', b.spiritBlock(kofi, 'spiritSwap') === 'once a turn');

  // ---------- the AI calls one where it helps (13.83: the spirit his Reading gives, on a tile next to him) ----------
  park(); b.placeUnit(kofi, 2, 3); b.placeUnit(bull, 1, 6); b.placeUnit(rabdul, 4, 6); b.placeUnit(gaha, 3, 3); gaha.hp = Math.round(gaha.maxHp * 0.4); b.activeUnit = kofi; kofi.mp = 9; /* (a hurt friend too: a Tide is worth calling then) */
  const pick = b.spiritChoice(kofi);
  check('the AI calls a spirit next to him when a foe is near', pick && pick.id === 'callSpirit' && dist(pick.target, kofi) === 1, pick && JSON.stringify(pick.target));
  // ...and none where it would do nothing (nobody near)
  park(); b.placeUnit(kofi, 5, 1); b.placeUnit(bull, 9, 9); b.placeUnit(rabdul, 1, 9); b.activeUnit = kofi; kofi.mp = 9;
  check('...no spirit where it would do nothing', !b.spiritChoice(kofi));
  check('...not with too little MP (4)', (kofi.mp = 3, !b.spiritChoice(kofi)));

  // ---------- Alagara: Claim from nature was removed (10.56, 28 Nov: Claim draws from spirits, test n130) ----------
  park(); b.placeUnit(ala, 4, 3); b.activeUnit = ala; ala.attune = { echo: null, swapped: false };
  check('10.56: his own tile by a lamp no longer makes him a Claim target', !b.kingTargets(ala, 'claim').includes(ala));
  park(); b.placeUnit(ala, 2, 3); b.activeUnit = ala; ala.hasActed = false; b.placeUnit(bull, 2, 4); St.applyBuff(bull, 'stone');
  b.chooseSpell('claim');
  check('...and the water tile next to him is not lit', !(b.spellTiles && b.spellTiles.has('3,3')), b.spellTiles && [...b.spellTiles].join(' '));
  b.cancelMode();
  // he can still steal a foe's Verse
  park(); b.placeUnit(ala, 5, 5); b.placeUnit(bull, 5, 6); b.activeUnit = ala; ala.attune = { echo: null, swapped: false };
  St.applyBuff(bull, 'stone');
  await waitDone((d) => b.castSpell(ala, bull, 'claim', d));
  check("Claim still takes a foe's Verse", ala.status.buff && ala.status.buff.id === 'stone' && !bull.status.buff);
  check('no page errors', errors.filter((e) => !/focus\(\)/.test(e)).length === 0, errors.slice(0, 2).join(' | '));
  console.log(fails ? 'FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})();
