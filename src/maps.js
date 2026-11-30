// Every map the game knows, and the map pick on the character select (roadmap 11.13, 30 Nov).
// The Hidden Cavern comes in two versions the player chooses between:
//   cavern   "Hidden Cavern: Layered"  the layered layout (11.10), drawn by the Blender board (board3d.js)
//   classic  "Hidden Cavern: Classic"  the layout before 11.10 (its own file), drawn by today's painted board
// The last pick is remembered on the device. yoba is the old 8 by 8 map the rule tests use.
import cavernMap from './data/maps/cavern.json';
import classicMap from './data/maps/cavern_classic.json';
import yobaMap from './data/maps/yoba.json';

export const MAPS = { cavern: cavernMap, classic: classicMap, yoba: yobaMap };

// the two cavern versions, in the order the select shows them
export const CAVERN_CHOICES = [
  { id: 'classic', label: 'Hidden Cavern: Classic' },
  { id: 'cavern', label: 'Hidden Cavern: Layered' },
];
export const DEFAULT_MAP = 'cavern'; // Layered (it passed its checks on 30 Nov)

// how each map's board is drawn: 'blender' (the pictures rendered from cavern.json) or 'drawn'
export function mapLook(name) {
  return name === 'cavern' ? 'blender' : 'drawn';
}

const KEY = 'fabien.map';

// the map the player picked last (Layered if none, or if the device cannot remember)
export function rememberedMap() {
  try {
    const v = window.localStorage.getItem(KEY);
    if (CAVERN_CHOICES.some((c) => c.id === v)) return v;
  } catch (e) { /* no storage: the default */ }
  return DEFAULT_MAP;
}

export function rememberMap(id) {
  try { window.localStorage.setItem(KEY, id); } catch (e) { /* not remembered, still used */ }
}

// Which map a scene should use: the one asked for (a save, a test), else the player's pick.
export function resolveMap(asked) {
  const name = asked || (typeof window !== 'undefined' && window.__mapName) || rememberedMap();
  return MAPS[name] ? name : DEFAULT_MAP;
}
