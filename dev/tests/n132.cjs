// 1.129: no turn stops after a cast (bot battles reported "stuck" turns after a Verse cast, 28 Nov).
// The cause was the test machine (8 battles at once fill its memory and every process stops together; the bot's
// real-seconds watch then said STUCK). This checks what a real player could meet, and the new safety net:
//   - taps on the board and every button during the cast change nothing, and the turn goes on after it
//   - the camera turning while the cast finishes
//   - a slow phone (every frame 300 ms): the cast still finishes, and the net does not cut it short
//   - the page hidden in the middle of a cast (frames stop): it finishes when the page is back
//   - the net: a turn left busy (a cast whose end never comes) or an AI turn left idle carries on by itself;
//     a player who can still act gets the menu back; a player thinking is never touched
// Run:  FABIEN_MAP=cavern FABIEN_BENCH= node n132.cjs
const { start, battle } = require('./boot.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  [' + x + ']' : '')); if (!ok) fails++; };
(async () => {
  const { game, errors } = await start();
  const b = await battle(game); await sleep(600);
  const U = (id) => b.units.find((u) => u.id === id);
  const layra = U('h3'), gaha = U('h2'), archer = U('e3');
  check('Layra, Gaha and the archer are in the battle', !!(layra && gaha && archer));
  let ends = 0; b.endTurn = () => { ends++; }; // (the turn never really moves on: each test counts its ends)
  b.runEnemyTurn = () => {}; b.enemyWrapUp = () => {}; b.enemySecondWalk = false;
  b.time.removeAllEvents(); b.tweens.killAll(); await sleep(300); b.busy = false;
  b.watchStalls(); // (removeAllEvents took the net's watch away too)
  const ready = (u) => { b.activeUnit = u; b.aiRanTurn = b.turnCount + ':' + u.id; /* (as if its AI had started the turn) */ u.hasActed = false; u.stepsUsed = 0; u.cooldowns = {}; u.mp = 99; b.busy = false; b.cancelMode(); };
  const waitFor = async (fn, ms) => { const t = Date.now(); while (!fn() && Date.now() - t < ms) await sleep(20); return fn(); };
  const playerCast = (caster, target, id) => { b.selectedSpell = id; b.pendingTarget = target; b.confirmSpell(); };

  // ---------- taps during the cast ----------
  ready(layra);
  playerCast(layra, gaha, 'fury');
  check('the cast has started (busy)', b.busy === true);
  await sleep(150);
  b.handleTap(gaha.col, gaha.row); b.handleTap(archer.col, archer.row); b.handleTap(-3, -3);
  b.onAttackButton(); b.onSpellButton(); b.onMoveButton(); b.onItemsButton(); b.onEndButton(); b.toggleWholeBoard(); b.rotateCamera(1);
  await sleep(300);
  b.handleTap(layra.col, layra.row + 1); b.onEndButton();
  check('taps during the cast do not end her turn or change the mode', ends === 0 && b.mode === 'idle' && !b.rotating, ends + ' ' + b.mode);
  check('the cast finishes by itself', await waitFor(() => !b.busy, 4000));
  check('Gaha has Fury', !!(gaha.status && gaha.status.buff && gaha.status.buff.id === 'fury'), JSON.stringify(gaha.status && gaha.status.buff && gaha.status.buff.id));
  check('after it, it is still her turn and she has acted (she can walk or end)', b.activeUnit === layra && layra.hasActed && ends === 0);
  b.onEndButton();
  check('End turn works after the cast', ends === 1, ends);

  // ---------- the camera turns while the cast finishes ----------
  ends = 0; ready(layra); gaha.status.buff = null;
  b.rotateCamera(1); // (the board turn starts first, then the cast: it finishes in the middle of the cast)
  check('the camera starts turning', b.rotating === true);
  playerCast(layra, gaha, 'fury');
  check('the cast finishes while the camera turns', await waitFor(() => !b.busy && !b.rotating, 4000), 'busy ' + b.busy + ' rotating ' + b.rotating);
  await sleep(200);
  check('the turn is still hers and nothing ended it', b.activeUnit === layra && ends === 0);
  b.rotateCamera(-1); await waitFor(() => !b.rotating, 3000);

  // ---------- a slow phone: every frame 300 ms ----------
  const L = game.loop, cb = L.callback; let cost = 0;
  L.callback = (t, d) => { const e = Date.now() + cost; while (Date.now() < e); return cb(t, d); };
  ready(archer); let done = false; const rescues0 = b.stall.recovered;
  cost = 300; await sleep(700);
  b.busy = true; b.castSpell(archer, archer, 'poisonWeapon', () => { done = true; b.busy = false; });
  const t0 = Date.now();
  check('on a slow phone the cast still finishes', await waitFor(() => done, 40000), (Date.now() - t0) + ' ms real');
  check('... and the safety net did not cut it short', b.stall.recovered === rescues0, b.stall.recovered);
  cost = 0; await sleep(500);

  // ---------- the page hidden in the middle of a cast ----------
  ready(layra); gaha.status.buff = null; done = false;
  b.busy = true; b.castSpell(layra, gaha, 'fury', () => { done = true; b.busy = false; });
  await sleep(300);
  game.onHidden(); game.loop.sleep(); // (the player switches app or tab: the browser sends no more frames; jsdom would, so they are stopped here)
  await sleep(2500);
  check('hidden: nothing moves, nothing is cut short', !done && b.stall.recovered === rescues0);
  game.loop.wake(); game.onVisible();
  check('back on the page: the cast finishes', await waitFor(() => done, 4000));

  // ---------- the safety net ----------
  b.stallBusyMs = 3000; b.stallIdleMs = 2000; // (shorter here; in the game 20 s busy and 6 s idle, about twice the longest real action)
  // an AI cast whose end never comes
  ends = 0; ready(archer); b.busy = true; // (as if the cast's last timer was lost)
  check('an AI turn left busy carries on by itself', await waitFor(() => ends === 1, 8000), ends);
  check('... busy is let go and the warning says why', !b.busy && errors.some((e) => e.includes('safety net carries on') && e.includes('busy')));
  // an AI turn standing idle with nothing to come
  ends = 0; ready(archer); archer.hasActed = true;
  check('an AI turn left idle ends by itself', await waitFor(() => ends === 1, 8000), ends);
  // a player's cast whose end never comes: she can still walk, so the menu comes back
  ends = 0; ready(layra); layra.hasActed = true; b.busy = true;
  check('a player turn left busy: busy is let go', await waitFor(() => !b.busy, 8000));
  check('... her turn is not taken from her (she can still walk)', ends === 0 && b.activeUnit === layra && b.stepsLeft(layra) > 0);
  b.onEndButton();
  check('... and End turn works', ends === 1, ends);
  // nothing left to do: the turn ends
  ends = 0; ready(layra); layra.hasActed = true; layra.stepsUsed = 99; b.busy = true;
  check('a player turn left busy with nothing left to do ends', await waitFor(() => ends === 1, 8000), ends);
  // an AI turn whose AI never started (tests switch the AI off) is left alone
  ends = 0; ready(archer); b.aiRanTurn = null; archer.hasActed = true;
  await sleep(3500);
  check('an AI turn whose AI never ran is not ended by the net', ends === 0, ends);
  // a player thinking is never touched
  ends = 0; ready(layra); const before = b.stall.recovered;
  await sleep(4500);
  check('a player thinking for a long time is left alone', ends === 0 && b.stall.recovered === before);
  // a cut-in that never ends
  ends = 0; ready(archer); b.inCinematic = true;
  check('a cut-in that never ends is closed and the AI turn goes on', await waitFor(() => ends === 1 && !b.inCinematic, 8000), ends + ' ' + b.inCinematic);

  const real = errors.filter((e) => !e.includes('focus()') && !e.includes('safety net carries on'));
  check('no other page errors', real.length === 0, real.slice(0, 3).join(' | '));
  console.log(fails ? 'FAILED ' + fails : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})();
