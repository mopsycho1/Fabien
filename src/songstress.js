// The Songstress, Akéwì (roadmap 19.10, 29 Nov), the squad's main healer, from Suleiman's "Songstress — Class Sheet.pdf".
// Her numbers are in src/data/songs.json (Rhythms, Drumbeat, songs, blessing riders, Heartening Presence) and spells.json
// (rhythmMending, rhythmGuarding, rhythmStriking, praiseSong, mendingChant, rallyingRefrain, catchBreath). These methods are
// mixed into BattleScene, like the kings' and the new classes'. The songs on a unit live in src/status.js (songsOn, songMod).
//
// RHYTHM      a free switch once a turn (Mending, Guarding, Striking), kept until she changes it; Guarding at the start
// DRUMBEAT    her plain attack, reach 3 (magic): Mending half damage and +1 MP, Striking +2 and ignores 1 defense
// PRAISE SONG one foe within 3 and every ally within 2 of her: damage times 0.5, 1, 1.5; allies healed 2 and Heartened,
//             Heartened, or Inspired
// MENDING     one ally within 3 (or herself): +12, +8, +5, a cure in Mending and Guarding, +1 defense in Guarding,
//             +10 charge in Striking; blessing riders on top
// REFRAIN     every ally within 2 (herself too): +6, +4 and Off-Balance cleared, +2 and the next clash beat +2
// BREATH      rest the turn: +5 MP; Exposed in Striking
// PRESENCE    (passive) allies within 2 of her regain 1 extra Poise at the start of their turn
import spells from './data/spells.json';
import songRules from './data/songs.json';
import poiseRules from './data/engagement.json';
import { getHitChance, getDamage, distance, hasClearShot } from './combat.js';
import { applySong, cureOne, clearOffBalance, applyExposed, restoreMp, canAfford, isPoisoned, isBurning, isDisoriented, isOffBalance, isStunned, buffOf } from './status.js';
import { poiseOf } from './engagement.js';
import { sfxHas, sfxAt } from './spellArt.js';
import { floorLight, lightNearby } from './fxLayers.js';
import { play } from './audio.js';
import { styleOf, ratio } from './aiStyle.js';

export const SONG_KINDS = ['rhythm', 'praise', 'mending', 'refrain', 'breath'];
export const SONG_SELF_KINDS = ['refrain', 'breath']; // tap the skill again (or her tile) to use it
const RHYTHM_ID = { mending: 'rhythmMending', guarding: 'rhythmGuarding', striking: 'rhythmStriking' };
const GOLD = 0xf2c86a;

export function rhythmOf(unit) {
  return (unit && unit.rhythm) || songRules.rhythms.start;
}

// Drumbeat's damage on a hit, by her Rhythm (songs.json drumbeat). Any other fighter: its usual damage.
export function drumbeatDamage(attacker, target) {
  if (!attacker.rhythm) return getDamage(attacker, target);
  const r = songRules.drumbeat[rhythmOf(attacker)] || {};
  if (r.ignoreDefense) {
    const softer = { ...target, defense: target.defense - r.ignoreDefense, magicDefense: target.magicDefense - r.ignoreDefense };
    return getDamage(attacker, softer) + (r.bonus || 0);
  }
  return Math.max(1, Math.round(getDamage(attacker, target) * (r.times || 1)) + (r.bonus || 0));
}

// The blessing an ally carries now, for the riders (Swift, Earth's Bulwark, Fury, Renewal), or null.
function blessingOf(unit) {
  const b = unit.status && unit.status.buff;
  return b && songRules.riders[b.id] ? b.id : null;
}

// What Mending Chant gives this ally in this Rhythm, riders included (no side effects): { heal, cure, steady, ct, poise, renewal }
export function mendingPlan(caster, ally) {
  const sp = spells.mendingChant, r = rhythmOf(caster), R = songRules.riders, bless = blessingOf(ally);
  let heal = sp.heal[r];
  let ct = (sp.ct && sp.ct[r]) || 0, poise = 0, renewal = 0;
  if (bless === 'stone') heal += R.stone.mendingHeal;
  if (bless === 'fury') { heal += R.fury.mendingHeal; poise = R.fury.mendingPoise; }
  if (bless === 'swiftness') ct += R.swiftness.mendingCt;
  if (bless === 'renewal') renewal = R.renewal.mendingTurns;
  return { heal: Math.max(0, heal), cure: !!sp.cure[r], steady: (sp.steady && sp.steady[r]) || null, ct, poise, renewal, rider: bless };
}

export const songstressMethods = {
  // ---------- can it be used now? ----------
  songBlock(unit, id) {
    const spell = spells[id];
    if (!spell || !SONG_KINDS.includes(spell.kind)) return null;
    if (spell.kind === 'rhythm') {
      if (rhythmOf(unit) === spell.rhythm) return 'now';
      if (unit.rhythmSwitched) return 'once a turn';
      return null;
    }
    if (spell.kind === 'praise' && !this.songTargets(unit, id).length) return 'no foe in reach';
    return null;
  },
  // Who a song can be aimed at (for the lit tiles and the AI)
  songTargets(unit, id) {
    const spell = spells[id];
    if (spell.kind === 'praise') {
      return this.units.filter((t) => t.alive && t.side !== unit.side && this.canSee(unit, t) && distance(unit, t) <= spell.range && hasClearShot(unit, t));
    }
    if (spell.kind === 'mending') return this.units.filter((t) => t.alive && !t.isDecoy && t.side === unit.side && distance(unit, t) <= spell.range);
    return [unit];
  },
  // Her friends within "r" tiles of her, herself too (Praise Song, Rallying Refrain)
  songCircle(unit, r) {
    return this.units.filter((a) => a.alive && !a.isDecoy && !a.spiritKind && a.side === unit.side && distance(unit, a) <= r);
  },

  // ---------- Rhythm: a free switch, once a turn ----------
  setRhythm(unit, rhythm, quiet = false) {
    if (!unit.rhythm || rhythmOf(unit) === rhythm || unit.rhythmSwitched) return false;
    unit.rhythm = rhythm;
    unit.rhythmSwitched = true;
    if (!quiet || unit.view) {
      const info = songRules.rhythms[rhythm];
      play('select');
      if (unit.view) {
        this.floatText(unit, info.name, info.color, { pop: true });
        floorLight(this, unit.view.x, unit.view.y, Number('0x' + info.color.slice(1)), { size: 1.1, peak: 0.45, ms: 500 });
      }
    }
    this.refreshStatusTags();
    if (this.activeUnit === unit) { this.refreshButtons(); this.refreshStatus(); }
    return true;
  },
  useRhythm(unit, id) {
    const why = this.songBlock(unit, id);
    if (why) { this.showMessage(spells[id].button + ': ' + why); return false; }
    return this.setRhythm(unit, spells[id].rhythm);
  },

  // ---------- the start of anyone's turn ----------
  // Heartening Presence: a friend of a Songstress within 2 tiles regains 1 extra Poise (never over the most). Her own
  // once-a-turn Rhythm switch comes back at the start of her turn.
  songTurnStart(unit) {
    if (unit.rhythm) unit.rhythmSwitched = false;
    if (!unit.contest || unit.spiritKind) return;
    const P = songRules.presence;
    const singer = this.units.find((s) => s !== unit && s.alive && s.passives && s.passives.heartening && s.side === unit.side &&
      !isStunned(s) && !isDisoriented(s) && distance(s, unit) <= P.radius);
    if (!singer) return;
    const before = poiseOf(unit);
    unit.poise = Math.min(poiseRules.poise.max, before + P.poise);
    if (unit.poise > before && unit.view) this.time.delayedCall(500, () => unit.alive && this.floatText(unit, 'Poise +' + (unit.poise - before), '#f2d38a', { rise: 40 }));
  },

  // ---------- castSpell hands her skills here ----------
  castSong(caster, target, id, onDone) {
    const spell = spells[id];
    switch (spell.kind) {
      case 'praise': return this.castPraiseSong(caster, target, spell, onDone);
      case 'mending': return this.castMendingChant(caster, target, spell, onDone);
      case 'refrain': return this.castRefrain(caster, spell, onDone);
      case 'breath': return this.castCatchBreath(caster, spell, onDone);
      default: return onDone();
    }
  },

  // A heal on one unit: health back (never over the most), the number floats. Returns what it healed.
  songHeal(unit, amount, wait = 0) {
    const heal = Math.max(0, Math.min(amount, unit.maxHp - unit.hp));
    unit.hp += heal;
    this.updateHpBar(unit);
    if (heal > 0) this.time.delayedCall(wait, () => unit.alive && this.floatText(unit, '+' + heal, '#8fe0b0', { pop: true }));
    return heal;
  },
  // Her drum wave from her to a point (his Golden Drumbeat Wave GIF, flipped and turned to point the way it goes), then onHit.
  drumWave(caster, to, onHit) {
    const from = this.centerOf(caster);
    const dx = to.x - from.x, dy = to.y - from.y;
    const ms = Math.max(220, Math.min(420, Math.hypot(dx, dy) * 1.1));
    const flip = dx < 0;
    const rotation = flip ? Math.atan2(-dy, -dx) : Math.atan2(dy, dx);
    const wave = sfxHas(this, 'drumbeat_wave') ? sfxAt(this, 'drumbeat_wave', from.x, from.y, { flip, rotation, size: 0.8, depth: 96 }) : null;
    if (wave) this.tweens.add({ targets: wave, x: to.x, y: to.y, duration: ms, ease: 'Sine.easeIn' });
    else this.tweens.add({ targets: this.add.circle(from.x, from.y, 6, GOLD).setDepth(96), x: to.x, y: to.y, duration: ms, onComplete: (_, [c]) => c.destroy() });
    play('whoosh');
    this.time.delayedCall(ms, onHit);
    return ms;
  },
  // Her song rising round one unit (the ritual ring), or the healing aura
  songGlow(unit, name, wait = 0) {
    this.time.delayedCall(wait, () => {
      if (!unit.alive || !unit.view) return;
      if (sfxHas(this, name)) sfxAt(this, name, unit.view.x, unit.view.y + (name === 'song_ritual' ? 6 : -unit.centerY * 0.4), { size: name === 'song_ritual' ? 0.9 : 1, depth: unit.view.depth + 2 });
      floorLight(this, unit.view.x, unit.view.y, GOLD, { size: 1.2, peak: 0.5, ms: 600 });
    });
  },
  // She plays: her drumming picture towards dx, back to her stance by newFinish
  drumPose(caster, dx) {
    this.faceToward(caster, dx || 1, 0);
    this.showPose(caster, 'cast', dx || 1);
  },

  castPraiseSong(caster, target, spell, onDone) {
    const r = rhythmOf(caster);
    const hit = Math.random() * 100 < getHitChance(caster, target);
    let damage = 0, note = null;
    if (hit) {
      const landed = this.landHit(target, Math.max(1, Math.round(getDamage(caster, target) * (spell.times[r] || 1))));
      damage = landed.damage; note = landed.note;
      target.hp = Math.max(0, target.hp - damage);
      if (target.hp === 0) this.defeat(target);
    }
    // her allies get their part hit or miss
    const allies = this.songCircle(caster, spell.allyRadius);
    for (const a of allies) {
      if (r === 'mending') { this.songHeal(a, spell.mendingHeal, 700); applySong(a, 'heartened', caster); }
      else if (r === 'guarding') applySong(a, 'heartened', caster);
      else applySong(a, 'inspired', caster);
    }
    const dx = target.view.x - caster.view.x;
    this.faceToward(caster, dx, target.view.y - caster.view.y);
    this.drumPose(caster, dx);
    play('spell');
    this.songGlow(caster, 'song_ritual');
    const word = r === 'striking' ? 'Inspired' : 'Heartened';
    allies.forEach((a, i) => { if (a !== caster) this.songGlow(a, 'song_ritual', 160 + i * 80); this.time.delayedCall(900 + i * 60, () => a.alive && this.floatText(a, word, songRules.songs[r === 'striking' ? 'inspired' : 'heartened'].color, { rise: 44 })); });
    const ms = this.drumWave(caster, this.centerOf(target), () => this.showImpact(caster, target, { hit, damage, note }, dx, target.hp === 0));
    this.newFinish(onDone, ms + 1100, caster);
  },

  castMendingChant(caster, target, spell, onDone) {
    const plan = mendingPlan(caster, target);
    const healed = this.songHeal(target, plan.heal, 520);
    const cured = plan.cure ? cureOne(target) : null;
    if (plan.steady) applySong(target, plan.steady, caster);
    if (plan.ct) target.ct = (target.ct || 0) + plan.ct;
    if (plan.poise && target.contest) target.poise = Math.min(poiseRules.poise.max, poiseOf(target) + plan.poise);
    if (plan.renewal && target.status.buff && target.status.buff.id === 'renewal') target.status.buff.turnsLeft += plan.renewal;
    const dx = target === caster ? 1 : target.view.x - caster.view.x;
    this.drumPose(caster, dx);
    play('spell');
    this.songGlow(target, 'song_heal', 200);
    if (target.view) lightNearby(this, target.view.x, target.view.y - target.centerY, 0x8fe0d8, { radius: 90, peak: 0.55, ms: 600 });
    const words = [];
    if (cured) words.push('Cured');
    if (plan.steady) words.push('Steadied');
    if (plan.ct) words.push('Turn sooner');
    if (plan.poise) words.push('Poise +' + plan.poise);
    if (plan.renewal) words.push('Renewal +' + plan.renewal);
    words.forEach((w, i) => this.time.delayedCall(900 + i * 330, () => target.alive && this.floatText(target, w, '#9fdc8a', { rise: 46 })));
    if (!healed && !words.length) this.time.delayedCall(520, () => this.floatText(target, 'Mended', '#9fdc8a', { rise: 40 }));
    this.newFinish(onDone, 1100 + words.length * 300, caster);
  },

  castRefrain(caster, spell, onDone) {
    const r = rhythmOf(caster);
    const allies = this.songCircle(caster, spell.radius);
    this.drumPose(caster, 1);
    play('spell');
    this.songGlow(caster, 'song_ritual');
    allies.forEach((a, i) => {
      this.songHeal(a, spell.heal[r], 600 + i * 80);
      if (spell.clearOffBalance[r] && isOffBalance(a)) { clearOffBalance(a); this.time.delayedCall(950, () => a.alive && this.floatText(a, 'Steady', '#f2d38a', { rise: 44 })); }
      if (spell.beat[r]) a.songBeat = spell.beat[r];
      if (a !== caster) this.songGlow(a, 'song_heal', 200 + i * 80);
    });
    this.newFinish(onDone, 1200, caster);
  },

  castCatchBreath(caster, spell, onDone) {
    const before = caster.mp || 0;
    restoreMp(caster, spell.restore);
    const exposed = spell.exposed[rhythmOf(caster)];
    if (exposed) applyExposed(caster, exposed);
    this.showPose(caster, 'kneel', 1);
    play('select');
    this.time.delayedCall(300, () => this.floatText(caster, '+' + ((caster.mp || 0) - before) + ' MP', '#7fb8ff', { pop: true }));
    if (exposed) this.time.delayedCall(700, () => this.floatText(caster, 'Exposed', '#ff9a7a', { rise: 44 }));
    this.newFinish(onDone, 1100, caster);
  },

  // The line under the board while a song is aimed (what it will do)
  songPreview(unit, t, id) {
    const sp = spells[id], r = rhythmOf(unit), rn = songRules.rhythms[r].name;
    if (sp.kind === 'praise') {
      const n = this.songCircle(unit, sp.allyRadius).length;
      const what = r === 'mending' ? 'heals ' + sp.mendingHeal + ' and Heartens' : r === 'guarding' ? 'Heartens' : 'Inspires';
      return 'Praise Song (' + rn + ') at ' + t.name + ': ' + getHitChance(unit, t) + '%, ' + Math.max(1, Math.round(getDamage(unit, t) * sp.times[r])) + ' damage; ' + what + ' ' + n + ' all' + (n === 1 ? 'y' : 'ies') + ' near you. Tap again.';
    }
    if (sp.kind === 'mending') {
      const p = mendingPlan(unit, t);
      const extra = [p.cure ? 'a cure' : '', p.steady ? '+1 defense' : '', p.ct ? '+' + p.ct + ' charge' : '', p.poise ? '+1 Poise' : '', p.renewal ? 'Renewal +1 turn' : ''].filter(Boolean);
      return 'Mending Chant (' + rn + ') on ' + t.name + ': +' + Math.min(p.heal, t.maxHp - t.hp) + ' health' + (extra.length ? ', ' + extra.join(', ') : '') + '. Tap again.';
    }
    return sp.name + ' (' + rn + '). ' + sp.text;
  },

  // ---------- her AI (either side): picks a Rhythm for the turn, then a song, or null for a Drumbeat ----------
  // Support style (aiStyles.json h7). Heal the most hurt friend in reach; a group heal when two or more near her are hurt;
  // Praise Song when friends stand by her and a foe is in reach; Catch Breath when low on MP and safe. The Rhythm follows
  // the plan: Mending to heal someone badly hurt (or to drum back MP), Striking when friends are well and a foe is open
  // (Stunned, Off-Balance or Disoriented), Guarding otherwise.
  songstressChoice(unit, seen) {
    if (!unit.rhythm || unit.engagedWith || unit.hasActed) return null;
    const style = styleOf(unit);
    const foes = seen.filter((t) => t.alive && t.side !== unit.side && !t.isDecoy);
    const friends = this.units.filter((a) => a.alive && !a.isDecoy && !a.spiritKind && a.side === unit.side);
    const ready = (id) => unit.spells.includes(id) && canAfford(unit, id) && !this.songBlock(unit, id);
    const needs = (a) => a.maxHp - a.hp + (isPoisoned(a) || isBurning(a) || isDisoriented(a) ? 6 : 0);
    const want = (r) => this.setRhythm(unit, r, true);
    const allWell = friends.every((a) => ratio(a) >= style.careAt);
    const open = foes.find((f) => (isStunned(f) || isOffBalance(f) || isDisoriented(f)) && distance(unit, f) <= unit.range);
    // 1. Mending Chant on the friend who needs it most, in reach
    if (ready('mendingChant')) {
      const hurt = friends.filter((a) => distance(unit, a) <= spells.mendingChant.range && (ratio(a) <= style.careAt || isPoisoned(a) || isBurning(a) || isDisoriented(a)))
        .sort((a, b) => needs(b) - needs(a) || ratio(a) - ratio(b));
      // 2. Rallying Refrain first when two or more near her have lost 6 or more
      const circle = this.songCircle(unit, spells.rallyingRefrain.radius).filter((a) => a.maxHp - a.hp >= 6 || isOffBalance(a));
      if (ready('rallyingRefrain') && circle.length >= 2) { want(circle.some((a) => ratio(a) <= 0.5) ? 'mending' : 'guarding'); return { id: 'rallyingRefrain', target: unit }; }
      if (hurt.length) { want(ratio(hurt[0]) <= 0.5 || isPoisoned(hurt[0]) || isBurning(hurt[0]) ? 'mending' : 'guarding'); return { id: 'mendingChant', target: hurt[0] }; }
    }
    // 3. Praise Song: a foe in reach and a friend beside her (herself counts only when nobody else is near)
    if (ready('praiseSong')) {
      const near = this.songCircle(unit, spells.praiseSong.allyRadius).filter((a) => a !== unit);
      const marks = this.songTargets(unit, 'praiseSong').filter((t) => !t.isDecoy);
      if (near.length && marks.length) {
        want(near.some((a) => ratio(a) <= 0.5) ? 'mending' : allWell ? 'striking' : 'guarding');
        const pick = this.styleSort(unit, marks)[0];
        return { id: 'praiseSong', target: pick };
      }
    }
    // 4. Catch Breath: too little MP for a song and no foe can reach her next turn
    const mp = unit.mp || 0;
    const threatened = foes.some((f) => distance(unit, f) <= (f.move || 3) + (f.range || 1));
    if (ready('catchBreath') && mp < spells.mendingChant.mp && !threatened) { want('guarding'); return { id: 'catchBreath', target: unit }; }
    // 5. a Drumbeat (the usual attack): Striking on an open foe with friends well, Mending to drum MP back when low
    if (open && allWell) want('striking');
    else if (mp < spells.mendingChant.mp) want('mending');
    else want('guarding');
    return null;
  },
};

export { RHYTHM_ID };
