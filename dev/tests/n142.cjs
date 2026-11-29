// 29 Nov, roadmap 19.10: the Songstress (Akéwì), built from Suleiman's class sheet.
// Run with FABIEN_MAP=cavern FABIEN_NEW=1 FABIEN_BENCH=h4,e1 (she is on the board with the default teams).
//   her numbers and clash profile; she cannot start a clash; Rhythm starts in Guarding, a free switch once a turn
//   Drumbeat by Rhythm (Mending half and +1 MP, Striking +2 and ignores 1 defense)
//   Praise Song: the blow by Rhythm, allies within 2 Heartened (+2 defense, +2 magic defense) or Inspired
//   Mending Chant: +12 / +8 / +5, the cure, Steadied, +10 charge; the riders (Bulwark +4, Fury -2 and +1 Poise,
//   Swift +10 charge, Renewal +1 turn); the +3 cap per stat; the rider goes when the blessing is stripped
//   Rallying Refrain: the group heal, Off-Balance cleared (Guarding), the next clash beat +2 (Striking)
//   Catch Breath: +5 MP, Exposed only in Striking
//   Heartening Presence: +1 Poise at the start of a friend's turn within 2
//   a Stun on her ends her songs; songs count down at the end of the holder's turns; her AI picks a Rhythm and a song
const { start, battle } = require('./boot.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  [' + x + ']' : '')); if (!ok) fails++; };
(async () => {
  const { w, game, errors } = await start();
  const b = await battle(game); await sleep(600);
  b.runEnemyTurn = () => {}; b.endTurn = () => {}; b.enemySecondWalk = false;
  const S = w.__status, C = w.__combat, song = w.__song;
  const U = (id) => b.units.find((u) => u.id === id);
  const so = U('h7'), gaha = U('h2'), sudeen = U('h1'), layra = U('h3'), bull = U('e2'), archer = U('e3'), rabdul = U('e4');
  check('the Songstress is on the board', !!so, so && so.job);
  if (!so) { console.log('RESULT FAILED'); process.exit(1); }
  const far = [[10, 10], [9, 10], [10, 9], [0, 10], [0, 9], [1, 10], [10, 0], [9, 0], [0, 0], [1, 0], [2, 0]];
  const park = () => b.units.forEach((u, i) => {
    b.placeUnit(u, ...far[i % far.length]); u.engagedWith = null; u.status = { offBalance: false, buff: null, hex: null, cooldowns: {} };
    u.hp = u.maxHp = 300; u.hasActed = false; u.hasMoved = false; u.stepsUsed = 0; u.songBeat = 0;
  });
  const cast = (c, t, id) => new Promise((res) => { b.busy = true; b.castSpell(c, t, id, () => { b.busy = false; res(); }); });
  const sure = async (fn) => { const real = w.Math.random; let n = 0; w.Math.random = () => (n++ < 30 ? 0.01 + n * 0.001 : real()); try { return await fn(); } finally { w.Math.random = real; } };

  // --- her numbers (the sheet) ---
  const job = w.__spellsAll && true;
  check('stats: MP 12, attack 2, defense 3, magic 4 / 5, accuracy 85, evade 10, speed 9, move 3, reach 3',
    so.maxMp === 12 && so.attack === 2 && so.defense === 3 && so.magicAttack === 4 && so.magicDefense === 5 && so.accuracy === 85 && so.evade === 10 && so.speed === 9 && so.move === 3 && so.range === 3,
    [so.maxMp, so.attack, so.defense, so.magicAttack, so.magicDefense, so.accuracy, so.evade, so.speed, so.move, so.range].join(','));
  check('Drumbeat is magic, named Drumbeat', so.attackType === 'magic' && so.attackName === 'Drumbeat');
  check('clash: Evasion style, Power 2, Guard 5, Agility 5; Press weak, Guard and Slip average',
    so.contest.style === 'evasion' && so.contest.power === 2 && so.contest.guard === 5 && so.contest.agility === 5 && so.stances.press === 'weak' && so.stances.guard === 'average' && so.stances.slip === 'average');
  park(); b.placeUnit(so, 5, 5); b.placeUnit(bull, 5, 6); so.hasActed = false;
  check('she cannot start a clash (a foe right beside her)', !w.__engagement.canEngage(so, bull));
  check('she can be caught in one (she has clash numbers)', w.__engagement.canBeCaught(so));
  check('she starts in Guarding', so.rhythm === 'guarding');

  // --- Rhythm: a free switch once a turn ---
  park(); b.placeUnit(so, 5, 5); b.activeUnit = so; so.rhythm = 'guarding'; so.rhythmSwitched = false;
  b.chooseSpell('rhythmStriking');
  check('Rhythm: Striking at once, free (no action, no MP)', so.rhythm === 'striking' && !so.hasActed && so.mp === so.maxMp, so.rhythm);
  check('a second switch this turn is blocked', b.songBlock(so, 'rhythmMending') === 'once a turn');
  b.chooseSpell('rhythmMending');
  check('...and does nothing', so.rhythm === 'striking');
  check('the Rhythm she is in shows "now"', b.songBlock(so, 'rhythmStriking') === 'now');
  b.songTurnStart(so);
  check('her next turn: she may switch again', !so.rhythmSwitched && !b.songBlock(so, 'rhythmMending'));
  S.applyStun(so);
  check('the Rhythm stays through a Stun', so.rhythm === 'striking');
  S.clearStun(so);

  // --- Drumbeat by Rhythm ---
  const base = C.getDamage(so, bull);
  const dmg = (r) => { so.rhythm = r; return song.drumbeatDamage(so, bull); };
  const softer = C.getDamage(so, { ...bull, magicDefense: bull.magicDefense - 1, defense: bull.defense - 1 });
  check('Drumbeat Guarding: full damage', dmg('guarding') === base, base);
  check('Drumbeat Mending: half damage', dmg('mending') === Math.max(1, Math.round(base * 0.5)), dmg('mending') + ' of ' + base);
  check('Drumbeat Striking: +2 and 1 defense ignored', dmg('striking') === softer + 2, dmg('striking') + ' (' + softer + ' + 2)');
  park(); b.placeUnit(so, 5, 5); b.placeUnit(bull, 5, 7); so.rhythm = 'mending'; so.mp = 5; so.accuracy += 200;
  const hpD = bull.hp;
  await new Promise((res) => b.performAttack(so, bull, res)); await sleep(300);
  so.accuracy -= 200;
  check('a Mending Drumbeat lands for half and drums 1 MP back', hpD - bull.hp === dmg('mending') && so.mp === 6, (hpD - bull.hp) + ' damage, MP ' + so.mp);

  // --- Praise Song ---
  park(); b.placeUnit(so, 5, 5); b.placeUnit(gaha, 5, 4); b.placeUnit(sudeen, 6, 6); b.placeUnit(layra, 8, 8); b.placeUnit(bull, 3, 5);
  so.rhythm = 'guarding'; so.mp = 12; so.accuracy += 200; const hpP = bull.hp;
  const defBefore = S.statMod(gaha, 'defense'), mdefBefore = S.statMod(gaha, 'magicDefense');
  await cast(so, bull, 'praiseSong'); await sleep(1500);
  check('Praise Song (Guarding): full damage on the foe', hpP - bull.hp === C.getDamage(so, bull), hpP + ' -> ' + bull.hp);
  check('...allies within 2 are Heartened: +2 defense, +2 magic defense', S.statMod(gaha, 'defense') - defBefore === 2 && S.statMod(gaha, 'magicDefense') - mdefBefore === 2 && !!S.songsOn(sudeen).heartened);
  check('...an ally 6 tiles off is not', !S.songsOn(layra).heartened);
  check('...a song is not a blessing (no buff on them)', !gaha.status.buff);
  check('...3 MP and ready again after 3 turns', so.mp === so.maxMp - 3 && S.cooldownOf(so, 'praiseSong') === 3, so.mp + ' ' + S.cooldownOf(so, 'praiseSong'));
  park(); b.placeUnit(so, 5, 5); b.placeUnit(gaha, 5, 4); b.placeUnit(bull, 3, 5); so.rhythm = 'striking'; so.mp = 12;
  const atkBefore = S.statMod(gaha, 'attack'); const hpS = bull.hp; const wantS = Math.max(1, Math.round(C.getDamage(so, bull) * 1.5)); /* (before she is Inspired by her own song) */
  await cast(so, bull, 'praiseSong'); await sleep(1500);
  check('Praise Song (Striking): 1.5 times damage', hpS - bull.hp === wantS, (hpS - bull.hp) + ' of ' + wantS);
  check('...allies Inspired: +1 attack', S.statMod(gaha, 'attack') - atkBefore === 1 && !!S.songsOn(gaha).inspired);
  park(); b.placeUnit(so, 5, 5); b.placeUnit(gaha, 5, 4); b.placeUnit(bull, 3, 5); so.rhythm = 'mending'; so.mp = 12; gaha.hp = 100; const hpM = bull.hp; const wantM = Math.max(1, Math.round(C.getDamage(so, bull) * 0.5));
  await cast(so, bull, 'praiseSong'); await sleep(1500);
  so.accuracy -= 200;
  check('Praise Song (Mending): half damage, allies heal 2 and are Heartened', hpM - bull.hp === wantM && gaha.hp === 102 && !!S.songsOn(gaha).heartened, (hpM - bull.hp) + ' ' + gaha.hp);

  // --- Mending Chant ---
  const mend = async (r, ally, setup) => { park(); b.placeUnit(so, 5, 5); b.placeUnit(ally, 5, 7); so.rhythm = r; so.mp = 12; ally.hp = 100; ally.ct = 0; if (setup) setup(ally); await cast(so, ally, 'mendingChant'); await sleep(1300); return ally.hp - 100; };
  check('Mending Chant (Mending): +12 and cures poison', (await mend('mending', gaha, (a) => S.applyPoison(a, 'poisonArrow'))) === 12 && !S.isPoisoned(gaha));
  const healedG = await mend('guarding', gaha, (a) => S.applyDisoriented(a, false, 2));
  check('Mending Chant (Guarding): +8, cures Disoriented, +1 defense (Steadied)', healedG === 8 && !S.isDisoriented(gaha) && !!S.songsOn(gaha).steadied && S.statMod(gaha, 'defense') === 1, healedG + ' ' + S.statMod(gaha, 'defense'));
  const healedS = await mend('striking', gaha, (a) => S.applyPoison(a, 'poisonArrow'));
  check('Mending Chant (Striking): +5 and +10 charge, no cure', healedS === 5 && gaha.ct === 10 && S.isPoisoned(gaha), healedS + ' ct ' + gaha.ct);
  check('rider Earth\'s Bulwark: +4 (Guarding 12), fixed though Stone is doubled on Sudeen', (await mend('guarding', sudeen, (a) => S.applyBuff(a, 'stone'))) === 12);
  const furyHeal = await mend('guarding', gaha, (a) => { S.applyBuff(a, 'fury'); a.poise = 1; });
  check('rider Fury: 2 less (Guarding 6) and +1 Poise', furyHeal === 6 && gaha.poise === 2, furyHeal + ' poise ' + gaha.poise);
  await mend('guarding', gaha, (a) => S.applyBuff(a, 'swiftness'));
  check('rider Swift: +10 charge (Guarding)', gaha.ct === 10, gaha.ct);
  let turnsR = 0; await mend('guarding', gaha, (a) => { S.applyBuff(a, 'renewal'); turnsR = a.status.buff.turnsLeft; });
  check('rider Renewal: it lasts 1 more turn', gaha.status.buff.turnsLeft === turnsR + 1, turnsR + ' -> ' + gaha.status.buff.turnsLeft);
  // the cap and the rider following the blessing
  park(); S.applyBuff(sudeen, 'stone'); const stoneDef = S.statMod(sudeen, 'defense');
  S.applySong(sudeen, 'heartened', so); S.applySong(sudeen, 'steadied', so);
  check('the cap: Heartened +3 (Bulwark) and Steadied +1 add only +3 defense', S.statMod(sudeen, 'defense') - stoneDef === 3, S.statMod(sudeen, 'defense') - stoneDef);
  check('Heartened on Bulwark: +3 magic defense', S.songMod(sudeen, 'magicDefense') === 3);
  sudeen.status.buff = null; // Sunder Boon strips the blessing: the rider goes with it
  check('the rider follows the blessing: stripped, Heartened is +2 magic defense again', S.songMod(sudeen, 'magicDefense') === 2);
  S.applyBuff(gaha, 'swiftness'); S.applySong(gaha, 'heartened', so);
  check('Heartened on Swift: +5 evade', S.songMod(gaha, 'evade') === 5);
  S.applyStun(so);
  check('a Stun on her ends her songs', !Object.keys(S.songsOn(gaha)).length && !Object.keys(S.songsOn(sudeen)).length);
  S.clearStun(so);
  park(); S.applySong(gaha, 'heartened', so); S.tickBuff(gaha);
  check('a song counts down at the end of the holder\'s turn (2 turns)', S.songsOn(gaha).heartened && S.songsOn(gaha).heartened.turnsLeft === 1);
  S.tickBuff(gaha);
  check('...and is gone after its second', !S.songsOn(gaha).heartened);

  // --- Rallying Refrain ---
  park(); b.placeUnit(so, 5, 5); b.placeUnit(gaha, 5, 4); b.placeUnit(sudeen, 6, 6); b.placeUnit(layra, 8, 8);
  [so, gaha, sudeen, layra].forEach((u) => { u.hp = 100; }); S.applyOffBalance(gaha); so.rhythm = 'guarding'; so.mp = 12;
  await cast(so, so, 'rallyingRefrain'); await sleep(1400);
  check('Rallying Refrain (Guarding): +4 to every ally within 2, herself too', gaha.hp === 104 && sudeen.hp === 104 && so.hp === 104 && layra.hp === 100, [so.hp, gaha.hp, sudeen.hp, layra.hp].join(','));
  check('...and clears Off-Balance', !S.isOffBalance(gaha));
  check('...5 MP, ready again after 4 turns', so.mp === so.maxMp - 5 && S.cooldownOf(so, 'rallyingRefrain') === 4);
  park(); b.placeUnit(so, 5, 5); b.placeUnit(gaha, 5, 4); gaha.hp = 100; so.rhythm = 'striking'; so.mp = 12;
  await cast(so, so, 'rallyingRefrain'); await sleep(1400);
  check('Rallying Refrain (Striking): +2, and their next clash beat +2', gaha.hp === 102 && gaha.songBeat === 2);
  const parts = w.__engagement.beatParts(gaha, 'press', bull, 'guard', undefined, false, false);
  check('...the clash beat counts it', parts.song === 2);
  b.placeUnit(bull, 5, 3); w.__engagement.resolveBeat(gaha, 'press', bull, 'guard');
  check('...spent on that beat', !gaha.songBeat);

  // --- Catch Breath ---
  park(); b.placeUnit(so, 5, 5); so.rhythm = 'guarding'; so.mp = 2;
  await cast(so, so, 'catchBreath'); await sleep(1200);
  check('Catch Breath: +5 MP, not Exposed in Guarding', so.mp === 7 && !so.status.exposed);
  so.rhythm = 'striking'; so.mp = 2; so.hasActed = false;
  await cast(so, so, 'catchBreath'); await sleep(1200);
  check('Catch Breath in Striking: Exposed until her next turn', so.mp === 7 && !!so.status.exposed);

  // --- Heartening Presence ---
  park(); b.placeUnit(so, 5, 5); b.placeUnit(gaha, 5, 4); b.placeUnit(sudeen, 9, 9); gaha.poise = 1; sudeen.poise = 1;
  b.songTurnStart(gaha); b.songTurnStart(sudeen);
  check('Heartening Presence: +1 Poise to a friend within 2 at its turn start', gaha.poise === 2 && sudeen.poise === 1, gaha.poise + ' ' + sudeen.poise);
  gaha.poise = 3; b.songTurnStart(gaha);
  check('...never over 3', gaha.poise === 3);

  // --- her AI ---
  park(); b.placeUnit(so, 5, 5); b.placeUnit(gaha, 5, 4); b.placeUnit(bull, 3, 5); so.mp = 12; so.rhythm = 'guarding'; so.rhythmSwitched = false; so.side = 'hero';
  gaha.hp = 60; // 20 percent
  const pick = b.songstressChoice(so, b.units);
  check('AI: Mending Chant on a badly hurt friend, in Mending', pick && pick.id === 'mendingChant' && pick.target === gaha && so.rhythm === 'mending', pick && pick.id + ' ' + so.rhythm);
  park(); b.placeUnit(so, 5, 5); b.placeUnit(gaha, 5, 4); b.placeUnit(bull, 3, 5); so.mp = 12; so.rhythm = 'guarding'; so.rhythmSwitched = false;
  const pick2 = b.songstressChoice(so, b.units);
  check('AI: friends well, a friend beside her and a foe in reach: Praise Song in Striking', pick2 && pick2.id === 'praiseSong' && so.rhythm === 'striking', pick2 && pick2.id + ' ' + so.rhythm);

  // the skills list and her select entry
  check('her skills: 3 Rhythms, Praise Song, Mending Chant, Rallying Refrain, Catch Breath', ['rhythmMending', 'rhythmGuarding', 'rhythmStriking', 'praiseSong', 'mendingChant', 'rallyingRefrain', 'catchBreath'].every((id) => so.spells.includes(id)));
  check('pickable at the select (units.json h7, either side)', w.__unitList.some((u) => u.id === 'h7' && u.job === 'songstress'));
  const errs = errors.filter((e) => !/safety net|Not implemented/.test(e)); // (jsdom has no focus())
  check('no errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log(fails ? 'RESULT FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})();
