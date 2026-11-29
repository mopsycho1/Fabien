// Records moves as GIFs at game speed, in a real browser (size ruler check, roadmap 18.2;
// asked for 13 Nov). Each move is staged on the cavern board, played through the game's own
// buttons, and filmed straight off the game's canvas, frame by frame with the real time of
// each frame, so the GIF plays at the speed the player sees.
// Run with the preview up (npx vite build, then npx vite preview --port 4173):
//   node dev/browser/gifs.cjs <out dir> [phone|desktop] [name,name...]
// It writes <name>.gif and <name>_strip.jpg (every 3rd frame side by side, for a quick look),
// and prints, per move, the biggest sideways jump of the feet between two frames.
// Needs the tools Python for putting the GIF together (~/.fabien-tools/venv/bin/python).
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { openBattle } = require('./lib/play.cjs');

// The moves. "set" runs inside the page and stages the board, then starts the move.
// Tiles are on the flat walkway along the near wall of the cavern (row 7), so nothing hides the figures.
// who and foe are unit ids from units.json (h1 Sudeen, h2 Gaha, h3 Layra, e1 Tayo, e2 the bull,
// e3 the archer, e4 Rabdul). One of:
//   skill  : a hero's skill id from spells.json, chosen and confirmed as the player would
//   cast   : any unit's skill id, cast straight at "foe" (or at the tile "tile")
//   attack : a plain attack
//   js     : anything else, as code run in the page with b (the scene), who, foe and done
// verse puts a Verse on "who" first; before is code run after staging (to set a status).
const MOVES = {
  sonic_throw: { who: 'h2', verse: 'swiftness', at: [2, 7], foe: 'e1', foeAt: [6, 7], skill: 'sonicJavelin' },
  sonic_whirl: { who: 'h2', verse: 'swiftness', at: [3, 7], foe: 'e1', foeAt: [5, 7], skill: 'sonicJavelin' },
  sonic_sweep: { who: 'h2', verse: 'swiftness', at: [2, 7], foe: 'e1', foeAt: [5, 7], skill: 'sonicJavelin', before: 'foe.status.offBalance = true;' },
  shield_ram: { who: 'h1', verse: 'stone', at: [2, 7], foe: 'e1', foeAt: [5, 7], skill: 'shieldRam' },
  furious_charge: { who: 'h1', verse: 'fury', at: [2, 7], foe: 'e1', foeAt: [5, 7], skill: 'furyCharge' },
  tayo_punch: { who: 'e1', at: [4, 7], foe: 'h2', foeAt: [3, 7], attack: true },
  tayo_earth_drive: { who: 'e1', at: [4, 7], foe: 'h2', foeAt: [3, 7], cast: 'earthDrive' },
  gaha_melee: { who: 'h2', at: [3, 7], foe: 'e1', foeAt: [4, 7], attack: true }, // his drawn wind-up (18.29), then the thrust
  gaha_lunge: { who: 'h2', at: [2, 7], foe: 'e1', foeAt: [6, 7], skill: 'lunge' }, // the leap, the dust, the thrust and the impact (6.72)
  gaha_spear_throw: { who: 'h2', at: [2, 7], foe: 'e1', foeAt: [6, 7], skill: 'spearThrow' }, // his drawn wind-up and release (15 Nov)
  // Gaha's other key moves (6.102, the 3D Gaha with GAME_URL=...?gfx=2 against the drawn one): walk, hurt, dodge, a knockback fall
  gaha_walk: { who: 'h2', at: [2, 7], foe: 'e1', foeAt: [8, 4], js: "b.moveUnit(who, 6, 7, () => setTimeout(done, 400));" },
  gaha_hurt: { who: 'h2', at: [3, 7], foe: 'e1', foeAt: [5, 7], js: "b.showPose(who, 'hurt', -1); setTimeout(() => { b.showStanding(who); setTimeout(done, 400); }, 750);" },
  gaha_dodge: { who: 'h2', at: [3, 7], foe: 'e1', foeAt: [5, 7], js: "b.showPose(who, 'dodge', -1); setTimeout(() => { b.showStanding(who); setTimeout(done, 400); }, 750);" },
  gaha_fall: { who: 'h2', at: [3, 7], foe: 'e1', foeAt: [2, 7], js: "b.showPose(who, 'hurt', -1); setTimeout(() => { who.col = 5; b.knockBack(who, { from: { col: 3, row: 7 }, path: [{ col: 4, row: 7 }, { col: 5, row: 7 }] }, 1); setTimeout(done, 2600); }, 250);" },
  sudeen_melee: { who: 'h1', at: [3, 7], foe: 'e1', foeAt: [4, 7], attack: true }, // the code lean-back (18.29)
  alagara_melee: { who: 'h5', at: [3, 7], foe: 'e1', foeAt: [4, 7], attack: true }, // his own drawn slash (photo 1768) stays
  alagara_claim_spirit: { who: 'h5', at: [3, 7], foe: 'e2', foeAt: [8, 7], js: "b.addSpirit(foe, 'ember', { col: 5, row: 7 }, true); setTimeout(() => b.castSpell(who, { col: 5, row: 7 }, 'claim', done), 600);" }, // Claim from a foe's spirit: its light streams into him (10.56)
  gadara_passage_1: { who: 'e5', at: [4, 7], foe: 'h2', foeAt: [3, 7], js: "who.mask = 3; who.passaged = false; b.castSpell(who, { passengers: [foe], col: who.col, row: who.row }, 'shadowPassage', () => setTimeout(done, 600));" }, // Shadow Passage on 1 foe: the Swirling Shadow Cloak takes both (10.57)
  gadara_passage_2: { who: 'e5', at: [4, 7], foe: 'h2', foeAt: [3, 7], js: "const f2 = b.units.find((u) => u.id === 'h3'); b.placeUnit(f2, 4, 6); who.mask = 3; who.passaged = false; b.castSpell(who, { passengers: [foe, f2], col: who.col, row: who.row }, 'shadowPassage', () => setTimeout(done, 600));" }, // Shadow Passage on 2 foes (10.57)
  rabdul_melee: { who: 'e4', at: [4, 7], foe: 'h2', foeAt: [3, 7], attack: true },
  bull_melee: { who: 'e2', at: [4, 7], foe: 'h2', foeAt: [3, 7], attack: true },
  archer_shot: { who: 'e3', at: [6, 7], foe: 'h2', foeAt: [2, 7], attack: true },
  archer_shot_away: { who: 'e3', at: [4, 7], foe: 'h2', foeAt: [4, 4], attack: true },
  // Leol and the Thief (1.113, 26 Nov review): every move and effect
  leol_sling: { who: 'h6', at: [3, 7], foe: 'e2', foeAt: [6, 7], attack: true },
  leol_concussive: { who: 'h6', at: [3, 7], foe: 'e2', foeAt: [6, 7], cast: 'concussiveShot' },
  leol_smoke: { who: 'h6', at: [3, 7], foe: 'h1', foeAt: [5, 7], cast: 'smokePellet' },
  leol_hammer: { who: 'h6', at: [4, 7], foe: 'e2', foeAt: [5, 7], cast: 'hammerStrike' },
  leol_suppress: { who: 'h6', at: [4, 4], foe: 'e2', foeAt: [4, 9], js: "b.castSpell(who, who, 'suppressiveFire', () => { b.busy = true; setTimeout(() => b.moveUnit(foe, 4, 7, () => setTimeout(done, 900)), 500); });" },
  thief_slash: { who: 'e6', at: [4, 7], foe: 'h1', foeAt: [5, 7], attack: true },
  thief_ambush: { who: 'e6', at: [4, 7], foe: 'h1', foeAt: [5, 7], js: "b.hideThief(who); setTimeout(() => b.castSpell(who, foe, 'ambush', done), 600);" },
  thief_trap: { who: 'e6', at: [4, 7], foe: 'h1', foeAt: [4, 10], js: "b.hideThief(who); setTimeout(() => b.castSpell(who, { col: 4, row: 8 }, 'trap', () => { b.placeUnit(who, 1, 7); setTimeout(() => b.moveUnit(foe, 4, 7, () => setTimeout(done, 900)), 400); }), 500);" },
  thief_hide: { who: 'e6', at: [4, 7], foe: 'h1', foeAt: [7, 7], js: "setTimeout(() => { b.hideThief(who); setTimeout(done, 1200); }, 300);" },
  archer_poison_weapon: { who: 'e3', at: [6, 7], foe: 'h2', foeAt: [2, 4], cast: 'poisonWeapon' }, // 1.108: she dips her arrow (it uses her action)
  // Kofi's Call Spirit (6.99, 28 Nov): one per spirit, the ground picks it (by the lamp at 4,6: Ember; water: Tide; sand:
  // Stone; high ground: Gale), and a spirit fading back into its element when its time is up
  kofi_call_ember: { who: 'h4', at: [2, 7], foe: 'e2', foeAt: [3, 5], js: "who.mp = 9; b.castSpell(who, { col: 3, row: 6 }, 'callSpirit', () => setTimeout(done, 900));" },
  kofi_call_tide: { who: 'h4', at: [2, 7], foe: 'e2', foeAt: [5, 7], js: "who.mp = 9; who.hp = Math.round(who.maxHp / 2); b.castSpell(who, { col: 3, row: 7 }, 'callSpirit', () => setTimeout(done, 900));" },
  kofi_call_stone: { who: 'h4', at: [2, 7], foe: 'e2', foeAt: [3, 4], js: "who.mp = 9; b.castSpell(who, { col: 2, row: 5 }, 'callSpirit', () => setTimeout(done, 900));" },
  kofi_call_gale: { who: 'h4', at: [2, 7], foe: 'e2', foeAt: [1, 8], js: "who.mp = 9; b.castSpell(who, { col: 0, row: 8 }, 'callSpirit', () => setTimeout(done, 900));" },
  kofi_spirit_fades: { who: 'h4', at: [2, 7], foe: 'e2', foeAt: [4, 6], js: "const sp = b.addSpirit(who, 'ember', { col: 3, row: 6 }, true); setTimeout(() => { sp.movesLeft = 0; b.tickSpirits(who); setTimeout(done, 1600); }, 500);" },
};
// Every skill and status effect, for the effects pass (roadmap 18.23, checklist C5):
//   node dev/browser/gifs.cjs <out dir> phone effects
const EFFECTS = {
  lightning: { who: 'h3', at: [3, 7], foe: 'e1', foeAt: [6, 7], attack: true },
  thunderclap: { who: 'h3', at: [3, 7], foe: 'e1', foeAt: [6, 7], attack: true, before: "who.status.buff = { id: 'stone', turnsLeft: 3, power: 1 };" },
  wildfire: { who: 'h3', at: [3, 7], foe: 'e1', foeAt: [6, 7], attack: true, before: "who.status.buff = { id: 'fury', turnsLeft: 3, power: 1 };" },
  verse_swiftness: { who: 'h3', at: [3, 7], foe: 'h2', foeAt: [5, 7], cast: 'swiftness', hold: 1400 },
  verse_stone: { who: 'h3', at: [3, 7], foe: 'h1', foeAt: [5, 7], cast: 'stone', hold: 1400 },
  verse_fury: { who: 'h3', at: [3, 7], foe: 'h2', foeAt: [5, 7], cast: 'fury', hold: 1400 },
  slow: { who: 'h3', at: [3, 7], foe: 'e1', foeAt: [6, 7], cast: 'slow', hold: 1200 },
  husk: { who: 'h3', at: [3, 7], foe: 'e1', foeAt: [4, 7], cast: 'husk', tile: [1, 7] },
  meditate: { who: 'h3', at: [3, 7], foe: 'h2', foeAt: [5, 7], cast: 'meditate' },
  herbs: { who: 'h1', at: [3, 7], foe: 'h2', foeAt: [4, 7], cast: 'herbs', before: 'foe.hp = 12; b.updateHpBar(foe);' },
  // 15 Nov (roadmap 6.58): Suleiman's GIF effects. The Verse lasts on Gaha (cast by Layra first): standing still, walking 3 tiles, and (Stone) Rooted.
  aura_swiftness: { who: 'h2', verse: 'swiftness', at: [3, 7], foe: 'e1', foeAt: [7, 7], wide: 300, js: 'setTimeout(done, 1600);' },
  aura_fury: { who: 'h2', verse: 'fury', at: [3, 7], foe: 'e1', foeAt: [7, 7], wide: 300, js: 'setTimeout(done, 1600);' },
  aura_stone: { who: 'h2', verse: 'stone', at: [3, 7], foe: 'e1', foeAt: [7, 7], wide: 300, js: 'setTimeout(done, 1600);' },
  rooted_stone: { who: 'h2', verse: 'stone', at: [3, 7], foe: 'e1', foeAt: [7, 7], wide: 300, js: 'who.status.rooted = true; b.refreshStatusTags(); b.showStanding(who); setTimeout(done, 2200);' },
  move_swiftness: { who: 'h2', verse: 'swiftness', at: [2, 7], foe: 'e1', foeAt: [8, 6], wide: 380, centre: [4, 7], js: 'who.stepsUsed = 0; who.hasMoved = false; b.busy = false; b.activeUnit = who; b.moveUnit(who, 5, 7, () => setTimeout(done, 500));' },
  move_fury: { who: 'h2', verse: 'fury', at: [2, 7], foe: 'e1', foeAt: [8, 6], wide: 380, centre: [4, 7], js: 'who.stepsUsed = 0; who.hasMoved = false; b.busy = false; b.activeUnit = who; b.moveUnit(who, 5, 7, () => setTimeout(done, 500));' },
  move_stone: { who: 'h2', verse: 'stone', at: [2, 7], foe: 'e1', foeAt: [8, 6], wide: 380, centre: [4, 7], js: 'who.stepsUsed = 0; who.hasMoved = false; b.busy = false; b.activeUnit = who; b.moveUnit(who, 5, 7, () => setTimeout(done, 500));' },
  spear_throw: { who: 'h2', at: [2, 7], foe: 'e1', foeAt: [5, 7], skill: 'spearThrow' },
  fury_dive: { who: 'h2', verse: 'fury', at: [2, 7], foe: 'e1', foeAt: [5, 7], skill: 'furyDive' },
  intercept: { who: 'h1', at: [2, 7], foe: 'e1', foeAt: [5, 7], skill: 'intercept' },
  blitz: { who: 'h1', verse: 'swiftness', at: [2, 7], foe: 'e1', foeAt: [5, 7], skill: 'blitz' },
  shield_ram: MOVES.shield_ram,
  furious_charge: MOVES.furious_charge,
  sonic_throw: MOVES.sonic_throw,
  sonic_whirl: MOVES.sonic_whirl,
  sonic_sweep: MOVES.sonic_sweep,
  double_hit: { who: 'e4', at: [4, 7], foe: 'h2', foeAt: [3, 7], cast: 'doubleHit' },
  enchant: { who: 'e4', at: [5, 7], foe: 'e1', foeAt: [3, 7], cast: 'enchant', hold: 1400 },
  earth_drive: MOVES.tayo_earth_drive,
  sonic_clap: { who: 'e1', at: [4, 7], foe: 'h2', foeAt: [3, 7], cast: 'clap', before: "b.placeUnit(b.units.find((u) => u.id === 'h1'), 5, 7);" },
  element_blast_fire: { who: 'e1', at: [6, 7], foe: 'h2', foeAt: [3, 7], cast: 'elementBlast', before: "who.status.enchant = { id: 'enchant', damage: 2, turnsLeft: 3 }; b.refreshStatusTags();" },
  element_blast_water: { who: 'e1', at: [6, 7], foe: 'h2', foeAt: [3, 7], cast: 'elementBlast', before: 'who.status.drenched = { turnsLeft: 2 }; b.refreshStatusTags();' },
  shield_toss: { who: 'e2', at: [6, 7], foe: 'h2', foeAt: [3, 7], cast: 'shieldToss' },
  poison_arrow: { who: 'e3', at: [6, 7], foe: 'h2', foeAt: [2, 7], js: "b.castSpell(who, foe, 'poisonArrow', () => setTimeout(() => b.releaseAim(who, done), 500));" },
  melee_hit: { who: 'e4', at: [4, 7], foe: 'h2', foeAt: [3, 7], attack: true },
  tayo_punch: MOVES.tayo_punch,
  archer_shot: MOVES.archer_shot,
  clash: { who: 'h2', at: [3, 7], foe: 'e1', foeAt: [4, 7], js: 'b.performEngage(who, foe, done);' },
  // Phase 20 (Clash 2.0): run with LOOKS=clash2 for the new clash, without for the old one (before and after)
  clash_beats: { who: 'h1', at: [3, 7], foe: 'e1', foeAt: [4, 7], js: "b.performEngage(who, foe, () => { const answers = ['press', 'guard', 'press']; const go = (list) => { if (!list.length || who.engagedWith !== foe) return setTimeout(done, 1200); b.activeUnit = who; who.hasActed = false; b.busy = true; b.duelBeat(who, list[0], foe, answers[list.length - 1], false, false, () => { b.busy = false; setTimeout(() => go(list.slice(1)), 1300); }); }; setTimeout(() => go(['guard', 'slip', 'press']), 1400); });" },
  clash_gif: { who: 'h2', at: [3, 7], foe: 'e2', foeAt: [4, 7], js: "b.performEngage(who, foe, () => { const answers = ['press', 'guard', 'press']; const go = (list) => { if (!list.length || who.engagedWith !== foe) return setTimeout(done, 1200); b.activeUnit = who; who.hasActed = false; b.busy = true; b.duelBeat(who, list[0], foe, answers[list.length - 1], false, false, () => { b.busy = false; setTimeout(() => go(list.slice(1)), 1300); }); }; setTimeout(() => go(['guard', 'slip', 'press']), 1400); });" },
  clash_finisher: { who: 'h2', at: [3, 7], foe: 'e1', foeAt: [4, 7], js: "b.performEngage(who, foe, () => { if (who.engagedWith !== foe) return setTimeout(done, 800); const e = who.engagement; e.track = e.first === who ? 2 : -2; setTimeout(() => { if (window.__clash2 && window.__look2 && window.__look2.lookOn('clash2')) window.__clash2.playFinisher(b, who, foe, 150); setTimeout(done, 1800); }, 1000); });" },
  clash_assist: { who: 'h1', at: [3, 7], foe: 'e1', foeAt: [4, 7], js: "const ally = b.units.find((u) => u.id === 'h2'); b.placeUnit(ally, 3, 8); b.performEngage(who, foe, () => { if (who.engagedWith !== foe) return setTimeout(done, 800); setTimeout(() => { b.activeUnit = ally; ally.hasActed = false; b.performAssist(ally, who, () => { setTimeout(() => { b.activeUnit = who; who.hasActed = false; b.busy = true; b.duelBeat(who, 'press', foe, 'slip', false, false, () => { b.busy = false; setTimeout(done, 1200); }); }, 600); }); }, 900); });" },
  death: { who: 'e4', at: [4, 7], foe: 'h2', foeAt: [3, 7], js: 'foe.hp = 0; b.updateHpBar(foe); b.playDefeat(foe, -1); setTimeout(done, 2600);', revive: true },
  smoke_bomb: { who: 'e3', at: [4, 7], foe: 'h1', foeAt: [3, 7], cast: 'smokeBomb', tile: [6, 7], hold: 1200 },
};
// The three archer fixes of 14 Nov (roadmap 1.45 to 1.47), filmed by name:
//   node dev/browser/gifs.cjs <out dir> phone archer_faces,archer_dagger,archer_invisible
// "wide" films a bigger square (board pixels) centred on "who" instead of between the two.
const FIXES = {
  // she shoots a hero standing on each of her four sides, one after the other
  archer_faces: { who: 'e3', at: [4, 4], foe: 'h2', foeAt: [4, 6], wide: 310,
    js: "const spots = [[4, 6], [2, 4], [4, 2], [6, 4]]; let i = 0; const next = () => { if (i >= spots.length) return done(); b.placeUnit(foe, spots[i][0], spots[i][1]); foe.hp = foe.maxHp; b.updateHpBar(foe); i++; setTimeout(() => b.performAttack(who, foe, () => setTimeout(next, 500)), 350); }; next();" },
  // a hero walks up to her: she draws the dagger; on her turn she stabs him, then steps back
  archer_dagger: { who: 'e3', at: [4, 7], foe: 'h2', foeAt: [1, 7], wide: 420,
    js: "b.busy = false; b.activeUnit = foe; b.moveUnit(foe, 3, 7, () => setTimeout(() => { b.activeUnit = who; who.status.cooldowns = { smokeBomb: 3 }; who.hasActed = false; who.stepsUsed = 0; b.runEnemyTurn(); setTimeout(done, 4200); }, 1100));" },
  // M13 (roadmap 18.13): the walk made in code, 3 tiles to the right then 2 away from us.
  //   node dev/browser/gifs.cjs <out dir> phone walk_sudeen,walk_layra,walk_tayo,walk_archer,walk_bull,walk_rabdul,walk_gaha
  ...Object.fromEntries([['sudeen', 'h1'], ['layra', 'h3'], ['tayo', 'e1'], ['archer', 'e3'], ['bull', 'e2'], ['rabdul', 'e4'], ['gaha', 'h2']].map(([n, id]) => ['walk_' + n, {
    who: id, at: [3, 7], foe: id === 'h2' ? 'h1' : 'h2', foeAt: [7, 6], wide: 380, centre: [5, 6],
    js: 'who.stepsUsed = 0; who.hasMoved = false; b.busy = false; b.activeUnit = who; b.moveUnit(who, 6, 7, () => setTimeout(() => { who.stepsUsed = 0; b.moveUnit(who, 6, 5, () => setTimeout(() => { who.stepsUsed = 0; b.moveUnit(who, 4, 5, () => setTimeout(done, 400)); }, 300)); }, 300));',
  }])),
  // M10b (roadmap 6.38): Kofi. His bolt among the lamps (Ember), in the pool (Tide), Haunt, and Infuse on Gaha.
  //   node dev/browser/gifs.cjs <out dir> phone kofi_ember,kofi_tide,kofi_haunt,kofi_infuse
  kofi_ember: { who: 'h4', at: [4, 4], foe: 'e1', foeAt: [4, 7], attack: true },
  kofi_tide: { who: 'h4', at: [2, 3], foe: 'e1', foeAt: [2, 6], attack: true },
  kofi_haunt: { who: 'h4', at: [1, 8], foe: 'e1', foeAt: [4, 8], cast: 'haunt', hold: 500 },
  kofi_infuse: { who: 'h4', at: [4, 4], foe: 'h2', foeAt: [4, 6], cast: 'infuse', hold: 900 },
  // M15 (roadmap 13.38, 13.25): Tayo's Earth Drive, then Sonic Burst bursting the rock; the bull handing Tayo his balm.
  tayo_rock_combo: { who: 'e1', at: [3, 7], foe: 'h2', foeAt: [4, 7], wide: 420, hold: 500,
    js: "b.castSpell(who, foe, 'earthDrive', () => setTimeout(() => { who.status.cooldowns = {}; b.castSpell(who, null, 'clap', done); }, 700));" },
  enemy_heals_ally: { who: 'e2', at: [4, 7], foe: 'e1', foeAt: [5, 7], hold: 600,
    js: "foe.hp = Math.floor(foe.maxHp * 0.3); b.updateHpBar(foe); b.busy = false; b.activeUnit = who; b.enemySecondWalk = false; b.runEnemyTurn(); setTimeout(done, 2200);" },
  // Smoke Bomb: she fades to a faint shape; the hero taps her and opens Attack, and she cannot be chosen
  archer_invisible: { who: 'e3', at: [4, 7], foe: 'h2', foeAt: [3, 7], wide: 400, hold: 600,
    js: "b.castSpell(who, { col: 5, row: 8 }, 'smokeBomb', () => { b.busy = false; b.activeUnit = foe; foe.hasActed = false; b.refreshButtons(); b.markActive && b.markActive(); setTimeout(() => b.handleTap(5, 8), 800); setTimeout(() => { b.cancelMode(); b.startAttack(); }, 2200); setTimeout(() => { b.cancelMode(); b.activeUnit = who; done(); }, 3800); });" },
};

(async () => {
  const out = process.argv[2] || '.'; const view = process.argv[3] || 'phone';
  // the 4th word: nothing = the size-ruler moves, "effects" = every skill and status effect, or a list of names
  const LIST = process.argv[4] === 'effects' || process.env.EFFECTS ? EFFECTS : { ...EFFECTS, ...MOVES, ...FIXES };
  const names = process.argv[4] && process.argv[4] !== 'effects' ? process.argv[4].split(',') : Object.keys(process.argv[4] === 'effects' ? EFFECTS : MOVES);
  fs.mkdirSync(out, { recursive: true });
  const looks = process.env.LOOKS ? Object.fromEntries(process.env.LOOKS.split(',').map((l) => [l, true])) : { clash2: false }; // (Phase 20: LOOKS=clash2)
  const { browser, page, errors } = await openBattle(view, { everyone: true, looks });
  await page.waitForTimeout(1200);
  const report = [];
  for (const name of names) {
    const move = LIST[name];
    if (!move) { console.log('no such move: ' + name); continue; }
    const result = await page.evaluate(async ({ move }) => {
      const game = window.__game; const b = game.scene.getScene('BattleScene');
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const idle = async (max = 9000) => { const t = Date.now(); await sleep(120); while ((b.busy || b.inCinematic) && Date.now() - t < max) await sleep(30); };
      const U = (id) => b.units.find((u) => u.id === id);
      const realEnd = b.__realEnd || (b.__realEnd = b.endTurn); b.endTurn = () => {}; // turns stand still while we film
      // ---- stage the board: everyone fresh, the two actors on their tiles, the rest out of the way ----
      const spots = [[0, 0], [8, 0], [0, 2], [8, 2], [0, 4], [8, 4], [1, 1], [7, 1], [10, 0], [10, 2], [10, 10], [0, 10]]; let k = 0; /* (12 fighters since Leol and the Thief, 26 Nov) */
      const who = U(move.who), foe = U(move.foe), sage = U('h3');
      for (const u of b.units) {
        if (!u.alive) continue;
        u.hp = u.maxHp; u.engagedWith = null; u.engagement = null; u.hasActed = false; u.hasMoved = false; u.stepsUsed = 0; u.moveFrom = null;
        u.status.buff = null; u.status.rooted = false; u.status.offBalance = false; u.status.cooldowns = {}; u.aiming = null; u.markedBy = null; u.knockPending = false;
        const at = u === who ? move.at : u === foe ? move.foeAt : spots[k++];
        b.placeUnit(u, at[0], at[1]);
      }
      for (const sp of (b.spikes || []).slice()) if (b.removeSpike) b.removeSpike(sp);
      b.busy = false; b.cancelMode(); b.refreshStatusTags && b.refreshStatusTags();
      // a Verse first, cast by Layra from next to the hero (her own animation is not filmed)
      if (move.verse) {
        sage.mp = sage.maxMp; b.placeUnit(sage, move.at[0], 8); b.activeUnit = sage;
        b.busy = true; await new Promise((res) => b.castSpell(sage, who, move.verse, res)); b.busy = false;
        await sleep(900); await idle();
        b.placeUnit(sage, 0, 6);
      }
      who.accuracy = 999; // a filmed blow should land (the game still caps the chance at 95 in 100)
      if (move.before) { new Function('b', 'who', 'foe', move.before)(b, who, foe); b.refreshStatusTags(); }
      who.hasActed = false; b.activeUnit = who; b.busy = false; b.cancelMode(); b.refreshButtons && b.refreshButtons();
      b.showStanding(who); b.showStanding(foe);
      if (b.keepInView) b.keepInView(who);
      await sleep(700);

      // ---- film a square round the two of them. The square is fixed to the BOARD, not the
      // screen: the camera may pan during the move, and the picture must not swim with it ----
      const cam = b.cameras.main; const canvas = game.canvas;
      const k2 = canvas.width / game.scale.width; // canvas pixels per game pixel
      const mid = move.centre ? { x: b.tileCentre({ col: move.centre[0], row: move.centre[1] }).x, y: b.tileCentre({ col: move.centre[0], row: move.centre[1] }).y - 34 } : move.wide ? { x: who.view.x, y: who.view.y - 34 } : { x: (who.view.x + foe.view.x) / 2, y: (who.view.y + foe.view.y) / 2 - 34 }; // on the board
      const span = Math.max(Math.abs(who.view.x - foe.view.x), Math.abs(who.view.y - foe.view.y));
      const sideBoard = move.wide || span + 190; // board pixels: both figures, with room for a push behind the foe
      const OUT = move.wide ? 440 : 320; const shot = document.createElement('canvas'); shot.width = OUT; shot.height = OUT; const g = shot.getContext('2d');
      const frames = []; const track = []; let last = 0; let on = true;
      const grab = () => {
        if (!on) return;
        const now = performance.now();
        if (now - last < 38) return; // about 25 pictures a second (a GIF cannot show more)
        last = now;
        const side = sideBoard * cam.zoom * k2;
        const sx = (mid.x - cam.worldView.x) * cam.zoom * k2 - side / 2, sy = (mid.y - cam.worldView.y) * cam.zoom * k2 - side / 2;
        g.fillStyle = '#000'; g.fillRect(0, 0, OUT, OUT);
        g.drawImage(canvas, sx, sy, side, side, 0, 0, OUT, OUT);
        frames.push({ at: now, data: shot.toDataURL('image/jpeg', 0.9) });
        // the feet on screen (the sprite's anchor), the picture shown and its size: for the pop check
        const s = who.sprite;
        track.push({ at: now, x: who.view.x, y: who.view.y, key: s.texture.key, h: s.displayHeight, scale: s.scaleY / (who.artScale || 1), col: who.col, row: who.row });
      };
      game.events.on('postrender', grab);
      await sleep(350); // a moment of standing still before the move
      if (!b.__castTagged) { b.__castTagged = true; const o = b.castSpell.bind(b); b.castSpell = (...a) => { window.__lastCast = a[2]; return o(...a); }; }
      window.__lastCast = null;
      // ---- the move, through the game's own controls ----
      let finished = false; const done = () => { finished = true; b.busy = false; };
      const aim = move.tile ? { col: move.tile[0], row: move.tile[1] } : foe;
      if (move.skill) {
        b.onSpellButton(); b.chooseSpell(move.skill);
        b.handleTap(foe.col, foe.row); await sleep(60); b.handleTap(foe.col, foe.row);
        finished = true;
      } else if (move.cast) {
        b.busy = true; b.castSpell(who, aim, move.cast, done);
      } else if (move.js) {
        b.busy = true; new Function('b', 'who', 'foe', 'done', move.js)(b, who, foe, done);
      } else {
        b.busy = true; b.performAttack(who, foe, done);
      }
      { const t = Date.now(); while (!finished && Date.now() - t < 12000) await sleep(40); }
      await idle(12000);
      const tEnd = Date.now(); while (b.time.now < (b.knockUntil || 0) && Date.now() - tEnd < 4000) await sleep(40);
      await sleep(900 + (move.hold || 0)); // and a moment after, to see it settle (longer for a lasting look)
      on = false; game.events.off('postrender', grab);
      const home = { x: who.view.x, y: who.view.y };
      return { frames, track, zoom: cam.zoom, used: window.__lastCast || null, acted: who.hasActed || finished, endOff: Math.hypot(home.x - b.tileCentre(who).x, home.y - b.tileCentre(who).y) };
    }, { move });

    // ---- write the frames, then let Python make the GIF and the strip ----
    const dir = path.join(out, '_frames_' + name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    result.frames.forEach((f, i) => fs.writeFileSync(path.join(dir, String(i).padStart(4, '0') + '.jpg'), Buffer.from(f.data.split(',')[1], 'base64')));
    fs.writeFileSync(path.join(dir, 'times.json'), JSON.stringify(result.frames.map((f) => f.at)));
    execFileSync(process.env.HOME + '/.fabien-tools/venv/bin/python', [path.join(__dirname, 'gif_make.py'), dir, path.join(out, name + '.gif'), path.join(out, name + '_strip.jpg')]);
    fs.rmSync(dir, { recursive: true, force: true });
    // the pop check: a frame where the picture changed and the size of the figure jumped by more than 12 percent
    // while it was not being squashed on purpose is listed, with the two pictures
    const pops = [];
    for (let i = 1; i < result.track.length; i++) {
      const p = result.track[i - 1], q = result.track[i];
      if (p.key !== q.key && Math.abs(q.scale - 1) < 0.02 && Math.abs(p.scale - 1) < 0.02 && (q.h / p.h > 1.6 || q.h / p.h < 0.62)) pops.push(p.key.split(':')[1] + ' > ' + q.key.split(':')[1] + ' height x' + (q.h / p.h).toFixed(2));
    }
    const secs = ((result.frames[result.frames.length - 1].at - result.frames[0].at) / 1000).toFixed(1);
    const line = name + (result.used ? ' (' + result.used + ')' : '') + ': ' + result.frames.length + ' frames, ' + secs + ' s, acted ' + result.acted + ', ends ' + result.endOff.toFixed(1) + ' px from its tile middle' + (pops.length ? ' | big height changes: ' + pops.join('; ') : '');
    report.push({ name, ok: result.acted && result.endOff < 0.6, line });
    console.log((result.acted && result.endOff < 0.6 ? 'PASS ' : 'FAIL ') + line);
  }
  if (errors.length) console.log('page errors: ' + errors.slice(0, 3).join(' | '));
  const bad = report.filter((r) => !r.ok).length + errors.length;
  console.log(bad ? 'FAILED' : 'ALL PASSED (' + report.length + ' GIFs in ' + out + ')');
  await browser.close();
  process.exit(bad ? 1 : 0);
})();
