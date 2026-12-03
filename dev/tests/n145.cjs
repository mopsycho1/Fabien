// HUD polish (roadmap 18.40 to 18.43, Suleiman 16 Nov), on the canvas HUD the tests read:
//   18.43 Dig up is a main row of its own (his emblem) next to a pot, and gone from the Items list; Kofi has a Summon row
//         (his emblem) that chooses Call Spirit.
//   18.42 the clash meter over a locked pair shows only while one of the two has the turn.
//   18.41 the status icons over a head fade out on a fighter that is not acting, tapped or a target; they stay on the active one.
//   18.40 the open unit card lists each status with its turns left and one plain line (conditions.json "describe").
// Run with FABIEN_MAP=cavern FABIEN_BENCH= (all 8, Kofi among the heroes).
const { start, battle } = require('./boot.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  [' + x + ']' : '')); if (!ok) fails++; };
const conditions = require('../../src/data/conditions.json');
(async () => {
  const { w, game, errors } = await start();
  const b = await battle(game); await sleep(600);
  const G = w.__grid;
  b.runEnemyTurn = () => {}; b.endTurn = () => {};
  b.enemySecondWalk = false;
  const put = (u, c, r) => { u.col = c; u.row = r; const p = G.tileToScreen(c, r); u.view.setPosition(p.x, p.y); };
  const far = [[10, 10], [9, 10], [10, 9], [0, 10], [0, 9], [1, 10], [10, 0], [9, 0], [10, 1], [8, 10]];
  b.units.forEach((o, i) => { put(o, ...far[i % far.length]); o.engagedWith = null; });
  const shown = () => b.menuRows.map((r) => r.label.text.split('  ')[0]);

  // 18.43: Dig up
  const hero = b.units.find((u) => u.side === 'hero' && u.id !== 'h4');
  const pot = b.sites.find((s) => s.prop === 'pots') || b.sites[0];
  pot.dug = false; pot.items = ['sheaBalm'];
  put(hero, pot.col + 1, pot.row);
  hero.hasActed = false; hero.hasMoved = false; hero.stepsUsed = 0;
  b.busy = false; b.cancelMode(); b.activeUnit = hero; b.refreshButtons();
  check('18.43 next to a pot the main menu has a Dig up row', shown().includes('Dig up'), shown().join(' | '));
  check('18.43 the Dig up row wears his emblem', b.digRow.emblem === 'digup', b.digRow.emblem);
  check('18.43 Dig up is no longer in the Items list', !b.itemMenu(hero).some((e) => /Dig up/.test(e.label)));
  const had = (hero.bag && hero.bag.sheaBalm) || 0;
  b.digRow.onTap(); await sleep(1000);
  check('18.43 tapping Dig up digs (the balm is in the bag)', ((hero.bag && hero.bag.sheaBalm) || 0) === had + 1, JSON.stringify(hero.bag));
  put(hero, ...far[0]); b.busy = false; hero.hasActed = false; b.cancelMode(); b.refreshButtons();
  check('18.43 away from a pot there is no Dig up row', !shown().includes('Dig up'), shown().join(' | '));

  // 18.43: Summon (Kofi)
  const kofi = b.units.find((u) => u.spells && u.spells.includes('callSpirit'));
  check('18.43 Kofi is on the board', !!kofi);
  if (kofi) {
    put(kofi, 2, 2); kofi.hasActed = false; kofi.hasMoved = false; kofi.mp = kofi.maxMp; if (kofi.status && kofi.status.cooldowns) kofi.status.cooldowns = {};
    b.busy = false; b.cancelMode(); b.activeUnit = kofi; b.refreshButtons();
    check('18.43 Kofi has a Summon row with his emblem', shown().includes('Summon') && b.summonRow.emblem === 'summon', shown().join(' | '));
    check('18.43 Summon is ready on his turn', b.summonRow.enabled === true);
    b.summonRow.onTap();
    check('18.43 tapping Summon chooses Call Spirit', b.selectedSpell === 'callSpirit', b.selectedSpell);
    b.cancelMode();
  }
  check('18.43 a fighter without Call Spirit has no Summon row', (() => { b.activeUnit = hero; b.refreshButtons(); return !shown().includes('Summon'); })());

  // 18.42: the clash meter only on the turn of one of the two
  const foe = b.units.find((u) => u.side === 'enemy');
  const other = b.units.find((u) => u.side === 'hero' && u !== hero && u !== kofi);
  put(hero, 4, 1); put(foe, 5, 1);
  hero.engagedWith = foe; foe.engagedWith = hero;
  b.activeUnit = hero; b.refreshEngagementMarks();
  const meter = () => b.engageMarks.find((m) => m.pair);
  check('18.42 the meter is drawn for the pair', !!meter());
  check('18.42 it shows on the turn of one of the two', meter() && meter().visible === true);
  b.activeUnit = other; b.showClashMeters();
  check('18.42 it hides on another fighter\'s turn', meter() && meter().visible === false);
  b.activeUnit = foe; b.showClashMeters();
  check('18.42 it shows again on the foe\'s turn', meter() && meter().visible === true);
  hero.engagedWith = null; foe.engagedWith = null; b.refreshEngagementMarks();

  // 18.41 and 18.40: a poisoned foe
  put(hero, 4, 1); put(foe, 8, 8);
  w.__status = w.__status || null;
  foe.status = foe.status || { offBalance: false, buff: null, hex: null, cooldowns: {}, exposed: null };
  foe.status.poison = { id: 'poisonArrow', turnsLeft: 3, damage: 3 };
  b.activeUnit = hero; b.viewing = null; b.refreshStatusTags();
  foe.plateUntil = 0; foe.plateHold = false;
  await sleep(900);
  check('18.41 the icons over a fighter that is not acting fade out', foe.tagRow.alpha < 0.1, foe.tagRow.alpha);
  check('18.41 (its icons are still built, for the card and the tests)', foe.tagRow.list.length > 0, foe.tagRow.list.length);
  check('18.41 the active fighter keeps its icons', hero.tagRow.alpha > 0.9, hero.tagRow.alpha);
  b.inspect(foe); await sleep(600);
  check('18.41 a tapped fighter shows its icons', foe.tagRow.alpha > 0.9, foe.tagRow.alpha);

  // 18.40
  check('18.40 every description has a name and a line', Object.entries(conditions.describe).filter(([k]) => k !== 'note').every(([, v]) => v.name && v.text && !/—/.test(v.text)));
  b.cardOpen = true; b.refreshCard(foe, true);
  const lines = b.cardLayer.list.filter((o) => o.statusLine).map((o) => o.text);
  check('18.40 the open card lists Poison with its turns and what it does', lines.some((t) => /^Poison \(3 turns\): Loses health/.test(t)), lines.join(' / '));
  const d = b.cardData(foe, true);
  check('18.40 the HTML card gets the same lines', d.statuses && d.statuses.some((s) => /^Poison/.test(s.line)), JSON.stringify(d.statuses));
  b.cardOpen = false; b.refreshCard(foe, true);
  check('18.40 the closed card has no lines', !b.cardLayer.list.some((o) => o.statusLine));

  const real = errors.filter((e) => !e.includes('focus()'));
  check('no page errors', real.length === 0, real.slice(0, 3).join(' / '));
  console.log(fails ? 'FAILED ' + fails : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})();
