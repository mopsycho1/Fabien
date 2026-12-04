// Slopes and half steps (roadmap 12.1 to 12.3, 4 Dec), on Hidden Cavern: Layered.
//   12.1 ramps: a ramp's height is its middle; its highlight lies on the slope; a tap on its tilted top picks it.
//   12.2 half steps: walking up a ramp or a half step costs 1, a jump up a whole level costs 2; pushes count no fall
//        down a ramp; an archer 2 levels up reaches a tile further; the enemy AI walks with the same costs.
//   12.3 the layout: six ramps (rows 3 and 7) and four half steps by the high corners.
// Run with FABIEN_MAP=cavern FABIEN_BENCH= (all 8).
const { start, battle } = require('./boot.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  [' + x + ']' : '')); if (!ok) fails++; };
(async () => {
  const { w, game, errors } = await start();
  const b = await battle(game); await sleep(600);
  const G = w.__grid, C = w.__combat, M = w.__move, AI = w.__ai, St = w.__status;
  b.runEnemyTurn = () => {};
  b.enemySecondWalk = false;
  const put = (u, c, r) => { u.col = c; u.row = r; const p = G.tileToScreen(c, r); u.view.setPosition(p.x, p.y); };
  const far = [[10, 10], [9, 10], [10, 9], [0, 10], [0, 9], [1, 10], [10, 0], [9, 0], [10, 1], [8, 10]];
  b.units.forEach((o, i) => { put(o, ...far[i % far.length]); o.engagedWith = null; });
  const T = (col, row) => ({ col, row });
  const none = () => false;

  // Classic keeps flat ground and the old rules (a jump up costs 1, no extra reach): only that is checked there
  if (b.mapName !== 'cavern') {
    check('Classic: no slopes, a step up a level costs 1', !G.slopeMap() && G.stepCost(T(4, 3), T(4, 2)) === 1, b.mapName);
    const real = errors.filter((e) => !/focus\(\) method/.test(e));
    check('no page errors', real.length === 0, real.slice(0, 2).join(' | '));
    console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
    process.exit(fails ? 1 : 0);
  }

  // ---- 12.3 the layout ----
  check('12.3 the layered cavern has slopes', G.slopeMap());
  const ramps = [[2, 3], [5, 3], [8, 3], [2, 7], [5, 7], [8, 7]];
  check('12.3 six ramps at 1.5, rising toward the start terraces', ramps.every(([c, r]) => G.getHeight(c, r) === 1.5 && G.slopeOf(c, r) && G.slopeOf(c, r)[1] === (r < 5 ? -1 : 1)));
  check('12.3 four half steps at 2.5 by the high corners', [[2, 1], [8, 1], [2, 9], [8, 9]].every(([c, r]) => G.getHeight(c, r) === 2.5 && !G.slopeOf(c, r)));

  // ---- 12.1 ramp shape ----
  check('12.1 a ramp joins level 1 (low edge) and level 2 (high edge)', G.edgeHeight(5, 3, 0, 1) === 1 && G.edgeHeight(5, 3, 0, -1) === 2 && G.edgeHeight(5, 3, 1, 0) === 1.5);
  { const pts = G.tileTopPoints(5, 3); const flat = G.tileTopPoints(4, 3); const ys = pts.map((p) => Math.round(p.y)); const fys = flat.map((p) => Math.round(p.y));
    // a flat tile's left and right corners are level; a ramp's top is tilted (two corners raised half a level, two lowered)
    check('12.1 a flat tile\'s corners are level, a ramp\'s lie on its slope', fys[1] === fys[3] && pts.some((p, i) => Math.abs((p.y - G.tileToScreen(5, 3).y) - (flat[i].y - G.tileToScreen(4, 3).y)) > 10), ys.join(','));
    // a tap on the raised corner of the ramp picks the ramp
    const hi = pts.reduce((a, p) => (p.y < a.y ? p : a)); const mid = G.tileToScreen(5, 3);
    const t = G.screenToTile(mid.x + (hi.x - mid.x) * 0.7, mid.y + (hi.y - mid.y) * 0.7);
    check('12.1 a tap on the ramp\'s raised top picks the ramp', t.col === 5 && t.row === 3, t.col + ',' + t.row);
  }

  // ---- 12.2 climbing ----
  // The rule is checked with a jump cost of 2 (it is built and switchable); the game's own value is terrain.json
  // slopes.jumpCost, 1 for now (2 swung the bot battles, 12.4). It goes back at the end.
  G.setJumpCost(2);
  check('12.2 up a ramp from its foot: no climb', G.stepUp(T(5, 4), T(5, 3)) === 0 && G.stepUp(T(5, 3), T(5, 2)) === 0);
  check('12.2 onto a ramp from its side: half a level, costs 1', G.stepUp(T(4, 3), T(5, 3)) === 0.5 && G.stepCost(T(4, 3), T(5, 3)) === 1);
  check('12.2 a jump up a whole level costs 2, stepping down 1', G.stepCost(T(4, 3), T(4, 2)) === 2 && G.stepCost(T(4, 2), T(4, 3)) === 1);
  check('12.2 half steps: terrace 2 to 2.5 to the corner 3, 1 each', G.stepCost(T(2, 2), T(2, 1)) === 1 && G.stepCost(T(2, 1), T(1, 1)) === 1);
  const rules = { climb: 1, fly: false };
  { const one = M.getReachableTiles(4, 3, 1, none, rules).map((t) => t.col + ',' + t.row);
    const two = M.getReachableTiles(4, 3, 2, none, rules).map((t) => t.col + ',' + t.row);
    check('12.2 with 1 step: onto the ramp beside it yes, the jump up to the terrace no', one.includes('5,3') && !one.includes('4,2'), one.join(' '));
    check('12.2 with 2 steps: the jump is in reach, and the terrace by the ramp too', two.includes('4,2') && two.includes('5,2'), two.join(' '));
    const path = M.getPath(4, 3, 5, 2, 2, none, rules);
    check('12.2 the path to the terrace goes up the ramp (cost 2)', path.length === 2 && path[0].col === 5 && path[0].row === 3 && M.pathCost(T(4, 3), path, rules) === 2, JSON.stringify(path));
    check('12.2 a flier pays 1 a step', M.pathCost(T(4, 3), [T(4, 2)], { climb: Infinity, fly: true }) === 1);
  }

  // ---- 12.2 a hero's walk spends the cost ----
  const gaha = b.units.find((u) => u.id === 'h2');
  for (const u of b.units) { u.hasActed = false; u.hasMoved = false; u.stepsUsed = 0; }
  put(gaha, 4, 3); b.activeUnit = gaha; b.busy = false; b.cancelMode(); b.refreshButtons();
  const move0 = b.stepsLeft(gaha);
  b.onMoveButton(); b.handleTap(4, 2);
  { const t = Date.now(); while ((b.busy || gaha.row !== 2) && Date.now() - t < 6000) await sleep(20); }
  check('12.2 Gaha jumping up to the terrace spends 2 steps', gaha.row === 2 && b.stepsLeft(gaha) === move0 - 2, move0 + ' to ' + b.stepsLeft(gaha));
  b.undoMove && b.undoMove();
  G.setTileSlopes(b.mapData.slopes); // (back to the game's own jump cost)
  check('12.2 the game\'s jump cost is terrain.json slopes.jumpCost (1 for now, 12.4)', G.stepCost(T(4, 3), T(4, 2)) === 1);

  // ---- 12.2 pushes and falls ----
  const tayo = b.units.find((u) => u.id === 'e1');
  for (const u of b.units) { u.engagedWith = null; }
  put(gaha, 5, 1); put(tayo, 5, 2);
  { const plan = b.pushPlan(tayo, gaha, 1);
    check('12.2 pushed down a ramp: no fall (it slides on, the downhill push)', !plan.held && plan.path.length >= 1 && plan.path[0].row === 3 && plan.levels === 0, JSON.stringify(plan.path) + ' levels ' + plan.levels); }
  put(gaha, 4, 1); put(tayo, 4, 2);
  { const plan = b.pushPlan(tayo, gaha, 1);
    check('12.2 pushed off the terrace edge: a fall (1 level, then on into the pool)', plan.path.length >= 1 && plan.levels >= 1, JSON.stringify(plan.path) + ' levels ' + plan.levels); }
  put(gaha, ...far[0]); put(tayo, ...far[1]);

  // ---- 12.2 high ground reaches further ----
  const archer = b.units.find((u) => u.id === 'e3');
  archer.weapon = 'bow';
  put(archer, 1, 0); // the high corner, level 3
  const low = { col: 4, row: 3 }; // the low path, level 1: 2 levels under her, 6 tiles away
  const d = C.distance(archer, low);
  check('12.2 an archer 2 levels up reaches a tile further', C.highReach(archer, low) === 1 && d === archer.range + 1 && C.hasClearShot(archer, low) && C.inReach(archer, low), 'range ' + archer.range + ' dist ' + d);
  put(archer, 4, 3);
  check('12.2 level with the target: no extra reach', C.highReach(archer, { col: 4, row: 2 }) === 0 && C.highReach(archer, { col: 6, row: 3 }) === 0);
  put(archer, ...far[2]);

  // ---- 12.2 the enemy AI walks with the new costs ----
  // Tayo at (3,3), level 1, with 3 steps; Gaha at (5,1) on the terrace. Up the ramp (4,3) (5,3) (5,2) costs 3 and stands
  // next to him; jumping straight up at (3,2) costs 2 and leaves him 2 tiles away.
  for (const u of b.units) { u.engagedWith = null; u.alive = u === tayo || u === gaha; }
  put(tayo, 3, 3); put(gaha, 5, 1);
  const move0t = tayo.move; tayo.move = 3; tayo.stepsUsed = 0;
  const steps = St.moveOf(tayo);
  const pick = AI.chooseMoveTile(tayo, b.units);
  tayo.move = move0t;
  check('12.2 the AI walks up the ramp to reach a foe on the terrace (move ' + steps + ')', pick && C.distance(pick, gaha) === 1, pick && pick.col + ',' + pick.row);
  for (const u of b.units) u.alive = true;

  const real = errors.filter((e) => !/focus\(\) method/.test(e));
  check('no page errors', real.length === 0, real.slice(0, 2).join(' | '));
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL crash', e); process.exit(2); });
