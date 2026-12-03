// Leftovers batch, 3 Dec:
//   13.1  Hold: a fighter that ends its turn without acting keeps 30 charge; one that acted does not.
//   13.65 Gravity: a Slow doubled by Husk's Echo is Gravity; the roll decides Kneeling (no walking, defense 2 lower);
//         at the start of its turn it rolls to stand up; Gravity ends with its Slow; a plain Slow is never Gravity.
//   13.63 an enemy that could finish a foe this turn does not drink a heal first (unless close to falling).
//   6.68 / 6.40 his hit flash plays on a landed blow by the kind of attack; his shockwave ring under Tayo's Sonic Burst.
// Run with FABIEN_MAP=cavern FABIEN_BENCH= (all 8).
const { start, battle } = require('./boot.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  [' + x + ']' : '')); if (!ok) fails++; };
(async () => {
  const { w, game, errors } = await start();
  const b = await battle(game); await sleep(600);
  const G = w.__grid, St = w.__status;
  b.runEnemyTurn = () => {};
  b.enemySecondWalk = false;
  const put = (u, c, r) => { u.col = c; u.row = r; const p = G.tileToScreen(c, r); u.view.setPosition(p.x, p.y); };
  const far = [[10, 10], [9, 10], [10, 9], [0, 10], [0, 9], [1, 10], [10, 0], [9, 0], [10, 1], [8, 10]];
  b.units.forEach((o, i) => { put(o, ...far[i % far.length]); o.engagedWith = null; });
  const hero = b.units.find((u) => u.side === 'hero');
  const foe = b.units.find((u) => u.side === 'enemy' && u.spells && !u.spells.includes('callSpirit'));

  // 13.1 Hold
  const realStart = b.startTurn.bind(b); b.startTurn = () => {};
  b.busy = false; b.activeUnit = hero; hero.hasActed = false; hero.ct = 0;
  b.endTurn();
  check('13.1 ending a turn without acting keeps 30 charge', hero.ct === 30 && hero.heldTurn === b.turnCount, hero.ct);
  b.activeUnit = hero; hero.hasActed = true; hero.ct = 0;
  b.endTurn();
  check('13.1 a fighter that acted keeps nothing', hero.ct === 0, hero.ct);
  b.startTurn = realStart;

  // 13.65 Gravity
  check('13.65 the status helpers are there', !!(St && St.applySlow && St.rollGravity && St.isKneeling));
  St.applySlow(foe, 'slow', 1);
  check('13.65 a plain Slow is not Gravity', !St.hasGravity(foe));
  St.applySlow(foe, 'slow', 2);
  check('13.65 an echoed Slow is Gravity', St.hasGravity(foe));
  const fail = St.rollGravity(foe, () => 0); // dice all 1: 3 + the better defense, under 15
  check('13.65 a low roll: Kneeling', fail.kneeling === true && St.isKneeling(foe), JSON.stringify(fail));
  check('13.65 kneeling: it cannot walk', St.isPinned(foe));
  check('13.65 kneeling: defense 2 lower', St.statMod(foe, 'defense') <= -2, St.statMod(foe, 'defense'));
  b.refreshStatusTags(); b.cardOpen = true; b.refreshCard(foe, true);
  check('13.65 the card says Kneeling and what it does', b.cardLayer.list.some((o) => o.statusLine && /^Kneeling/.test(o.text)), b.cardLayer.list.filter((o) => o.statusLine).map((o) => o.text).join(' / '));
  b.cardOpen = false;
  b.activeUnit = foe; b.refreshButtons();
  check('13.65 its Move row says Kneeling', b.menuRows.some((r) => /^Kneeling/.test(r.label.text)) || !b.menuRows.some((r) => r.label.text === 'Move'), b.menuRows.map((r) => r.label.text).join('|'));
  const up = St.rollGravity(foe, () => 0.99); // dice all 6: 18 + defense
  check('13.65 a high roll: it stands up (still under Gravity)', up.kneeling === false && !St.isKneeling(foe) && St.hasGravity(foe), JSON.stringify(up));
  check('13.65 standing, it can walk again', !St.isPinned(foe));
  St.tickBuff(foe); St.tickBuff(foe);
  check('13.65 Gravity ends with its Slow', !St.hasGravity(foe) && !(foe.status && foe.status.hex));

  // 13.63 finish before healing
  put(hero, 4, 1); put(foe, 5, 1);
  hero.hp = 1; foe.hp = Math.round(foe.maxHp * 0.45);
  check('13.63 the foe could finish the hero this turn', b.canFinishFoe(foe));
  foe.bag = { sheaBalm: 1 };
  let healed = false; const realUse = b.useItem.bind(b);
  b.useItem = (...a) => { healed = true; return realUse(...a); };
  const realRun = b.runEnemyTurn; delete b.runEnemyTurn;
  b.enemyAttack = () => {}; b.enemyWrapUp = () => {};
  b.busy = false; b.activeUnit = foe; foe.hasActed = false; foe.engagedWith = null;
  Object.getPrototypeOf(b).runEnemyTurn.call(b);
  check('13.63 at 45% health with a kill in reach it does not heal first', !healed);
  foe.hp = Math.max(1, Math.round(foe.maxHp * 0.2)); healed = false; b.busy = false;
  Object.getPrototypeOf(b).runEnemyTurn.call(b);
  check('13.63 close to falling (20%) it heals', healed);
  b.useItem = realUse; b.runEnemyTurn = realRun || (() => {});
  await sleep(1200); b.busy = false;

  // 6.68 hit flashes, 6.40 the ring
  const SA = w.__fx;
  const tex = (k) => b.textures.exists('fx:' + k);
  check('6.68 the hit flashes are loaded', ['hit_slash_0', 'hit_blunt_1', 'hit_pierce_0'].every(tex));
  check('6.40 the shockwave ring is loaded', tex('sonic_ring'));
  const before = b.children.list.length;
  hero.hp = hero.maxHp; foe.hp = foe.maxHp;
  b.showImpact(hero, foe, { hit: true, damage: 5 }, 1, false);
  const flash = b.children.list.slice(before).find((o) => o.texture && /^fx:hit_/.test(o.texture.key));
  check('6.68 a landed blow plays his hit flash for its kind', !!flash, flash && flash.texture.key);
  const n0 = b.children.list.length;
  b.time.now; // (no-op: the clap draws through the scene)
  if (SA && SA.burstRing) SA.burstRing(b, 300, 300, 120);
  check('6.40 burstRing draws his ring', b.children.list.slice(n0).some((o) => o.texture && o.texture.key === 'fx:sonic_ring'));

  const real = errors.filter((e) => !e.includes('focus()'));
  check('no page errors', real.length === 0, real.slice(0, 3).join(' / '));
  console.log(fails ? 'FAILED ' + fails : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})();
