import { statMod, isStunned, isDisoriented, isDrenched, isBlinded, attackElement, enchantBonus, isEnchanted, primeBonus, patientBonus } from './status.js';
import conditions from './data/conditions.json';
import rules from './data/engagement.json';
import terrain from './data/terrain.json';
import { slopeLift, slopeMap } from './grid.js';

// How high a tile is. The battle screen hands in the real map (grid.js);
// until then everything counts as flat ground.
let heightOf = () => 0;
export function setHeightLookup(fn) {
  heightOf = fn;
}

// How many levels higher the attacker stands than the defender (negative if lower).
export function heightEdge(attacker, defender) {
  return heightOf(attacker.col, attacker.row) - heightOf(defender.col, defender.row);
}

// Ranged attacks (archers, the Sage) aim better from above and worse uphill.
export function heightAccuracy(attacker, defender) {
  if (attacker.range <= 1 || attacker.melee) return 0; // shooting only, not a spear's reach
  return heightEdge(attacker, defender) * terrain.rangedAccuracyPerLevel;
}

// The rules of attacking. Nothing in this file draws anything. It only does
// maths, so it is easy to test and easy to change.

// How many tiles apart two units are, counting steps up, down, left and right.
export function distance(a, b) {
  return Math.abs(a.col - b.col) + Math.abs(a.row - b.row);
}

// ---------- Line of sight (Suleiman, 29 Oct) ----------
// "Higher blocks should stop all arrows unless the technique has piercing potential."
// An arrow or a thrown weapon flies in a straight line from chest height to
// chest height (terrain.json "sightHeight", in levels above each unit's tile).
// We walk along that line in small steps; if a tile in between has its top at
// or above the line where the line crosses it, the shot is blocked.
// Only the ground blocks shots, not other units. Magic is never blocked.
export function hasClearShot(from, to) {
  const d = distance(from, to);
  if (d <= 1) return true; // right next to it: nothing in between
  const h0 = heightOf(from.col, from.row) + terrain.sightHeight;
  const h1 = heightOf(to.col, to.row) + terrain.sightHeight;
  const steps = d * 8;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    // the point on the line, measured from the middle of the shooter's tile
    const col = Math.floor(from.col + 0.5 + (to.col - from.col) * t);
    const row = Math.floor(from.row + 0.5 + (to.row - from.row) * t);
    if ((col === from.col && row === from.row) || (col === to.col && row === to.row)) continue;
    // a ramp's ground is higher toward its high side (12.2): measure where the line crosses it
    const lift = slopeLift(col, row, from.col + 0.5 + (to.col - from.col) * t - col - 0.5, from.row + 0.5 + (to.row - from.row) * t - row - 0.5);
    if (heightOf(col, row) + lift >= h0 + (h1 - h0) * t) return false;
  }
  return true;
}

// True for units whose normal attack is an arrow (or another missile): they
// need a clear line to the target once it is not right next to them.
// Spears (melee) and magic do not.
export function shootsProjectiles(unit) {
  return unit.range > 1 && !unit.melee && unit.attackType !== 'magic';
}

// Chance (in percent) that the attack lands.
// Attacker accuracy minus defender evade, but never below 5 or above 95,
// so no attack is ever certain and none is ever hopeless.
// Two things make a target easier to hit:
//   - being Off-Balance (it lost an engagement contest)
//   - being busy fighting someone else in an engagement (it is distracted)
//   - (and one makes it harder: lightning aimed at someone right next to the
//     caster, see closePenalty in jobs.json)
//   - height, for ranged attacks: better from above, worse uphill (terrain.json)
export function getHitChance(attacker, defender) {
  // a stunned unit cannot dodge (conditions.json)
  const evade = isStunned(defender) && !conditions.stun.canDodge ? 0 : defender.evade + statMod(defender, 'evade');
  let chance = attacker.accuracy - evade;
  // No Blind Side (Rabdul, 19.4): caught in a clash he still watches his flank, so others get less
  if (isDistracted(defender, attacker)) chance += defender.passives && defender.passives.noBlindSide !== undefined ? defender.passives.noBlindSide : rules.distractedHitBonus;
  if (attacker.closePenalty && distance(attacker, defender) <= 1) chance -= attacker.closePenalty;
  chance += heightAccuracy(attacker, defender); // shooting from high ground, or uphill
  if (isBlinded(attacker)) chance -= conditions.blinded.missPenalty; // it cannot see (Smoke Bomb)
  chance += patientBonus(attacker, usesCloseWeapon(attacker, defender)); // the archer's Patient Hunter (19.6)
  return Math.min(95, Math.max(5, chance));
}

// True if the defender is locked in an engagement with someone other than the attacker.
export function isDistracted(defender, attacker) {
  return !!defender.engagedWith && defender.engagedWith !== attacker;
}

// Damage if the attack lands, always at least 1.
//   weapon attacks (swords, spears, arrows): attack minus defense
//   magic attacks (lightning):               magicAttack minus magicDefense
// Spells count too (a Verse of Fury adds attack, a Verse of Stone adds defense).
export function getDamage(attacker, defender) {
  // hits on a stunned unit are flank hits: extra damage (conditions.json)
  // hits on a fighter caught in a clash with someone else (Distracted) do extra damage too (1.77, engagement.json)
  const flank = (isStunned(defender) ? conditions.stun.flankDamage : 0) + (isDistracted(defender, attacker) ? rules.distractedDamageBonus || 0 : 0);
  if (attacker.attackType === 'magic') {
    const power = attacker.magicAttack + statMod(attacker, 'magicAttack');
    // a Disoriented unit takes extra damage from every kind of magic (conditions.json)
    const dazed = isDisoriented(defender) ? conditions.disoriented.magicDamage : 0;
    return soaked(attacker, defender, Math.max(1, power - (defender.magicDefense + statMod(defender, 'magicDefense'))) + flank + dazed);
  }
  const attack = attacker.attack + statMod(attacker, 'attack') + (usesCloseWeapon(attacker, defender) ? attacker.closeWeapon.attack : 0);
  // a weapon under Rabdul's Enchant burns: extra damage on top (less on a Drenched target)
  // Prime Bow (1.82): a drawn bow adds its bonus to the archer's attack
  const primed = primeBonus(attacker, defender, usesCloseWeapon(attacker, defender));
  // every weapon hit does weaponDamageBonus more after defense (balance pass 18.32: battles were too long)
  const bonus = rules.weaponDamageBonus || 0;
  return soaked(attacker, defender, Math.max(1, attack + primed - (defender.defense + statMod(defender, 'defense'))) + bonus + flank) + enchantBonus(attacker, defender);
}

// A Drenched target (roadmap 11.4) takes more from lightning and less from
// fire (terrain.json, water); other attacks are unchanged. Never below 1.
function soaked(attacker, defender, damage) {
  if (!isDrenched(defender)) return damage;
  const element = attackElement(attacker);
  const times = element === 'lightning' ? terrain.water.lightningTimes : element === 'fire' ? terrain.water.fireTimes : 1;
  return Math.max(1, Math.round(damage * times));
}

// Layra's Skyfall (roadmap 6.65): her plain Lightning comes down from the sky on a Drenched target (terrain.json, water.skyfall).
export function skyfallOn(attacker, defender) {
  return attacker.attackEffect === 'spark' && attackElement(attacker) === 'lightning' && !defender.isDecoy && isDrenched(defender);
}

// How a Drenched target changes this attacker's damage: 'more', 'less' or null (previews).
export function drenchedEffect(attacker, defender) {
  if (!isDrenched(defender)) return null;
  if (isEnchanted(attacker) && attacker.attackType !== 'magic') return 'less'; // the water dulls an enchanted weapon's flames
  const element = attackElement(attacker);
  return element === 'lightning' ? 'more' : element === 'fire' ? 'less' : null;
}

// True when an archer is right next to its target: it fights with its close
// weapon (a dagger, weaker than the bow), not its bow. See closeWeapon in jobs.json.
export function usesCloseWeapon(attacker, defender) {
  return holdsDagger(attacker) && distance(attacker, defender) <= 1;
}

// True when the unit has a close weapon and is holding it now (roadmap 13.29: the archer chooses
// with Switch weapon; it is no longer swapped for her when a foe comes near).
export function holdsDagger(unit) {
  return !!unit.closeWeapon && unit.weapon === 'dagger';
}

// Lightning jumps: the enemy nearest to the one just struck (within the
// chain's range, not the one struck, still standing), or null.
export function chainTarget(attacker, struck, units) {
  if (!attacker.chain) return null;
  let best = null;
  for (const u of units) {
    if (!u.alive || u === struck || u.side === attacker.side) continue;
    const d = distance(struck, u);
    if (d <= attacker.chain.range && (best === null || d < distance(struck, best))) best = u;
  }
  return best;
}

// Damage from the jump: a share of the full damage, at least 1.
export function chainDamage(attacker, defender) {
  return Math.max(1, Math.round(getDamage(attacker, defender) * attacker.chain.share));
}

// Every living unit on the other side that this attacker can reach right now.
// "range" is how many tiles away it can hit. Range 1 means next to it.
export function getTargetsInRange(attacker, units) {
  return units.filter((other) => other.alive && other.side !== attacker.side && inReach(attacker, other));
}

// True if the attacker can hit this spot from where it stands: within its
// range, for a spear ("lineReach" in jobs.json) only in a straight line once
// it is past the tile next to it, and for an archer only with a clear shot
// (no higher block in the way, see hasClearShot).
export function inReach(attacker, spot) {
  const d = distance(attacker, spot);
  if (d < 1 || d > attacker.range + highReach(attacker, spot)) return false;
  // an archer with a dagger in hand reaches only the next tile; with the bow there is no room to draw it there
  if (attacker.closeWeapon && attacker.weapon) {
    if (holdsDagger(attacker) ? d > 1 : d < 2) return false;
  }
  if (attacker.lineReach && d > 1) return attacker.col === spot.col || attacker.row === spot.row;
  if (shootsProjectiles(attacker) && !hasClearShot(attacker, spot)) return false;
  return true;
}

// High ground reaches further (roadmap 12.2, the slopes): an arrow or a thrown weapon shot from
// terrain.json slopes.reachLevels or more levels above the target flies one tile further. Only on
// a map with slopes (the layered cavern); a bow with a dagger in hand gets nothing.
export function highReach(attacker, spot) {
  if (!slopeMap() || !shootsProjectiles(attacker) || !spot || spot.col === undefined) return 0;
  return heightEdge(attacker, spot) >= terrain.slopes.reachLevels - 1e-6 ? 1 : 0;
}

// Rolls the dice for one attack.
// "random" gives a number from 0 up to (but not including) 1. We pass it in
// so tests can control it. In the real game it is Math.random.
// Returns { hit: true or false, damage: number, hitChance: number }
export function rollAttack(attacker, defender, random = Math.random) {
  const hitChance = getHitChance(attacker, defender);
  const hit = random() * 100 < hitChance;
  return {
    hit,
    damage: hit ? getDamage(attacker, defender) : 0,
    hitChance,
  };
}
