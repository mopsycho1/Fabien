// Spirits as units (13.83; was "spirits finished", 28 Nov). (1) A player strikes a foe's spirit like any foe: Attack
// lights it, the blow uses the normal numbers (its defense counts now). (2) The AI breaks a spirit when it makes sense
// (src/spirits.js spiritToBreak, aiStyle.js sortTargets): the Gale first, a kill on a fighter before any spirit.
// (3) "The spirit takes over the clash": Spirit Swap in a clash puts the spirit in the clash itself, with its own clash
// numbers and the clash's track; when it fades the foe is free. (4) Spirits are kept in the save.
// Run:  FABIEN_MAP=cavern FABIEN_KINGS=1 FABIEN_BENCH= node n126.cjs
const { start, battle } = require('./boot.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  [' + x + ']' : '')); if (!ok) fails++; };
(async () => {
  const { game, errors, w } = await start();
  let b = await battle(game); await sleep(600);
  const St = w.__status, E = w.__engagement, Sv = w.__save, C = w.__combat;
  const U = (id) => b.units.find((u) => u.id === id);
  let kofi = U('h4'), gaha = U('h2'), bull = U('e2'), layra = U('h3');
  check('Kofi, Gaha, Layra and the Bull are in the battle', !!(kofi && gaha && bull && layra));
  b.endTurn = () => {}; b.enemySecondWalk = false; b.runEnemyTurn = () => {}; b.enemyWrapUp = () => {};
  b.time.removeAllEvents(); b.tweens.killAll(); await sleep(300); b.busy = false;
  const fresh = () => ({ offBalance: false, buff: null, hex: null, cooldowns: {}, exposed: null, used: {} });
  const park = () => {
    b.time.removeAllEvents(); b.tweens.killAll(); b.busy = false; b.cancelMode();
    for (const sp of [...(b.spirits || [])]) b.removeSpirit(sp);
    let i = 0;
    for (const u of b.units) { if (u.engagedWith) E.endDuel(u); u.status = fresh(); u.hidden = false; u.thiefHidden = false; u.hasActed = false; u.hasMoved = false; u.spiritSwapped = false; u.hp = u.maxHp; u.side = u.id[0] === 'h' ? 'hero' : 'enemy'; b.placeUnit(u, i % 11, i < 11 ? 10 : 0); i++; }
  };
  const waitIdle = async (ms = 3000) => { const t = Date.now(); while (b.busy && Date.now() - t < ms) await sleep(30); await sleep(150); };

  // ---------- 1. a player strikes a foe's spirit ----------
  park(); kofi.side = 'enemy';
  b.placeUnit(kofi, 8, 5); b.placeUnit(gaha, 5, 5);
  const sp1 = b.addSpirit(kofi, 'stone', { col: 5, row: 6 });
  check('the spirit is a unit: on the board list and the turn order', b.units.includes(sp1) && sp1.isSpirit && sp1.side === 'enemy' && b.getUnitAt(5, 6) === sp1);
  b.activeUnit = gaha; gaha.hasActed = false; b.cancelMode();
  b.startAttack();
  check('Attack lights the foe spirit next to him', b.mode === 'attack' && b.targetsInRange.includes(sp1), b.mode);
  b.handleTap(5, 6);
  check('first tap picks it and shows the odds', b.pendingTarget === sp1, b.statusText && b.statusText.text);
  const hp1 = sp1.hp;
  b.handleTap(5, 6); await waitIdle();
  check('second tap strikes it: a normal blow (or a miss)', sp1.hp <= hp1 && gaha.hasActed, hp1 + ' to ' + sp1.hp);
  // a ranged attacker shoots one in reach
  park(); kofi.side = 'enemy'; b.placeUnit(kofi, 8, 5); b.placeUnit(layra, 3, 5);
  const sp1b = b.addSpirit(kofi, 'gale', { col: 5, row: 5 });
  check('Layra can strike a spirit in her reach (2 tiles off)', C.getTargetsInRange(layra, b.units).includes(sp1b));
  sp1b.hp = 1; b.defeat(sp1b); await sleep(2200); // (it fades 0.9 s after the blow, about 0.6 s long)
  check('at 0 it breaks and leaves the board and the turn order', !b.units.includes(sp1b) && !b.spirits.includes(sp1b) && !kofi.spiritOut && !sp1b.view.active);

  // ---------- 2. the AI breaks spirits when it makes sense ----------
  park(); kofi.side = 'hero';
  b.placeUnit(kofi, 2, 2); b.placeUnit(bull, 5, 5); b.placeUnit(gaha, 4, 5);
  const gale = b.addSpirit(kofi, 'gale', { col: 5, row: 6 });
  check('AI: a Gale it can break with this blow comes before a healthy Gaha', b.spiritToBreak(bull, [gaha, gale]) === gale);
  const sorted = w.__aiStyle ? w.__aiStyle.sortTargets(bull, [gaha, gale], b.units, (t) => C.getDamage(bull, t)) : [gale];
  check('...and its target sort puts the Gale first', sorted[0] === gale, sorted.map((u) => u.id).join(','));
  gaha.hp = 1;
  check('...but a kill on a fighter comes first', b.spiritToBreak(bull, [gaha, gale]) === null);
  gaha.hp = gaha.maxHp;
  park(); kofi.side = 'hero'; b.placeUnit(kofi, 2, 2); b.placeUnit(bull, 5, 5); b.placeUnit(gaha, 4, 5);
  const stoneA = b.addSpirit(kofi, 'stone', { col: 5, row: 6 });
  check('...a Stone it cannot break this blow is left for later', b.spiritToBreak(bull, [gaha, stoneA]) === null);
  // an AI turn: the Bull breaks the Gale and leaves Gaha alone
  park(); kofi.side = 'hero'; b.placeUnit(kofi, 1, 1); b.placeUnit(bull, 5, 5); b.placeUnit(gaha, 4, 5);
  const gale2 = b.addSpirit(kofi, 'gale', { col: 5, row: 6 }); gale2.hp = 1; gale2.evade = 0;
  const gahaHp = gaha.hp;
  b.activeUnit = bull; bull.hasActed = false; bull.stepsUsed = 0;
  delete b.runEnemyTurn; b.busy = false;
  const rnd = w.Math.random; w.Math.random = () => 0.05 + rnd() * 0.3; // (a hit, not a miss; never a constant: Phaser names its texts with it)
  b.enemyAttack(bull); await waitIdle(4000); await sleep(1200);
  w.Math.random = rnd;
  b.runEnemyTurn = () => {};
  check('AI turn: the Bull breaks the Gale Spirit and leaves Gaha alone', !b.units.includes(gale2) && gaha.hp === gahaHp, gaha.hp + '/' + gahaHp);

  // ---------- 3. the spirit takes over the clash ----------
  park(); kofi.side = 'hero';
  b.placeUnit(kofi, 5, 5); b.placeUnit(bull, 5, 4); b.placeUnit(gaha, 1, 1);
  const stone = b.addSpirit(kofi, 'stone', { col: 8, row: 7 });
  E.startDuel(bull, kofi); kofi.engagement.track = 1;
  b.activeUnit = kofi; kofi.hasActed = false; b.cancelMode(); b.refreshButtons();
  check('Spirit Swap is allowed in a clash', b.spiritBlock(kofi, 'spiritSwap') === null, b.spiritBlock(kofi, 'spiritSwap'));
  b.swapWithSpirit(kofi); await sleep(700);
  check('Kofi is out of the clash, on the spirit\'s old tile', !kofi.engagedWith && kofi.col === 8 && kofi.row === 7, kofi.col + ',' + kofi.row);
  check('the spirit stands where he stood, in the clash with the Bull', stone.col === 5 && stone.row === 5 && stone.engagedWith === bull && bull.engagedWith === stone);
  check('...the clash keeps its track', stone.engagement && stone.engagement.track === 1, stone.engagement && stone.engagement.track);
  check('...and the spirit fights with its own clash numbers (Defence, Guard 8)', E.styleOf(stone) === 'defence' && stone.contest.guard === 8);
  b.removeSpirit(stone, 'Fades'); await sleep(200);
  check('when the spirit fades mid-clash the Bull is free again', !bull.engagedWith && St.moveOf(bull) > 0);
  // Kofi's AI swaps out of a clash
  park(); b.placeUnit(kofi, 5, 5); b.placeUnit(bull, 5, 4); b.addSpirit(kofi, 'stone', { col: 8, row: 7 });
  E.startDuel(bull, kofi); b.activeUnit = kofi;
  const swapped = b.spiritSwapAi(kofi); await sleep(700);
  check('Kofi\'s AI: caught in a clash, he swaps and the spirit takes it over', swapped && !kofi.engagedWith && bull.engagedWith && bull.engagedWith.isSpirit);

  // ---------- 4. spirits are kept in the save ----------
  park(); b.placeUnit(kofi, 3, 3); b.placeUnit(bull, 9, 9);
  const tide2 = b.addSpirit(kofi, 'tide', { col: 3, row: 4 }); tide2.hp = 5; tide2.movesLeft = 2; tide2.ct = 40;
  await sleep(500); b.busy = false; w.__noSave = false;
  b.startTurn(); await sleep(200);
  const turn = b.turnCount;
  const save = Sv.readSave();
  check('the save holds the spirit (kind, owner, tile, health, meter, turns)', save && Array.isArray(save.spirits) && save.spirits.length === 1 && save.spirits[0].kind === 'tide' && save.spirits[0].owner === 'h4' && save.spirits[0].col === 3 && save.spirits[0].hp === 5 && save.spirits[0].ct !== undefined, JSON.stringify(save && save.spirits && save.spirits.map((s) => ({ ...s, status: 0 }))));
  check('...and not as a fighter in the line-up', !save.units.some((s) => s.id === 'sp_tide') && !save.lineUp.hero.includes('sp_tide'));
  check('...nor a stale copy through Kofi', !('spiritOut' in save.units.find((s) => s.id === 'h4').data));
  b.scene.restart({ stepIndex: null, resume: true });
  const tr = Date.now(); while (Date.now() - tr < 8000) { const s2 = game.scene.getScene('BattleScene'); if (s2.units && s2.activeUnit && s2.slots && s2.resumed && s2.turnCount === turn) break; await sleep(30); }
  b = game.scene.getScene('BattleScene'); await sleep(600);
  kofi = U('h4'); bull = U('e2');
  const back = (b.spirits || [])[0];
  check('after the reload the Tide Spirit stands where it stood, with its health', back && back.kind === 'tide' && back.col === 3 && back.row === 4 && back.hp === 5 && back.owner === kofi && kofi.spiritOut === back, back && JSON.stringify({ k: back.kind, c: back.col, r: back.row, hp: back.hp }));
  check('...a unit again, with its turns left', back && b.units.includes(back) && back.isSpirit && back.movesLeft >= 1);
  check('...drawn on the board', back && back.view && back.view.active && back.view.alpha > 0.5);

  check('no page errors', errors.filter((e) => !/focus\(\)/.test(e)).length === 0, errors.slice(0, 2).join(' | '));
  console.log(fails ? 'FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})();
