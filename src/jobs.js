import songRules from './data/songs.json';
import { startBag } from './items.js';
import combatRules from './data/engagement.json'; // healthScale (battle length, 18.32)
import kings from './data/kings.json'; // Gadara's starting masks (10.55)
// Jobs: a job is a bundle of battle numbers (health, attack, speed, and so on).
// Instead of typing every number for every unit, a unit in units.json just
// says which job it has. The numbers for each job live in src/data/jobs.json.

// Used for any number a job or unit forgot to give, so a typo in the data
// files cannot break a battle.
//   attack, defense         : weapons (swords, spears, arrows) and armour against them
//   magicAttack, magicDefense: spells (lightning) and the will to resist them
//   mp                      : magic points, spent on spells (0 for units with no spells)
const DEFAULT_STATS = {
  hp: 20,
  mp: 0,
  attack: 5,
  defense: 1,
  magicAttack: 1,
  magicDefense: 1,
  accuracy: 80,
  evade: 10,
  speed: 8,
  move: 3,
  range: 1,
};

// Builds the full set of numbers for one unit.
//   entry : one unit from units.json
//   jobs  : the whole table from jobs.json
//
// The numbers are put together in this order:
//   1. the defaults above
//   2. the unit's job (from jobs.json)
//   3. anything the unit lists itself (for one-off differences)
//
// It returns a new object with everything the battle needs, plus the job's
// name and badge letter for showing on screen.
export function buildUnit(entry, jobs) {
  const job = jobs[entry.job];

  if (!job) {
    console.warn('units.json: unit "' + entry.id + '" has job "' + entry.job + '", which is not in jobs.json');
  }

  const stats = { ...DEFAULT_STATS, ...(job ? job.stats : {}) };

  // Anything the unit lists itself wins over the job
  for (const key of Object.keys(DEFAULT_STATS)) {
    if (entry[key] !== undefined) stats[key] = entry[key];
  }

  // battle length (roadmap 18.32): health in battle is the written health times healthScale (engagement.json)
  stats.hp = Math.max(1, Math.round(stats.hp * (combatRules.healthScale || 1)));

  return {
    ...entry,
    ...stats,
    jobName: job ? job.name : 'Unknown',
    badge: job ? job.badge : '?',
    attackEffect: job && job.attackEffect ? job.attackEffect : 'slash', // how its attack looks: slash, bash, arrow or spark
    attackType: job && job.attackType === 'magic' ? 'magic' : 'weapon', // magic uses magicAttack against magicDefense
    maxMp: stats.mp, // a full pool of magic points
    contest: job && job.contest ? { ...job.contest } : null, // engagement style and numbers (melee jobs only)
    stances: job && job.stances ? { ...job.stances } : null, // which clash stances this job is strong or weak in
    stance: null, // the stance it last fought with in a clash
    bag: startBag(entry), // items carried: { sheaBalm: 1 } (items.json, roadmap Phase 5)
    spells: job && job.spells ? [...job.spells] : [], // spells and skills this job can use
    signature: job && job.signature ? { ...job.signature } : null, // its signature stance in a clash, if any
    passives: job && job.passives ? { ...job.passives } : {}, // quiet rules of its own: the archer's Patient Hunter (19.6), Sudeen's Ward (19.3)...
    counterstep: !!(job && job.counterstep), // Gaha's passive: a close fighter who misses him takes a free Thrust (roadmap 13.59)
    melee: !!(job && job.melee), // a close fighter even with a range above 1 (a spear's reach)
    lineReach: !!(job && job.lineReach), // past 1 tile it only reaches in a straight line
    closeWeapon: job && job.closeWeapon ? { ...job.closeWeapon } : null, // what an archer fights with right next to a foe (a dagger)
    weapon: job && job.closeWeapon ? 'bow' : null, // which one she holds: 'bow' or 'dagger' (Switch weapon, roadmap 13.29)
    attackName: job && job.attackName ? job.attackName : 'Attack', // the name on the attack button
    element: job && job.element ? job.element : null, // what its attack is made of (Layra's: lightning), for Drenched (roadmap 11.4)
    reading: !!(job && job.reading), // Kofi: his spells take the element he reads round him (roadmap 6.38)
    chain: job && job.chain ? { ...job.chain } : null, // lightning that jumps to a second enemy
    closePenalty: job && job.closePenalty ? job.closePenalty : 0, // harder to aim at someone right next to you
    engagedWith: null, // the unit it is locked in an engagement with, if any
    // The two kings (Phase 10, src/kings.js): Gadara's sword-staff end and Mask Gauge, Alagara's Verse slots
    grip: job && job.grip ? job.grip : null, // 'fork' or 'blade' (Gadara's Reverse Grip)
    mask: job && job.maskGauge ? kings.gadara.mask.start : null, // Gadara's Mask Gauge, 0 to 5 (10.53); he starts with 1 (10.55)
    dominion: !!(job && job.dominion), // Gadara's passive: foes' buffs near him are a step weaker
    attune: job && job.attunement ? { echo: null, swapped: false } : null, // Alagara: his Echo Verse
    rhythm: job && job.rhythm ? songRules.rhythms.start : null, // the Songstress (19.10): her Rhythm, Guarding at the start
    status: { offBalance: false, buff: null, hex: null, cooldowns: {} },
  };
}
