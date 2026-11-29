// 20.8 (Clash 2.0): Assist. A melee fighter next to a friend's clash can spend its turn to join it (the Engage row becomes
// Assist); the next beat its side scores 1 more, and if its side wins the meter moves a step further and the ally strikes
// the loser too (a double strike). One beat only; it lapses if the ally walks off. The AI uses it. Off: none of it.
// Run:  FABIEN_MAP=cavern FABIEN_BENCH= node n139.cjs
const { start, battle } = require('./boot.cjs');
const rules = require('../../src/data/engagement.json');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  [' + x + ']' : '')); if (!ok) fails++; };
(async () => {
  const { w, game, errors } = await start();
  const b = await battle(game); await sleep(600);
  const U = (id) => b.units.find((u) => u.id === id);
  const sudeen = U('h1'), gaha = U('h2'), tayo = U('e1'), bull = U('e2');
  let ends = 0; b.endTurn = () => { ends++; }; b.runEnemyTurn = () => {}; b.enemySecondWalk = false;
  b.time.removeAllEvents(); b.tweens.killAll(); await sleep(300); b.busy = false; b.watchStalls();
  let i = 0; for (const u of b.units) if (![sudeen, gaha, tayo, bull].includes(u)) b.placeUnit(u, i++ % 11, 0);
  // Sudeen locked with Tayo; Gaha beside Sudeen; the Bull beside Tayo (away from Gaha)
  const lock = async () => {
    for (let k = 0; k < 10; k++) {
      for (const u of [sudeen, tayo, gaha, bull]) { u.hp = u.maxHp; u.alive = true; u.engagedWith = null; u.engagement = null; u.hasActed = false; u.status = { ...(u.status || {}), offBalance: false }; if (u.view) u.view.setVisible(true); }
      b.placeUnit(sudeen, 5, 6); b.placeUnit(tayo, 5, 5); b.placeUnit(gaha, 4, 6); b.placeUnit(bull, 6, 4);
      b.activeUnit = sudeen; let done = false; b.busy = true;
      b.performEngage(sudeen, tayo, () => { done = true; b.busy = false; });
      const t = Date.now(); while (!done && Date.now() - t < 15000) await sleep(30);
      if (sudeen.engagedWith === tayo) { sudeen.engagement.track = 0; return true; }
    }
    return false;
  };
  const menuHas = (word) => [...(b.halves || []), ...(b.lowHalves || []), ...(b.slots || [])].some((x) => x && x.label && x.label.text === word && x.enabled);
  const gahaTurn = () => { b.activeUnit = gaha; gaha.hasActed = false; b.busy = false; b.cancelMode(); b.refreshButtons(); };

  w.__look2.setLook('clash2', false);
  check('Off: the clash opens', await lock());
  gahaTurn();
  check('Off: no Assist for Gaha beside the clash', !b.assistableClash(gaha) && !menuHas('Assist'));

  w.__look2.setLook('clash2', true);
  if (sudeen.engagedWith !== tayo) await lock();
  gahaTurn();
  check('On: Gaha beside Sudeen\'s clash can assist (the Engage row says Assist)', b.assistableClash(gaha) === sudeen && menuHas('Assist'));
  const far = U('h3'); b.activeUnit = far; far.hasActed = false; b.refreshButtons();
  check('a caster cannot (melee fighters only), nor anyone far away', !b.assistableClash(far));
  gahaTurn();
  ends = 0; b.onAssistButton();
  let t = Date.now(); while (b.busy && Date.now() - t < 5000) await sleep(30); await sleep(400);
  check('Assist spends his turn and marks the clash', gaha.hasActed && sudeen.engagement.assist && sudeen.engagement.assist.by === gaha && ends === 1);
  gahaTurn();
  check('one assist at a time (no second one on the same clash)', !b.assistableClash(gaha));

  // the next beat: Sudeen wins with Gaha beside him (dice set high for Sudeen, low for Tayo: varied numbers)
  const beatWith = async (sudeenWins) => {
    const real = w.Math.random; let n = 0; w.Math.random = () => { if (!/rollDice/.test(new Error().stack || '')) return real(); n++; if (n > 6) return real(); const hi = (n <= 3) === sudeenWins; return hi ? 0.95 + (n % 3) * 0.01 : 0.02 + (n % 3) * 0.01; }; // (only the dice: the actor's 3, then the holder's 3)
    let got = null; const db = b.duelBeat.bind(b); const pb = b.playBeat.bind(b); b.playBeat = (o, op, d) => { got = o; return pb(o, op, d); };
    b.activeUnit = sudeen; sudeen.hasActed = false; let done = false; b.busy = true;
    b.duelBeat(sudeen, 'guard', tayo, 'guard', false, false, () => { done = true; b.busy = false; });
    w.Math.random = real; b.playBeat = pb;
    const t0 = Date.now(); while (!done && Date.now() - t0 < 10000) await sleep(30);
    return got;
  };
  const tayoHp = tayo.hp, track0 = sudeen.engagement.track;
  let o = await beatWith(true);
  check('the assisted side scores 1 more in that beat', o && o.beat.actorParts.assist === rules.assist.bonus && o.beat.holderParts.assist === 0, o && JSON.stringify([o.beat.actorParts.assist, o.beat.holderParts.assist]));
  check('Sudeen wins it: the meter moves a step further', o && o.beat.winner === sudeen && o.beat.assisted && o.beat.shift >= 2, o && [o.beat.shift, o.beat.actorRoll, o.beat.holderRoll, o.beat.actorScore, o.beat.holderScore, o.beat.kind].join(' '));
  check('... and Gaha strikes Tayo too (the double strike)', o && o.assistHit && o.assistHit.by === gaha && o.assistHit.damage >= 1 && tayo.hp < tayoHp, o && o.assistHit && o.assistHit.damage);
  check('the assist is used up after one beat', !(sudeen.engagement && sudeen.engagement.assist));

  // the assisted side loses: no strike, used up all the same
  if (!(await lock())) check('lock again', false);
  gahaTurn(); b.onAssistButton(); t = Date.now(); while (b.busy && Date.now() - t < 5000) await sleep(30);
  const h2 = tayo.hp;
  o = await beatWith(false);
  check('the assisted side loses the beat: no double strike', o && o.beat.winner === tayo && !o.assistHit && tayo.hp === h2, o && (o.beat.winner && o.beat.winner.id));
  check('... and the assist is gone', !(sudeen.engagement && sudeen.engagement.assist));

  // it lapses if the ally walks off
  if (!(await lock())) check('lock again', false);
  gahaTurn(); b.onAssistButton(); t = Date.now(); while (b.busy && Date.now() - t < 5000) await sleep(30);
  b.placeUnit(gaha, 1, 9);
  o = await beatWith(true);
  check('an ally who walked off does not count', o && o.beat.actorParts.assist === 0 && !o.assistHit);

  // the AI assists: the Bull beside Tayo's clash, Tayo behind
  if (!(await lock())) check('lock again', false);
  b.placeUnit(bull, 6, 5); // beside Tayo
  sudeen.engagement.track = sudeen.engagement.first === sudeen ? 2 : -2; // Sudeen ahead: Tayo behind
  let assisted = null; b.events.once('clash2:assist', (e) => { assisted = e; });
  b.activeUnit = bull; bull.hasActed = false; b.busy = false;
  b.enemyAttack(bull);
  t = Date.now(); while (!assisted && Date.now() - t < 5000) await sleep(30);
  check('the AI joins its friend\'s clash when the friend is behind', assisted && assisted.by === bull && assisted.ally === tayo);
  w.__look2.setLook('clash2', false);
  const real = errors.filter((e) => !e.includes('focus()'));
  check('no page errors', real.length === 0, real.slice(0, 3).join(' | '));
  console.log(fails ? 'FAILED ' + fails : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})();
