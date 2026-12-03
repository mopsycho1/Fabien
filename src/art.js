import art from './data/art.json';
import './gfx2.js'; // ?gfx=2: Gaha from the 3D model (6.102); swaps his entry before anything reads it
import { artUrl } from './artUrl.js';

// Character pictures. Which picture belongs to which unit is written in
// src/data/art.json, and the picture files live in the folder public/art.
// A unit with no entry in art.json is simply drawn as a colored circle, so the
// game keeps working while pictures are still being made.
//
// Units face one of four diagonal directions on the board:
//   downLeft, downRight (toward the player), upLeft, upRight (away)
// If a facing is missing, the mirror image of the opposite side is used.
//
// "standing" is the relaxed pose. "battle" (optional) is the same four
// facings in a fighting stance, shown instead whenever an enemy is within
// ALERT_RANGE tiles. A unit with no "battle" pictures just stays relaxed.
//
// "buffed" (optional) has a set of four facings for each Verse, for example
//   "buffed": { "stone": { ...four facings... }, "swiftness": { ... } }
// While that Verse is on the unit, those pictures replace its standing ones.
//
// "buffPoses" (optional) are action pictures for one Verse, like
//   "buffPoses": { "stone": { "attack": { ...four facings... } } }
// While that Verse is on the unit they replace the same pose in "poses".
//
// "rooted" (optional) is four facings for a unit standing its ground under
// Earth's Bulwark (Gaha's low guard in a dome of crystals, roadmap 6.17).
// It wins over every other standing set while the unit is ROOTED.
//
// "portraitHurt" (optional) is a face for when the unit is badly hurt (35%
// health or less). It replaces the calm face on the card and the turn bar.
//
// "weak" (optional) is how the unit stands when it is badly hurt (35% health
// or less): four facings like "standing", or just one picture.
//
// A pose can be one picture (drawn facing right, mirrored for left), or four
// facings like "standing" ({ "downRight": ..., "upRight": ..., ... }) so the
// unit can face its target in any of the four directions.
//
// "poses" are action pictures, all drawn facing RIGHT on the screen:
//   attack, windup, ready (engaged stance), guard, dodge, cast
// Facing left uses the mirror image.
//
// A picture can be written as just a file name, or as
//   { "file": "...", "originX": 0.45, "flip": true }
// originX says where the body is across the picture (0 = left, 1 = right), so
// a lunge with a long sword still stands on the middle of its tile.
//
// "moves" (optional) are action pictures played one after another, all drawn
// facing RIGHT (mirrored for left), like
//   "moves": { "sonicThrow": { "frameMs": 60, "frames": [ "a.png", { "file": "b.png", "originX": 0.4 } ] } }
//
// "portrait" and "shout" are face pictures: a calm one for the menus and a
// battle cry for the big moments.

// Gives every picture to the loader, so they are ready before the game starts.
// Which special look a unit is in right now, by its id: 'enchanted' while
// Rabdul's Enchant is on it (roadmap 4.1), or null. The battle hands in the
// real lookup (setLookLookup); until then nobody has a special look.
// A look is an entry in art.json ("enchanted"): its "battle" pictures replace
// the unit's standing ones and its "poses" replace those poses.
let lookOf = () => null;
export function setLookLookup(fn) {
  lookOf = fn;
}
// True if the unit has its own standing pictures for that look (the bull and
// the archer have flaming ones; Rabdul only strikes with his flaming spear).
export function artHasLook(id, look) {
  return !!(art[id] && art[id][look] && art[id][look].battle);
}
// The slash arc drawn round a fighter's blow, on the frame his strike picture shows ("swingFx" in art.json, an effect name from
// fxSlots.json spells), or null. 22 Nov (photo 1768): Alagara's attack sheet has the arc round each swing; the effect lands with it.
export function swingFxOf(id) {
  return (art[id] && art[id].swingFx) || null;
}
// True if the fighter shows a channel effect while she casts ("channelFx" in art.json: Layra, 1.97).
export function hasChannelFx(id) {
  return !!(art[id] && art[id].channelFx);
}
// True if the unit has a weak (badly hurt) stance.
export function artHasWeak(id) {
  return !!(art[id] && art[id].weak);
}
// Which Verse (buff id) is on a unit right now, or null. A unit can have its own action
// pictures for a Verse ("buffPoses" in art.json: Gaha's stone attack, his fury attack).
let buffIdOf = () => null;
export function setBuffLookup(fn) {
  buffIdOf = fn;
}
// Which element a unit reads right now ('fire', 'water', 'earth', 'storm'), or null. Kofi's
// casting pictures are drawn once per element ("elementPoses" in art.json, roadmap 6.38).
let elementOf = () => null;
export function setElementLookup(fn) {
  elementOf = fn;
}
function lookEntry(id) {
  const look = lookOf(id);
  return (look && art[id] && art[id][look]) || null;
}

// ids: only these characters' pictures (the fighters picked for the battle, 18.47); no list loads everyone.
export function preloadArt(scene, ids = null) {
  for (const [id, entry] of Object.entries(art)) {
    // (Kofi's spirits, 13.72: "summonOf" loads them with the fighter who calls them)
    if (ids && !ids.includes(id) && !(entry.summonOf && ids.includes(entry.summonOf))) continue;
    if (entry.unwired) continue; // cut but not in the game yet: do not load their pictures
    for (const file of allFiles(entry)) {
      scene.load.image(textureKey(id, file), artUrl('./art/' + file));
    }
  }
}

function allFiles(entry) {
  const files = new Set();
  const buffed = [...Object.values(entry.buffed || {}), ...(entry.rooted ? [entry.rooted] : [])];
  if (entry.enchanted && entry.enchanted.battle) buffed.push(entry.enchanted.battle);
  if (entry.enchanted && entry.enchanted.standing) buffed.push(entry.enchanted.standing); // his neutral flame-imbued stance
  if (entry.enchanted && entry.enchanted.moves) for (const move of Object.values(entry.enchanted.moves)) for (const f of move.frames) files.add(fileOf(f));
  const directional = [...Object.values(entry.poses || {}), ...Object.values(entry.elementPoses || {}).flatMap((b) => Object.values(b)), ...Object.values(entry.buffPoses || {}).flatMap((b) => Object.values(b)), ...Object.values((entry.enchanted && entry.enchanted.poses) || {})].filter(isFacingSet);
  for (const move of Object.values(entry.moves || {})) if (move && move.frames) for (const f of move.frames) files.add(fileOf(f));
  for (const set of directional) for (const v of Object.values(set)) if (v && v.seq) for (const f of v.seq) files.add(fileOf(f)); // in-betweens (6.102)
  for (const list of Object.values(entry.walk || {})) if (Array.isArray(list)) for (const f of list) files.add(fileOf(f));
  for (const group of [entry.standing, entry.battle, entry.weak, ...buffed, ...directional, entry.poses, entry.attack]) {
    if (!group) continue;
    if (typeof group === 'string' || group.file) {
      files.add(fileOf(group)); // a group that is just one picture (like "weak")
      continue;
    }
    for (const value of Object.values(group)) if (!isFacingSet(value)) files.add(fileOf(value));
  }
  for (const f of Object.values(entry.props || {})) files.add(fileOf(f)); // things a fighter puts on the board (Leol's barricade, 19.1)
  if (entry.portrait) files.add(entry.portrait);
  if (entry.shout) files.add(entry.shout);
  if (entry.portraitHurt) files.add(entry.portraitHurt);
  return [...files];
}

// The face picture for menus, or null. Pass the unit to get its hurt face
// when it is badly hurt (if it has one).
export const HURT_FACE_AT = 0.35;
export function portraitKey(id, unit = null) {
  const entry = art[id];
  if (!entry) return null;
  if (unit && entry.portraitHurt && unit.alive !== false && unit.hp / unit.maxHp <= HURT_FACE_AT) return textureKey(id, entry.portraitHurt);
  return entry.portrait ? textureKey(id, entry.portrait) : null;
}

// A face for how a fight is going: 'win' is the battle cry, 'lose' the hurt
// face (if it has one), anything else the calm face (or hurt face when low).
export function moodFaceKey(id, mood, unit = null) {
  const entry = art[id];
  if (!entry) return null;
  if (mood === 'win') return shoutKey(id);
  if (mood === 'lose' && entry.portraitHurt) return textureKey(id, entry.portraitHurt);
  return portraitKey(id, unit);
}

// The battle-cry face picture for cut-ins (falls back to the calm one), or null.
export function shoutKey(id) {
  if (art[id] && art[id].shout) return textureKey(id, art[id].shout);
  return portraitKey(id);
}

// Where the weapon is in a picture (10.37): [x1, y1, x2, y2], the staff's two ends in the picture's own pixels
// (art.json "weapon", dev/tools/make_weapon_marks.py), or null. key is the texture key now on the sprite.
export function weaponMarks(id, key) {
  const marks = art[id] && art[id].weapon;
  if (!marks || !key) return null;
  return marks[key.slice(id.length + 1)] || null;
}

// True for a set of facings ({ downRight: ..., upLeft: ... }) rather than one picture.
function isFacingSet(value) {
  return !!value && typeof value === 'object' && !value.file;
}

function fileOf(value) {
  return typeof value === 'string' ? value : value.file;
}

function flipOf(value) {
  return typeof value === 'string' ? false : !!value.flip;
}

function originOf(value) {
  return typeof value === 'string' || value.originX === undefined ? 0.5 : value.originX;
}

// The name a picture is stored under inside Phaser.
export function textureKey(id, file) {
  return id + ':' + file;
}

// The size ruler (roadmap 18.2). "ruler" in art.json lists, per picture file,
//   "scale": how much bigger or smaller to draw it so the head is the same
//            size as in the standing picture (1 = as it is), and
//   "feet":  where the ground is down the picture (1 = the bottom edge; 0.93
//            when the last 7 percent is dust or a weapon tip below the feet).
//   "footX": where the feet are across the picture (0 = left edge, 1 = right
//            edge, counted in the file as stored). That point is put on the
//            middle of the tile, so the feet do not jump sideways when the
//            picture changes (checklist B3). Without it the picture's own
//            originX in art.json is used.
// A picture that is not listed is drawn as it is. dev/tools/ruler.py writes the list.
export function rulerOf(id, file) {
  const r = (art[id] && art[id].ruler && art[id].ruler[file]) || null;
  return { scale: (r && r.scale) || 1, feet: (r && r.feet) || 1, footX: r && r.footX !== undefined ? r.footX : null };
}

// A frame is { key, flip, originX, scale, originY }. Flipping a frame mirrors where the body is too.
// scale and originY come from the size ruler above.
function makeFrame(id, value, mirrored) {
  const flip = mirrored ? !flipOf(value) : flipOf(value);
  const rule = rulerOf(id, fileOf(value));
  // the measured foot point wins over the picture's own anchor; it is counted in the
  // file as stored, so a picture that art.json draws flipped needs it mirrored
  const origin = rule.footX === null ? originOf(value) : flipOf(value) ? 1 - rule.footX : rule.footX;
  const frame = { key: textureKey(id, fileOf(value)), flip, originX: mirrored ? 1 - origin : origin, scale: rule.scale, originY: rule.feet };
  // in-between frames played before this picture settles (the 3D Gaha, 6.102): "seq" and "seqMs" in the pose
  if (value && value.seq) { frame.seq = value.seq.map((f) => makeFrame(id, f, mirrored)); frame.seqMs = value.seqMs || 40; }
  return frame;
}

// One picture entry of art.json as the game will draw it (for tests).
export function frameFor(id, value, mirrored = false) {
  return makeFrame(id, value, mirrored);
}

// True if this unit has pictures.
export function hasArt(id) {
  return !!art[id] && !!art[id].standing;
}

// How tall (in pixels) the unit is drawn on the board when standing.
export function artHeight(id) {
  return (art[id] && art[id].height) || 96;
}

const OPPOSITE_SIDE = {
  downLeft: 'downRight',
  downRight: 'downLeft',
  upLeft: 'upRight',
  upRight: 'upLeft',
};

// How close (in tiles) an enemy must be before a unit switches from its
// relaxed standing pose to its battle stance.
export const ALERT_RANGE = 3;

// The standing picture for a facing, or null if there is none.
// alert = true asks for the battle stance, if the unit has one.
// buff is the id of a Verse on the unit (like "stone"): its pictures win.
// weak = true when the unit is badly hurt: its "weak" pictures, if it has them.
// Which set wins: a Verse look, then the weakened look, then the battle stance.
// rooted = true while it stands its ground under Earth's Bulwark: its "rooted" pictures.
export function standingFrame(id, facing, alert = false, buff = null, weak = false, rooted = false) {
  const entry = art[id];
  if (!entry || !entry.standing) return null;
  let standing = alert && entry.battle ? entry.battle : entry.standing;
  if (weak && entry.weak) standing = isFacingSet(entry.weak) ? entry.weak : { downRight: entry.weak };
  if (buff && entry.buffed && entry.buffed[buff]) standing = entry.buffed[buff];
  // a foe close by: the form's own battle stance, when it has one (1.92, 22 Nov: Alagara in Fury stayed in his neutral)
  const formReady = buff && entry.buffPoses && entry.buffPoses[buff] && entry.buffPoses[buff].ready;
  if (alert && formReady && isFacingSet(formReady) && !(weak && entry.weak)) standing = formReady;
  const look = lookEntry(id);
  const lookSet = look && ((!alert && look.standing) || look.battle); // enchanted: the flaming weapon (neutral or battle)
  // enchanted: the flame look, unless he is badly hurt and has a weak pose: the hurt look wins and the flame
  // effect is drawn over it by the aura (1.56)
  // a look drawn only from the front (the archer's flaming bow, 1.137) keeps the base pictures for the facings it lacks
  if (lookSet && coversFacing(lookSet, facing) && !(weak && entry.weak)) standing = lookSet;
  if (rooted && entry.rooted) standing = entry.rooted;
  return pickFacing(id, standing, facing);
}

// True if the unit's own pictures for a Verse already have its effect painted
// round them ("auraPainted" in art.json; Gaha under Fury has the fire on him),
// so the Verse look leaves out its own ribbons.
export function hasPaintedAura(id, buff) {
  const entry = art[id];
  return !!(entry && entry.auraPainted && entry.auraPainted.includes(buff));
}

// True if a set of facings has a picture for this facing, or its mirror (1.137: the archer's flaming-bow sheet has
// only front views, so facing up she keeps her own back views instead of turning her face to the camera).
function coversFacing(set, facing) {
  return !!(set[facing] || set[OPPOSITE_SIDE[facing]]);
}

// The picture for a facing from a set of facings: the facing itself, or the
// mirror image of the opposite side, or any picture in the set.
function pickFacing(id, set, facing) {
  if (set[facing]) return makeFrame(id, set[facing], false);
  const opposite = set[OPPOSITE_SIDE[facing]];
  if (opposite) return makeFrame(id, opposite, true);
  const any = Object.values(set)[0];
  return any ? makeFrame(id, any, facing.endsWith('Left')) : null;
}

// The picture height that "height" stands for, when art.json gives it ("heightPx": the 3D Gaha, 6.102, whose standing
// pictures include a long spear pointed at the camera, so the tallest one is not his body), or null (measure them).
export function artHeightPx(id) {
  return (art[id] && art[id].heightPx) || null;
}

// The texture names of every standing picture, to measure the unit's size by.
export function standingKeys(id) {
  const entry = art[id];
  return entry && entry.standing ? Object.values(entry.standing).map((v) => textureKey(id, fileOf(v))) : [];
}

// An action picture ("attack", "ready", ...) facing "left" or "right" on the
// screen, or null if the unit does not have that pose.
// facing (optional) is a full facing like "upRight": a pose drawn in four
// facings uses it; a one-picture pose only cares about left or right.
export function poseFrame(id, pose, side, facing = null) {
  const entry = art[id];
  if (!entry) return null;
  const look = lookEntry(id);
  const bid = buffIdOf(id);
  const form = bid && entry.buffPoses && entry.buffPoses[bid];
  // a pose the form was not drawn in uses the form's nearest one, so the fighter keeps his form's look through the move
  // (1.93, 22 Nov: Alagara in Fury turned back into his base self for Claim, Mantle's chant or a hit, then struck in Fury)
  const near = form && !form[pose] && entry.buffed && entry.buffed[bid] ? (FORM_NEAREST[pose] || []).find((p) => form[p]) : null;
  const buffPose = form && (form[pose] || (near && form[near]));
  const el = entry.elementPoses ? elementOf(id) : null;
  const elPose = el && entry.elementPoses[el] && entry.elementPoses[el][pose];
  const lookPose = look && look.poses && look.poses[pose];
  const wantFacing = facing || (side === 'left' ? 'downLeft' : 'downRight');
  const value = (lookPose && (!isFacingSet(lookPose) || coversFacing(lookPose, wantFacing)) ? lookPose : null) || buffPose || elPose || (entry.poses && entry.poses[pose]) || (pose === 'attack' && entry.attack && entry.attack.right);
  if (!value) return null;
  if (isFacingSet(value)) return pickFacing(id, value, facing || (side === 'left' ? 'downLeft' : 'downRight'));
  return makeFrame(id, value, side === 'left');
}

// A pose a Verse form has no picture for -> the form's poses to use instead, first found wins (1.93).
const FORM_NEAREST = {
  windup: ['ready', 'guard'], ready: ['windup', 'guard'], drawn: ['ready', 'windup', 'guard'],
  chant: ['ready', 'windup', 'guard'], cast: ['attack', 'ready', 'guard'],
  claimReach: ['windup', 'ready', 'guard'], claimSnatch: ['attack', 'ready'], claimStore: ['ready', 'guard'],
  strikeWindup: ['windup', 'ready', 'guard'], hurt: ['guard', 'ready'], knocked: ['guard', 'ready'],
  rend: ['attack'], rendWindup: ['windup', 'ready'], rift: ['attack'], riftWindup: ['windup', 'ready'],
};

// Kept for older code: the attack pose.
export function attackFrame(id, side) {
  return poseFrame(id, 'attack', side);
}

// His clash banner for a unit (roadmap 8.15), or null: the picture, where its
// point is (tip, across the picture), and the small picture of its name plate
// laid over the plate when the banner is flipped for the right-hand side.
// These are not loaded at the start; the battle loads them in the background.
export function clashArt(id) {
  const c = art[id] && art[id].clash;
  if (!c) return null;
  // a banner may have no name plate of its own (the archer's); then nameKey is null
  const n = c.name;
  return { key: textureKey(id, c.file), file: c.file, tip: c.tip, nameKey: n ? textureKey(id, n.file) : null, nameFile: n ? n.file : null, nameX: n ? n.x : 0, nameY: n ? n.y : 0 };
}

// His walking frames for a facing ("walk" in art.json): a list of frames, or
// null. A walk drawn facing up-left is mirrored for up-right, but never used
// for walking towards the camera (that needs its own frames).
export function walkFrames(id, facing) {
  const entry = art[id];
  const w = entry && entry.walk;
  if (!w) return null;
  const opposite = OPPOSITE_SIDE[facing];
  const list = w[facing] || w[opposite];
  if (!list) return null;
  return { frames: list.map((f) => makeFrame(id, f, !w[facing])), frameMs: w.frameMs || 75 };
}

// How a fighter without walk pictures moves (roadmap 18.13): "walkStyle" in art.json.
// "sand" = carried by sand (Layra, 13.41); nothing = the code walk (two footfalls a tile).
export function walkStyle(id) {
  return (art[id] && art[id].walkStyle) || 'code';
}

// A move played picture by picture ("moves" in art.json), facing "left" or
// "right": { frames: [frame, ...], frameMs }, or null if the unit doesn't have it.
// "directional" (18.31, the bull's flaming shield): the four frames are up-left, up-right, down-left, down-right;
// the shield is then not spun but shown as the picture for the way it flies (ask for side "right": none is mirrored).
export function moveFrames(id, move, side) {
  const entry = art[id];
  const look = lookEntry(id); // a flame version of the move, while enchanted
  const m = (look && look.moves && look.moves[move]) || (entry && entry.moves && entry.moves[move]);
  if (!m) return null;
  // chargeFrames: the frames shown in turn while he runs; strikeFrom to strikeTo: the frames of the hit before the shield push (Furious Charge and Shield Ram)
  return { directional: m.directional || null, frames: m.frames.map((f) => makeFrame(id, f, side === 'left')), frameMs: m.frameMs || 60, chargeFrames: m.chargeFrames || [1, 2], strikeFrom: m.strikeFrom == null ? 3 : m.strikeFrom, strikeTo: m.strikeTo == null ? 4 : m.strikeTo };
}
