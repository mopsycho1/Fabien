var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/combat.js
var combat_exports = {};
__export(combat_exports, {
  chainDamage: () => chainDamage,
  chainTarget: () => chainTarget,
  distance: () => distance,
  drenchedEffect: () => drenchedEffect,
  getDamage: () => getDamage,
  getHitChance: () => getHitChance,
  getTargetsInRange: () => getTargetsInRange,
  hasClearShot: () => hasClearShot,
  heightAccuracy: () => heightAccuracy,
  heightEdge: () => heightEdge,
  highReach: () => highReach,
  holdsDagger: () => holdsDagger,
  inReach: () => inReach,
  isDistracted: () => isDistracted,
  rollAttack: () => rollAttack,
  setHeightLookup: () => setHeightLookup,
  shootsProjectiles: () => shootsProjectiles,
  skyfallOn: () => skyfallOn,
  usesCloseWeapon: () => usesCloseWeapon
});
module.exports = __toCommonJS(combat_exports);

// src/data/spells.json
var spells_default = {
  swiftness: {
    name: "Verse of Swiftness",
    button: "Swiftness",
    short: "SWIFT",
    icon: "swiftness",
    card: "swiftness",
    effect: "Swift",
    kind: "buff",
    group: "Blessings",
    color: "#9fd4ff",
    range: 3,
    turns: 2,
    stat: "agility",
    amount: 3,
    slipChance: 30,
    boosts: {
      evade: 15,
      move: 1
    },
    text: "+15 evade, +1 move. In a clash: +3 agility.",
    mp: 3,
    use: "both",
    affinity: {
      jobs: [
        "scout",
        "spearman"
      ],
      times: 2,
      who: "a scout or spearman"
    },
    freeClimb: {
      jobs: [
        "sage"
      ],
      text: "A Sage (Layra) hops from one high spot to another: her moves ignore height, and she flies over anyone in her way."
    }
  },
  stone: {
    name: "Verse of Stone",
    button: "Stone",
    short: "EARTH",
    icon: "stone",
    card: "stone",
    effect: "Earth's Bulwark",
    effectNote: "Suleiman 30 Oct: the effect of the Verse of Stone is called Earth's Bulwark. Its short word is EARTH because BULWARK is already the Warden's signature.",
    kind: "buff",
    group: "Blessings",
    color: "#d9b77a",
    range: 3,
    turns: 2,
    stat: "guard",
    amount: 3,
    holdChance: 30,
    boosts: {
      defense: 2
    },
    text: "Earth's Bulwark, +2 defense. In a clash: +3 guard, harder to push.",
    mp: 3,
    use: "both",
    affinity: {
      jobs: [
        "guardian",
        "warden"
      ],
      times: 2,
      who: "a shield-bearer"
    },
    stillGuard: {
      jobs: [
        "spearman"
      ],
      damageTaken: 0.5,
      unpushable: true,
      text: "A spearman (Gaha) who doesn't move on his turn plants his feet: half damage, and nothing can push him, until his next turn."
    }
  },
  fury: {
    name: "Verse of Fury",
    button: "Fury",
    short: "FURY",
    icon: "fury",
    card: "fury",
    effect: "Fury",
    kind: "buff",
    group: "Blessings",
    color: "#ff8a5c",
    range: 3,
    turns: 2,
    stat: "power",
    amount: 3,
    boosts: {
      attack: 2
    },
    text: "+2 attack. In a clash: +3 power.",
    mp: 3,
    use: "both",
    affinity: {
      jobs: [
        "warlord",
        "striker"
      ],
      times: 2,
      who: "a heavy hitter"
    }
  },
  spiritBoltFire: {
    name: "Ember Bolt",
    button: "Ember Bolt",
    short: "EMBER",
    kind: "bolt",
    element: "fire",
    reads: "fire",
    color: "#ff8a3c",
    burn: 2,
    turns: 3,
    mp: 0,
    use: "enemy",
    text: "Kofi reads Fire: his Spirit Bolt sets the target alight, 2 damage a turn for 3 turns (never the last point; Herbs put it out)."
  },
  spiritBoltWater: {
    name: "Tide Bolt",
    button: "Tide Bolt",
    short: "TIDE",
    kind: "bolt",
    element: "water",
    reads: "water",
    color: "#7fd6c4",
    drench: 2,
    mp: 0,
    use: "enemy",
    text: "Kofi reads Water: his Spirit Bolt leaves the target Drenched for 2 turns, so lightning hurts it more."
  },
  spiritBoltEarth: {
    name: "Stone Bolt",
    button: "Stone Bolt",
    short: "STONE",
    kind: "bolt",
    element: "earth",
    reads: "earth",
    color: "#d9b77a",
    push: 1,
    mp: 0,
    use: "enemy",
    text: "Kofi reads Earth: his Spirit Bolt knocks the target a tile back (into a wall, it slams)."
  },
  spiritBoltStorm: {
    name: "Gale Bolt",
    button: "Gale Bolt",
    short: "GALE",
    kind: "bolt",
    element: "lightning",
    reads: "storm",
    color: "#bfd8ff",
    jump: true,
    mp: 0,
    use: "enemy",
    text: "Kofi reads Storm: his Spirit Bolt jumps to a second enemy within 2 tiles for half damage."
  },
  haunt: {
    name: "Haunt",
    button: "Haunt",
    short: "HAUNT",
    kind: "haunt",
    color: "#8fe0b0",
    range: 4,
    hexTurns: 2,
    resist: { base: 60, perPoint: 8, min: 25, max: 95, note: "13.60: the chance to land, in percent: 60 plus 8 for each point of Kofi's magic attack over the target's magic defense, kept between 25 and 95 (92 against a fighter, 68 against Layra)." },
    turns: 3,
    delay: 0,
    speedLoss: 2,
    drench: 2,
    burnAs: "spiritBoltFire",
    mp: 2,
    use: "enemy",
    text: "A hex: the spirits leave the target Disoriented for its next 2 turns (attack -2, defense -2, evade -10, magic hits it harder; Herbs lift it). It rolls against the target's magic defense first: a strong mind can shake it off. What Kofi reads adds to it when it lands. Fire: it also burns. Water: Drenched. Earth: bound, slower for 3 turns. Storm: shaken, its aim or trance breaks and it is Off-Balance."
  },
  callSpirit: {
    name: "Call Spirit",
    button: "Call Spirit",
    short: "SPIRIT",
    kind: "callSpirit",
    color: "#8fe0b0",
    range: 1,
    mp: 4,
    cooldown: 3,
    lifespan: 2,
    readingBase: 3,
    hpPerPoint: 2,
    pointsPerMain: 2,
    use: "tile",
    note: "13.83 (Suleiman's 'Kofi's Spirits, Unit Kit Sheet', 4 Dec; Baiyee's answers 4 Dec): 4 MP, an empty tile next to Kofi. Kofi's Reading picks the spirit and its strength (the form locks at the summoning). The spirit is a UNIT of Kofi's side (jobs.json spiritEmber, spiritTide, spiritStone, spiritGale): its own turns on the speed meter (it arrives with an empty meter), its own Move, Strike, passive and one active skill per summoning, or Imbue. It fades after 2 of its own turns, when it breaks, or when Kofi falls. One spirit at a time. Reading above 3: +2 health a point (readingBase, hpPerPoint) and +1 to its main stat for every 2 points (pointsPerMain). Ready again after 3 turns (ours). Was 13.72: 3 MP, a tile up to 3 away, the ground picked the spirit, one move at the start of Kofi's turns.",
    spirits: {
      ember: { name: "Ember Spirit", job: "spiritEmber", element: "fire", color: "#ff8a3c", move: "Kindled Burst", text: "Ember (Fire): the glass brawler. Scorch: everyone next to it burns at the start of its turn, friend or foe. Kindled Burst once. Imbue: Fury." },
      tide: { name: "Tide Spirit", job: "spiritTide", element: "water", color: "#6ab8ff", move: "Tide Surge", text: "Tide (Water): the healer. Soothing Tide: everyone next to it is Soothed (+3 for 2 turns), friend or foe. Tide Surge once. Imbue: Renewal." },
      stone: { name: "Stone Spirit", job: "spiritStone", element: "earth", color: "#c9a060", move: "Earthen Grip", text: "Stone (Earth): the holder. Unmoving: Rooted when it holds still; the only spirit that starts clashes. Earthen Grip once. Imbue: Earth's Bulwark." },
      gale: { name: "Gale Spirit", job: "spiritGale", element: "storm", color: "#b4f0b4", move: "Gale Rush", text: "Gale (Storm): the skirmisher. Gust: its Strike pushes 1 tile. Gale Rush once. Imbue: Swiftness." }
    },
    text: "4 MP. Calls a spirit onto an empty tile next to Kofi; what he reads picks it (Fire: Ember, Water: Tide, Earth: Stone, Storm: Gale) and a strong Reading makes it tougher. It takes its own turns (its meter starts empty), with its passive, one active skill per summoning, a Strike, or Imbue to merge into an ally. It fades after 2 of its own turns, or when Kofi falls. One at a time. Ready again after 3 turns."
  },
  spiritSwap: {
    name: "Spirit Swap",
    button: "Spirit Swap",
    short: "SWAP",
    kind: "spiritSwap",
    free: true,
    color: "#8fe0b0",
    range: 0,
    mp: 0,
    use: "self",
    note: "6.49 (Suleiman 15 Nov: Kofi switches places with the spirits he summons). Free, once a turn, no action. In a clash (Kofi's sheet, built 28 Nov) the spirit takes the clash over: Kofi is free, the foe is held (no walking, its plain attack only on the spirit) until the spirit breaks, fades or leaves its side.",
    text: "Free, once a turn, no action: Kofi and his spirit trade places. In a clash the spirit takes it over: Kofi is free, and the foe is held by the spirit until it breaks it."
  },
  kofiRenewal: {
    name: "Renewal",
    button: "Renewal",
    short: "RENEW",
    kind: "renew",
    gives: "renewal",
    color: "#7fd6c4",
    range: 3,
    cooldown: 2,
    mp: 2,
    use: "ally",
    note: `28 Nov (Baiyee): Kofi's healing back as his own spell, not through Infuse, with the numbers it had under Infuse (2 MP, a friend within 3 or himself, ready again after 2 turns). It gives the Renewal Verse ("renewal" below: about 5 percent of health, at least 3, and one weak status lifted, at once and at the start of each of its 3 turns, 1.79). Not on a friend locked in a clash (1.65: it does not tick there).`,
    text: "Heals a friend within 3 tiles, or Kofi: about 5% of its health (at least 3) and one weak status lifted (poison, burn, blinded, disoriented) at once, then again at the start of each of its next 3 turns. Not on a friend in a clash. Ready again after 2 turns."
  },
  infuse: {
    name: "Infuse",
    button: "Infuse",
    short: "INFUSE",
    kind: "infuse",
    color: "#8fe0b0",
    range: 3,
    verses: {
      earth: "stone",
      storm: "swiftness",
      fire: "fury",
      water: "renewal"
    },
    cooldown: 2,
    mp: 2,
    use: "ally",
    note: `Kofi's until 27 Nov (13.72: Call Spirit replaces it in his kit). Not in anyone's kit now; its verses map was the one Alagara's Claim from nature uses (claim "nature").`,
    text: "A blessing for an ally within 3 tiles, or himself, from what Kofi reads. Earth: the Stone Verse. Storm: Swiftness. Fire: Fury. Water: Renewal, a healing that starts at once and goes on for 3 turns. Ready again after 2 turns."
  },
  renewal: {
    name: "Renewal",
    button: "Renewal",
    short: "RENEW",
    kind: "buff",
    group: "Blessings",
    color: "#7fd6c4",
    range: 3,
    turns: 3,
    regen: 0.05,
    minHeal: 3,
    cleanse: 1,
    boosts: {},
    text: "Kofi's healing blessing (his Renewal spell; Alagara's Claim draws it from a Tide Spirit). It heals as soon as it is given, and again at the start of each of its turns: each time about 5% of its health (at least 3 points) and one weak status lifted (poison, burn, blinded or disoriented). Lasts 3 turns.",
    mp: 0,
    use: "both"
  },
  slow: {
    name: "Slow",
    button: "Slow",
    short: "SLOW",
    kind: "hex",
    color: "#b48cff",
    range: 4,
    turns: 2,
    delay: 50,
    speedLoss: 4,
    text: "Its next turn comes later, and it is slower for 2 turns.",
    mp: 4,
    use: "battlefield",
    group: "Hexes",
    icon: "slow"
  },
  husk: {
    name: "Husk",
    button: "Husk",
    short: "HUSK",
    kind: "escape",
    color: "#8fd18a",
    range: 3,
    text: "Leave a decoy that fools the enemy and slip up to 3 tiles away, even out of a clash. Enemies chase the decoy. If nobody strikes it by your next turn, it echoes your next spell: a second bolt of Lightning, or a Verse or Slow twice as strong. Cast under Swiftness, a struck decoy bursts in a howling gust: enemies next to it are blown 2 tiles away.",
    mp: 5,
    use: "both"
  },
  meditate: {
    name: "Meditate",
    button: "Meditate",
    short: "CALM",
    kind: "rest",
    color: "#7fd6c4",
    mp: 0,
    use: "battlefield",
    restore: 6,
    exposed: {
      defense: 2,
      evade: 10
    },
    text: "Sink into a trance: your next turn is spent meditating too (you can't act), then 6 MP come back. You are Exposed until then, so keep allies close."
  },
  spearThrow: {
    name: "Spear Throw",
    button: "Spear Throw",
    short: "THROW",
    kind: "throw",
    color: "#e8c690",
    range: 3,
    push: 1,
    cooldown: 3,
    text: "Hurl the spear at an enemy up to 3 tiles away, 1 tile further for each level you stand above it. A hit knocks it back a tile (off a ledge, it falls; into a wall, it slams and is Disoriented). A higher block in the way stops the throw. Ready again after 3 turns.",
    mp: 0,
    use: "enemy",
    rangePerLevel: 1
  },
  lunge: {
    name: "Lunge",
    button: "Lunge",
    short: "LUNGE",
    kind: "lunge",
    color: "#e8c690",
    range: 4,
    minRange: 2,
    reach: 2,
    bonusPerTile: 1,
    cooldown: 3,
    mp: 0,
    use: "enemy",
    note: "Gaha's Spearman Build (Suleiman, 15 Nov; roadmap 13.59). Numbers are the PDF's defaults. Advance up to 2 tiles in a straight line, then Thrust: +1 damage for each tile he advanced. He stops where his spear (reach 2) just touches the foe, so the foe stands 2 to 4 tiles away in a line (at 2 he does not run: +0). The run does not use up his Move. Not in a clash. Cancels Rooted that turn.",
    text: "Run up to 2 tiles in a straight line at an enemy, then Thrust: 1 extra damage for each tile you ran. The foe must stand 2 to 4 tiles away in a straight line. The run does not use up your Move. Not during a clash. It moves you, so you are not Rooted this turn. Ready again after 3 turns."
  },
  herbs: {
    name: "Herbs",
    button: "Herbs",
    short: "HERBS",
    kind: "heal",
    color: "#9fdc8a",
    range: 2,
    heal: 10,
    cooldown: 3,
    uses: 3,
    text: "Throw a pouch of healing herbs to an ally up to 2 tiles away (one tile further for each level you stand above them), or use it yourself: +10 health, and it cures poison and puts out a burn. Ready again after 3 turns. Only 3 pouches a battle.",
    mp: 0,
    use: "ally",
    rangePerLevel: 1
  },
  poisonArrow: {
    category: "Shots",
    name: "Poison Arrow",
    button: "Poison Arrow",
    short: "POISON",
    kind: "poison",
    color: "#9fdc6a",
    range: 5,
    damageShare: 0.5,
    poison: 3,
    turns: 3,
    cooldown: 3,
    mp: 0,
    use: "enemy",
    text: "Take aim this turn; the arrow flies at the start of your next turn if the target is still within reach and in clear sight (a higher block in the way stops it). Half damage, then 3 damage at the start of each of its next 3 turns. Poison never takes the last point of health, and Herbs cures it. Ready again after 3 turns."
  },
  intercept: {
    name: "Intercept",
    button: "Intercept",
    short: "CHARGE",
    kind: "charge",
    color: "#ffd27a",
    range: 4,
    damageShare: 0.5,
    cooldown: 3,
    mp: 0,
    use: "enemy",
    text: "Charge up to 4 tiles at an enemy and slam it with the shield: half damage, and it's locked in a clash with you. If it was clashing with an ally, you take over and the ally is free. Ready again after 3 turns.",
    effect: "lock"
  },
  shieldToss: {
    name: "Shield Toss",
    button: "Shield Toss",
    short: "TOSS",
    kind: "toss",
    color: "#c9d6e8",
    range: 3,
    damageShare: 0.5,
    stunIfOffBalance: true,
    cooldown: 3,
    mp: 0,
    use: "enemy",
    note: "19.5 (Bull Commander rebalanced, v2): the Stun comes only on a target that was already Off-Balance before the toss (Horn Charge on a Guarding foe sets that up); otherwise damage only. It never makes Off-Balance itself. Before Batch 7 it stunned every target.",
    text: "Hurl the shield at an enemy up to 3 tiles away (a higher block in the way stops it): half damage. A target that was already Off-Balance is also Stunned for a turn (it loses its next turn, can't dodge, takes flank hits +3). Ready again after 3 turns."
  },
  doubleHit: {
    category: "Techniques",
    name: "Double Hit",
    button: "Double Hit",
    short: "DOUBLE",
    kind: "double",
    color: "#9fc4e8",
    range: 1,
    hits: 2,
    damageShare: 0.6,
    chance: 0.35,
    cooldown: 0,
    mp: 0,
    use: "enemy",
    text: "Strike with both heads of the spear: two quick hits on an enemy next to you, each 60% of a normal hit, each rolled on its own. When Rabdul attacks, there is a 35% chance he strikes this way."
  },
  shieldRam: {
    name: "Shield Ram",
    button: "Shield Ram",
    short: "RAM",
    kind: "charge",
    effect: "knockback",
    verse: {
      of: "intercept",
      with: "stone"
    },
    color: "#d9b77a",
    range: 4,
    damageShare: 0.5,
    push: 2,
    mp: 3,
    use: "enemy",
    text: "Stone turns Intercept into this: charge up to 4 tiles and ram the enemy 2 tiles back, no clash. Into a wall, it slams and is Disoriented. 3 Verse MP."
  },
  furyCharge: {
    name: "Furious Charge",
    button: "Furious Charge",
    short: "FURY",
    kind: "charge",
    effect: "strike",
    verse: {
      of: "intercept",
      with: "fury"
    },
    color: "#ff8a5c",
    range: 4,
    damageShare: 1,
    mp: 3,
    use: "enemy",
    text: "Fury turns Intercept into this: charge up to 4 tiles and hit with your full strength, no clash. 3 Verse MP."
  },
  blitz: {
    name: "Blitz",
    button: "Blitz",
    short: "BLITZ",
    kind: "charge",
    effect: "stun",
    verse: {
      of: "intercept",
      with: "swiftness"
    },
    color: "#9fd4ff",
    range: 4,
    damageShare: 0.5,
    mp: 3,
    use: "enemy",
    text: "Swiftness turns Intercept into this: a charge too fast to answer. Half damage, and it is stunned for a turn, no clash. 3 Verse MP."
  },
  sonicJavelin: {
    name: "Sonic Javelin",
    button: "Sonic Javelin",
    short: "SONIC",
    kind: "javelin",
    verse: {
      of: "spearThrow",
      with: "swiftness"
    },
    color: "#f2d3a0",
    range: 5,
    rangePerLevel: 1,
    pierce: true,
    push: 1,
    closeRange: 2,
    sweepShare: 1.5,
    mp: 3,
    use: "enemy",
    text: "Swiftness turns Spear Throw into this. Up close: dash in and whirl the spear down. Further (5 tiles): a throw that hits every enemy in its line, through high blocks. At a reeling foe: zip to it and sweep low (1.5x damage). Never misses. 3 Verse MP."
  },
  furyDive: {
    name: "Fury Dive",
    button: "Fury Dive",
    short: "DIVE",
    kind: "dive",
    verse: {
      of: "spearThrow",
      with: "fury"
    },
    color: "#ff8a5c",
    range: 3,
    damageShare: 1.5,
    mp: 3,
    use: "enemy",
    text: "Fury turns Spear Throw into this: leap up to 3 tiles, over heads and walls, and slam down on an enemy for 1.5x a normal blow. Enemies next to where he lands are knocked Off-Balance. Never misses. 3 Verse MP."
  },
  thunderclap: {
    name: "Thunderclap",
    button: "Thunderclap",
    short: "CLAP",
    kind: "bolt",
    verse: {
      of: "attack",
      with: "stone",
      jobs: [
        "sage"
      ]
    },
    color: "#d9b77a",
    push: 1,
    mp: 0,
    use: "enemy",
    text: "Stone turns her Lightning into this: the bolt knocks the target a tile back (into a wall, it slams). It still jumps to a second enemy.",
    element: "lightning"
  },
  healingWind: {
    name: "Healing Wind",
    button: "Healing Wind",
    short: "WIND",
    kind: "heal",
    wind: true,
    inPlaceOf: { of: "attack", with: "swiftness", jobs: ["sage"] },
    color: "#b8f0d8",
    range: 4,
    heal: 12,
    splash: 6,
    mp: 6,
    use: "ally",
    note: "Roadmap 10.50 (Suleiman 21 Nov): a new heal Layra casts under Swift, in place of Lightning, that costs a lot of MP. Numbers picked 21 Nov: 12 health to the ally (or herself) within 4 tiles, 6 to each ally next to them, 6 MP (half her 12; a Verse costs 3). Not a 'verse' move on purpose: Lightning comes back on her Attack button when nobody in reach is hurt or her MP is under 6.",
    text: "Under Swift, in place of Lightning: a wind that heals an ally within 4 tiles (or herself) for 12, and every ally next to them for 6. It also cures poison and puts out a burn. 6 MP. Lightning comes back when nobody in reach is hurt or her MP is short."
  },
  wildfire: {
    name: "Wildfire",
    button: "Wildfire",
    short: "FIRE",
    kind: "bolt",
    element: "fire",
    verse: {
      of: "attack",
      with: "fury",
      jobs: [
        "sage"
      ]
    },
    color: "#ff8a3c",
    burn: 2,
    turns: 3,
    mp: 0,
    use: "enemy",
    text: "Fury turns her Lightning to fire: it sets the target alight, 2 damage a turn for 3 turns (never the last point; Herbs put it out). Fire doesn't jump."
  },
  enchant: {
    category: "Spells",
    name: "Enchant",
    button: "Enchant",
    short: "ENCHANTED",
    kind: "enchant",
    color: "#ff8a3c",
    icon: "enchanted",
    range: 3,
    mp: 3,
    cooldown: 3,
    turns: 3,
    damage: 2,
    use: "ally",
    note: "Roadmap 4.1 (Suleiman OK'd): Shango's symbol set on a weapon. Rabdul has 9 MP, so three casts a battle.",
    text: "Rabdul calls on Shango and sets his symbol on a weapon: his own, or an ally's up to 3 tiles away. For its next 3 turns that weapon burns: +2 damage on every hit (+1 against a Drenched target, the water dulls the flames). Costs 3 MP. Ready again after 3 turns."
  },
  earthDrive: {
    name: "Earth Drive",
    button: "Earth Drive",
    short: "EARTH DRIVE",
    kind: "earthDrive",
    color: "#d9a066",
    range: 1,
    damageShare: 0.5,
    push: 1,
    turns: 2,
    cooldown: 3,
    mp: 0,
    use: "enemy",
    note: "Roadmap 4.2 (proposal built as proposed): half damage, push 1, the spike lasts 2 of Tayo's turns.",
    text: "Tayo drives his fist into the ground and a spike of rock bursts up under the foe in front of him: half damage, and it is thrown back a tile (into a wall or a unit: a slam). The spike stays as a wall for 2 of his turns: nobody walks through it and it stops arrows and thrown weapons. Ready again after 3 turns."
  },
  clap: {
    name: "Sonic Burst",
    button: "Burst",
    short: "BURST",
    kind: "clap",
    color: "#e8c08a",
    range: 2,
    rockDamage: 4,
    damageShare: 0.3,
    push: 1,
    cooldown: 3,
    mp: 0,
    use: "area",
    note: 'Roadmap 13.31 (Baiyee 8 Nov, Suleiman agreed, no more long range): an area around Tayo, not a line. Every foe within 2 tiles takes a little damage (30 percent of a hit) and is knocked back 1 tile with the usual push rules (a wall or a unit behind it: a slam). The AI claps when 2 or more foes are within 2 tiles. Drawn with his attack pictures until Suleiman sends his Sonic Burst art (ART10). Renamed from Sonic Clap on 13 Nov (roadmap 13.37); the id stays "clap".',
    text: "Tayo claps his hands with all his might. A shockwave blasts every foe within 2 tiles: a little damage, and each is knocked back a tile (into a wall or a unit: a slam). Combo: any Earth Drive rock of his within 2 tiles bursts, and each foe next to a burst rock takes 4 more. Ready again after 3 turns."
  },
  elementBlast: {
    name: "Element Blast",
    button: "Element Blast",
    short: "BLAST",
    kind: "elementBlast",
    color: "#ff8a3c",
    range: 3,
    damageShare: 1,
    burn: 2,
    turns: 3,
    cooldown: 3,
    mp: 0,
    use: "enemy",
    needsElement: true,
    note: "Roadmap 13.4 (Suleiman's 6 Nov art, 13.17): only while an element is on him. Enchanted = fire (sets Burn, burn and turns as Wildfire), Drenched = water (leaves the target Drenched, puts out a burn). Spends the element. A straight line, range 3, full damage, a block in the way stops it like an arrow.",
    text: "Tayo gathers the element on him into one fist and fires it down a straight line, up to 3 tiles (a higher block in the way stops it). Full damage. Enchanted: a fire blast that sets the target Burning. Drenched: a water blast that leaves the target Drenched. It spends the element (the Enchant ends, or he dries off), so it only works while one is on him. Ready again after 3 turns."
  },
  pinningShot: {
    category: "Shots",
    name: "Pinning Shot",
    button: "Pinning Shot",
    short: "PIN",
    kind: "pin",
    color: "#d9b77a",
    range: 5,
    damageShare: 0.5,
    cooldown: 3,
    mp: 0,
    use: "enemy",
    note: "19.6 (Archer kit sheet, 19 Nov): bow only, 2 to 5 tiles, normal sight and hit rules. Half a bow blow; on a hit the target is Pinned through its next turn (conditions.json pinned).",
    text: "Bow only, 2 to 5 tiles. Half damage, and a hit Pins the target through its next turn: it cannot walk or use a skill that moves it (it can still attack, cast and fight in a clash; a push still moves it). Ready again after 3 turns."
  },
  primeBow: {
    category: "Shots",
    name: "Prime Bow",
    button: "Prime Bow",
    short: "PRIMED",
    kind: "prime",
    color: "#ffd27a",
    cooldown: 3,
    mp: 0,
    use: "self",
    attackBonus: 4,
    rangeBonus: 2,
    note: "1.82 (Suleiman 21 Nov: takes a turn to charge, hits harder, longer range). Numbers picked 21 Nov: +4 attack (about double her blow on most foes) and +2 reach on her next Attack with the bow.",
    text: "Draw the bow and hold it: this uses your turn. On your next turn your Attack with the bow has +4 attack and reaches 2 to 7 tiles. The draw is lost if you do not shoot that turn, or if you are caught in a clash. Tap again to draw. Ready again after 3 turns."
  },
  poisonWeapon: {
    category: "Tricks",
    name: "Poison Weapon",
    button: "Poison Weapon",
    short: "COATED",
    kind: "coat",
    color: "#9fdc6a",
    cooldown: 3,
    mp: 0,
    use: "self",
    note: "1.82 (Suleiman 21 Nov: apply poison to her weapon at any point in time); 1.108 (Suleiman 22 Nov 19:29: 'I still think it should take a turn to poison her arrow ... all I meant was that ... she'd be able to poison the arrow even when not attacking an enemy directly'). It uses her action (she can still walk, as with her other skills), with no foe needed; tap it again to use it. The next hit that lands poisons like Poison Arrow.",
    text: "Uses your action (you can still walk): coat your arrows and dagger, no foe needed. Your next hit that lands Poisons the target (3 damage at the start of each of its next 3 turns, never the last point). Ready again after 3 turns."
  },
  wardSwitch: {
    name: "Ward",
    button: "Ward",
    short: "WARD",
    kind: "wardSwitch",
    color: "#9fd4ff",
    cooldown: 0,
    mp: 0,
    use: "self",
    freeAction: true,
    note: "13.68 (Suleiman 19 Nov: his ability to shield and take damage for others should be something you can turn on and off). The switch for Sudeen's Ward passive (jobs.json guardian passives.ward). Free, any time in his turn.",
    text: "Ward (passive): allies next to you get +1 defense (+2 under Stone) and you take a third of each hit on them (half under Stone), at most 4 (5), never below 1 health. Off in a clash, when Stunned or at 1 health. Tap to switch it on or off; it costs nothing."
  },
  interceptAlly: {
    name: "Intercept Ally",
    button: "Intercept Ally",
    short: "SWAP",
    kind: "allySwap",
    color: "#9fd4ff",
    range: 4,
    cooldown: 2,
    mp: 0,
    use: "ally",
    climb: 1,
    note: "19.3 (Sudeen's kit sheet): Intercept's ally mode. Swap tiles with an ally within 4 walking steps (a clear path; its tile at most 1 level from his). If the ally is in a clash he takes it over and the ally is free. No damage.",
    text: "Swap places with an ally up to 4 steps away (a clear path, and its tile at most 1 level above or below yours). If the ally is in a clash, you take it over and they are free. No damage. Ready again after 2 turns."
  },
  spearWard: {
    category: "Stances",
    name: "Spear Ward",
    button: "Spear Ward",
    short: "SPEAR WARD",
    kind: "zoneWard",
    mode: "spear",
    color: "#9fc4e8",
    charges: 2,
    damageShare: 0.75,
    cooldown: 3,
    mp: 0,
    use: "self",
    note: "19.4 (Rabdul's revised kit): overwatch until the start of his next turn. The 8 tiles round him are threatened; a foe that ENTERS one is struck (75 percent of a blow, normal roll); a hit stops its walk there (it may still act), a miss uses a charge too. 2 charges, one strike per foe per walk. He cannot move while it holds. Replaces Whirl (never built).",
    text: "Hold the spear out until your next turn: the 8 tiles round you are guarded. A foe that steps into one is struck for 75% of a blow; a hit stops it there. 2 strikes in all. You cannot move while it holds; using it replaces Hold the Line. Tap again to set it. Ready again after 3 turns."
  },
  holdLine: {
    category: "Stances",
    name: "Hold the Line",
    button: "Hold the Line",
    short: "HOLD",
    kind: "zoneWard",
    mode: "hold",
    color: "#d9b77a",
    charges: 1,
    guardBonus: 2,
    cooldown: 3,
    mp: 0,
    use: "self",
    note: "19.4: brace until his next turn: +2 Guard in a clash (the sheet's value TBD, picked 21 Nov), no push or pull moves him, and once he contests a foe that walks onto a tile next to him (his hit chance against it; a win stops it there, no damage). He cannot move. Replaces Plant and Vault (never built). One stance at a time with Spear Ward.",
    text: "Brace until your next turn: +2 Guard in a clash, pushes and pulls do not move you, and the first foe that walks next to you is stopped there if you win the contest (your hit chance). You cannot move; using it replaces Spear Ward. Tap again to brace. Ready again after 3 turns."
  },
  haftSweep: {
    category: "Techniques",
    name: "Haft Sweep",
    button: "Haft Sweep",
    short: "SWEEP",
    kind: "sweep",
    color: "#c9b48a",
    range: 1,
    damageShare: 0.5,
    push: 1,
    cooldown: 3,
    mp: 0,
    use: "enemy",
    note: "19.4: half a blow, Off-Balance and a push of 1 tile (a drop makes it further, as every push). Sets up an ally's Relay Strike.",
    text: "Sweep the haft through a foe next to you: half damage, it is knocked Off-Balance and pushed 1 tile (down a drop it falls). Allies next to where it lands may Relay Strike. Ready again after 3 turns."
  },
  rapidWard: {
    name: "Rapid Ward",
    button: "Rapid Ward",
    short: "SPEAR WARD",
    kind: "zoneWard",
    mode: "spear",
    verse: { of: "spearWard", with: "swiftness" },
    color: "#bfe9ff",
    charges: 2,
    damageShare: 0.75,
    steps: 2,
    cooldown: 3,
    mp: 3,
    use: "self",
    text: "Swiftness turns Spear Ward into this: set the ward and still walk up to 2 tiles this turn (the ward goes with you). 2 strikes, 75% of a blow, a hit stops the foe. 3 Verse MP."
  },
  anchoredWard: {
    name: "Anchored Ward",
    button: "Anchored Ward",
    short: "SPEAR WARD",
    kind: "zoneWard",
    mode: "spear",
    verse: { of: "spearWard", with: "stone" },
    color: "#d9b77a",
    charges: 2,
    damageShare: 0.75,
    pushOnHit: 1,
    rooted: true,
    cooldown: 3,
    mp: 3,
    use: "self",
    text: "Stone turns Spear Ward into this: a strike that hits also pushes the foe 1 tile back. You are Rooted until your next turn (hits on you are softened, you cannot move). 3 Verse MP."
  },
  kindleHaft: {
    name: "Kindle the Haft",
    button: "Kindle the Haft",
    short: "KINDLED",
    kind: "enchant",
    self: true,
    verse: { of: "enchant", with: "fury" },
    color: "#ff7a2e",
    icon: "enchanted",
    range: 0,
    turns: 3,
    damage: 2,
    burn: 2,
    igniteTurns: 3,
    cooldown: 3,
    mp: 3,
    use: "self",
    text: "Fury turns Enchant into this, on your own spear only: for 3 turns it burns (+2 damage a hit), and your first hit each turn sets the foe alight: 2 damage at the start of each of its next 3 turns. A Drenched foe does not catch fire (+1 instead). 3 MP."
  },
  kindleBurn: {
    name: "Kindled",
    short: "BURN",
    kind: "burnOnly",
    color: "#ff7a2e",
    turns: 3,
    burn: 2,
    mp: 0,
    use: "enemy",
    hidden: true,
    text: "Set alight by Rabdul's Kindle the Haft: 2 damage at the start of each of its next 3 turns."
  },
  hornCharge: {
    name: "Horn Charge",
    button: "Horn Charge",
    short: "CHARGE",
    kind: "hornCharge",
    color: "#e8c08a",
    range: 3,
    minRange: 2,
    climb: 1,
    share2: 0.75,
    share3: 1,
    push: 1,
    cooldown: 3,
    mp: 0,
    use: "enemy",
    note: "19.5 and 6.73: charge in a straight, clear line 2 to 3 tiles at the first foe in it (no passing through anyone, no step up of more than 1 level), no clash. 2 tiles: 75 percent of a blow; 3 tiles: a full blow. A hit pushes a foe 1 tile (further down a drop; into a wall: the slam, 2 damage and Disoriented), or leaves a Guarding foe (Guard in a clash, Rooted, Hold the Line) Off-Balance instead, never both. A miss does nothing. Pictures: art.json e2 poses.charge (plain, Bloodied, Enchant looks), fx horn_dust and horn_fire.",
    text: "Charge 2 or 3 tiles in a straight, clear line into the first foe (no clash): 75% of a blow from 2 tiles, a full blow from 3. A hit pushes it 1 tile (into a wall it slams: 2 damage and Disoriented), or knocks a foe who is Guarding Off-Balance instead. Ready again after 3 turns."
  },
  ricochetToss: {
    name: "Ricochet Toss",
    button: "Ricochet Toss",
    short: "TOSS",
    kind: "toss",
    verse: { of: "shieldToss", with: "swiftness" },
    color: "#bfe9ff",
    range: 3,
    damageShare: 0.5,
    stunIfOffBalance: true,
    ricochet: 2,
    cooldown: 3,
    mp: 3,
    use: "enemy",
    text: "Swiftness turns Shield Toss into this: half damage to the target, then the shield bounces to another foe within 2 tiles of it for half damage too (each rolled on its own). Only the first can be Stunned, and only if it was already Off-Balance. 3 Verse MP."
  },
  wrathToss: {
    name: "Wrath Toss",
    button: "Wrath Toss",
    short: "TOSS",
    kind: "toss",
    verse: { of: "shieldToss", with: "fury" },
    color: "#ff7a5a",
    range: 3,
    damageShare: 1,
    offBalanceOnHit: true,
    cooldown: 3,
    mp: 3,
    use: "enemy",
    text: "Fury turns Shield Toss into this: a full blow, and a hit knocks the target Off-Balance (no Stun). 3 Verse MP."
  },
  quakeToss: {
    name: "Quake Toss",
    button: "Quake Toss",
    short: "TOSS",
    kind: "toss",
    verse: { of: "shieldToss", with: "stone" },
    color: "#d9b77a",
    range: 3,
    damageShare: 0.5,
    stunIfOffBalance: true,
    quake: 1,
    cooldown: 3,
    mp: 3,
    use: "enemy",
    text: "Stone turns Shield Toss into this: half damage, Stun if the target was already Off-Balance, and on a hit the other foes next to it are thrown 1 tile away (no Stun for them). 3 Verse MP."
  },
  smokeBomb: {
    category: "Tricks",
    name: "Smoke Bomb",
    button: "Smoke Bomb",
    short: "SMOKE",
    kind: "smoke",
    color: "#c9c0b4",
    range: 2,
    cooldown: 3,
    mp: 0,
    use: "battlefield",
    text: "Throw a smoke bomb at your own feet. Enemies next to you are Blinded for 1 turn (their attacks mostly miss, and they cannot start a clash or take aim). Then slip up to 2 tiles away for free: you are Hidden for 1 turn, so enemies cannot target you. The cloud stays until your next turn. Ready again after 3 turns. Not during a clash."
  },
  reverseGrip: {
    category: "Forms",
    name: "Reverse Grip",
    button: "Reverse Grip",
    short: "GRIP",
    kind: "grip",
    free: true,
    color: "#c9a8ff",
    range: 0,
    mp: 0,
    use: "self",
    text: "Free, once a turn, no action: turn the sword-staff round. Fork leading: his attack (Fork Strike) also hits the next foe straight behind the target at half damage, and Snare Hook and Sunder Boon are ready. Blade leading: his attack (Blade Strike) does 2 more damage, and Heavy Cleave is ready."
  },
  snareHook: {
    category: "Techniques",
    name: "Snare Hook",
    button: "Snare Hook",
    short: "HOOK",
    kind: "hook",
    grip: "fork",
    color: "#a98bff",
    range: 2,
    lineOnly: true,
    damageShare: 0.5,
    pull: 1,
    cooldown: 3,
    mp: 0,
    use: "enemy",
    text: "Fork end. Hook a foe up to 2 tiles away in a straight line: half damage, and it is pulled 1 tile toward him (into a unit or a wall: a slam). A pulled foe next to his allies can take Relay Strikes. Ready again after 3 turns."
  },
  sunderBoon: {
    category: "Techniques",
    name: "Sunder Boon",
    button: "Sunder Boon",
    short: "SUNDER",
    kind: "sunder",
    grip: "fork",
    color: "#b07cff",
    range: 1,
    cooldown: 3,
    mp: 0,
    use: "enemy",
    text: "Fork end. Tear one blessing off the foe next to him (Swiftness, Earth's Bulwark, Fury or an Enchanted weapon). No damage. Adds 2 to his Mask Gauge (one for the touch, one for the strip). Ready again after 3 turns."
  },
  heavyCleave: {
    category: "Techniques",
    name: "Heavy Cleave",
    button: "Heavy Cleave",
    short: "CLEAVE",
    kind: "cleave",
    grip: "blade",
    color: "#9b6bff",
    range: 1,
    damageTimes: 1.5,
    ignoreDefense: 2,
    cooldown: 3,
    mp: 0,
    use: "enemy",
    text: "Blade end. A slow overhead strike at the foe next to him: one and a half times the damage, ignoring 2 of its defense. Ready again after 3 turns."
  },
  singularity: {
    category: "Spells",
    name: "Singularity",
    button: "Singularity",
    short: "SINGULARITY",
    kind: "singularity",
    color: "#8b5cff",
    range: 0,
    uses: 1,
    mp: 0,
    use: "self",
    text: "Needs a full Mask Gauge (5) and spends it all. He dons the mask: it takes his whole turn, and the area within 3 tiles of him is marked. At the start of his next turn every foe within 3 tiles is pulled up to 3 tiles straight toward him; one stopped by a wall, a higher level or another unit takes 2 damage and is Disoriented, one that ends next to him is Off-Balance. Then every foe still standing takes a blow that cannot miss, 1.5 times a normal hit of his. Then he is Exposed for a turn (defense -2, evade -10) and the gauge is empty. A Stun, a fall or a slam on him while it charges breaks it. Once a battle."
  },
  shadowStep: {
    category: "Spells",
    name: "Shadow Step",
    button: "Shadow Step",
    short: "STEP",
    kind: "shadowStep",
    color: "#9a7bd0",
    range: 3,
    mp: 0,
    use: "tile",
    note: "10.53 (Suleiman's Shadow Passage draft, Solo Passage; decided by Baiyee 27 Nov). Costs 1 mask (kings.json gadara.passage.soloCost), not MP. The cloak is Suleiman's Swirling Shadow Cloak GIF (6.95).",
    text: "1 mask (he starts each battle with 1 and gains 1 at the start of each of his turns and for each foe he hits). He folds into his cloak and steps out on an empty tile up to 3 away: walls and heights do not stop him, and it gets him out of a clash. It is his walk for the turn; he keeps his action. Once a turn (Shadow Step or Shadow Passage)."
  },
  shadowPassage: {
    category: "Spells",
    name: "Shadow Passage",
    button: "Shadow Passage",
    short: "PASSAGE",
    kind: "passage",
    color: "#7a5cc0",
    range: 2,
    mp: 0,
    use: "enemy",
    note: "10.53 (Forced Passage in Suleiman's draft; decided by Baiyee 27 Nov). 1 mask for each foe taken; the numbers are in kings.json gadara.passage. Kings, a foe under the Stone Verse and Unmoved cannot be taken (the draft's Anchored).",
    text: "One mask for each foe he takes (up to 4). He wraps himself and the foes he picks within 2 tiles in his cloak, and they all come out somewhere at random at least 4 tiles away, the foes next to him, cut off from their friends. It takes his walk and his action. Kings and a foe under the Stone Verse stand firm. Once a turn (Shadow Step or Shadow Passage)."
  },
  verseSwap: {
    category: "Forms",
    name: "Swap Verse",
    button: "Swap Verse",
    short: "SWAP",
    kind: "swap",
    free: true,
    color: "#ffd27a",
    range: 0,
    mp: 0,
    use: "self",
    text: "Free, once a turn, no action: his Echo Verse becomes Active and the Active one goes to the Echo. The incoming Verse Surges once: Swiftness a free step, Fury his next Press pushes the momentum one step further, Stone shakes off Off-Balance and cancels the next push this turn."
  },
  drawnBlade: {
    category: "Techniques",
    name: "Drawn Blade",
    button: "Drawn Blade",
    short: "DRAW",
    kind: "drawn",
    color: "#ffcf6a",
    range: 1,
    damageShare: 1,
    momentum: 1,
    cooldown: 3,
    mp: 0,
    use: "enemy",
    note: "10.49 (Suleiman 21 Nov): Drawn Slash can free an ally from a clash. A hit on a foe locked with one of his ends that clash; the ally is free and the foe is locked with Alagara.",
    text: "The sheathed draw: he feints, then cuts the foe next to him (full damage). A hit locks them in a clash with the momentum already one step his way, a free Press. If the foe was clashing with one of his allies, the ally is free and Alagara takes over. Ready again after 3 turns."
  },
  claim: {
    category: "Forms",
    name: "Claim",
    button: "Claim",
    short: "CLAIM",
    kind: "claim",
    color: "#f2c14e",
    range: 1,
    turns: 2,
    cooldown: 3,
    mp: 0,
    use: "both",
    spirits: { ember: "fury", tide: "renewal", stone: "stone", gale: "swiftness" },
    spiritRange: 2,
    friendCost: 1,
    spiritNote: "10.56 (Suleiman 28 Nov, decided by Baiyee): Claim draws from spirits, not tiles (Claim from nature, 13.72, removed). Any spirit within 'spiritRange' tiles of him, either side: Ember gives Fury, Tide Renewal, Stone Earth's Bulwark, Gale Swiftness, for 'turns' (2). A foe's spirit claimed is destroyed; his own side's loses 'friendCost' turns of its life (it fades if none are left). Stealing a blessing from the unit next to him stays.",
    text: "Take one blessing from the unit next to him, ally or foe (a Verse, an Enchanted weapon, or Bloodied stacks: those take a point off every hit on him): it leaves them and is his for 2 turns. Or draw one from a spirit within 2 tiles: Ember gives Fury, Tide Renewal, Stone Earth's Bulwark, Gale Swiftness (2 turns). A foe's spirit is destroyed; a friendly one loses a turn of its life. A Verse goes in his Active slot (the old one to the Echo). Ready again after 3 turns."
  },
  mantle: {
    category: "Forms",
    name: "Mantle",
    button: "Mantle",
    short: "MANTLE",
    kind: "mantle",
    color: "#ffc95a",
    range: 3,
    power: 0.5,
    cooldown: 3,
    mp: 0,
    use: "self",
    text: "Share his Active Verse with every ally within 3 tiles at half strength, for their next turn. Needs an Active Verse. Ready again after 3 turns."
  },
  galeCut: {
    category: "Techniques",
    name: "Gale Cut",
    button: "Gale Cut",
    short: "GALE",
    kind: "gale",
    color: "#e8f2ff",
    damageShare: 1,
    bonusPerStep: 1,
    cooldown: 3,
    mp: 0,
    use: "enemy",
    note: "10.48 (Suleiman 21 Nov): a bit more base damage (0.8 of a blow became 1, a full blow) and the movement left adds damage like Gaha's Lunge: +1 for each step he has not used yet when he cuts (up to +4 with his Move of 4).",
    text: "In any form. He dashes in a straight line as far as his move, cutting through every foe on the way (each takes a full blow, rolled on its own, +1 for each step of movement he has left), and stops on the first free tile past the last one. Walk first and the cut is weaker. Uses his move. Ready again after 3 turns."
  },
  rendingDraw: {
    category: "Techniques",
    name: "Rending Draw",
    button: "Rending Draw",
    short: "REND",
    kind: "rending",
    color: "#ff7a4a",
    range: 1,
    damageShare: 1,
    ignoreDefense: 2,
    push: 2,
    cooldown: 3,
    mp: 0,
    use: "enemy",
    note: '1.99 (Suleiman 22 Nov 02:09: "Rend should become a fully active skill for Alagara in all his forms"): no longer tied to Fury (it was full strength under an Active Fury and 75 percent from the Echo); full strength in every form and with no Verse.',
    text: "In any form. A Drawn Blade that ignores 2 of the foe's defense and throws it 2 tiles back (into a wall or a unit: a slam). Ready again after 3 turns."
  },
  smokePellet: {
    category: "Sling",
    name: "Smoke Pellet",
    button: "Smoke Pellet",
    short: "SMOKE",
    kind: "smokePellet",
    color: "#c9c0b4",
    range: 4,
    cooldown: 3,
    mp: 0,
    use: "ally",
    note: "19.1, numbers picked by Claude: up to 4 tiles, on himself or an ally; reuses the archer's smoke cloud.",
    text: "Sling a smoke pellet at yourself or an ally up to 4 tiles away: they are Hidden until their next turn (foes cannot target them) and foes next to them are Blinded for 1 turn. Ready again after 3 turns."
  },
  suppressiveFire: {
    category: "Sling",
    name: "Suppressive Fire",
    button: "Suppressive Fire",
    short: "SUPPRESS",
    kind: "zoneWard",
    mode: "sling",
    radius: 4,
    charges: 1,
    damageShare: 1,
    color: "#e8c88a",
    cooldown: 3,
    mp: 0,
    use: "self",
    note: "19.1, numbers picked by Claude: Rabdul's ward (19.4) at sling range: the first foe that steps into a tile 2 to 4 tiles from him, in clear sight, is shot for a full blow; a hit stops its walk. One shot; he cannot move after setting it.",
    text: "Ready a stone until your next turn: the first foe that steps within 4 tiles of you, in clear sight, is shot for a full blow, and a hit stops it there. You cannot move after. Ready again after 3 turns."
  },
  concussiveShot: {
    category: "Sling",
    name: "Concussive Shot",
    button: "Concussive Shot",
    short: "CONCUSS",
    kind: "concussive",
    color: "#f2d38a",
    range: 4,
    damageShare: 1,
    cooldown: 3,
    mp: 0,
    use: "enemy",
    disorientTurns: 1,
    note: "19.1, numbers picked by Claude: a full blow, 2 to 4 tiles; a hit breaks a prepared action (Singularity's charge, an aimed Poison Arrow, a ward, Meditate). 1.121 (Suleiman 27 Nov): a hit also Disorients for disorientTurns of the target's turns (1: through its next turn, as a wall slam; 2 was too much for a skill with no MP and a 3 turn wait). Disoriented: attack and defense -2, evade -10, +3 from any magic (conditions.json).",
    text: "A heavy stone at a foe 2 to 4 tiles away: a full blow, and a hit Disorients it through its next turn (it fights worse and magic hurts it more) and breaks whatever it was preparing (Singularity, an aimed arrow, a ward, a meditation). Ready again after 3 turns."
  },
  hammerStrike: {
    category: "Hammer",
    name: "Hammer Strike",
    button: "Hammer Strike",
    short: "HAMMER",
    kind: "hammerStrike",
    color: "#d9a066",
    range: 1,
    damageShare: 1,
    push: 1,
    cooldown: 2,
    mp: 0,
    use: "enemy",
    note: "19.1, numbers picked by Claude: a full blow with the hammer and a 1 tile push (the usual push rules: a wall or a unit is a slam, a ledge a fall). A push that moves the foe readies Prepared Defender.",
    text: "Take the hammer and strike the foe next to you: a full blow, and it is thrown 1 tile back (into a wall or a unit: a slam). Your next sling shot after a push gets +15 accuracy. Ready again after 2 turns."
  },
  barricade: {
    category: "Hammer",
    name: "Barricade",
    button: "Barricade",
    short: "BARRICADE",
    kind: "barricade",
    color: "#c98a4a",
    range: 1,
    hp: 12,
    turns: 3,
    cooldown: 4,
    mp: 0,
    use: "tile",
    note: "19.1, numbers picked by Claude: on an empty tile next to him; it rises at the start of his next turn; it blocks walking and shots like a wall for 3 of his turns or until foes break it (12 points: a foe with nobody to attack strikes it).",
    text: "Hammer stakes into an empty tile next to you; at the start of your next turn a wooden barricade rises there. It blocks walking and shots for 3 of your turns, or until foes break it (12 points). Ready again after 4 turns."
  },
  ambush: {
    name: "Ambush",
    button: "Ambush",
    short: "AMBUSH",
    kind: "ambush",
    color: "#c94a5a",
    range: 1,
    damageShare: 1.5,
    weaken: { defense: 2 },
    poison: 2,
    turns: 3,
    bleed: true,
    hiddenOnly: true,
    cooldown: 2,
    mp: 0,
    use: "enemy",
    note: "19.2, numbers picked by Claude: Hidden only; 1.5 times a blow, Armor Weakening (defense -2 until the foe's next turn ends), Bleeding (2 a turn for 3 turns; any healing item stops it); it always reveals him, hit or miss.",
    text: "Hidden only. Strike the foe next to you from hiding: 1.5 times a blow, its armour weakened (defense -2) and Bleeding (2 a turn for 3 turns; a healing item stops it). It always reveals you. Ready again after 2 turns."
  },
  steal: {
    name: "Steal",
    button: "Steal",
    short: "STEAL",
    kind: "steal",
    color: "#d8a64a",
    range: 1,
    turns: 2,
    cooldown: 3,
    mp: 0,
    use: "enemy",
    note: "19.11 (Suleiman and Baiyee 27 Nov): takes one item or one buff from the foe next to him, with his cut steal pose (6.96). Numbers picked by Claude: a stolen Verse or Enchant is his for 2 turns ('turns'); what he takes first: a Verse, then an Enchanted weapon, then one item (healing first); no damage, no roll (it cannot miss: the cooldown is the price), it does not reveal him; ready again after 3 turns. Rabdul stays his counter (his wards catch him walking in; nothing new was built for that).",
    text: "Take one thing from the foe next to you: its blessing (a Verse or an Enchanted weapon, yours for 2 turns), or else one item from its bag (healing first). No damage, and it does not reveal you. Ready again after 3 turns."
  },
  trap: {
    name: "Trap",
    button: "Trap",
    short: "TRAP",
    kind: "trap",
    color: "#e07a3a",
    range: 1,
    damage: 6,
    push: 2,
    max: 2,
    hiddenOnly: true,
    cooldown: 2,
    mp: 0,
    use: "tile",
    note: "19.2, numbers picked by Claude: Hidden only; on an empty tile next to him (he cannot walk after); stays until a foe walks in (6 damage, thrown 2 tiles away from the trap: a wall or unit is a slam, a ledge a fall); 2 traps at most, the oldest goes; it does not reveal him.",
    text: "Hidden only. Plant an explosive on an empty tile next to you (you cannot walk after). The first foe that walks in takes 6 damage and is thrown 2 tiles. Two traps at most. It does not reveal you. Ready again after 2 turns."
  },
  radiantRift: {
    category: "Spells",
    name: "Radiant Rift",
    button: "Radiant Rift",
    short: "RIFT",
    kind: "rift",
    color: "#c9a6ff",
    range: 4,
    power: 0,
    spentBonus: 4,
    unbuffedPower: 5,
    cooldown: 3,
    mp: 0,
    use: "enemy",
    note: "10.52 (Suleiman 22 Nov 02:26 to 02:38): a long range slash of light that deals MAGIC damage and spends whatever buff he holds for extra damage; with no magic buff it does less. Numbers picked by Claude (none given): range 4 tiles with a clear line; power = his attack (7, his blade; his own magic attack is 1) + spentBonus 4 when he spends a magic buff (his Active Verse, the Echo then takes over as when a buff is stripped, and a claimed Enchant), against the target's magic defense; with no magic buff the power is unbuffedPower 5. Against magic defense 3: 8 with a buff spent, 2 without. Cooldown 3. Effect: his Prismatic Energy Slash (6.90) round the swing and flying to the target, after his Arcane Charging Spiral.",
    text: "A slash of light at a foe up to 4 tiles away in a clear line: magic damage. It spends his Active Verse (or a claimed Enchant) for much more damage; with no magic buff it is weak. Ready again after 3 turns."
  },
  bulwarkShield: {
    category: "Spells",
    name: "Aegis",
    button: "Aegis",
    short: "SHIELD",
    kind: "shield",
    verseSkill: "stone",
    color: "#e8c87a",
    range: 2,
    share: 0.2,
    turns: 2,
    cooldown: 3,
    mp: 0,
    use: "self",
    note: "Roadmap 10.46 (Suleiman 21 Nov): the answer to area attacks like Gadara's Singularity. share = part of each fighter's own max health the shield soaks; turns = how many of that fighter's turns it lasts; range = allies within this many tiles. Suleiman's defaults: 20 percent, 2 turns, 2 tiles.",
    text: "Earth's Bulwark. He raises a shield on himself and every ally within 2 tiles: it soaks damage (hits, slams and falls, Singularity too) up to 20 percent of each one's max health, for 2 turns. From the Echo: 15 percent, one more turn of cooldown. Ready again after 3 turns."
  },
  unmoved: {
    name: "Unmoved",
    button: "Unmoved",
    short: "UNMOVED",
    kind: "unmoved",
    verseSkill: "stone",
    reaction: true,
    color: "#d9b77a",
    counterShare: 0.5,
    cooldown: 3,
    mp: 0,
    use: "self",
    text: "Stone, a reaction (no button): the first push or pull on him is cancelled, and he answers the one who pushed with a half-strength counter if they stand next to him. From the Echo: 75 percent, one more turn of cooldown. Ready again after 3 turns."
  },
  rhythmMending: {
    category: "Rhythm",
    name: "Rhythm: Mending",
    button: "Mending",
    short: "MENDING",
    kind: "rhythm",
    rhythm: "mending",
    color: "#8fe0b0",
    mp: 0,
    use: "self",
    free: true,
    text: "Switch her Rhythm to Mending (free, once a turn): soft and slow. Her songs heal the most and hurt the least: Drumbeat half damage and +1 MP, Praise Song half damage and heals allies 2, Mending Chant +12, Rallying Refrain +6."
  },
  rhythmGuarding: {
    category: "Rhythm",
    name: "Rhythm: Guarding",
    button: "Guarding",
    short: "GUARDING",
    kind: "rhythm",
    rhythm: "guarding",
    color: "#f2d38a",
    mp: 0,
    use: "self",
    free: true,
    text: "Switch her Rhythm to Guarding (free, once a turn): a steady march, balanced. Drumbeat full damage, Praise Song Heartens allies (+2 defense and magic defense for 2 turns), Mending Chant +8 and +1 defense, Rallying Refrain +4 and clears Off-Balance. She starts every battle in Guarding."
  },
  rhythmStriking: {
    category: "Rhythm",
    name: "Rhythm: Striking",
    button: "Striking",
    short: "STRIKING",
    kind: "rhythm",
    rhythm: "striking",
    color: "#ff9a6a",
    mp: 0,
    use: "self",
    free: true,
    text: "Switch her Rhythm to Striking (free, once a turn): a fast war drum. Her best offence, her weakest healing: Drumbeat +2 damage and ignores 1 defense, Praise Song 1.5 times damage and allies +1 attack and magic attack, Mending Chant +5 and the ally's turn comes sooner, Rallying Refrain +2 and allies' next clash beat +2, Catch Breath leaves her Exposed."
  },
  praiseSong: {
    category: "Songs",
    name: "Praise Song",
    button: "Praise Song",
    short: "PRAISE",
    kind: "praise",
    color: "#f2c86a",
    range: 3,
    allyRadius: 2,
    times: { mending: 0.5, guarding: 1, striking: 1.5 },
    mendingHeal: 2,
    mp: 3,
    cooldown: 3,
    use: "enemy",
    note: "19.10: her dual tool, one enemy within 3 and her allies within 2 of her (herself too) in one action. The blow is her Drumbeat (magic) times 'times' by Rhythm; it rolls to hit like a Drumbeat, and the allies get their part hit or miss.",
    text: "Sing at one foe within 3 tiles and lift every ally within 2 of you. Mending: half damage, allies heal 2 and are Heartened. Guarding: full damage, allies Heartened (+2 defense, +2 magic defense, 2 turns). Striking: 1.5 times damage, allies +1 attack and +1 magic attack for 2 turns. 3 MP, ready again after 3 turns."
  },
  mendingChant: {
    category: "Songs",
    name: "Mending Chant",
    button: "Mending Chant",
    short: "MEND",
    kind: "mending",
    color: "#8fe0b0",
    range: 3,
    heal: { mending: 12, guarding: 8, striking: 5 },
    cure: { mending: true, guarding: true, striking: false },
    steady: { guarding: "steadied" },
    ct: { striking: 10 },
    mp: 3,
    cooldown: 2,
    use: "ally",
    note: "19.10: the precise single heal, on an ally within 3 or herself. The cure (one of Poison or Bleeding, Burning, Disoriented) is in Mending and Guarding, as the sheet's table gives it (Striking lists none). Blessing riders in songs.json.",
    text: "Heal one ally within 3 tiles, or yourself. Mending: +12 and cures one of Poison, Burning or Disoriented. Guarding: +8, cures one, and +1 defense for 2 turns. Striking: +5 and the ally's turn comes sooner (+10 charge). Riders: Earth's Bulwark +4, Fury 2 less but +1 Poise, Swift +10 charge, Renewal lasts 1 more turn. 3 MP, ready again after 2 turns."
  },
  rallyingRefrain: {
    category: "Songs",
    name: "Rallying Refrain",
    button: "Rallying Refrain",
    short: "RALLY",
    kind: "refrain",
    color: "#f2d38a",
    radius: 2,
    heal: { mending: 6, guarding: 4, striking: 2 },
    clearOffBalance: { guarding: true },
    beat: { striking: 2 },
    mp: 5,
    cooldown: 4,
    use: "self",
    note: "19.10: the group heal for clumps (after Gadara's Singularity). Every ally within 2 of her, herself too. Tap it again to sing.",
    text: "Heal every ally within 2 tiles of you, yourself too. Mending: +6. Guarding: +4 and clears Off-Balance. Striking: +2 and their next clash beat gets +2. 5 MP, ready again after 4 turns. Tap again to sing."
  },
  catchBreath: {
    category: "Songs",
    name: "Catch Breath",
    button: "Catch Breath",
    short: "BREATH",
    kind: "breath",
    color: "#9fd4ff",
    restore: 5,
    exposed: { striking: { defense: 2, evade: 10 } },
    mp: 0,
    use: "self",
    note: "19.10: free (no MP), her action this turn. Exposed in Striking uses Meditate's numbers (-2 defense, -10 evade until her next turn).",
    text: "Rest the turn: +5 MP. In Striking she is Exposed until her next turn (-2 defense, -10 evade). Tap again to rest."
  },
  kindledBurst: {
    name: "Kindled Burst",
    button: "Kindled Burst",
    short: "BURST",
    kind: "kindledBurst",
    element: "fire",
    color: "#ff8a3c",
    mp: 0,
    uses: 1,
    use: "self",
    damage: 5,
    burningDamage: 10,
    recoil: 3,
    note: "13.83 (Ember, active, once per summoning: 'uses' 1 counts per spirit, a new spirit has its own). Allies are spared. Fire: half on a Drenched foe (terrain.json water.fireTimes).",
    text: "Once per summoning. Every foe next to it takes 5 fire damage, 10 if it is already Burning (half if Drenched). The Ember Spirit takes 3 in return (never its last point). Allies are spared. Tap again to use."
  },
  tideSurge: {
    name: "Tide Surge",
    button: "Tide Surge",
    short: "SURGE",
    kind: "tideSurge",
    element: "water",
    color: "#6ab8ff",
    mp: 0,
    uses: 1,
    use: "self",
    turns: 2,
    note: "13.83 (Tide, active, once per summoning). Drenched: lightning x1.5, fire x0.5, cannot be set alight, a burn is put out (terrain.json water).",
    text: "Once per summoning. Every foe next to it is Drenched for 2 turns: lightning hurts it 1.5 times, fire half, it cannot be set alight. Sets up Layra's lightning. Tap again to use."
  },
  earthenGrip: {
    name: "Earthen Grip",
    button: "Earthen Grip",
    short: "GRIP",
    kind: "earthenGrip",
    element: "earth",
    color: "#c9a060",
    mp: 0,
    uses: 1,
    use: "enemy",
    range: 2,
    noBreakBeats: 2,
    note: "13.83 (Stone, active, once per summoning). A foe within 2 tiles in a straight line, one that can be caught in a clash. A foe 2 away is dragged to the tile next to the spirit (a pull; the tile between must be free and not too high to climb).",
    text: "Once per summoning. Grabs a foe up to 2 tiles away in a straight line, drags it next to the spirit and starts a clash. It cannot Break away for the first 2 beats."
  },
  galeRush: {
    name: "Gale Rush",
    button: "Gale Rush",
    short: "RUSH",
    kind: "galeRush",
    element: "storm",
    color: "#b4f0b4",
    mp: 0,
    uses: 1,
    use: "tile",
    range: 4,
    damage: 3,
    push: 1,
    note: "13.83 (Gale, active, once per summoning). A straight dash up to 4 tiles through units, never misses, ends on an empty tile. Each foe passed takes 3 storm damage and is pushed 1 tile sideways (the normal push rules: into a wall or a unit, a slam).",
    text: "Once per summoning. Dashes up to 4 tiles in a straight line, through units, to an empty tile. Every foe it passes takes 3 and is shoved 1 tile sideways. Never misses."
  },
  imbue: {
    name: "Imbue",
    button: "Imbue",
    short: "IMBUE",
    kind: "imbue",
    color: "#8fe0b0",
    mp: 0,
    use: "ally",
    turns: 2,
    verses: { ember: "fury", tide: "renewal", stone: "stone", gale: "swiftness" },
    weakUpTo: 2,
    strongFrom: 5,
    strongExtraTurns: 1,
    kofiPower: 0.5,
    note: "13.83 (sheet 1a; Baiyee 4 Dec: the spirit's action only, no MP, from a tile next to the ally; Kofi can be imbued at half strength). The spirit walks (its Move) to a tile next to the ally and merges: it is gone and the ally has the blessing for 2 turns (a new blessing replaces the old one; doubled on the class it suits, like Layra's Verses). Strength by the Reading the spirit was called with: 1 to 2 half, 3 to 4 full, 5 or more full and 1 turn longer (the 'small perk').",
    text: "The spirit walks to an ally and merges into it: Ember gives Fury, Tide Renewal, Stone Earth's Bulwark (Stone), Gale Swiftness, for 2 turns. A weak Reading gives half, a strong one a turn more. Kofi only at half strength. The spirit is gone."
  },
  scorch: {
    name: "Scorch",
    button: "Scorch",
    short: "SCORCH",
    kind: "passive",
    element: "fire",
    color: "#ff8a3c",
    burn: 2,
    turns: 3,
    mp: 0,
    use: "self",
    text: "Ember Spirit's passive: at the start of its turn everyone next to it, friend or foe, is set Burning (2 a turn for 3 turns, never the last point). A Drenched unit cannot be lit."
  },
  soothed: {
    name: "Soothed",
    button: "Soothed",
    short: "SOOTHED",
    kind: "passive",
    element: "water",
    color: "#7fd6c4",
    heal: 3,
    turns: 2,
    mp: 0,
    use: "self",
    note: "13.83: Tide Spirit's Soothing Tide. Baiyee 4 Dec: +3 a turn for 2 turns (the sheet said +5). Refreshes, does not stack, puts out a burn.",
    text: "Tide Spirit's passive: at the start of its turn everyone next to it, friend or foe, is Soothed: +3 health at the start of each of its next 2 turns, and a burn is put out."
  }
};

// src/data/engagement.json
var engagement_default = {
  note: "Numbers for the Skirmish / Distraction engagement. Everything here is a first guess for playtesting.",
  beatRule: "THE RULE OF A BEAT: score = 3 dice + half the stat of your stance (rounded up) + bonuses. The higher score wins; a gap of 0 or 1 is even (stalemateWithin); a gap of 6 or more moves momentum 1 further (decisiveMargin). Dice: beatDice dice of diceSides sides. Half: statWeight. Bonuses: affinityBonus, matchupBonus, momentum.leadBonus, poise.empower, offBalance.contest, and high ground on the opening beat (terrain.json).",
  dice: 2,
  diceNote: 'dice, pressBonus, holdBonus, breakBonus, keepHoldBonus, heightBonusPerLevel and styleStat are only for the older "classic" clash (mode: classic), which the game no longer uses. The live rule is beatRule above.',
  diceSides: 6,
  stalemateWithin: 1,
  decisiveMargin: 6,
  styleStat: {
    overpower: "power",
    defence: "guard",
    evasion: "agility"
  },
  pressBonus: {
    overpower: 2
  },
  holdBonus: {
    defence: 2
  },
  breakBonus: {
    evasion: 2
  },
  keepHoldBonus: {
    defence: 2
  },
  heightBonusPerLevel: 2,
  heightBonusNote: "High ground in a clash is worth 2 per level (picked 13 Nov, roadmap 13.52). The same number is in terrain.json as openingHeightBonusPerLevel, which is the one the live stance duel reads: only the fighter who starts the clash gets it, only on the opening beat, and only for standing higher. Keep the two numbers the same (dev/tests/duel-rules.cjs checks it).",
  offBalance: {
    contest: 2,
    defense: 2,
    evade: 15
  },
  holdGroundChance: {
    defence: 50
  },
  slipChance: {
    evasion: 50
  },
  decisivePush: {
    overpower: 2
  },
  weaponDamageBonus: 2,
  weaponDamageNote: "Balance pass (roadmap 18.32, 22 Nov): every weapon hit (spear, sword, mace, arrow, dagger) does this much more after defense, before the other bonuses. With attack minus defense alone, hits on the armoured fighters were 1 to 3 (Sudeen on Gadara 1, Gaha on Tayo 4) and bot battles took 107 to 126 turns (17 to 22 rounds). 0 = the old rule. Magic (Lightning, Kofi's bolt) is not changed: it already hit for about 5.",
  healthScale: 0.75,
  healthScaleNote: "Balance pass (roadmap 18.32, 22 Nov): every fighter's health in battle is its health in units.json or jobs.json times this, rounded (Sudeen 48 is 36, Rabdul 34 is 26, Gadara 60 is 45). Suleiman's numbers stay as written; this is one dial for battle length. 1 = the old health. With 1, bot battles took 16 to 18 rounds even with weaponDamageBonus; the aim is 8 to 15.",
  distractedHitBonus: 10,
  distractedDamageBonus: 2,
  distractedNote: "A fighter locked in a clash with SOMEONE ELSE is Distracted: every other attacker hits it 10 points more often (distractedHitBonus) and for 2 more damage (distractedDamageBonus, 1.77, 21 Nov: before this there was no damage bonus at all). The two in the clash do not get it against each other.",
  mode: "stance",
  modeNote: '"stance" = the stance duel (v0.4). "classic" = the older Engage with Press / Break away.',
  stances: {
    press: {
      name: "Press",
      stat: "power",
      hint: "attack hard"
    },
    guard: {
      name: "Guard",
      stat: "guard",
      hint: "hold firm"
    },
    slip: {
      name: "Slip",
      stat: "agility",
      hint: "dodge and counter"
    },
    break: {
      name: "Break away",
      stat: "agility",
      hint: "get out of the clash"
    }
  },
  assist: {
    note: "20.8 (Clash 2.0): an ally next to a clash spends its turn to join. The next beat of that clash, its side scores bonus more; if its side wins, the momentum moves extraShift further and the ally strikes the loser for damageShare of its normal blow (a double strike).",
    bonus: 1,
    extraShift: 1,
    damageShare: 0.5
  },
  beats: {
    guard: "press",
    slip: "guard",
    press: "slip"
  },
  matchupBonus: 3,
  breakVs: {
    press: -3,
    guard: 2,
    slip: 0
  },
  affinityBonus: {
    strong: 1,
    average: 0,
    weak: -1
  },
  momentum: {
    max: 3,
    leadAt: 2,
    leadBonus: 2,
    winShift: 1,
    pressWinShift: 2,
    decisiveExtra: 1
  },
  poise: {
    max: 3,
    start: 2,
    refill: 1,
    empower: 3,
    refillInClash: 0,
    note: "Poise: up to max, a battle starts with start. Each turn OUT of a clash gives back refill; a turn IN a clash gives back refillInClash. Empower spends 1 for +empower to one beat."
  },
  decisiveStrike: true,
  aiReadChance: 40,
  beatDice: 3,
  statWeight: 0.5,
  beatOddsNote: "Odds of a beat, by how far ahead you are before the dice (your half stat and bonuses minus theirs). Lead 0: win 36%, even 27%, lose 36%. Lead 1: 45, 27, 28. Lead 2: 55, 25, 21. Lead 3 (your stance beats theirs, all else equal): 64, 22, 14. Lead 4: 72, 18, 10. Lead 5: 79, 15, 6. Lead 6: 86, 11, 4. Checked by dev/tests/duel-rules.cjs.",
  rangedBreakChance: 50,
  rangedBreakNote: "An archer caught in a clash cannot shoot, so on its turn it tries to Break away this often (in %), unless it is winning the clash.",
  signatures: {
    note: "Signature stances (Suleiman's tank design). A unit has one if its job in jobs.json has a signature line. Its defence works while it is in a clash and its last stance is the signature stance.",
    bloodied: {
      note: "Bloodied Press (Warlord, Berserker): every hit taken adds a stack. In Press, each stack takes 1 off every hit. Winning a beat with Press lands a quick hit of winHitBase + stacks, and a decisive win pushes 1 tile further.",
      maxStacks: 3,
      reducePerStack: 1,
      winHitBase: 1,
      decisivePushExtra: 1
    },
    counter: {
      note: "Counter-Press (Bruiser): in Press, the gauntlet soaks up to absorb damage of the first hit after each beat. Every chargePer damage soaked is 1 Charge. Losing a beat releases all Charge as a counter-punch of damagePerCharge per Charge.",
      absorb: 4,
      chargePer: 4,
      maxCharge: 3,
      damagePerCharge: 3
    },
    riposte: {
      note: "Riposte (Gaha, Spearman; roadmap 13.59, numbers from Suleiman's build sheet): each Slip beat he wins adds a stack (up to maxStacks); losing any beat clears them. A won Slip beat hits for winHitBase + the stacks he held before it. A decisive Slip win lets him step to a free tile next to him, ends the clash and leaves the foe Off-Balance (no push).",
      maxStacks: 2,
      winHitBase: 1
    },
    switchEnds: {
      note: "Switch Ends (Rabdul, 19.4, Batch 7): a beat he wins with Press brings the rear blade round for winHit damage (the sheet's baseline 2). One per beat, so no endless chain.",
      winHit: 2
    },
    bulwark: {
      note: "Bulwark (Warden): each beat in a row held in Guard adds a level. Each level pushes him 1 tile less. An even beat in Guard gives back standoffPoise Poise and standoffHeal health.",
      max: 3,
      pushResistPerLevel: 1,
      winHitBase: 2,
      winHitNote: "Batch 7 (21 Nov, Suleiman and Baiyee: Sudeen's strength shows in clashes): a beat he wins with Guard lands a Shield Bash of winHitBase + his Bulwark level (the level counts this beat): 3, then 4, then 5.",
      standoffHeal: 2,
      standoffPoise: 1
    }
  },
  enemyClashGap: 14,
  enemyClashGapNote: "Balance (roadmap 18.15, 14 Nov): after an enemy starts a clash, the whole enemy side waits this many turns (every fighter's turn counts as one) before any enemy starts another. 0 = no wait. Each enemy still waits 6 turns of its own after its clash ends.",
  stanceChoice: "auto",
  stanceChoiceNote: `How heroes pick stances in a clash, until the player switches: "auto" (one Fight button picks for you) or "manual" (Press, Guard and Slip buttons). The player's switch is remembered on their device.`
};

// src/data/conditions.json
var conditions_default = {
  note: "Conditions a unit can be put in by skills. Every number here is a first guess for playtesting.",
  stun: {
    note: "Stunned (Shield Toss, Intercept): the unit loses its next turn. While stunned it cannot dodge, and every hit on it lands as a flank hit for flankDamage extra damage.",
    flankDamage: 3,
    canDodge: false
  },
  disoriented: {
    note: "Disoriented (Suleiman, 29 Oct): a unit pushed into a wall, higher ground or another unit slams into it. It takes impactDamage, and until the end of its next turn it fights worse (attack, defense and evade lowered by these amounts) and every kind of magic hits it for magicDamage extra.",
    impactDamage: 2,
    attack: 2,
    defense: 2,
    evade: 10,
    magicDamage: 3
  },
  pinned: {
    note: "Pinned (the archer's Pinning Shot, 19.6): through its next turn it cannot walk or use a skill that moves it (a charge, a lunge, a dive, Husk, Smoke Bomb). It can still attack, cast and fight in a clash; pushes and pulls still move it.",
    turns: 1
  },
  blinded: {
    note: "Blinded (the archer's Smoke Bomb, roadmap 13.26): a unit next to the cloud cannot see. Until the end of its next turn every attack it makes has missPenalty less chance to hit (never below 5), and it cannot start a clash or take aim (Poison Arrow).",
    missPenalty: 45,
    turns: 1
  },
  describe: {
    note: "Roadmap 18.40 (Suleiman 16 Nov: descriptions of status effects on the profile). The open unit card lists each status: its name, how many turns it has left, and this one line. Keys match src/statusText.js. A Verse or a hex uses its own text from spells.json; a song uses songs.json.",
    engaged: {
      name: "Engaged",
      text: "Locked in a clash with a foe: it can Press or try to Break away, not walk off."
    },
    offBalance: {
      name: "Off-Balance",
      text: "Staggered: lower defense and evade, and weaker in a clash, until its own turn comes."
    },
    exposed: {
      name: "Exposed",
      text: "Left open while Meditating: lower defense and evade until the trance ends."
    },
    bloodied: {
      name: "Bloodied",
      text: "A stack for each hit taken (up to 3). While it Presses in a clash, each stack takes 1 off every hit."
    },
    charge: {
      name: "Charge",
      text: "Damage the gauntlet soaked in Press, stored. Lose a beat and it all comes back as a counter-punch."
    },
    riposte: {
      name: "Riposte",
      text: "Each Slip beat Gaha wins adds a stack; his next winning Slip hits harder. Losing a beat clears them."
    },
    shield: {
      name: "Shield",
      text: "Aegis soaks this much damage before health is lost."
    },
    ward: {
      name: "Ward",
      text: "Sudeen takes part of the damage aimed at allies next to him."
    },
    wardOff: {
      name: "Ward off",
      text: "Sudeen has lowered his Ward: allies next to him are not covered."
    },
    spearWard: {
      name: "Spear Ward",
      text: "Foes stepping into the 8 tiles round it are struck. The number is strikes left; it cannot move."
    },
    holdTheLine: {
      name: "Hold the Line",
      text: "Rabdul stands firm: stronger Guard in a clash while it holds."
    },
    bulwark: {
      name: "Bulwark",
      text: "Each beat in a row held in Guard: harder to push."
    },
    hidden: {
      name: "Hidden",
      text: "Out of sight: foes chase the decoy and cannot target it."
    },
    meditating: {
      name: "Meditating",
      text: "In a trance: its next turn is spent gathering magic."
    },
    aiming: {
      name: "Aiming",
      text: "A Poison Arrow is drawn and flies at the start of its next turn."
    },
    marked: {
      name: "Marked",
      text: "An archer is aiming a Poison Arrow at it."
    },
    bleeding: {
      name: "Bleeding",
      text: "Loses health at the start of each of its turns (never the last point)."
    },
    poison: {
      name: "Poison",
      text: "Loses health at the start of each of its turns (never the last point)."
    },
    poisonBlade: {
      name: "Poison Blade",
      text: "Its next hit poisons the target."
    },
    burn: {
      name: "Burn",
      text: "On fire: 2 damage at the start of each of its turns."
    },
    enchanted: {
      name: "Enchanted",
      text: "Its weapon burns: extra fire damage on every hit."
    },
    rooted: {
      name: "Rooted",
      text: "Standing its ground: it cannot be pushed, and it does not walk."
    },
    stunned: {
      name: "Stunned",
      text: "Loses its next turn. It cannot dodge, and hits on it count as flank hits."
    },
    disoriented: {
      name: "Disoriented",
      text: "Slammed into something: weaker attack, defense and evade, and magic hurts it more."
    },
    pinned: {
      name: "Pinned",
      text: "An arrow pins it: it cannot walk this turn. It can still attack and cast."
    },
    held: {
      name: "Held",
      text: "A foe's spirit holds it in the clash: no walking, and it can only strike the spirit."
    },
    refrain: {
      name: "Refrain",
      text: "The Songstress's Refrain: this much is added to its next clash beat."
    },
    primed: {
      name: "Primed",
      text: "Prime Bow is drawn: the next bow Attack has +4 attack and reaches 2 to 7 tiles."
    },
    blinded: {
      name: "Blinded",
      text: "Smoke in its eyes: its attacks miss far more, and it cannot start a clash or take aim."
    },
    drenched: {
      name: "Drenched",
      text: "Wet: lightning hurts it more, fire less, and it cannot be set alight."
    },
    echo: {
      name: "Echo",
      text: "The decoy copies the next spell cast."
    },
    spirit: {
      name: "Spirit",
      text: "Kofi's spirit is on the board, a unit of his side with its own turns. The number is the turns it has left before it fades."
    },
    soothed: { name: "Soothed", text: "The Tide Spirit's Soothing Tide: +3 health at the start of each of its next turns. A new one refreshes it; it does not stack." },
    spiritTurns: { name: "Spirit", text: "A spirit lives 2 of its own turns, then fades. It also fades if Kofi falls. It fights with its Strike and one skill per summoning, or merges into an ally with Imbue." },
    singularity: {
      name: "Singularity",
      text: "Gadara is masked: at the start of his next turn, foes within 3 tiles are pulled toward him."
    },
    mask: {
      name: "Mask",
      text: "Gadara's Mask Gauge (0 to 5). Shadow Passage and Singularity spend it."
    },
    echoVerse: {
      name: "Echo Verse",
      text: "Alagara's second Verse, held in his Echo slot. He can swap it in once a turn."
    },
    press: {
      name: "Press",
      text: "Its last clash stance: all-out attack. Beats Slip, loses to Guard."
    },
    guard: {
      name: "Guard",
      text: "Its last clash stance: defend and counter. Beats Press, loses to Slip."
    },
    slip: {
      name: "Slip",
      text: "Its last clash stance: dodge and reposition. Beats Guard, loses to Press."
    },
    rhythm: {
      name: "Rhythm",
      text: "The Songstress's drum beat, which sets how strong her healing and her songs are."
    },
    song: {
      name: "Song",
      text: "A Songstress song is carried: a bonus while it lasts."
    },
    gravity: {
      name: "Gravity",
      text: "An echoed Slow: a stronger pull. Each turn it rolls to stand; failing, it kneels."
    },
    kneeling: {
      name: "Kneeling",
      text: "Pressed down by Gravity: it cannot walk and its defense is 2 lower. It can still attack next to it and cast."
    }
  },
  gravity: {
    note: "Gravity (roadmap 13.65; Suleiman 19 Nov, Layra_Sage_Updated_Kit_Gravity.pdf, his proposed ruling; numbers picked by Claude 3 Dec, best feasible): a Slow doubled by Husk's Echo on the same target is Gravity. The Slow's own numbers and 2 turns still apply. The target rolls `dice` six-sided dice plus the higher of its Defense and its Magic Defense; `difficulty` or more and it stays standing, below and it is KNEELING: it cannot walk (or use a skill that moves it), and its defense is `defense` lower. It can still attack next to it, cast and fight in a clash; no lost turn. At the start of each of its turns while Gravity lasts it rolls again to stand up. Gravity ends with the Slow. difficulty 15: a fighter with 3 in its better defense kneels about 6 times in 10.",
    dice: 3,
    difficulty: 15,
    defense: 2
  }
};

// src/data/terrain.json
var terrain_default = {
  note: "How the lie of the land changes a fight. First guesses for playtesting.",
  rangedAccuracyPerLevel: 10,
  openingHeightBonusPerLevel: 2,
  openingHeightBonusNote: "High ground in a clash (picked 13 Nov, roadmap 13.52): 2 per level, for the fighter who starts the clash, on the opening beat only. 1 level up moves a fair beat from 36 wins in 100 to 55; 2 levels to 72. engagement.json heightBonusPerLevel must say the same number.",
  fallDamagePerLevel: 4,
  pushClimbLimit: 1,
  downhillPushExtra: 1,
  sightHeight: 1.5,
  sightHeightNote: "Line of sight (Suleiman, 29 Oct): arrows and thrown weapons fly from chest height to chest height, this many levels above the ground each unit stands on. A tile in between whose top reaches that line stops the shot. Magic, and techniques that pierce, are not stopped. With 1.5, a block 2 levels higher than both units hides the target; 1 level does not.",
  slopes: {
    jumpCost: 1,
    reachLevels: 2,
    note: `Ramps and half steps (roadmap 12.1 to 12.3, 4 Dec), only on a map with "slopes" (Hidden Cavern: Layered). A step that climbs a whole level (a jump) costs jumpCost steps; a half step (0.5 level) or walking up a ramp costs 1, as on flat ground. jumpCost is 1 (off) for now: measured 4 Dec, 12 bot battles each, heroes won 9 of 12 before slopes and 9 of 12 with jumpCost 1, but 12 of 12 with 1.5 and 23 of 24 with 2 (the enemy AI walks up to heroes who hold the high terraces and pays for every climb). Turn it up once the enemy AI holds high ground too (roadmap 12.4). Stepping down costs 1. An arrow or a thrown weapon shot from reachLevels or more levels above its target reaches one tile further. A fall (a push off a ledge) counts only a drop of more than half a level where the two tiles meet: sliding down a ramp or a half step is no fall. Line of sight reads a ramp's ground where the shot crosses it.`
  },
  climbLimit: 1,
  climbLimitNote: "Walking (roadmap 3.8): a unit can step up at most this many levels from one tile to the next; stepping down is always fine. Pushes have their own pushClimbLimit. Layra under a Verse of Swiftness ignores it (spells.json, swiftness, freeClimb).",
  water: {
    drenchedTurns: 2,
    lightningTimes: 1.5,
    fireTimes: 0.5,
    note: "Shallow water (roadmap 11.4, Suleiman 29 Oct 19:58): units can wade through it. A unit standing in water is Drenched, and stays Drenched for drenchedTurns of its own turns after it leaves. Drenched units take lightningTimes the damage from lightning and fireTimes from fire (ice when it exists: more). Water puts out a burn, and fire can't set a Drenched unit alight.",
    skyfall: {
      bonus: 2,
      word: "Skyfall!",
      color: "#cfd8ff",
      note: "Roadmap 6.65 (Suleiman 15 Nov, voice note 1578): Layra's plain Lightning has two forms. Normally she gathers the orb and the bolt flies from her to the target. When the target is Drenched (wet from Kofi's Tide Bolt, a Haunt of Water, or standing in water) the lightning comes down from the sky instead and hits for `bonus` more damage, with the `word` callout. Only a hit; not Thunderclap or Wildfire."
    }
  }
};

// src/data/songs.json
var songs_default = {
  note: "The Songstress (Ak\xE9w\xEC, roadmap 19.10, 29 Nov), from Suleiman's 'Songstress \u2014 Class Sheet.pdf'. Every number is his placeholder for playtesting. Her skills are in spells.json (drumbeat rules here, rhythm*, praiseSong, mendingChant, rallyingRefrain, catchBreath), her stats in jobs.json 'songstress'. src/songstress.js plays them; src/status.js keeps the songs on a unit (statMod adds them).",
  rhythms: {
    note: "Rhythm is a state she chooses: a free switch once a turn, kept until she changes it (even through a Stun). She starts each battle in Guarding.",
    start: "guarding",
    mending: { name: "Mending", short: "MENDING", color: "#8fe0b0", text: "soft and slow: her best healing, the weakest offence" },
    guarding: { name: "Guarding", short: "GUARDING", color: "#f2d38a", text: "a steady march: balanced" },
    striking: { name: "Striking", short: "STRIKING", color: "#ff9a6a", text: "a fast war drum: her best offence, the weakest healing" }
  },
  drumbeat: {
    note: "Her plain attack (reach 3, no cooldown). It is magic (her Magic attack 4 against the target's magic defense; Claude's pick 29 Nov: her Attack is 2 and her drum wave is a spirit sound, not a blade). Mending: half damage and she regains 1 MP. Striking: +2 damage and it ignores 1 point of the target's (magic) defense.",
    mending: { times: 0.5, mp: 1 },
    guarding: { times: 1 },
    striking: { times: 1, bonus: 2, ignoreDefense: 1 }
  },
  songs: {
    note: "What her songs leave on an ally. 'turns': how many of the ally's own turns it lasts (it counts down at the end of each, like a Verse). A song is not a blessing: it never counts toward the one-buff rule, and Sunder Boon, Dominion and Claim never touch it. A Stun, Disoriented or her fall ends every song she is sustaining.",
    heartened: { name: "Heartened", short: "HEARTENED", color: "#f2d38a", boosts: { defense: 2, magicDefense: 2 }, turns: 2 },
    inspired: { name: "Inspired", short: "INSPIRED", color: "#ff9a6a", boosts: { attack: 1, magicAttack: 1 }, turns: 2 },
    steadied: { name: "Steadied", short: "STEADY", color: "#d9c49a", boosts: { defense: 1 }, turns: 2 }
  },
  cap: 3,
  capNote: "Baiyee 29 Nov: her total modifier on any stat is capped at +3 (attack, defense, magic attack, magic defense). Evade is counted in percent, not points, so the Swift rider's +5 evade sits outside the cap.",
  riders: {
    note: "Small additions when the ally ALREADY carries a blessing (Baiyee 29 Nov: fixed, never doubled when the blessing is doubled; the Fury minus 2 is for Mending Chant only; Renewal is in at launch). One rider per ally. The rider follows the blessing: when Sunder Boon strips it or Dominion weakens it away, the rider goes too (worked out live from the blessing the ally holds now).",
    swiftness: { mendingCt: 10, heartenedEvade: 5, text: "Swift: Mending Chant +10 charge (the ally's turn comes sooner); Heartened also +5 evade" },
    stone: { mendingHeal: 4, heartenedExtra: 1, text: "Earth's Bulwark: Mending Chant heals 4 more; Heartened is +3 instead of +2" },
    fury: { mendingHeal: -2, mendingPoise: 1, heartenedAttack: 1, text: "Fury: Mending Chant heals 2 less but gives +1 Poise; Heartened also +1 attack" },
    renewal: { mendingTurns: 1, text: "Renewal: Mending Chant makes it last 1 more turn" }
  },
  presence: {
    note: "Heartening Presence, her passive (signature): allies within 'radius' tiles of her regain 'poise' extra Poise at the start of their turn (never over the Poise maximum, 3). It works in every Rhythm. Not while she is Stunned or Disoriented.",
    radius: 2,
    poise: 1
  }
};

// src/data/kings.json
var kings_default = {
  note: "The two kings' own numbers (Phase 10). Gadara: the 19 Nov kit sheet 'Basic Attack Revision' (roadmap 10.23 to 10.29). Alagara: class sheet v2 'Active and Echo' (10.17 to 10.22) with cooldowns in place of SP, like Gadara's revision. Every number is a placeholder for playtesting. Their skills' own numbers are in spells.json.",
  gadara: {
    fork: { name: "Fork Strike", secondShare: 0.5, lineDepth: 2, note: "Fork mode basic attack: the target and the next foe straight behind it (an ally in between is skipped), each hit rolled on its own, the second at half damage." },
    blade: { name: "Blade Strike", bonus: 2, note: "Blade mode basic attack: one target, +2 damage." },
    mask: { max: 5, start: 1, turn: 1, strip: 2, perFoeHit: 1, hitCap: 3, beat: 1, hit: 1, note: "10.53 (27 Nov, Suleiman's Shadow Passage draft, decided by Baiyee): 0 to 5 masks. +1 for each different foe his attack or skill hits (at most +3 an attack: Fork Strike through two foes = +2); Sunder Boon's strip +2 (the touch and the strip); +1 the first clash beat he holds between two of his turns ('beat'); +1 the first time he takes damage between two of his turns ('hit'). No decay. Shadow Passage and Singularity spend them, so they compete. 10.55 (28 Nov, Suleiman, decided by Baiyee: so players actually use his teleport): he starts each battle with 1 ('start') and gains 1 at the start of each of his turns ('turn')." },
    passage: { soloCost: 1, soloRange: 3, carryRange: 2, maxCarry: 4, minDistance: 4, note: "Shadow Passage (10.53). Shadow Step (solo): 1 mask, an empty tile within 3, in place of his walk, his action kept, once a turn. Shadow Passage (carry): 1 mask for each foe taken (1 to 4 foes he can see within 2 tiles; a king, a foe under the Stone Verse or one standing Unmoved cannot be taken), to a random spot at least 4 tiles from where he stood, each foe on a free tile next to him; it takes his walk and his action. Never the spot he arrived at last time, when another is free. No spot free: it cannot be used and costs nothing." },
    dominion: { radius: 2, step: { attack: 1, defense: 1, evade: 5, amount: 1 }, note: "Buffs on his foes within 2 tiles are one step weaker: Fury +2 to +1, Swift's evade +15 to +10, Earth's Bulwark +2 to +1, and the clash bonus of a Verse 1 lower. Rabdul's Enchant burns 1 less." },
    singularity: { radius: 3, pull: 3, collisionDamage: 2, damageShare: 1.5, damageNote: "1.80 (21 Nov): every foe still standing when the pull ends takes 1.5 times a normal blow from him, a sure hit (5 to 8 normally, so 8 to 12 here), on top of a slam or fall.", chargeTicks: 8, chargeNote: "It resolves after a fixed charge of 8 time ticks (about one turn for each other fighter), not after his own slow turn: at speed 6 that was 13 turns, and it was nearly always broken or out of reach first (20 Nov).", exposed: { defense: 2, evade: 10 }, note: "Every foe within 3 tiles is pulled up to 3 tiles straight toward him; one stopped by a wall, a higher level or another unit takes 2 damage and is Disoriented; one that ends next to him is Off-Balance. Then he is Exposed for a turn (defense -2, evade -10), the mask comes off and the gauge is 0. Once a battle. A Stun, a fall or a slam on him while it charges breaks it (the gauge empties, the once-a-battle use is kept)." },
    ai: { clusterMin: 2, clusterAlways: 3, saveFor: 4, note: "The enemy AI casts Singularity when at least 2 foes stand within 3 tiles (always at 3 or more). saveFor (10.53): with Singularity unused and 4 masks or more he keeps them for it rather than spend one on Shadow Passage, unless a carry would take 2 foes or he is in trouble." }
  },
  alagara: {
    activeBonus: 1.5,
    echoPower: 0.75,
    echoCooldownExtra: 1,
    verseSkills: { stone: ["unmoved", "bulwarkShield"] },
    verseSkillsNote: "Gale Cut is his own skill in every form since 20 Nov (Suleiman, 10.34); it was the Swiftness Verse skill.",
    surge: {
      swiftness: { steps: 1, text: "Surge: a free step" },
      fury: { pressSteps: 1, text: "Surge: his next Press pushes the momentum one step further" },
      stone: { text: "Surge: Off-Balance shaken off, and the next push this turn is cancelled" }
    },
    note: "Attunement: two Verse slots, Active and Echo. Only the Active one gives stat bonuses (50 percent bigger on him). The Echo's Verse skill still works at 75 percent, with one more turn of cooldown. A swap is free, once a turn, and gives the incoming Verse a Surge. Left out for now (systems we do not have): the Renewal Verse's Surge and Sovereign's Grace, Hex, Counterspell, Anchor, Reveal, Crowned Cut (no art yet)."
  }
};

// src/kings.js
var MASK_MAX = kings_default.gadara.mask.max;
var PASSAGE = kings_default.gadara.passage;
function dominionStep(stat) {
  return kings_default.gadara.dominion.step[stat] || 0;
}
var isAttuned = (unit) => !!(unit && unit.attune);
function attuneTimes(unit, value) {
  return isAttuned(unit) && value > 0 ? kings_default.alagara.activeBonus : 1;
}

// src/status.js
var underDominion = () => false;
var wardUnits = () => [];
function wardActive(warder) {
  return !!(warder && warder.alive && warder.passives && warder.passives.ward && !warder.wardOff && !warder.engagedWith && !isStunned(warder) && warder.hp > 1);
}
function wardOf(unit) {
  if (!unit || unit.isDecoy) return null;
  return wardUnits().find((w) => w !== unit && w.side === unit.side && wardActive(w) && Math.abs(w.col - unit.col) + Math.abs(w.row - unit.row) === 1) || null;
}
function wardStone(warder) {
  const b = warder.status && warder.status.buff;
  return !!(b && b.id === "stone");
}
function wardDefense(unit) {
  const w = wardOf(unit);
  if (!w) return 0;
  const k = w.passives.ward;
  return wardStone(w) ? k.stoneDefense : k.defense;
}
function statusOf(unit) {
  if (!unit.status) unit.status = { offBalance: false, buff: null, hex: null, cooldowns: {}, exposed: null };
  return unit.status;
}
function isOffBalance(unit) {
  return statusOf(unit).offBalance;
}
function statMod(unit, stat) {
  let mod = 0;
  if (isOffBalance(unit)) {
    if (stat === "defense") mod -= engagement_default.offBalance.defense;
    if (stat === "evade") mod -= engagement_default.offBalance.evade;
  }
  const buff = buffOf(unit);
  if (buff && buff.boosts && buff.boosts[stat]) mod += buff.boosts[stat];
  const exposed = statusOf(unit).exposed;
  if (exposed && exposed[stat]) mod -= exposed[stat];
  if (isDisoriented(unit) && ["attack", "defense", "evade"].includes(stat)) mod -= conditions_default.disoriented[stat];
  if (stat === "defense" && isKneeling(unit)) mod -= conditions_default.gravity.defense;
  if (stat === "defense") mod += wardDefense(unit);
  mod += songMod(unit, stat);
  return mod;
}
function songsOn(unit) {
  const songs = unit && unit.status && unit.status.songs;
  if (!songs) return {};
  for (const [id, s] of Object.entries(songs)) {
    const by = s.by;
    if (by && (!by.alive || by.status && (by.status.stunned || by.status.disoriented))) delete songs[id];
  }
  return songs;
}
function songMod(unit, stat) {
  const songs = songsOn(unit);
  if (!Object.keys(songs).length) return 0;
  const verse = statusOf(unit).buff ? statusOf(unit).buff.id : null;
  const R = songs_default.riders;
  let mod = 0;
  for (const id of Object.keys(songs)) {
    const boosts = songs_default.songs[id].boosts || {};
    mod += boosts[stat] || 0;
    if (id === "heartened") {
      if (verse === "stone" && boosts[stat]) mod += R.stone.heartenedExtra;
      if (verse === "swiftness" && stat === "evade") mod += R.swiftness.heartenedEvade;
      if (verse === "fury" && stat === "attack") mod += R.fury.heartenedAttack;
    }
  }
  return stat === "evade" ? mod : Math.min(songs_default.cap, mod);
}
function hasOwnMp(unit) {
  return (unit.maxMp || 0) > 0;
}
function lentMp(unit) {
  const buff = statusOf(unit).buff;
  return buff && buff.lent ? buff.lent.mp : 0;
}
function verseMovesOf(unit, verseId) {
  const own = /* @__PURE__ */ new Set([...unit.spells || [], "attack"]);
  return Object.keys(spells_default).filter((id) => {
    const v = spells_default[id].verse;
    return v && v.with === verseId && own.has(v.of) && (!v.jobs || v.jobs.includes(unit.job));
  });
}
function activeMove(unit, baseId) {
  const buff = statusOf(unit).buff;
  if (!buff) return baseId;
  const id = verseMovesOf(unit, buff.id).find((m) => spells_default[m].verse.of === baseId);
  if (!id) return baseId;
  if (!hasOwnMp(unit) && lentMp(unit) < (spells_default[id].mp || 0)) return baseId;
  return id;
}
function buffOf(unit) {
  const buff = statusOf(unit).buff;
  if (!buff) return null;
  const spell = spells_default[buff.id];
  const times = affinityTimes(unit, buff.id) * (buff.power || 1);
  const boosts = {};
  const weak = underDominion(unit);
  const round = (stat, v) => stat === "move" ? Math.floor(v) : Math.round(v);
  for (const [stat, value] of Object.entries(spell.boosts || {})) {
    let v = value * times * attuneTimes(unit, value);
    if (weak && v > 0) v = Math.max(0, v - dominionStep(stat));
    boosts[stat] = round(stat, v);
  }
  let amount = Math.round((spell.amount || 0) * times * attuneTimes(unit, spell.amount || 0));
  if (weak && amount > 0) amount = Math.max(0, amount - dominionStep("amount"));
  return {
    id: buff.id,
    turnsLeft: buff.turnsLeft,
    ...spell,
    boosts,
    amount,
    dominion: weak,
    holdChance: spell.holdChance ? spell.holdChance * times : void 0,
    slipChance: spell.slipChance ? spell.slipChance * times : void 0,
    times
  };
}
function affinityTimes(unit, spellId) {
  const a = spells_default[spellId] && spells_default[spellId].affinity;
  return a && a.jobs.includes(unit.job) ? a.times : 1;
}
function isKneeling(unit) {
  return !!(unit && unit.status && unit.status.gravity && unit.status.gravity.kneeling);
}
function isStunned(unit) {
  return !!(unit && unit.status && unit.status.stunned);
}
function isBlinded(unit) {
  return !!(unit && unit.status && unit.status.blinded);
}
function primeBonus(attacker, defender, holdsCloseWeapon) {
  if (!attacker || !attacker.primed || !attacker.primed.ready || holdsCloseWeapon) return 0;
  return spells_default.primeBow.attackBonus;
}
function patientBonus(attacker, holdsCloseWeapon) {
  const p = attacker && attacker.passives && attacker.passives.patientHunter;
  if (!p || holdsCloseWeapon || attacker.noPatient) return 0;
  return (attacker.stepsUsed || 0) === 0 && !attacker.hasMoved ? p : 0;
}
function isDisoriented(unit) {
  return !!(unit && unit.status && unit.status.disoriented);
}
function isEnchanted(unit) {
  return !!(unit && unit.status && unit.status.enchant);
}
function enchantBonus(attacker, defender) {
  const e = attacker && attacker.status && attacker.status.enchant;
  if (!e) return 0;
  const dmg = Math.max(0, e.damage - (underDominion(attacker) ? 1 : 0));
  return isDrenched(defender) ? Math.round(dmg * terrain_default.water.fireTimes) : dmg;
}
function isDrenched(unit) {
  return !!(unit && unit.status && unit.status.drenched);
}
function attackElement(unit) {
  const id = activeMove(unit, "attack");
  if (id !== "attack" && spells_default[id] && spells_default[id].element) return spells_default[id].element;
  return unit.element || null;
}

// src/config.js
var GAME_WIDTH = 720;
var BOARD_CENTER_X = GAME_WIDTH / 2;

// src/grid.js
var slopes = [];
var SLOPE_DIR = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
function slopeMap() {
  return slopes.length > 0;
}
function slopeOf(col, row) {
  const ch = slopes[row] && slopes[row][col];
  return SLOPE_DIR[ch] || null;
}
function slopeLift(col, row, fc, fr) {
  const s = slopeOf(col, row);
  return s ? s[0] * fc + s[1] * fr : 0;
}

// src/combat.js
var heightOf = () => 0;
function setHeightLookup(fn) {
  heightOf = fn;
}
function heightEdge(attacker, defender) {
  return heightOf(attacker.col, attacker.row) - heightOf(defender.col, defender.row);
}
function heightAccuracy(attacker, defender) {
  if (attacker.range <= 1 || attacker.melee) return 0;
  return heightEdge(attacker, defender) * terrain_default.rangedAccuracyPerLevel;
}
function distance(a, b) {
  return Math.abs(a.col - b.col) + Math.abs(a.row - b.row);
}
function hasClearShot(from, to) {
  const d = distance(from, to);
  if (d <= 1) return true;
  const h0 = heightOf(from.col, from.row) + terrain_default.sightHeight;
  const h1 = heightOf(to.col, to.row) + terrain_default.sightHeight;
  const steps = d * 8;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const col = Math.floor(from.col + 0.5 + (to.col - from.col) * t);
    const row = Math.floor(from.row + 0.5 + (to.row - from.row) * t);
    if (col === from.col && row === from.row || col === to.col && row === to.row) continue;
    const lift = slopeLift(col, row, from.col + 0.5 + (to.col - from.col) * t - col - 0.5, from.row + 0.5 + (to.row - from.row) * t - row - 0.5);
    if (heightOf(col, row) + lift >= h0 + (h1 - h0) * t) return false;
  }
  return true;
}
function shootsProjectiles(unit) {
  return unit.range > 1 && !unit.melee && unit.attackType !== "magic";
}
function getHitChance(attacker, defender) {
  const evade = isStunned(defender) && !conditions_default.stun.canDodge ? 0 : defender.evade + statMod(defender, "evade");
  let chance = attacker.accuracy - evade;
  if (isDistracted(defender, attacker)) chance += defender.passives && defender.passives.noBlindSide !== void 0 ? defender.passives.noBlindSide : engagement_default.distractedHitBonus;
  if (attacker.closePenalty && distance(attacker, defender) <= 1) chance -= attacker.closePenalty;
  chance += heightAccuracy(attacker, defender);
  if (isBlinded(attacker)) chance -= conditions_default.blinded.missPenalty;
  chance += patientBonus(attacker, usesCloseWeapon(attacker, defender));
  return Math.min(95, Math.max(5, chance));
}
function isDistracted(defender, attacker) {
  return !!defender.engagedWith && defender.engagedWith !== attacker;
}
function getDamage(attacker, defender) {
  const flank = (isStunned(defender) ? conditions_default.stun.flankDamage : 0) + (isDistracted(defender, attacker) ? engagement_default.distractedDamageBonus || 0 : 0);
  if (attacker.attackType === "magic") {
    const power = attacker.magicAttack + statMod(attacker, "magicAttack");
    const dazed = isDisoriented(defender) ? conditions_default.disoriented.magicDamage : 0;
    return soaked(attacker, defender, Math.max(1, power - (defender.magicDefense + statMod(defender, "magicDefense"))) + flank + dazed);
  }
  const attack = attacker.attack + statMod(attacker, "attack") + (usesCloseWeapon(attacker, defender) ? attacker.closeWeapon.attack : 0);
  const primed = primeBonus(attacker, defender, usesCloseWeapon(attacker, defender));
  const bonus = engagement_default.weaponDamageBonus || 0;
  return soaked(attacker, defender, Math.max(1, attack + primed - (defender.defense + statMod(defender, "defense"))) + bonus + flank) + enchantBonus(attacker, defender);
}
function soaked(attacker, defender, damage) {
  if (!isDrenched(defender)) return damage;
  const element = attackElement(attacker);
  const times = element === "lightning" ? terrain_default.water.lightningTimes : element === "fire" ? terrain_default.water.fireTimes : 1;
  return Math.max(1, Math.round(damage * times));
}
function skyfallOn(attacker, defender) {
  return attacker.attackEffect === "spark" && attackElement(attacker) === "lightning" && !defender.isDecoy && isDrenched(defender);
}
function drenchedEffect(attacker, defender) {
  if (!isDrenched(defender)) return null;
  if (isEnchanted(attacker) && attacker.attackType !== "magic") return "less";
  const element = attackElement(attacker);
  return element === "lightning" ? "more" : element === "fire" ? "less" : null;
}
function usesCloseWeapon(attacker, defender) {
  return holdsDagger(attacker) && distance(attacker, defender) <= 1;
}
function holdsDagger(unit) {
  return !!unit.closeWeapon && unit.weapon === "dagger";
}
function chainTarget(attacker, struck, units) {
  if (!attacker.chain) return null;
  let best = null;
  for (const u of units) {
    if (!u.alive || u === struck || u.side === attacker.side) continue;
    const d = distance(struck, u);
    if (d <= attacker.chain.range && (best === null || d < distance(struck, best))) best = u;
  }
  return best;
}
function chainDamage(attacker, defender) {
  return Math.max(1, Math.round(getDamage(attacker, defender) * attacker.chain.share));
}
function getTargetsInRange(attacker, units) {
  return units.filter((other) => other.alive && other.side !== attacker.side && inReach(attacker, other));
}
function inReach(attacker, spot) {
  const d = distance(attacker, spot);
  if (d < 1 || d > attacker.range + highReach(attacker, spot)) return false;
  if (attacker.closeWeapon && attacker.weapon) {
    if (holdsDagger(attacker) ? d > 1 : d < 2) return false;
  }
  if (attacker.lineReach && d > 1) return attacker.col === spot.col || attacker.row === spot.row;
  if (shootsProjectiles(attacker) && !hasClearShot(attacker, spot)) return false;
  return true;
}
function highReach(attacker, spot) {
  if (!slopeMap() || !shootsProjectiles(attacker) || !spot || spot.col === void 0) return 0;
  return heightEdge(attacker, spot) >= terrain_default.slopes.reachLevels - 1e-6 ? 1 : 0;
}
function rollAttack(attacker, defender, random = Math.random) {
  const hitChance = getHitChance(attacker, defender);
  const hit = random() * 100 < hitChance;
  return {
    hit,
    damage: hit ? getDamage(attacker, defender) : 0,
    hitChance
  };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  chainDamage,
  chainTarget,
  distance,
  drenchedEffect,
  getDamage,
  getHitChance,
  getTargetsInRange,
  hasClearShot,
  heightAccuracy,
  heightEdge,
  highReach,
  holdsDagger,
  inReach,
  isDistracted,
  rollAttack,
  setHeightLookup,
  shootsProjectiles,
  skyfallOn,
  usesCloseWeapon
});
