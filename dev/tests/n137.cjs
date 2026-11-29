// 20.6 (Clash 2.0): tells. On a player's turn in a clash with a computer's fighter, it decides its answer at the start of
// the turn and leans into it (pose, lean, a glow in the stance's colour); the beat uses that answer. How often the tell is
// honest goes by its play style (aiStyles.json tellHonest); a bluff shows the stance whose counter its real choice beats.
// Off: no tell, the answer is picked when the player picks, as before.
// Run:  FABIEN_MAP=cavern FABIEN_BENCH= node n137.cjs
const { start, battle } = require('./boot.cjs');
const styles = require('../../src/data/aiStyles.json');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  [' + x + ']' : '')); if (!ok) fails++; };
(async () => {
  const { w, game, errors } = await start();
  const b = await battle(game); await sleep(600);
  const C2 = w.__clash2;
  const U = (id) => b.units.find((u) => u.id === id);
  const sudeen = U('h1'), tayo = U('e1');
  b.endTurn = () => {}; b.runEnemyTurn = () => {}; b.enemyWrapUp = () => {}; b.enemySecondWalk = false;
  b.time.removeAllEvents(); b.tweens.killAll(); await sleep(300); b.busy = false; b.watchStalls();
  let i = 0; for (const u of b.units) if (u !== sudeen && u !== tayo) b.placeUnit(u, i++ % 11, 0);
  const lock = async () => {
    for (let k = 0; k < 8; k++) {
      for (const u of [sudeen, tayo]) { u.hp = u.maxHp; u.engagedWith = null; u.engagement = null; u.status = { ...(u.status || {}), offBalance: false }; }
      b.placeUnit(sudeen, 5, 6); b.placeUnit(tayo, 5, 5);
      b.activeUnit = sudeen; sudeen.hasActed = false; let done = false; b.busy = true;
      b.performEngage(sudeen, tayo, () => { done = true; b.busy = false; });
      const t = Date.now(); while (!done && Date.now() - t < 15000) await sleep(30);
      if (sudeen.engagedWith === tayo) return true;
    }
    return false;
  };
  // Sudeen's turn starts (a real startTurn: he is next)
  const heroTurn = async () => { for (const u of b.units) u.ct = 0; sudeen.ct = 1000; sudeen.hasActed = false; b.busy = false; b.startTurn(); await sleep(500); };

  check('the bluff map: a Guard hides behind Slip, a Press behind Guard, a Slip behind Press', C2.bluffFor('guard') === 'slip' && C2.bluffFor('press') === 'guard' && C2.bluffFor('slip') === 'press');
  w.__look2.setLook('clash2', false);
  check('Off: the clash opens', await lock());
  await heroTurn();
  check('Off: no tell at the start of his turn', !(sudeen.engagement && sudeen.engagement.tell), JSON.stringify(sudeen.engagement && sudeen.engagement.tell && sudeen.engagement.tell.shown));

  w.__look2.setLook('clash2', true);
  if (sudeen.engagedWith !== tayo) await lock();
  const tells = []; b.events.on('clash2:tell', (t) => tells.push(t));
  await heroTurn();
  const tell = tayo.engagement && tayo.engagement.tell;
  check('On: Tayo plans his answer at the start of Sudeen\'s turn', !!tell && tells.length === 1 && ['press', 'guard', 'slip'].includes(tell.stance), tell && tell.stance + ' shown ' + tell.shown);
  check('... and shows it: a glow at his feet', !!(tell && tell.glow && tell.glow.active && tayo.view.list.includes(tell.glow)));
  await sleep(500);
  const poseFor = { press: 'windup', guard: 'guard', slip: 'ready' };
  check('... and his pose leans into the shown stance', tell && tayo.heldPose === poseFor[tell.shown], tell && tayo.heldPose + ' for ' + tell.shown);
  // the beat uses the planned answer
  let used = null; const db = b.duelBeat.bind(b); b.duelBeat = (a, st, h, hs, ...r) => { used = hs; return db(a, st, h, hs, ...r); };
  const plan = tell && tell.stance;
  b.onStance('guard');
  let t = Date.now(); while (b.busy && Date.now() - t < 8000) await sleep(30);
  b.duelBeat = db;
  check('the beat uses the answer he planned', used === plan, used + ' vs ' + plan);
  check('the tell is used up and its glow gone', !(tayo.engagement && tayo.engagement.tell) && !(tell.glow && tell.glow.active));
  check('it is counted (shown, honest)', b.tellStats.shown === 1 && b.tellStats.honest === (tell.honest ? 1 : 0), JSON.stringify(b.tellStats));
  check('a tell is honest when it shows its answer, a bluff otherwise', tell.honest ? tell.shown === tell.stance : tell.shown === C2.bluffFor(tell.stance));

  // honesty by play style: many tells, drawn with the real chance
  if (sudeen.engagedWith !== tayo) await lock();
  for (const style of ['aggressive', 'protector', 'support', 'skirmisher']) {
    tayo.aiStyle = style; let honest = 0; const n = 600;
    for (let k = 0; k < n; k++) { const tl = C2.planTell(b, sudeen, tayo, { random: Math.random }); if (tl.honest) honest++; if (tl.glow) tl.glow.destroy(); tayo.engagement.tell = null; }
    const want = styles.styles[style].tellHonest;
    check(style + ': honest about ' + Math.round(want * 100) + '% of the time', Math.abs(honest / n - want) < 0.06, Math.round((honest / n) * 100) + '%');
  }
  tayo.aiStyle = undefined;
  // the tell goes with the turn
  if (sudeen.engagedWith !== tayo) await lock();
  await heroTurn();
  const g = tayo.engagement && tayo.engagement.tell && tayo.engagement.tell.glow;
  b.turnCount++; await sleep(500);
  check('a tell not used goes when the turn ends (no glow left)', g && !g.active);
  w.__look2.setLook('clash2', false);
  const real = errors.filter((e) => !e.includes('focus()'));
  check('no page errors', real.length === 0, real.slice(0, 3).join(' | '));
  console.log(fails ? 'FAILED ' + fails : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})();
