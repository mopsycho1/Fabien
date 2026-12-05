// Kofi's spirits as playable units (13.83; Suleiman's "Kofi's Spirits, Unit Kit Sheet", 4 Dec; Baiyee's answers 4 Dec).
// Call Spirit (4 MP, a tile next to Kofi, his Reading picks the spirit and its strength); the spirit's own turns (its
// meter starts empty, 2 turns then it fades, it fades with Kofi); each kit: Ember (Scorch, Kindled Burst), Tide
// (Soothing Tide and Soothed, Tide Surge and Drenched), Stone (Unmoving, starts clashes, Earthen Grip), Gale (Gust,
// Gale Rush); only Stone starts or is caught in clashes; Imbue (walks, merges, the Verse for 2 turns, half on a weak
// Reading or on Kofi, a turn more on a strong one); the player's spirit menu; the spirit AI and the foes' answers.
// Run:  FABIEN_MAP=cavern FABIEN_BENCH= node n148.cjs
const { start, battle } = require('./boot.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  [' + x + ']' : '')); if (!ok) fails++; };
(async () => {
  const { game, errors, w } = await start();
  const b = await battle(game); await sleep(600);
  const St = w.__status, E = w.__engagement, C = w.__combat, AI = w.__ai, SP = w.__spellsAll;
  const U = (id) => b.units.find((u) => u.id === id);
  const kofi = U('h4'), gaha = U('h2'), sudeen = U('h1'), layra = U('h3'), bull = U('e2'), rabdul = U('e4'), tayo = U('e1'), archer = U('e3');
  check('Kofi, Gaha, Sudeen, Layra, the Bull, Rabdul, Tayo and the archer are in the battle', !!(kofi && gaha && sudeen && layra && bull && rabdul && tayo && archer));
  b.endTurn = () => {}; b.enemySecondWalk = false; b.runEnemyTurn = () => {}; b.enemyWrapUp = () => {};
  b.time.removeAllEvents(); b.tweens.killAll(); await sleep(300); b.busy = false;
  const fresh = () => ({ offBalance: false, buff: null, hex: null, cooldowns: {}, exposed: null, used: {} });
  const park = () => {
    b.time.removeAllEvents(); b.tweens.killAll(); b.busy = false; b.cancelMode();
    for (const sp of [...(b.spirits || [])]) b.removeSpirit(sp);
    let i = 0;
    for (const u of b.units) { if (u.engagedWith) E.endDuel(u); u.status = fresh(); u.hidden = false; u.thiefHidden = false; u.hasActed = false; u.hasMoved = false; u.stepsUsed = 0; u.spiritSwapped = false; u.hp = u.maxHp; u.gripBeats = 0; b.placeUnit(u, i % 11, i < 11 ? 10 : 0); i++; }
  };
  const waitIdle = async (ms = 4000) => { const t = Date.now(); while ((b.busy || b.inCinematic) && Date.now() - t < ms) await sleep(30); await sleep(200); };
  const said = []; const ft = b.floatText.bind(b); b.floatText = (u, t, ...r) => { said.push(t); return ft(u, t, ...r); };

  // ---------- the data ----------
  const J = (id) => b.units.length && require('../../src/data/jobs.json')[id];
  const jE = J('spiritEmber'), jT = J('spiritTide'), jS = J('spiritStone'), jG = J('spiritGale');
  check('the sheet\'s stats at a Reading of 3 (speed, move, health, attack, defense)', jE.stats.speed === 9 && jE.stats.hp === 12 && jE.stats.attack === 6 && jT.stats.hp === 14 && jT.stats.magicDefense === 4 && jS.stats.speed === 6 && jS.stats.move === 2 && jS.stats.defense === 4 && jG.stats.speed === 12 && jG.stats.evade === 18 && jG.stats.hp === 9 && jG.stats.move === 4);
  check('the sheet\'s clash profiles (Stone Defence 4/8/1, Ember Overpower 6/2/3, Tide Defence 2/5/3, Gale Evasion 2/1/8)', jS.contest.guard === 8 && jE.contest.style === 'overpower' && jT.contest.power === 2 && jG.contest.agility === 8 && jS.stances.guard === 'strong' && jG.stances.slip === 'strong');
  check('Call Spirit: 4 MP, a tile next to Kofi, 2 turns of life', SP.callSpirit.mp === 4 && SP.callSpirit.range === 1 && SP.callSpirit.lifespan === 2);
  check('Kofi keeps Haunt, Call Spirit, Renewal and Spirit Swap', ['haunt', 'callSpirit', 'kofiRenewal', 'spiritSwap'].every((id) => kofi.spells.includes(id)));

  // ---------- Call Spirit ----------
  park(); b.placeUnit(kofi, 5, 9); b.activeUnit = kofi; kofi.mp = 9;
  const tiles = b.spiritTiles(kofi);
  check('the tiles: only those next to Kofi', tiles.length >= 2 && tiles.every((t) => C.distance(t, kofi) === 1), tiles.map((t) => t.col + ',' + t.row).join(' '));
  const kind = b.spiritKindAt(kofi), read = b.reading(kofi);
  check('his Reading picks the spirit', kind === { fire: 'ember', water: 'tide', earth: 'stone', storm: 'gale' }[read.element], read.element + ' -> ' + kind);
  b.castSpell(kofi, tiles[0], 'callSpirit', () => {}); await waitIdle(6000); b.skipCinematic && b.skipCinematic(); await waitIdle();
  const called = b.spiritOf(kofi);
  check('it costs 4 MP', kofi.mp === 5, kofi.mp);
  check('the spirit is a unit of his side on that tile, its meter empty', called && called.isSpirit && called.side === 'hero' && called.col === tiles[0].col && called.ct === 0 && b.units.includes(called));
  check('it is on the turn order (preview)', called && w.__game && b.stripLineup && b.stripLineup.includes(called), b.stripLineup && b.stripLineup.map((u) => u.id).join(','));
  // strength
  park(); b.placeUnit(kofi, 5, 9);
  const plain = b.addSpirit(kofi, 'ember', { col: 4, row: 9 }, true, { strength: 3 }); const hp3 = plain.maxHp, at3 = plain.attack; b.removeSpirit(plain);
  const strong = b.addSpirit(kofi, 'ember', { col: 4, row: 9 }, true, { strength: 5 });
  check('a Reading of 5: +2 health a point (times the health scale) and +1 to its main stat', strong.maxHp === hp3 + Math.round(4 * 0.75) && strong.attack === at3 + 1, hp3 + '/' + at3 + ' -> ' + strong.maxHp + '/' + strong.attack);
  // its turns
  b.activeUnit = strong; b.spiritTurnEnds(strong);
  check('after its first turn it has 1 left', strong.alive && strong.movesLeft === 1);
  b.spiritTurnEnds(strong); await sleep(100);
  check('after its second it fades (off the board and the turn order)', !strong.alive && !b.units.includes(strong) && said.includes('Fades'));
  park(); b.placeUnit(kofi, 5, 9);
  const withKofi = b.addSpirit(kofi, 'tide', { col: 4, row: 9 }, true);
  kofi.hp = 0; b.defeat(kofi); await sleep(100);
  check('it fades when Kofi falls', !b.units.includes(withKofi));
  kofi.alive = true; kofi.hp = kofi.maxHp; if (kofi.view) kofi.view.setAlpha(1);

  // ---------- Ember: Scorch, Kindled Burst ----------
  park(); b.placeUnit(kofi, 1, 9);
  const ember = b.addSpirit(kofi, 'ember', { col: 5, row: 9 }, true);
  b.placeUnit(bull, 4, 9); b.placeUnit(gaha, 6, 9); b.placeUnit(rabdul, 5, 8); St.applyDrenched(rabdul, 2);
  b.tickSpirits(ember);
  check('Scorch: the foe next to it burns', St.isBurning(bull));
  check('...and the friend next to it too (friend and foe, Baiyee)', St.isBurning(gaha));
  check('...but not a Drenched unit', !St.isBurning(rabdul));
  b.activeUnit = ember; ember.hasActed = false;
  const bHp = bull.hp, rHp = rabdul.hp, gHp = gaha.hp, eHp = ember.hp;
  b.castSpell(ember, ember, 'kindledBurst', () => {}); await waitIdle();
  check('Kindled Burst: 10 to a Burning foe', bHp - bull.hp === 10, bHp - bull.hp);
  check('...half to a Drenched one (5 halved: 3)', rHp - rabdul.hp === 3, rHp - rabdul.hp);
  check('...allies spared', gaha.hp === gHp);
  check('...the Ember takes 3 in return', eHp - ember.hp === 3, eHp - ember.hp);
  check('...once per summoning', !St.canAfford(ember, 'kindledBurst'));
  ember.hp = 2; ember.status.used = {}; b.castSpell(ember, ember, 'kindledBurst', () => {}); await waitIdle();
  check('...the recoil never takes its last point', ember.hp === 1 && ember.alive, ember.hp);

  // ---------- Tide: Soothing Tide, Soothed, Tide Surge, Drenched ----------
  park(); b.placeUnit(kofi, 1, 9);
  const tide = b.addSpirit(kofi, 'tide', { col: 5, row: 9 }, true);
  b.placeUnit(bull, 4, 9); b.placeUnit(gaha, 6, 9); gaha.hp = gaha.maxHp - 10; bull.hp = bull.maxHp - 10;
  St.applyBurn(gaha, 'scorch');
  b.tickSpirits(tide);
  check('Soothing Tide: the friend next to it is Soothed and the burn put out', gaha.status.soothed && gaha.status.soothed.turnsLeft === 2 && !St.isBurning(gaha));
  check('...and the foe next to it is Soothed too (friend and foe)', !!bull.status.soothed);
  check('...shown on the card', St.statusTags(gaha).some((t) => t.text === 'SOOTHED'));
  const g0 = gaha.hp;
  b.tickSoothed(gaha);
  check('Soothed: +3 at the start of its turn (Baiyee: +3, not +5)', gaha.hp === g0 + 3, gaha.hp - g0);
  b.tickSpirits(tide);
  check('...a new Soothing Tide refreshes it (no stacking)', gaha.status.soothed.turnsLeft === 2 && gaha.status.soothed.heal === 3);
  b.tickSoothed(gaha); b.tickSoothed(gaha); const g2 = gaha.hp; b.tickSoothed(gaha);
  check('...two turns, then it is gone', !gaha.status.soothed && gaha.hp === g2, JSON.stringify(gaha.status.soothed));
  b.activeUnit = tide; tide.hasActed = false; St.applyBurn(bull, 'scorch');
  b.castSpell(tide, tide, 'tideSurge', () => {}); await waitIdle();
  check('Tide Surge: the foe next to it is Drenched for 2 turns and its burn put out', St.isDrenched(bull) && bull.status.drenched.turnsLeft === 2 && !St.isBurning(bull));
  check('...not the friend', !St.isDrenched(gaha));
  const zap = { ...layra, col: 4, row: 7 };
  const dry = { ...bull, status: { ...bull.status, drenched: null } };
  check('Drenched: lightning hurts 1.5 times', C.getDamage(layra, bull) === Math.max(1, Math.round(C.getDamage(layra, dry) * 1.5)), C.getDamage(layra, dry) + ' -> ' + C.getDamage(layra, bull));
  check('...once per summoning', !St.canAfford(tide, 'tideSurge'));

  // ---------- Stone: Unmoving, clashes, Earthen Grip ----------
  park(); b.placeUnit(kofi, 1, 9);
  const stone = b.addSpirit(kofi, 'stone', { col: 5, row: 9 }, true);
  stone.hasMoved = false;
  check('Unmoving: a turn without moving leaves it Rooted', St.settleRooted(stone) && St.isRooted(stone));
  stone.hasMoved = true;
  check('...a turn it moved, not', !St.settleRooted(stone));
  const ember2 = b.addSpirit(kofi, 'ember', { col: 6, row: 8 }, true);
  b.placeUnit(bull, 5, 8); b.placeUnit(gaha, 1, 8);
  stone.hasActed = false; ember2.hasActed = false; bull.hasActed = false;
  check('only Stone starts clashes', E.canEngage(stone, bull) && !E.canEngage(ember2, bull), E.canEngage(stone, bull) + ' ' + E.canEngage(ember2, bull));
  check('...and a foe cannot pull Ember (or Tide, or Gale) into one', !E.canEngage(bull, ember2) && E.canEngage(bull, stone));
  b.removeSpirit(ember2);
  park(); b.placeUnit(kofi, 1, 9);
  const stone2 = b.addSpirit(kofi, 'stone', { col: 3, row: 9 }, true);
  b.placeUnit(bull, 5, 9); b.placeUnit(gaha, 1, 8);
  check('Earthen Grip reaches a foe 2 tiles away in a straight line', b.gripTargets(stone2).includes(bull));
  b.activeUnit = stone2; stone2.hasActed = false;
  const rnd = w.Math.random; w.Math.random = () => 0.4 + rnd() * 0.2;
  b.castSpell(stone2, bull, 'earthenGrip', () => {}); await sleep(700); await waitIdle(8000);
  check('...it drags the foe to the tile next to it', bull.col === 4 && bull.row === 9, bull.col + ',' + bull.row);
  check('...and they are in a clash', stone2.engagedWith === bull && bull.engagedWith === stone2);
  // no Break for the first 2 beats (the opening beat was one of them)
  bull.gripBeats = 2;
  const beat = E.resolveBeat(bull, 'break', stone2, 'guard', { random: () => 0.99, heightOf: () => 0 });
  w.Math.random = rnd;
  check('...the gripped foe cannot Break away in the first beats (even with the best roll)', beat.kind === 'break' && !beat.success && bull.gripBeats === 1, beat.kind + ' ' + beat.success + ' ' + bull.gripBeats);
  bull.gripBeats = 0; const beat2 = E.resolveBeat(bull, 'break', stone2, 'guard', { random: () => 0.99, heightOf: () => 0 });
  check('...after them it can', beat2.success === true || beat2.margin < 0, beat2.success);
  b.removeSpirit(stone2); await sleep(100);
  check('a spirit fading mid-clash releases the foe', !bull.engagedWith);

  // ---------- Gale: Gust, Gale Rush ----------
  park(); b.placeUnit(kofi, 1, 9);
  const gale = b.addSpirit(kofi, 'gale', { col: 3, row: 9 }, true);
  b.placeUnit(bull, 4, 9); b.placeUnit(gaha, 1, 8);
  b.activeUnit = gale; gale.hasActed = false; gale.accuracy = 999; bull.evade = 0;
  w.Math.random = () => 0.05 + rnd() * 0.2;
  b.performAttack(gale, bull, () => {}); await waitIdle(); await sleep(900);
  w.Math.random = rnd;
  check('Gust: its Strike pushes the foe a tile', bull.col === 5 && bull.row === 9, bull.col + ',' + bull.row);
  park(); b.placeUnit(kofi, 1, 9);
  const gale2 = b.addSpirit(kofi, 'gale', { col: 2, row: 8 }, true);
  b.placeUnit(bull, 4, 8); b.placeUnit(gaha, 1, 1);
  const rt = b.rushTiles(gale2).map((t) => t.col + ',' + t.row);
  check('Gale Rush: tiles up to 4 away in a straight line, through units', rt.includes('5,8') && rt.includes('6,8') && !rt.includes('4,8') && !rt.includes('7,8'), rt.join(' '));
  const bh = bull.hp;
  b.activeUnit = gale2; gale2.hasActed = false;
  b.castSpell(gale2, { col: 6, row: 8 }, 'galeRush', () => {}); await waitIdle(); await sleep(900);
  check('...it ends on the tile', gale2.col === 6 && gale2.row === 8);
  check('...the foe it passed takes 3 and is shoved a tile sideways', bh - bull.hp === 3 && bull.col === 4 && bull.row !== 8, (bh - bull.hp) + ' at ' + bull.col + ',' + bull.row);
  check('...once per summoning', !St.canAfford(gale2, 'galeRush'));

  // ---------- Imbue ----------
  park(); b.placeUnit(kofi, 1, 9);
  const em = b.addSpirit(kofi, 'ember', { col: 3, row: 9 }, true, { strength: 3 });
  b.placeUnit(gaha, 6, 9); b.placeUnit(bull, 9, 1);
  b.activeUnit = em; em.hasActed = false; em.stepsUsed = 0; em.hasMoved = false;
  check('Imbue reaches an ally it can walk up to', b.imbueTargets(em).includes(gaha) && b.imbueTargets(em).includes(kofi));
  check('...never a foe', !b.imbueTargets(em).includes(bull));
  check('...costs no MP', (SP.imbue.mp || 0) === 0);
  b.castSpell(em, gaha, 'imbue', () => {}); await waitIdle(); await sleep(800);
  const buffG = gaha.status.buff;
  check('Ember merges into Gaha: Fury for 2 turns, full strength', buffG && buffG.id === 'fury' && buffG.turnsLeft === 2 && buffG.power === 1, JSON.stringify(buffG));
  check('...the spirit is gone', !b.units.includes(em) && !kofi.spiritOut);
  park(); b.placeUnit(kofi, 1, 9);
  const weakT = b.addSpirit(kofi, 'tide', { col: 2, row: 9 }, true, { strength: 2 });
  check('a weak Reading (1 to 2): half', b.imbueGift(weakT, gaha).power === 0.5 && b.imbueGift(weakT, gaha).verse === 'renewal');
  const strongS = b.addSpirit(kofi, 'stone', { col: 2, row: 8 }, true, { strength: 6 });
  check('a strong Reading (5 or more): a turn longer', b.imbueGift(strongS, gaha).turns === 3 && b.imbueGift(strongS, gaha).verse === 'stone');
  check('Kofi himself: half strength', b.imbueGift(strongS, kofi).power === 0.5);
  const galeV = b.addSpirit(kofi, 'gale', { col: 3, row: 9 }, true);
  check('Gale gives Swiftness', b.imbueGift(galeV, gaha).verse === 'swiftness');
  // the player's spirit: its menu, then Imbue with two taps
  park(); b.placeUnit(kofi, 1, 9);
  const st3 = b.addSpirit(kofi, 'stone', { col: 3, row: 9 }, true);
  b.placeUnit(sudeen, 4, 9); b.placeUnit(bull, 9, 1);
  b.activeUnit = st3; st3.hasActed = false; st3.stepsUsed = 0; st3.hasMoved = false; b.cancelMode(); b.refreshButtons();
  const menu = b.spellMenu(st3).map((e) => e.label).join('|');
  check('the player\'s spirit lists its skill and Imbue', /Earthen Grip/.test(menu) && /Imbue/.test(menu), menu);
  b.onSpellButton && b.onSpellButton(); b.chooseSpell('imbue');
  check('...Imbue lights the ally', b.mode === 'spellTarget' && b.targetsInRange.includes(sudeen));
  b.handleTap(4, 9); b.handleTap(4, 9); await waitIdle(); await sleep(900);
  check('...two taps: Sudeen has Earth\'s Bulwark (the Verse of Stone)', sudeen.status.buff && sudeen.status.buff.id === 'stone');

  // ---------- the spirit AI ----------
  park(); b.placeUnit(kofi, 9, 1); kofi.side = 'enemy';
  const eAi = b.addSpirit(kofi, 'ember', { col: 5, row: 9 }, true);
  b.placeUnit(gaha, 4, 9); b.placeUnit(sudeen, 6, 9); St.applyBurn(gaha, 'scorch');
  b.activeUnit = eAi; eAi.hasActed = false; eAi.stepsUsed = 0;
  delete b.runEnemyTurn; const gaHp = gaha.hp;
  b.runSpiritTurn(eAi); await waitIdle(); await sleep(600);
  check('AI: an enemy Ember between two heroes uses Kindled Burst', !St.canAfford(eAi, 'kindledBurst') && gaha.hp < gaHp, gaHp + ' -> ' + gaha.hp);
  park(); b.placeUnit(kofi, 9, 1); kofi.side = 'enemy'; b.placeUnit(bull, 6, 2); bull.hp = Math.round(bull.maxHp * 0.4);
  const tAi = b.addSpirit(kofi, 'tide', { col: 3, row: 2 }, true); tAi.movesLeft = 1;
  b.placeUnit(gaha, 1, 9);
  b.activeUnit = tAi; tAi.hasActed = false; tAi.stepsUsed = 0;
  b.runSpiritTurn(tAi); await waitIdle(); await sleep(900);
  check('AI: on its last turn a Tide merges into the hurt Bull (Renewal)', bull.status.buff && bull.status.buff.id === 'renewal' && !b.units.includes(tAi), JSON.stringify(bull.status.buff));
  b.runEnemyTurn = () => {};
  // the foes step away from an Ember
  park(); kofi.side = 'hero'; b.placeUnit(kofi, 1, 9);
  b.placeUnit(gaha, 5, 9); const eStep = b.addSpirit(kofi, 'ember', { col: 4, row: 8 }, true);
  b.placeUnit(bull, 7, 8); bull.stepsUsed = 0;
  const pick = AI.chooseMoveTile(bull, b.units);
  check('the AI does not stand next to a foe\'s Ember when another tile is as good', pick && C.distance(pick, gaha) === 1 && C.distance(pick, eStep) > 1, pick && pick.col + ',' + pick.row);

  b.floatText = ft;
  check('no page errors', errors.filter((e) => !/focus\(\)/.test(e)).length === 0, errors.slice(0, 2).join(' | '));
  console.log(fails ? 'FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})();
