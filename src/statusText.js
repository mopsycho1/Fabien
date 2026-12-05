// Status descriptions for the unit card (roadmap 18.40, Suleiman 16 Nov: "we need descriptions of
// status effects when we check our profile and that of enemies, cause we have a lot").
// For each status on a fighter: its name, how many turns it has left (when it runs out by itself)
// and one plain line saying what it does. The lines are in src/data/conditions.json ("describe");
// a Verse or a hex uses its own text from spells.json, a song its line from songs.json.
import conditions from './data/conditions.json';
import spells from './data/spells.json';
import songRules from './data/songs.json';
import { statusTags, buffOf, hexOf, songsOn } from './status.js';

const WORDS = conditions.describe;

// The first sentence of a longer text (a skill's text can run to several).
function firstSentence(text) {
  if (!text) return '';
  const m = text.match(/^.*?[.!?](\s|$)/);
  return (m ? m[0] : text).trim();
}

// Which entry in "describe" a tag from statusTags is (by its word: the tags carry no id).
function keyOf(text) {
  const starts = [
    ['WARD OFF', 'wardOff'], ['SPEAR WARD', 'spearWard'], ['HOLD THE LINE', 'holdTheLine'], ['POISON BLADE', 'poisonBlade'],
    ['ENGAGED', 'engaged'], ['OFF-BAL', 'offBalance'], ['EXPOSED', 'exposed'], ['BLOODIED', 'bloodied'], ['CHARGE', 'charge'],
    ['RIPOSTE', 'riposte'], ['SHIELD', 'shield'], ['WARD', 'ward'], ['BULWARK', 'bulwark'], ['HIDDEN', 'hidden'],
    ['MEDITATING', 'meditating'], ['AIMING', 'aiming'], ['MARKED', 'marked'], ['BLEEDING', 'bleeding'], ['POISON', 'poison'],
    ['BURN', 'burn'], ['ENCHANTED', 'enchanted'], ['ROOTED', 'rooted'], ['STUNNED', 'stunned'], ['DISORIENTED', 'disoriented'],
    ['PINNED', 'pinned'], ['HELD', 'held'], ['REFRAIN', 'refrain'], ['PRIMED', 'primed'], ['BLINDED', 'blinded'],
    ['DRENCHED', 'drenched'], ['SOOTHED', 'soothed'], ['TURNS', 'spiritTurns'], ['GRAVITY', 'gravity'], ['KNEELING', 'kneeling'], ['ECHO ', 'echoVerse'], ['ECHO', 'echo'], ['SINGULARITY', 'singularity'], ['MASK', 'mask'],
    ['PRESS', 'press'], ['GUARD', 'guard'], ['SLIP', 'slip'],
  ];
  const hit = starts.find(([w]) => text === w.trim() || text.startsWith(w));
  if (hit) return hit[1];
  if (/ SPIRIT /.test(text + ' ')) return 'spirit';
  return null;
}

// Turns left for a status that wears off by itself, or null.
function turnsOf(unit, key) {
  const st = unit.status || {};
  const hexLeft = st.hex ? { turnsLeft: st.hex.turnsLeft } : null;
  const obj = { gravity: hexLeft, kneeling: hexLeft, poison: st.poison, bleeding: st.poison, burn: st.burn, enchanted: st.enchant, disoriented: st.disoriented, blinded: st.blinded, pinned: st.pinned, soothed: st.soothed, drenched: st.drenched }[key];
  return obj && typeof obj.turnsLeft === 'number' ? obj.turnsLeft : null;
}

// [{ name, text, turns, color, icon }] for every status on the unit, in the order statusTags gives them.
export function describeStatuses(unit) {
  if (!unit) return [];
  const buff = buffOf(unit), hex = hexOf(unit);
  const songs = songsOn(unit);
  const out = [];
  for (const tag of statusTags(unit)) {
    let name = null, text = '', turns = null;
    if (buff && tag.text === buff.short) {
      const sp = spells[buff.id] || {};
      name = buff.effect || buff.name || sp.name; text = firstSentence(sp.text); turns = buff.turnsLeft;
    } else if (hex && tag.text === hex.short) {
      const sp = spells[hex.id] || {};
      name = sp.name || hex.short; text = firstSentence(sp.text); turns = hex.turnsLeft;
    } else if (unit.rhythm && songRules.rhythms[unit.rhythm] && tag.text === songRules.rhythms[unit.rhythm].short) {
      const r = songRules.rhythms[unit.rhythm];
      name = (WORDS.rhythm.name) + ': ' + r.name; text = WORDS.rhythm.text + ' ' + r.name + ' is ' + r.text + '.';
    } else {
      const songId = Object.keys(songs).find((id) => songRules.songs[id] && songRules.songs[id].short === tag.text);
      if (songId) {
        const s = songRules.songs[songId];
        name = s.name; text = firstSentence(s.text) || WORDS.song.text; turns = songs[songId].turnsLeft;
      } else {
        const key = keyOf(tag.text);
        const w = key && WORDS[key];
        if (!w) continue; // a tag with no words yet stays an icon only
        name = w.name; text = w.text; turns = turnsOf(unit, key);
        if (tag.count && !/\d/.test(name)) name += ' ' + tag.count; // (Bloodied 2, Shield 6...)
      }
    }
    out.push({ name, text, turns, color: tag.color, icon: tag.icon || null });
  }
  return out;
}

// One line: "Poison (2 turns): Loses health at the start of each of its turns."
export function statusLine(s) {
  return s.name + (s.turns ? ' (' + s.turns + ' turn' + (s.turns === 1 ? '' : 's') + ')' : '') + ': ' + s.text;
}
