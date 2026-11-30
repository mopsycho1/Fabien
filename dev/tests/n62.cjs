// M10b (roadmap 18.22, 14.1, 6.38): 4 against 4 on the cavern, and Kofi's first kit.
// Run on the cavern with the map's own line-up:  FABIEN_MAP=cavern node n62.cjs
const { start, battle } = require('./boot.cjs');
const spells_of = (id) => ({ spiritBoltFire: 'Ember Bolt', spiritBoltWater: 'Tide Bolt', spiritBoltEarth: 'Stone Bolt', spiritBoltStorm: 'Gale Bolt' }[id]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  [' + x + ']' : '')); if (!ok) fails++; };
(async () => {
  const { w, game, errors } = await start();
  const b = await battle(game); await sleep(600);
  const St = w.__status, G = w.__grid, combat = w.__combat;
  const U = (id) => b.units.find((u) => u.id === id);
  const kofi = U('h4'), layra = U('h3'), gaha = U('h2'), sudeen = U('h1'), tayo = U('e1'), bull = U('e2'), archer = U('e3'), rabdul = U('e4');
  const put = (u, c, r) => b.placeUnit(u, c, r);
  const idle = async () => { const t = Date.now(); while ((b.busy || b.inCinematic) && Date.now() - t < 9000) await sleep(30); await sleep(60); };

  // ---------- the line-up ----------
  check('8 fighters: 4 heroes (Kofi the 4th) and 4 enemies (the bull is back)', b.units.length === 8 && b.units.filter((u) => u.side === 'hero').length === 4 && !!kofi && !!bull, b.units.map((u) => u.id).join(','));
  const tiles = new Set(b.units.map((u) => u.col + ',' + u.row));
  check('everyone starts on a tile of their own', tiles.size === 8, [...tiles].join(' '));
  // nobody's picture hides another's at the start: no two figures closer than 60 percent of a figure's width on the same screen row
  const overlaps = [];
  for (const p of b.units) for (const q of b.units) if (p !== q && p.view.y < q.view.y && Math.abs(p.view.x - q.view.x) < 30 && q.view.y - p.view.y < 60) overlaps.push(p.id + '/' + q.id);
  check('no figure stands right in front of another at the start', overlaps.length === 0, overlaps.join(' '));
  check('Kofi is a Shaman with Haunt, Call Spirit, Renewal and Spirit Swap (13.72, 13.82), and his attack is Spirit Bolt', kofi.jobName === 'Shaman' && kofi.spells.join() === 'haunt,callSpirit,kofiRenewal,spiritSwap' && kofi.attackName === 'Spirit Bolt' && kofi.reading === true && kofi.maxMp === 10);
  const keys = game.textures.getTextureKeys();
  const want = []; for (const el of ['water', 'fire', 'storm', 'earth']) for (const k of ['chant', 'cast']) for (let i = 1; i <= 4; i++) want.push('h4:kofi_' + el + '_' + k + '_f' + i + '.png');
  for (let i = 1; i <= 4; i++) want.push('h4:kofi_down_f' + i + '.png');
  want.push('h4:kofi_hurt_f1.png', 'h4:kofi_hurt_f4.png'); /* 1.66: his hurt figures 2 and 3 faced the same way as 1 and 4; those two are shown mirrored */
  check('his 38 new pictures are loaded (casting in four elements, hurt, down)', want.every((k) => keys.includes(k)), want.filter((k) => !keys.includes(k)).slice(0, 3).join(' '));

  b.endTurn = () => {}; b.runEnemyTurn = () => {};
  const park = () => {
    for (const u of b.units) { u.engagedWith = null; u.hp = u.maxHp; u.mp = u.maxMp; u.status = { offBalance: false, buff: null, hex: null, cooldowns: {} }; u.hasActed = false; u.hasMoved = false; u.stepsUsed = 0; u.aiming = null; u.markedBy = null; }
    put(sudeen, 0, 4); put(gaha, 0, 5); put(layra, 8, 4); put(tayo, 1, 0); put(bull, 2, 0); put(archer, 6, 0); put(rabdul, 7, 0); kofi.lastRead = null;
    b.busy = false; b.cancelMode(); b.refreshEngagementMarks(); b.refreshStatusTags();
  };

  // ---------- the Reading ----------
  // 11.10 (30 Nov, the layered cavern): the water spot is (4,4) in the sunken pool, the fire spot (5,1) by the back shrine's fire
  // 11.13: on Hidden Cavern: Classic (FABIEN_MAP=classic) the water spot is (2,3) and the fire spot (4,4) on the platform among the lamps, as before 11.10
  const CLASSIC = process.env.FABIEN_MAP === 'classic';
  const [WC, WR] = CLASSIC ? [2, 3] : [4, 4], [FC, FR] = CLASSIC ? [4, 4] : [5, 1];
  park(); put(kofi, WC, WR); // in the sunken pool (11.10): water at (3,4),(4,4),(3,5),(4,6),(6,4)
  let r = b.reading(kofi);
  check('standing in the pool he reads Water', r.element === 'water' && r.points >= 2, JSON.stringify(r.all));
  check('and his Spirit Bolt is the Tide Bolt', b.readingMove(kofi) === 'spiritBoltWater');
  park(); put(kofi, FC, FR); // the back shrine (11.10): its fire next to him (2) beats the high ground (2) in the order
  r = b.reading(kofi);
  check('by the shrine fire he reads Fire', r.element === 'fire' && r.all.fire >= 2, JSON.stringify(r.all));
  park(); put(kofi, 1, 8); // rubble at (0,8),(1,8), sand at (1,7)
  r = b.reading(kofi);
  check('on rubble and sand he reads Earth', r.element === 'earth', JSON.stringify(r.all));
  park(); put(kofi, 8, 1); put(layra, 8, 2); put(gaha, 9, 1); /* a dry spot on the 11 by 11 cavern (14.2): no water within 2 tiles */ St.applyBuff(gaha, 'swiftness');
  r = b.reading(kofi);
  check('beside Layra (lightning) and an ally under Swiftness he reads Storm', r.element === 'storm' && r.all.storm >= 4, JSON.stringify(r.all));
  // a bare spot, if the cavern has one: nothing to read
  park(); let bare = null;
  for (let c = 0; c < 9 && !bare; c++) for (let rr = 0; rr < 9 && !bare; rr++) { if (b.getUnitAt(c, rr)) continue; put(kofi, c, rr); kofi.lastRead = null; if (b.reading(kofi).points === 0) bare = [c, rr]; }
  if (bare) { r = b.reading(kofi); check('with nothing to read (tile ' + bare + ') he falls back to Water at strength 0', r.element === 'water' && r.points === 0, JSON.stringify(r.all)); }
  else console.log('PASS (the cavern has no bare tile: every spot reads something)');
  park(); put(kofi, WC, WR); b.activeUnit = kofi; b.refreshStatus();
  check('his turn line says what he reads and what his bolt will be', /Reads Water \d+: Tide Bolt/.test(b.statusText.text), b.statusText.text.replace(/\n/g, ' | '));
  // his casting picture follows the reading
  park(); put(kofi, FC, FR); kofi.facing = 'downRight'; b.showPose(kofi, 'chant', 10);
  const kFire = kofi.sprite.texture.key; put(kofi, WC, WR); kofi.lastRead = null; b.showPose(kofi, 'chant', 10);
  check('his channel picture is the fire one among the lamps and the green one in the pool', /kofi_fire_chant_f1/.test(kFire) && /kofi_water_chant_f1/.test(kofi.sprite.texture.key), kFire + ' / ' + kofi.sprite.texture.key);
  kofi.facing = 'downLeft'; b.showPose(kofi, 'cast', -10);
  check('casting down-left shows figure 3 mirrored (no down-left view was drawn)', /kofi_water_cast_f3/.test(kofi.sprite.texture.key) && kofi.sprite.flipX === true, kofi.sprite.texture.key + ' ' + kofi.sprite.flipX);

  // ---------- Spirit Bolt by element ----------
  const real = w.Math.random; const sure = () => { w.Math.random = () => (/rollAttack/.test(new Error().stack) ? 0.01 : real()); };
  const bolt = async (setup, foe) => {
    park(); setup(); sure();
    b.activeUnit = kofi; kofi.hasActed = false; b.busy = true;
    const from = { col: foe.col, row: foe.row }; const hp = foe.hp; const other = b.units.filter((u) => u.side === 'enemy' && u !== foe).map((u) => u.hp).join();
    await new Promise((res) => { b.performAttack(kofi, foe, res); setTimeout(res, 6000); });
    w.Math.random = real; await sleep(700);
    return { hurt: foe.hp < hp, moved: foe.col !== from.col || foe.row !== from.row, othersHurt: b.units.filter((u) => u.side === 'enemy' && u !== foe).map((u) => u.hp).join() !== other };
  };
  let out = await bolt(() => { put(kofi, FC, FR); put(tayo, FC, FR + 3); }, tayo);
  check('Ember Bolt (Fire): it hurts and sets the target alight; it does not jump', out.hurt && St.isBurning(tayo) && !out.moved, JSON.stringify(out));
  out = await bolt(() => { put(kofi, WC, WR); put(tayo, WC, WR + 3); put(bull, WC, WR + 4); }, tayo);
  check('Tide Bolt (Water): it hurts and leaves the target Drenched; the foe next to it is not struck', out.hurt && St.isDrenched(tayo) && !out.othersHurt, JSON.stringify(out));
  out = await bolt(() => { put(kofi, 1, 8); put(tayo, 4, 8); }, tayo);
  check('Stone Bolt (Earth): it hurts and knocks the target a tile back', out.hurt && out.moved && tayo.col === 5 && tayo.row === 8, tayo.col + ',' + tayo.row);
  out = await bolt(() => { put(kofi, 8, 1); put(layra, 8, 2); put(gaha, 9, 1); St.applyBuff(gaha, 'swiftness'); put(tayo, 8, 4); put(bull, 8, 5); }, tayo);
  check('Gale Bolt (Storm): it hurts, and it is the one bolt that can jump to the foe beside the target', out.hurt && b.readingMove(kofi) === 'spiritBoltStorm' && combat.chainTarget(kofi, tayo, b.units) === bull && w.__game && true, JSON.stringify(out));

  // ---------- Haunt (a hex since 20 Nov, 13.60; the old look back, 1.71) ----------
  const sureLand = (fn) => { const real = w.Math.random; let n = 0; w.Math.random = () => (n++ < 1 ? 0.01 : real()); try { return fn(); } finally { w.Math.random = real; } }; // the Haunt roll lands (13.60)
  park(); put(kofi, WC, WR); put(tayo, WC, WR + 3);
  b.activeUnit = kofi; b.cancelMode(); b.onSpellButton && b.onSpellButton(); b.chooseSpell('haunt');
  check('Haunt can be aimed at a foe within 4 tiles, not at an ally', b.mode === 'spellTarget' && b.targetsInRange.includes(tayo) && !b.targetsInRange.some((u) => u.side === 'hero'), b.mode);
  b.cancelMode();
  const seen = []; const shown = b.showFrame.bind(b); b.showFrame = (u, f) => { const ok = shown(u, f); if (u === kofi && ok) seen.push(f.key); return ok; };
  await new Promise((res) => { b.busy = true; sureLand(() => b.castSpell(kofi, tayo, 'haunt', () => { b.busy = false; res(); })); setTimeout(res, 6000); });
  b.showFrame = shown;
  check('Haunt costs 2 MP and leaves the foe Disoriented for 2 turns (a hex, no poison)', kofi.mp === kofi.maxMp - 2 && St.isDisoriented(tayo) && tayo.status.disoriented.by === 'haunt' && tayo.status.disoriented.turnsLeft === 2 && !St.isPoisoned(tayo), JSON.stringify(tayo.status.disoriented));
  check('read in Water it also leaves the foe Drenched', St.isDrenched(tayo));
  check('he channels, then casts (his first Haunt look, back for 1.71)', seen.findIndex((k) => /chant/.test(k)) >= 0 && seen.findIndex((k) => /_cast_/.test(k)) > seen.findIndex((k) => /chant/.test(k)), seen.map((k) => k.split(':')[1]).join(' ').slice(0, 160));
  check('Disoriented: the foe fights worse (attack -2, evade -10)', St.statMod(tayo, 'attack') <= -2 && St.statMod(tayo, 'evade') <= -10);
  park(); put(kofi, 1, 8); put(tayo, 4, 8); const sp0 = tayo.speed + St.statMod(tayo, 'speed');
  await new Promise((res) => { b.busy = true; sureLand(() => b.castSpell(kofi, tayo, 'haunt', () => { b.busy = false; res(); })); setTimeout(res, 6000); });
  check('read in Earth it binds: the foe is slower', tayo.speed + St.statMod(tayo, 'speed') < sp0 && St.isDisoriented(tayo), sp0 + ' -> ' + (tayo.speed + St.statMod(tayo, 'speed')));

  // ---------- Infuse ----------
  park(); put(kofi, FC, FR); put(gaha, FC, FR + 2);
  b.activeUnit = kofi; b.cancelMode(); b.chooseSpell('infuse');
  check('Infuse can be aimed at an ally within 3 tiles or himself, not at a foe', b.mode === 'spellTarget' && b.targetsInRange.includes(gaha) && b.targetsInRange.includes(kofi) && !b.targetsInRange.some((u) => u.side === 'enemy'), b.targetsInRange.map((u) => u.id).join());
  b.cancelMode();
  await new Promise((res) => { b.busy = true; b.castSpell(kofi, gaha, 'infuse', () => { b.busy = false; res(); }); setTimeout(res, 6000); });
  check('read in Fire, Infuse gives the Fury Verse, for 2 MP in all', St.buffOf(gaha) && St.buffOf(gaha).id === 'fury' && kofi.mp === kofi.maxMp - 2 && St.cooldownOf(kofi, 'infuse') === 2, (St.buffOf(gaha) || {}).id + ' mp ' + kofi.mp);
  park(); put(kofi, WC, WR); put(gaha, WC, WR + 2); gaha.hp = 10; St.applyPoison(gaha, 'poisonArrow');
  // 1.49 (15 Nov): in Water Infuse is the Renewal blessing, a Verse that lasts, not an herb pouch thrown at the ally
  let pouched = false; const realHeal = b.castHeal; b.castHeal = (...a) => { pouched = true; return realHeal.apply(b, a); };
  const castWords = []; const floatReal = b.floatText.bind(b); b.floatText = (u, t, ...r) => { castWords.push(u.id + ':' + t); return floatReal(u, t, ...r); }; /* 1.79: the number must show at the cast */
  const pouchesSeen = new Set(); const pouchWatch = setInterval(() => { for (const o of b.children.list) if (o.texture && o.texture.key === 'fx:herb_pouch') pouchesSeen.add(o); }, 20);
  await new Promise((res) => { b.busy = true; b.castSpell(kofi, gaha, 'infuse', () => { b.busy = false; res(); }); setTimeout(res, 6000); });
  await sleep(300); clearInterval(pouchWatch); b.castHeal = realHeal;
  check('1.49 read in Water, Infuse is the Renewal Verse on the ally: 3 turns, no herb pouch thrown', St.buffOf(gaha) && St.buffOf(gaha).id === 'renewal' && St.buffOf(gaha).turnsLeft === 3 && !pouched && pouchesSeen.size === 0, (St.buffOf(gaha) || {}).id + ' pouched ' + pouched + ' pouches ' + pouchesSeen.size);
  await sleep(1200); b.floatText = floatReal;
  check('1.79 the cast shows "+3 Renewal" on the unit', castWords.some((w) => /^h2:\+\d+ Renewal$/.test(w)), castWords.join());
  const first = Math.max(3, Math.round(gaha.maxHp * 0.05));
  check('1.79 it heals as soon as it is cast (about 5 percent, at least 3) and lifts the poison at once', gaha.hp === 10 + first && !St.isPoisoned(gaha), 'hp ' + gaha.hp + ' poisoned ' + St.isPoisoned(gaha));
  const rn = St.tickRenewal(gaha);
  check('1.49 and again at the start of each of its turns: the same heal (the poison is gone already)', rn.heal === first && gaha.hp === 10 + 2 * first && rn.cured === null, JSON.stringify(rn) + ' hp ' + gaha.hp);
  gaha.hp = gaha.maxHp; check('1.49 a full-health unit heals nothing more', St.tickRenewal(gaha).heal === 0);
  // 1.51: the start of the blessed unit's turn really heals (at least 3 points) and says so on screen
  gaha.hp = 20; const words = []; const realFloat = b.floatText.bind(b); b.floatText = (u, t, ...r) => { words.push(u.id + ':' + t); return realFloat(u, t, ...r); };
  const rt = b.renewalTick(gaha); await sleep(200); b.floatText = realFloat;
  check('1.51 the turn-start tick heals at least 3 points and shows "+3 Renewal" on the unit', rt.heal >= 3 && gaha.hp === 20 + rt.heal && words.includes('h2:+' + rt.heal + ' Renewal'), JSON.stringify(rt) + ' ' + words.join());
  St.tickBuff(gaha); St.tickBuff(gaha); St.tickBuff(gaha);
  check('1.49 Renewal ends after 3 turns', !St.buffOf(gaha));

  // ---------- 1.50: the bolt he fires is the one his preview names, from the tile he fires from ----------
  park(); put(kofi, FC, FR); kofi.lastRead = null; b.reading(kofi); // fire among the lamps
  let flip = null; for (let c = 1; c <= 7 && !flip; c++) for (let rr = 0; rr <= 7 && !flip; rr++) { if (Math.abs(c - FC) + Math.abs(rr - FR) <= 3 && !b.getUnitAt(c, rr) && b.reading(kofi, { col: c, row: rr }).element !== 'fire') flip = { col: c, row: rr }; }
  check('1.50 from the lamps he reads Fire, and a tile he could walk to reads something else', b.reading(kofi).element === 'fire' && !!flip, JSON.stringify(flip));
  check('1.50 a what-if reading changes nothing: he stays put and still remembers Fire', kofi.col === FC && kofi.row === FR && kofi.lastRead === 'fire' && b.readingMove(kofi, flip) !== 'spiritBoltFire');
  put(tayo, FC, FR + 3); b.activeUnit = kofi; b.mode = 'approach'; b.approach = { target: tayo, options: [flip], tile: flip, optionKeys: new Set() }; b.refreshStatus();
  const ap = b.statusText.text;
  const flipBolt = spells_of(b.readingMove(kofi, flip));
  check('1.50 the walk-then-attack preview names the bolt from the tile he will stand on', ap.includes(flipBolt + ' from there') && !ap.includes('Ember Bolt'), ap.replace(/\n/g, ' | '));
  check('1.50 and the cancel tag and the menu button name the bolt', b.pillName() === flipBolt);
  b.cancelMode(); b.mode = 'idle'; park(); put(kofi, FC, FR); b.activeUnit = kofi; b.refreshStatus(); b.updateMenu && b.updateMenu();
  check('1.50 in range, the preview names Ember Bolt and says it sets the target alight', (() => { put(tayo, FC, FR + 3); b.mode = 'attack'; b.pendingTarget = tayo; b.targetsInRange = [tayo]; b.refreshStatus(); return /Ember Bolt at/.test(b.statusText.text) && /alight/.test(b.statusText.text); })(), b.statusText.text.replace(/\n/g, ' | '));
  b.mode = 'idle'; b.pendingTarget = null;

  // ---------- a whole 4 v 4 enemy round does not break ----------
  park(); b.runEnemyTurn = Object.getPrototypeOf(b).runEnemyTurn.bind(b);
  put(kofi, 6, 8); put(sudeen, 3, 7); put(gaha, 5, 7); put(layra, 4, 8); put(rabdul, 3, 1); put(bull, 5, 1); put(archer, 4, 0); put(tayo, 4, 1);
  for (const e of [rabdul, tayo, bull, archer]) { b.activeUnit = e; e.hasActed = false; e.hasMoved = false; e.stepsUsed = 0; b.runEnemyTurn(); await sleep(700); await idle(); await sleep(900); await idle(); }
  check('all four enemies take a turn with no error', true);
  const realErr = errors.filter((e) => !e.includes('focus()'));
  check('no errors', realErr.length === 0, realErr.slice(0, 2).join(' | '));
  console.log(fails === 0 ? 'ALL PASSED' : fails + ' FAILED');
  process.exit(fails ? 1 : 0);
})();
