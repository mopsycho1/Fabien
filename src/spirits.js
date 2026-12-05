// Kofi's spirits as UNITS (roadmap 13.83; Suleiman's "Kofi's Spirits, Unit Kit Sheet", 4 Dec; Baiyee's answers 4 Dec).
// Built on Call Spirit (13.72), its show (6.99), Spirit Swap (6.49), the clash take-over and the save (13.81), and
// Alagara's Claim on spirits (10.56). These are methods of the battle scene (BattleScene.js adds them with Object.assign).
//
// CALL SPIRIT (4 MP): a spirit on an empty tile next to Kofi. His Reading picks it and its strength, and the form locks:
//   Fire -> Ember Spirit   Water -> Tide Spirit   Earth -> Stone Spirit   Storm -> Gale Spirit
// The spirit is a real unit of Kofi's side (jobs.json spiritEmber, spiritTide, spiritStone, spiritGale): it is on the
// speed meter (its meter starts empty, so it acts once its speed has filled it), walks, strikes, can be struck, carries
// statuses, and Kofi's side controls it (the player on the heroes' side, the AI on the enemies'). Each turn it either
// fights (its Strike or its active skill, once per summoning) or uses Imbue (walks to an ally and merges into it).
// Passives: Ember's Scorch and Tide's Soothing Tide at the start of its turn (friend and foe next to it), Stone's
// Unmoving (Rooted when it held still, status.js settleRooted), Gale's Gust (its Strike pushes, performAttack).
// It fades after 2 of its own turns ("lifespan", counted in unit.movesLeft), when it breaks, or when Kofi falls.
// Only Stone can start a clash or be pulled into one; Kofi's swap puts any spirit into the clash he was in.
// Numbers: spells.json callSpirit, kindledBurst, tideSurge, earthenGrip, galeRush, imbue, scorch, soothed.
import Phaser from 'phaser';
import spells from './data/spells.json';
import jobs from './data/jobs.json';
import combatRules from './data/engagement.json';
import terrain from './data/terrain.json';
import { buildUnit } from './jobs.js';
import { tileToScreen, getHeight, isInsideGrid, stepUp, ROCK_LEVEL } from './grid.js';
import { GRID_SIZE } from './config.js';
import { distance, getDamage } from './combat.js';
import { getReachableTiles } from './movement.js';
import { applyBurn, isBurning, cureBurn, applyDrenched, isDrenched, applyBuff, buffOf, canAfford, cooldownOf, moveRules, statusOf } from './status.js';
import { summonShow, spiritFade, spiritReadyCheck } from './summonFx.js';
import { terrainAt } from './boardArt.js';
import { floorLight, lightNearby, afterglow, energyWaves } from './fxLayers.js';
import { buffCastFx } from './spellArt.js';
import { play } from './audio.js';
import { screenShake } from './effects.js';
import { startDuel, endDuel, canBeCaught, isMelee } from './engagement.js';

export const CALL = spells.callSpirit;
export const SPIRITS = CALL.spirits;
// element -> spirit
export const SPIRIT_OF = { fire: 'ember', water: 'tide', earth: 'stone', storm: 'gale' };
// the spirits' own skills (castSpiritSkill)
export const SPIRIT_KINDS = ['kindledBurst', 'tideSurge', 'earthenGrip', 'galeRush', 'imbue'];
// the ones used on the spirit itself: tap the skill again (or its tile) to use it
export const SPIRIT_SELF_KINDS = ['kindledBurst', 'tideSurge'];
const hex = (h) => Phaser.Display.Color.HexStringToColor(h).color;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
let mapData = null;
export function setSpiritMap(map) { mapData = map; }

export const spiritMethods = {
  // ---------- the ground ----------
  // The element a tile holds, or null for plain floor (kept for tests and Claim's notes; the Reading decides the spirit now).
  natureAt(tile) {
    const map = mapData || this.mapData || null;
    if (!map) return null;
    if ((map.lamps || []).some(([c, r]) => Math.abs(c - tile.col) + Math.abs(r - tile.row) <= 1)) return 'fire';
    const ground = terrainAt(map, tile.col, tile.row);
    if (ground === 'water') return 'water';
    if (ground === 'caveSand' || ground === 'rubble' || ground === 'sand') return 'earth';
    if (getHeight(tile.col, tile.row) >= 2) return 'storm';
    return null;
  },
  // Which spirit Call Spirit would raise now: the one of the element Kofi reads (the sheet: the Reading sets the form).
  spiritKindAt(unit) {
    return SPIRIT_OF[this.reading(unit).element] || 'tide';
  },

  // ---------- where, and can he ----------
  spiritAt(col, row) {
    return (this.spirits || []).find((s) => s.alive && s.col === col && s.row === row) || null;
  },
  spiritOf(owner) {
    return (this.spirits || []).find((s) => s.alive && s.owner === owner) || null;
  },
  // The empty tiles next to Kofi (the sheet: an adjacent tile).
  spiritTiles(unit) {
    const out = [];
    for (const [dc, dr] of DIRS) {
      const c = unit.col + dc, w = unit.row + dr;
      if (c < 0 || w < 0 || c >= GRID_SIZE || w >= GRID_SIZE) continue;
      if (this.isBlocked(c, w) || (this.trapAt && this.trapAt(c, w)) || getHeight(c, w) >= ROCK_LEVEL) continue;
      out.push({ col: c, row: w });
    }
    return out;
  },
  // Why Call Spirit, Spirit Swap or a spirit's skill cannot be used now, or null.
  spiritBlock(unit, id) {
    const spell = spells[id];
    if (!spell) return null;
    if (spell.kind === 'callSpirit' && !this.spiritTiles(unit).length) return 'no room next to him';
    if (spell.kind === 'spiritSwap') {
      if (!this.spiritOf(unit)) return 'no spirit out';
      if (unit.spiritSwapped) return 'once a turn';
      if (this.spiritOf(unit).engagedWith) return 'the spirit is in a clash';
    }
    if (SPIRIT_KINDS.includes(spell.kind) && unit.engagedWith) return 'not in a clash';
    if (spell.kind === 'imbue' && !this.imbueTargets(unit).length) return 'no ally in reach';
    if (spell.kind === 'earthenGrip' && !this.gripTargets(unit).length) return 'no foe to grab';
    if (spell.kind === 'galeRush' && !this.rushTiles(unit).length) return 'no room to rush';
    return null;
  },

  // ---------- Call Spirit ----------
  // The summon is a show (src/summonFx.js, 6.99). The spirit then waits for its own turn.
  castCallSpirit(caster, tile, spell, onDone) {
    const kind = this.spiritKindAt(caster);
    const S = SPIRITS[kind];
    const old = this.spiritOf(caster);
    if (old) this.removeSpirit(old, 'Gone back');
    const strength = this.reading(caster).points; // (the form and its strength lock now)
    const first = !this.spiritShowSeen;
    this.spiritShowSeen = true;
    summonShow(this, caster, tile, kind, S, first, () => this.addSpirit(caster, kind, tile, 'show', { strength }), () => {
      if (caster.alive) this.showStanding(caster);
      this.refreshTurnStrip();
      onDone();
    });
  },

  // Makes the spirit unit and puts it on its tile. quiet: true = no rising (put back from the save); 'show' = the summon
  // show brings it in. extra: { strength } the Reading's points, or the saved fields.
  addSpirit(owner, kind, tile, quiet = false, extra = {}) {
    this.spirits = (this.spirits || []).filter((s) => s.alive);
    const S = SPIRITS[kind];
    const job = jobs[S.job];
    const data = buildUnit({ id: 'sp_' + kind, name: S.name, label: kind.slice(0, 2).toUpperCase(), side: owner.side, job: S.job, col: tile.col, row: tile.row }, jobs);
    // the Reading above 3: +2 health a point, +1 to its main stat for every 2 points (capped at 6 points above, ours)
    const strength = extra.strength ?? CALL.readingBase;
    const over = Math.max(0, Math.min(6, strength - CALL.readingBase));
    data.hp += Math.round(over * CALL.hpPerPoint * (combatRules.healthScale || 1));
    data[job.main] = (data[job.main] || 0) + Math.floor(over / CALL.pointsPerMain);
    const sp = this.createUnit(data);
    Object.assign(sp, {
      isSpirit: true, kind, owner, S, strength,
      ct: 0, // (the sheet: it arrives with an empty meter)
      movesLeft: CALL.lifespan, // its own turns left
      clashStart: job.clashStart !== false, // only Stone starts clashes or can be caught in one (engagement.js)
      h: sp.topY - 12,
    });
    sp.bodyScale = (sp.sprite || sp.body).scaleX; // (the summon show and the fade turn the picture, summonFx.js)
    sp.depth = sp.view.depth;
    if (extra.hp !== undefined) Object.assign(sp, { hp: extra.hp, ct: extra.ct, movesLeft: extra.movesLeft, status: extra.status || sp.status });
    this.units.push(sp);
    this.spirits.push(sp);
    owner.spiritOut = sp; // (Kofi's card shows it, status.js)
    this.faceNearestOpponent(sp);
    this.updateHpBar(sp);
    const p = tileToScreen(tile.col, tile.row);
    if (!quiet) {
      sp.view.setScale(0.2).setAlpha(0);
      this.tweens.add({ targets: sp.view, scale: 1, alpha: 1, duration: 380, ease: 'Back.easeOut' });
    }
    if (quiet !== true) {
      floorLight(this, p.x, p.y, hex(S.color), { size: 1.4, peak: 0.7, ms: 700 });
      energyWaves(this, p.x, p.y, hex(S.color), { count: 2, size: 0.8 });
    }
    this.refreshStatusTags();
    return sp;
  },

  // ---------- its turns ----------
  // The start of a unit's turn. Kofi: 'Spirit ready' and a new Spirit Swap. A spirit: its passive (Scorch, Soothing Tide).
  tickSpirits(unit) {
    if (unit.spells && unit.spells.includes('callSpirit')) spiritReadyCheck(this, unit, cooldownOf(unit, 'callSpirit')); // 'Spirit ready' (6.99)
    unit.spiritSwapped = false;
    if (!unit.isSpirit || !unit.alive) return;
    if (unit.passives.scorch) this.scorch(unit);
    if (unit.passives.soothingTide) this.soothingTide(unit);
  },
  // The end of a spirit's turn (endTurn, after Unmoving): a turn of its life gone; at 0 it fades.
  spiritTurnEnds(unit) {
    if (!unit.isSpirit || !unit.alive) return;
    unit.movesLeft -= 1;
    if (unit.movesLeft <= 0) this.removeSpirit(unit, 'Fades');
    else this.refreshStatusTags();
  },
  // Everyone next to a spirit (friend or foe, the sheet), not the spirit itself.
  besideSpirit(sp) {
    return this.units.filter((u) => u.alive && u !== sp && !u.isDecoy && !u.hidden && distance(u, sp) === 1);
  },
  // Scorch: everyone next to it burns (2 a turn for 3 turns, never the last point). Not a Drenched unit.
  scorch(sp) {
    const near = this.besideSpirit(sp);
    if (!near.length) return;
    play('fire');
    floorLight(this, sp.view.x, sp.view.y, hex(sp.S.color), { size: 1.8, peak: 0.7, ms: 600 });
    this.floatText({ view: sp.view, topY: sp.h }, 'Scorch', sp.S.color, { rise: 20 });
    for (const u of near) {
      if (isDrenched(u)) { this.time.delayedCall(250, () => u.alive && this.floatText(u, 'Too wet to burn', '#bfe8ff', { rise: 46 })); continue; }
      if (!applyBurn(u, 'scorch')) continue;
      afterglow(this, u.view.x, u.view.y - 8, 'fire', { level: 2, depth: u.view.depth + 2 });
      this.time.delayedCall(250, () => u.alive && this.floatText(u, 'Burning!', '#ff8a3c', { rise: 46 }));
    }
    this.refreshStatusTags();
  },
  // Soothing Tide: everyone next to it is Soothed (+3 at the start of each of its next 2 turns; refreshes, no stacking)
  // and a burn is put out.
  soothingTide(sp) {
    const near = this.besideSpirit(sp);
    if (!near.length) return;
    play('heal');
    floorLight(this, sp.view.x, sp.view.y, hex(sp.S.color), { size: 1.8, peak: 0.6, ms: 700 });
    this.floatText({ view: sp.view, topY: sp.h }, 'Soothing Tide', sp.S.color, { rise: 20 });
    for (const u of near) {
      statusOf(u).soothed = { turnsLeft: spells.soothed.turns, heal: spells.soothed.heal };
      if (isBurning(u)) { cureBurn(u); this.time.delayedCall(450, () => u.alive && this.floatText(u, 'Put out', '#bfe8ff', { rise: 52 })); }
      buffCastFx(this, u.view.x, u.view.y, 'renewal', u);
      this.time.delayedCall(200, () => u.alive && this.floatText(u, 'Soothed', '#7fd6c4', { rise: 40 }));
    }
    this.refreshStatusTags();
  },
  // Soothed heals at the start of the unit's own turn (startTurn). Never in a clash? It does (the sheet has no such rule).
  tickSoothed(unit, wait = 0) {
    const s = unit.status && unit.status.soothed;
    if (!s || !unit.alive) return 0;
    const heal = Math.min(s.heal, unit.maxHp - unit.hp);
    unit.hp += heal;
    s.turnsLeft -= 1;
    if (s.turnsLeft <= 0) unit.status.soothed = null;
    if (heal > 0) {
      this.updateHpBar(unit);
      this.time.delayedCall(wait, () => unit.alive && this.floatText(unit, '+' + heal + ' Soothed', '#7fd6c4', { pop: true }));
    }
    return heal;
  },

  // ---------- going ----------
  // The spirit leaves the board: it lets go of any clash, comes off the turn order and goes back into its element.
  // why: the word over it. A spirit that broke under a blow waits a moment, so the blow is seen first.
  removeSpirit(sp, why = null) {
    if (!sp || !this.units.includes(sp)) return;
    sp.alive = false;
    if (sp.engagedWith) { endDuel(sp); this.refreshEngagementMarks(); } // (the sheet: a spirit fading mid-clash releases the foe)
    this.units = this.units.filter((u) => u !== sp);
    this.spirits = (this.spirits || []).filter((s) => s !== sp);
    if (sp.owner && sp.owner.spiritOut === sp) sp.owner.spiritOut = null;
    const go = () => {
      if (why && sp.view && sp.view.active) this.floatText({ view: sp.view, topY: sp.h }, why, sp.S.color, { rise: 20 });
      if (sp.view && sp.view.active) { this.tweens.killTweensOf(sp.view); spiritFade(this, sp); } // embers, mist, dust or wind (6.99)
    };
    if (why === 'Broken') this.time.delayedCall(900, go); else go(); // (the blow lands first)
    // the fighters round it no longer face a foe there: back to the stance they would show now (a battle stance can drop)
    for (const u of this.units) if (u.alive && !u.knock && u !== this.activeUnit && distance(u, sp) <= 3) this.backToStance(u);
    this.refreshTurnStrip();
    this.refreshStatusTags();
  },
  // Kofi fell: his spirit goes with him.
  spiritsFall(owner) {
    for (const sp of (this.spirits || []).filter((s) => s.owner === owner)) this.removeSpirit(sp, 'Gone');
  },
  // How much a spirit's next turn would do for its side (the AI's weights; Claim's AI reads it too).
  spiritThreat(sp) {
    if (!sp || !sp.alive) return 0;
    const near = this.besideSpirit(sp);
    const foes = near.filter((u) => u.side !== sp.side), friends = near.filter((u) => u.side === sp.side);
    if (sp.kind === 'ember') return foes.length * 4 - friends.length * 2 + (canAfford(sp, 'kindledBurst') ? foes.length * 3 : 0);
    if (sp.kind === 'gale') return 3 + (canAfford(sp, 'galeRush') ? 3 : 0);
    if (sp.kind === 'tide') return friends.reduce((s, a) => s + Math.min(spells.soothed.heal * 2, a.maxHp - a.hp), 0) - foes.length;
    if (sp.kind === 'stone') return 2 + (sp.engagedWith ? 3 : 0) + (canAfford(sp, 'earthenGrip') ? 2 : 0);
    return 0;
  },

  // ---------- Spirit Swap (6.49): free, once a turn ----------
  // Kofi and his spirit trade tiles. If Kofi is in a clash, the spirit takes it over (takeOverClash).
  swapWithSpirit(unit) {
    const sp = this.spiritOf(unit);
    if (!sp || this.spiritBlock(unit, 'spiritSwap')) return false;
    unit.spiritSwapped = true;
    const from = { col: unit.col, row: unit.row }, to = { col: sp.col, row: sp.row };
    const inClash = !!unit.engagedWith;
    play('spell');
    const color = hex(sp.S.color);
    floorLight(this, unit.view.x, unit.view.y, color, { size: 1.2, peak: 0.6, ms: 500 });
    this.tweens.add({ targets: [unit.view, sp.view], alpha: 0, duration: 160, onComplete: () => {
      this.placeUnit(sp, from.col, from.row);
      this.placeUnit(unit, to.col, to.row);
      floorLight(this, unit.view.x, unit.view.y, color, { size: 1.2, peak: 0.6, ms: 500 });
      this.tweens.add({ targets: [unit.view, sp.view], alpha: 1, duration: 220 });
      this.refreshWater();
      if (inClash) this.takeOverClash(unit, sp); // the spirit takes his place in the clash (Kofi's sheet)
      this.faceNearestOpponent(unit);
      this.faceNearestOpponent(sp);
      if (this.activeUnit === unit && unit.side === 'hero' && !this.aiBoth) { this.refreshButtons(); this.startMove(true); } // (his walk tiles from the new spot)
    } });
    this.floatText(unit, 'Swap', sp.S.color, { rise: 30 });
    return true;
  },
  // Kofi swaps out of a clash: the spirit is in the clash now, with its own clash numbers (the sheet's profiles), and
  // the clash keeps its track.
  takeOverClash(unit, sp) {
    const foe = unit.engagedWith;
    if (!foe) return null;
    const track = unit.engagement ? unit.engagement.track : 0;
    const kofiFirst = unit.engagement && unit.engagement.first === unit;
    endDuel(unit);
    if (!foe.alive || distance(foe, sp) > 1) { this.refreshEngagementMarks(); return null; }
    if (kofiFirst) startDuel(sp, foe); else startDuel(foe, sp);
    sp.engagement.track = track;
    this.refreshEngagementMarks();
    this.floatText({ view: sp.view, topY: sp.h }, 'Takes over!', sp.S.color, { pop: true });
    this.refreshStatusTags();
    return foe;
  },

  // ---------- the save ----------
  // Spirits as plain data (saveGame.js snapshot), and back on the board after Continue.
  spiritsData() {
    return (this.spirits || []).filter((s) => s.alive).map((s) => ({
      kind: s.kind, owner: s.owner.id, col: s.col, row: s.row, hp: s.hp, ct: s.ct, movesLeft: s.movesLeft, strength: s.strength,
      status: JSON.parse(JSON.stringify(s.status || {})), engagedWith: s.engagedWith ? s.engagedWith.id : null, track: s.engagement ? s.engagement.track : 0,
    }));
  },
  restoreSpirits(list) {
    for (const d of list || []) {
      const owner = this.units.find((u) => u.id === d.owner);
      if (!owner || !owner.alive || !SPIRITS[d.kind]) continue;
      // (an old save, before 13.83, had moves left but no meter: the spirit comes back with a full life and an empty meter)
      const sp = this.addSpirit(owner, d.kind, { col: d.col, row: d.row }, true, d.ct === undefined ? { strength: d.strength } : d);
      const foe = d.engagedWith ? this.units.find((u) => u.id === d.engagedWith && u.alive) : null;
      if (foe && !foe.engagedWith) { startDuel(sp, foe); sp.engagement.track = d.track || 0; }
    }
    for (const u of this.units) if (u.heldBySpirit) u.heldBySpirit = null; // (an old save's hold, 28 Nov: gone with 13.83)
    this.refreshEngagementMarks();
    this.refreshStatusTags();
  },

  // ---------- the spirits' own skills ----------
  // Who or what a spirit's skill can be aimed at.
  spiritSkillTargets(unit, id) {
    const kind = spells[id].kind;
    if (SPIRIT_SELF_KINDS.includes(kind)) return [unit];
    if (kind === 'imbue') return this.imbueTargets(unit);
    if (kind === 'earthenGrip') return this.gripTargets(unit);
    return [];
  },
  castSpiritSkill(caster, target, id, onDone) {
    const kind = spells[id].kind;
    if (kind === 'kindledBurst') return this.castKindledBurst(caster, onDone);
    if (kind === 'tideSurge') return this.castTideSurge(caster, onDone);
    if (kind === 'earthenGrip') return this.castEarthenGrip(caster, target, onDone);
    if (kind === 'galeRush') return this.castGaleRush(caster, target, onDone);
    if (kind === 'imbue') return this.castImbue(caster, target, onDone);
    return onDone();
  },
  // The foes next to it, for its area skills.
  foesBeside(sp) {
    return this.units.filter((u) => u.alive && u.side !== sp.side && !u.isDecoy && !u.hidden && distance(u, sp) === 1);
  },
  // Ends a skill: the battle may be over; otherwise carry on after a short beat.
  spiritSkillDone(onDone, ms = 650) {
    const outcome = this.checkBattleEnd();
    if (outcome) { this.battleOver = true; this.time.delayedCall(700, () => { this.busy = false; this.showResult(outcome); }); return; }
    this.time.delayedCall(ms, onDone);
  },
  // Lands a fixed blow from a spirit's skill (shields, Aegis and the rest apply through landHit). Returns the damage.
  spiritBlow(target, damage, color) {
    const landed = this.landHit(target, damage);
    target.hp = Math.max(0, target.hp - landed.damage);
    this.updateHpBar(target);
    this.floatText(target, '-' + landed.damage, color, { pop: true });
    if (target.hp === 0) this.defeat(target);
    return landed.damage;
  },

  // Kindled Burst (Ember): 5 to every foe next to it, 10 if Burning (half if Drenched); it takes 3 itself, never its last point.
  castKindledBurst(sp, onDone) {
    const s = spells.kindledBurst;
    const foes = this.foesBeside(sp);
    play('fire');
    screenShake(this, 0.004, 160);
    floorLight(this, sp.view.x, sp.view.y, 0xffffff, { size: 1, peak: 0.5, ms: 300 }); // (no squash: the picture breathes by its own tween)
    floorLight(this, sp.view.x, sp.view.y, hex(s.color), { size: 2.4, peak: 0.85, ms: 700 });
    lightNearby(this, sp.view.x, sp.view.y - sp.h / 2, hex(s.color), { radius: 150, peak: 0.7, ms: 500 });
    energyWaves(this, sp.view.x, sp.view.y, hex(s.color), { count: 3, size: 1 });
    this.floatText({ view: sp.view, topY: sp.h }, s.name, s.color, { rise: 20 });
    this.time.delayedCall(180, () => {
      for (const f of foes) {
        let dmg = isBurning(f) ? s.burningDamage : s.damage;
        if (isDrenched(f)) dmg = Math.max(1, Math.round(dmg * terrain.water.fireTimes));
        afterglow(this, f.view.x, f.view.y - 8, 'fire', { level: 3, depth: f.view.depth + 2 });
        this.spiritBlow(f, dmg, '#ff8a3c');
      }
      const recoil = Math.min(s.recoil, sp.hp - 1);
      if (recoil > 0) { sp.hp -= recoil; this.updateHpBar(sp); this.time.delayedCall(250, () => sp.alive && this.floatText(sp, '-' + recoil, '#ffb070', { pop: true })); }
      this.refreshStatusTags();
      this.spiritSkillDone(onDone);
    });
  },
  // Tide Surge (Tide): every foe next to it is Drenched for 2 turns (and a burn is put out).
  castTideSurge(sp, onDone) {
    const s = spells.tideSurge;
    play('heal');
    floorLight(this, sp.view.x, sp.view.y, hex(s.color), { size: 2.4, peak: 0.8, ms: 800 });
    energyWaves(this, sp.view.x, sp.view.y, hex(s.color), { count: 3, size: 1.1 });
    this.floatText({ view: sp.view, topY: sp.h }, s.name, s.color, { rise: 20 });
    this.time.delayedCall(200, () => {
      for (const f of this.foesBeside(sp)) {
        applyDrenched(f, s.turns);
        if (isBurning(f)) cureBurn(f);
        afterglow(this, f.view.x, f.view.y - 8, 'water', { level: 3, depth: f.view.depth + 2 });
        this.floatText(f, 'Drenched', '#7fd0ff', { rise: 40 });
      }
      this.refreshStatusTags();
      this.spiritSkillDone(onDone);
    });
  },

  // Earthen Grip (Stone): a foe up to 2 tiles away in a straight line, one that can be caught in a clash. A foe 2 away is
  // dragged to the tile between (it must be free and climbable). The clash starts; no Break for its first 2 beats.
  gripTargets(sp) {
    if (!sp.clashStart) return [];
    return this.units.filter((f) => {
      if (!f.alive || f.side === sp.side || f.isDecoy || f.hidden || f.engagedWith || !canBeCaught(f)) return false;
      const d = distance(sp, f);
      if (d === 1) return true;
      if (d !== 2 || (f.col !== sp.col && f.row !== sp.row)) return false;
      return !!this.gripPullTile(sp, f);
    });
  },
  gripPullTile(sp, f) {
    const mid = { col: (sp.col + f.col) / 2, row: (sp.row + f.row) / 2 };
    if (this.isBlocked(mid.col, mid.row) || getHeight(mid.col, mid.row) >= ROCK_LEVEL || stepUp(f, mid) > (terrain.climbLimit ?? 1)) return null;
    return mid;
  },
  castEarthenGrip(sp, foe, onDone) {
    const s = spells.earthenGrip;
    play('bash');
    screenShake(this, 0.003, 140);
    this.floatText({ view: sp.view, topY: sp.h }, s.name, s.color, { rise: 20 });
    const pull = distance(sp, foe) === 2 ? this.gripPullTile(sp, foe) : null;
    const grab = () => {
      foe.gripBeats = s.noBreakBeats; // (engagement.js resolveBeat: a Break fails while this lasts)
      this.time.delayedCall(250, () => foe.alive && this.floatText(foe, 'Gripped', s.color, { rise: 44 }));
      this.performEngage(sp, foe, onDone);
    };
    if (!pull) return this.time.delayedCall(250, grab);
    // the drag: earth light under the foe, then it slides to the tile next to the spirit (a pull)
    floorLight(this, foe.view.x, foe.view.y, hex(s.color), { size: 1.3, peak: 0.7, ms: 600 });
    afterglow(this, foe.view.x, foe.view.y - 8, 'earth', { level: 2, depth: foe.view.depth + 2 });
    const p = tileToScreen(pull.col, pull.row);
    this.tweens.add({ targets: foe.view, x: p.x, y: p.y, duration: 260, ease: 'Quad.easeIn', onComplete: () => {
      this.placeUnit(foe, pull.col, pull.row);
      this.refreshWater();
      this.faceNearestOpponent(foe);
      grab();
    } });
  },

  // Gale Rush (Gale): the empty tiles it can dash to, up to 4 in a straight line, through units (not through rocks or off
  // the board). rushPath gives the tiles it passes on the way.
  rushPath(sp, tile) {
    const dc = Math.sign(tile.col - sp.col), dr = Math.sign(tile.row - sp.row);
    const out = [];
    for (let c = sp.col + dc, r = sp.row + dr; ; c += dc, r += dr) {
      out.push({ col: c, row: r });
      if (c === tile.col && r === tile.row) break;
    }
    return out;
  },
  rushTiles(sp) {
    const out = [];
    for (const [dc, dr] of DIRS) {
      for (let n = 1; n <= spells.galeRush.range; n++) {
        const c = sp.col + dc * n, r = sp.row + dr * n;
        if (!isInsideGrid(c, r) || getHeight(c, r) >= ROCK_LEVEL || (this.potAt && this.potAt(c, r)) || (this.spikeAt && this.spikeAt(c, r))) break;
        if (!this.isBlocked(c, r)) out.push({ col: c, row: r });
      }
    }
    return out;
  },
  // The foes a dash to this tile would pass.
  rushFoes(sp, tile) {
    return this.rushPath(sp, tile).map((t) => this.units.find((u) => u.alive && u.col === t.col && u.row === t.row && u.side !== sp.side && !u.isDecoy)).filter(Boolean);
  },
  castGaleRush(sp, tile, onDone) {
    const s = spells.galeRush;
    const path = this.rushPath(sp, tile);
    const foes = this.rushFoes(sp, tile);
    const dc = Math.sign(tile.col - sp.col), dr = Math.sign(tile.row - sp.row);
    play('whoosh');
    this.floatText({ view: sp.view, topY: sp.h }, s.name, s.color, { rise: 20 });
    const p = tileToScreen(tile.col, tile.row);
    const start = { x: sp.view.x, y: sp.view.y };
    for (let i = 0; i < 5; i++) { // a wind streak along the dash
      const t = i / 4;
      const st = this.add.rectangle(start.x + (p.x - start.x) * t, start.y + (p.y - start.y) * t - sp.h * 0.5, 26, 3, hex(s.color), 0.8).setDepth(sp.view.depth + 2).setBlendMode(Phaser.BlendModes.ADD);
      st.rotation = Math.atan2(p.y - start.y, p.x - start.x);
      this.tweens.add({ targets: st, alpha: 0, scaleX: 2, delay: i * 40, duration: 380, onComplete: () => st.destroy() });
    }
    this.tweens.add({ targets: sp.view, x: p.x, y: p.y, duration: 90 * path.length + 80, ease: 'Quad.easeOut', onComplete: () => {
      this.placeUnit(sp, tile.col, tile.row);
      sp.hasMoved = true;
      this.faceNearestOpponent(sp);
      for (const f of foes) {
        if (!f.alive) continue;
        this.spiritBlow(f, s.damage, '#bfd8ff');
        if (!f.alive) continue;
        // shoved 1 tile sideways: away from a point to its side (the side with room, if one side is open)
        const sides = [[dr, dc], [-dr, -dc]];
        const open = sides.find(([a, b]) => isInsideGrid(f.col + a, f.row + b) && !this.isBlocked(f.col + a, f.row + b)) || sides[0];
        const from = { col: f.col - open[0], row: f.row - open[1] };
        const pushed = this.pushLoser(f, from, s.push);
        if (f.engagedWith && distance(f, f.engagedWith) > 1) endDuel(f);
        if (pushed && (pushed.path.length || pushed.fall)) this.time.delayedCall(150, () => this.knockBack(f, pushed, (open[0] - open[1]) || 1, { text: 'Blown aside!', color: s.color }));
      }
      this.refreshEngagementMarks();
      this.refreshWater();
      this.refreshStatusTags();
      this.spiritSkillDone(onDone);
    } });
  },

  // ---------- Imbue (the sheet's 1a) ----------
  // The allies it can merge into this turn: next to it now, or next to a tile it can still walk to. Kofi too (half).
  imbueTargets(sp) {
    if (!sp.isSpirit || sp.engagedWith) return [];
    const tiles = [{ col: sp.col, row: sp.row }, ...(sp.hasMoved && this.stepsLeft(sp) <= 0 ? [] : getReachableTiles(sp.col, sp.row, this.stepsLeft(sp), (c, r) => this.isBlocked(c, r), moveRules(sp)))];
    return this.units.filter((a) => a.alive && a.side === sp.side && !a.isSpirit && !a.isDecoy && tiles.some((t) => distance(t, a) === 1));
  },
  // Where it walks to merge: where it stands if that is next to the ally, else the nearest tile next to the ally.
  imbueTile(sp, ally) {
    if (distance(sp, ally) === 1) return null;
    const tiles = getReachableTiles(sp.col, sp.row, this.stepsLeft(sp), (c, r) => this.isBlocked(c, r), moveRules(sp)).filter((t) => distance(t, ally) === 1);
    return tiles.sort((a, b) => distance(sp, a) - distance(sp, b))[0] || null;
  },
  // What Imbue would give: { verse, power, turns }. Strength by the Reading it was called with: 1 to 2 half, 3 to 4
  // full, 5 or more full and 1 turn longer. Kofi himself: half (Baiyee 4 Dec).
  imbueGift(sp, ally) {
    const s = spells.imbue;
    const verse = s.verses[sp.kind];
    const weak = sp.strength <= s.weakUpTo;
    const power = ally === sp.owner || weak ? s.kofiPower : 1;
    const turns = s.turns + (!weak && sp.strength >= s.strongFrom ? s.strongExtraTurns : 0);
    return { verse, power, turns };
  },
  castImbue(sp, ally, onDone) {
    const merge = () => {
      if (!sp.alive) return onDone();
      const gift = this.imbueGift(sp, ally);
      this.faceToward(sp, ally.view.x - sp.view.x, ally.view.y - sp.view.y);
      play('spell');
      this.claimStream(ally, sp, hex(sp.S.color)); // the spirit's light streams into the ally (Claim's stream, 10.56)
      this.tweens.add({ targets: sp.view, alpha: 0, scale: 0.3, x: ally.view.x, y: ally.view.y, duration: 420, ease: 'Quad.easeIn' });
      this.time.delayedCall(460, () => {
        applyBuff(ally, gift.verse, gift.power);
        statusOf(ally).buff.turnsLeft = gift.turns; // (2 turns, as Layra's Verses; a strong Reading 3)
        buffCastFx(this, ally.view.x, ally.view.y, gift.verse, ally);
        const word = (spells[gift.verse].effect || spells[gift.verse].button) + (gift.power < 1 ? ' (half)' : '');
        this.floatText(ally, word, spells[gift.verse].color || sp.S.color, { pop: true });
        if (gift.verse === 'renewal') this.renewalTick(ally, 300, true); // (Renewal heals as it is given, 1.79)
        this.removeSpirit(sp, null); // merged: the spirit is gone (its passives and skill with it)
        this.showStanding(ally);
        this.refreshStatusTags();
        // the spirit's turn is over with it (the AI's wrap-up ends a turn whose unit is gone by itself)
        // (a player's spirit: nothing else ends this turn, so it ends here; a turn the AI plays ends in its own wrap-up, and
        // ending it twice would cut the next fighter's turn short)
        if (!sp.aiTurn) this.time.delayedCall(500, () => { if (!this.battleOver && this.activeUnit === sp) this.endTurn(); });
        this.spiritSkillDone(onDone, 300);
      });
    };
    const tile = this.imbueTile(sp, ally);
    if (tile) this.walkUnit(sp, tile.col, tile.row, merge); else merge();
  },

  // ---------- the AI ----------
  // Where Kofi's AI would call a spirit, or null: the spirit his Reading gives, worth calling when it has work to do.
  // Not while his spirit is out. The tile next to him nearest the foes (Ember, Gale, Stone) or his friends (Tide).
  spiritChoice(unit) {
    if (!unit.spells.includes('callSpirit') || !canAfford(unit, 'callSpirit') || this.spiritOf(unit)) return null;
    const tiles = this.spiritTiles(unit);
    if (!tiles.length) return null;
    const kind = this.spiritKindAt(unit);
    const foes = this.units.filter((u) => u.alive && u.side !== unit.side && !u.hidden && !u.isDecoy);
    const friends = this.units.filter((u) => u.alive && u.side === unit.side && !u.isDecoy && !u.isSpirit);
    if (!foes.length) return null;
    const near = (t, list) => Math.min(...list.map((o) => distance(t, o)));
    // worth it (it acts once its meter fills): the Tide when a friend (or he) is hurt; the others when a foe is within
    // the spirit's own walk plus 2 of the tile, so its first turn can reach someone
    const hurt = friends.filter((a) => a.hp < a.maxHp * 0.75 && distance(a, unit) <= 4);
    const walk = jobs[SPIRITS[kind].job].stats.move + 2;
    const pool = kind === 'tide' ? tiles : tiles.filter((t) => near(t, foes) <= walk);
    if (kind === 'tide' ? !hurt.length : !pool.length) return null;
    const best = pool.sort((a, b) => (kind === 'tide' ? near(a, hurt) - near(b, hurt) : 0) || near(a, foes) - near(b, foes))[0];
    return { id: 'callSpirit', target: best };
  },
  // The answer to a foe's spirits (13.83): the spirit a fighter should break with this blow, or null. A kill on a
  // fighter in reach comes first. Then the Gale if this blow breaks it (fast, fragile, it shoves friends around), then
  // any spirit this blow breaks whose next turn is worth 4 or more (spiritThreat: an Ember among friends, a Tide next
  // to hurt foes it would heal).
  spiritToBreak(unit, targets) {
    const spirits = targets.filter((t) => t.isSpirit && t.side !== unit.side);
    if (!spirits.length) return null;
    const dmg = (t) => getDamage(unit, t);
    if (targets.some((t) => !t.isSpirit && !t.isDecoy && dmg(t) >= t.hp)) return null;
    const breakable = spirits.filter((s) => dmg(s) >= s.hp);
    return breakable.find((s) => s.kind === 'gale') || breakable.filter((s) => this.spiritThreat(s) >= 4).sort((a, b) => this.spiritThreat(b) - this.spiritThreat(a))[0] || null;
  },
  // Kofi's free swap in the AI: caught in a clash (the spirit takes it over; best with Stone), or a foe is next to him and
  // none next to his spirit, so he slips out to its tile.
  spiritSwapAi(unit) {
    const sp = this.spiritOf(unit);
    if (!sp || this.spiritBlock(unit, 'spiritSwap')) return false;
    if (unit.engagedWith) return this.swapWithSpirit(unit);
    const foes = this.units.filter((u) => u.alive && u.side !== unit.side && !u.isDecoy && !u.isSpirit);
    if (!foes.some((f) => distance(f, unit) === 1) || foes.some((f) => distance(f, sp) === 1)) return false;
    return this.swapWithSpirit(unit);
  },

  // A spirit's own turn, played by the computer (an enemy spirit; a hero spirit in AI-both and test-player battles).
  // It weighs Imbue against fighting: on its last turn it merges into the ally that gains most, unless its skill is
  // worth more; on its first turn only for a big gain. Fighting: it walks to the best tile for its kind, then uses its
  // skill when that is worth it, else strikes a foe next to it.
  runSpiritTurn(sp) {
    sp.aiTurn = true; // (Imbue leaves ending the turn to the wrap-up)
    const done = () => { this.busy = false; this.enemyWrapUp(sp); };
    const cast = (id, target) => { this.busy = true; this.castSpell(sp, target, id, done); };
    const imbue = this.bestImbue(sp);
    const lastTurn = sp.movesLeft <= 1;
    const skillNow = this.spiritSkillValue(sp);
    if (imbue && ((lastTurn && imbue.score >= 3 && imbue.score >= skillNow.value) || imbue.score >= 8)) return cast('imbue', imbue.ally);
    if (skillNow.value >= 4) return cast(skillNow.id, skillNow.target);
    // walk first, then act from there
    const tile = this.spiritWalkTile(sp);
    const act = () => {
      if (!sp.alive || this.battleOver) return done();
      const v = this.spiritSkillValue(sp);
      if (v.value >= 3) return cast(v.id, v.target);
      const foe = this.foesBeside(sp).sort((a, b) => a.hp - b.hp)[0]; // the weakest next to it
      if (foe) { this.busy = true; return this.performAttack(sp, foe, done); }
      const late = this.bestImbue(sp);
      if (late && lastTurn && late.score >= 1) return cast('imbue', late.ally);
      return done();
    };
    if (tile) { this.busy = true; this.moveUnit(sp, tile.col, tile.row, act); } else act();
  },
  // The ally Imbue would help most, with a score, or null.
  bestImbue(sp) {
    if (!canAfford(sp, 'imbue')) return null;
    const foes = this.units.filter((u) => u.alive && u.side !== sp.side && !u.isDecoy && !u.isSpirit);
    let best = null;
    for (const a of this.imbueTargets(sp)) {
      const g = this.imbueGift(sp, a);
      const foeNear = foes.some((f) => distance(f, a) <= 2);
      let score = 0;
      if (g.verse === 'fury') score = isMelee(a) && foeNear ? 6 : foeNear ? 3 : 1;
      if (g.verse === 'renewal') score = Math.round((1 - a.hp / a.maxHp) * 12);
      if (g.verse === 'stone') score = a.engagedWith ? 7 : foeNear ? 4 : 1;
      if (g.verse === 'swiftness') score = isMelee(a) && !a.engagedWith ? 4 : 2;
      if (buffOf(a)) score -= 3;
      score *= g.power;
      if (!best || score > best.score) best = { ally: a, score };
    }
    return best;
  },
  // Its active skill from where it stands: { id, target, value } (value 0 when unused or not worth it).
  spiritSkillValue(sp) {
    const none = { id: null, target: null, value: 0 };
    if (sp.kind === 'ember' && canAfford(sp, 'kindledBurst')) {
      const v = this.foesBeside(sp).reduce((s, f) => s + (isBurning(f) ? 4 : 2), 0);
      return { id: 'kindledBurst', target: sp, value: v };
    }
    if (sp.kind === 'tide' && canAfford(sp, 'tideSurge')) {
      const foes = this.foesBeside(sp).filter((f) => !isDrenched(f));
      const sparks = this.units.some((u) => u.alive && u.side === sp.side && u.element === 'lightning') ? 2 : 0;
      return { id: 'tideSurge', target: sp, value: foes.length * (2 + sparks) };
    }
    if (sp.kind === 'stone' && canAfford(sp, 'earthenGrip')) {
      const marks = this.gripTargets(sp).sort((a, b) => b.attack - a.attack);
      if (!marks.length) return none;
      // the grip is best on a foe next to a friend of its side (it pulls the foe off him) or a dangerous fighter
      const friends = this.units.filter((u) => u.alive && u.side === sp.side && !u.isSpirit);
      const pick = marks.find((m) => friends.some((a) => distance(a, m) <= 1)) || marks[0];
      return { id: 'earthenGrip', target: pick, value: 4 + (friends.some((a) => distance(a, pick) <= 1) ? 2 : 0) };
    }
    if (sp.kind === 'gale' && canAfford(sp, 'galeRush')) {
      let best = none;
      for (const t of this.rushTiles(sp)) {
        const n = this.rushFoes(sp, t).length;
        const v = n * 3 + (n && this.foesBeside({ ...sp, col: t.col, row: t.row }).length === 0 ? 1 : 0); // (ending clear of foes)
        if (v > best.value) best = { id: 'galeRush', target: t, value: v };
      }
      return best;
    }
    return none;
  },
  // Where it walks before acting, or null to stay.
  //   Ember: next to the most foes and the fewest friends (Scorch burns both).
  //   Tide: next to the most hurt friends, away from foes (its passive heals foes too).
  //   Stone: holds still when a foe is next to it or in its grip (Unmoving), else walks toward the foe nearest a friend.
  //   Gale: next to the weakest foe it can reach (a Strike that pushes).
  spiritWalkTile(sp) {
    if (this.stepsLeft(sp) <= 0 || sp.engagedWith) return null;
    const foes = this.units.filter((u) => u.alive && u.side !== sp.side && !u.isDecoy && !u.hidden);
    const friends = this.units.filter((u) => u.alive && u.side === sp.side && u !== sp && !u.isDecoy);
    if (!foes.length) return null;
    if (sp.kind === 'stone' && (this.foesBeside(sp).length || (canAfford(sp, 'earthenGrip') && this.gripTargets(sp).length))) return null;
    const tiles = [{ col: sp.col, row: sp.row, stay: true }, ...getReachableTiles(sp.col, sp.row, this.stepsLeft(sp), (c, r) => this.isBlocked(c, r), moveRules(sp))];
    const near = (t, list) => (list.length ? Math.min(...list.map((o) => distance(t, o))) : 9);
    const beside = (t, list) => list.filter((o) => distance(t, o) === 1);
    const score = (t) => {
      if (sp.kind === 'ember') return beside(t, foes).length * 5 - beside(t, friends.filter((f) => !f.isSpirit)).length * 4 - near(t, foes);
      if (sp.kind === 'tide') return beside(t, friends).reduce((s, a) => s + Math.min(6, a.maxHp - a.hp), 0) - beside(t, foes).length * 3 - near(t, friends) * 0.5;
      if (sp.kind === 'stone') { const mark = foes.filter((f) => friends.some((a) => distance(a, f) <= 2)); return -near(t, mark.length ? mark : foes) + (t.stay ? 0.5 : 0); }
      const weak = [...foes].sort((a, b) => a.hp - b.hp)[0];
      return (distance(t, weak) === 1 ? 10 : 0) - near(t, foes) - (beside(t, foes).length > 1 ? 2 : 0);
    };
    let best = tiles[0], bestV = score(tiles[0]);
    for (const t of tiles.slice(1)) { const v = score(t); if (v > bestV) { best = t; bestV = v; } }
    return best.stay ? null : best;
  },
};
