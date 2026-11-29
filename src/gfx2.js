// Graphics 2.0, characters (roadmap 6.102): Gaha rendered from Suleiman's 3D model.
// Only with ?gfx=2 in the address; the game is unchanged without it.
//   ?gfx=2                the painted look (soft cel light and a thin dark outline)
//   ?gfx=2&g3d=plain      the plain 3D look
// It swaps Gaha's entry in art.json for the 3D one (src/data/gaha3d.json, made by dev/tools/make_gaha3d.py) before
// anything reads it, so loading, the size ruler, the facings and the fighter light's normal maps all work as for any
// fighter. A pose in the 3D entry can carry "seq": the in-between frames it plays before it settles (BattleScene.showFrame).
import art from './data/art.json';
import gaha3d from './data/gaha3d.json';

function param(name) {
  if (typeof window === 'undefined' || !window.location) return null;
  const m = new RegExp('[?&]' + name + '=([^&]*)').exec(window.location.search || '');
  return m ? decodeURIComponent(m[1]) : null;
}

export const gfx2Look = param('gfx') === '2' ? (param('g3d') === 'plain' ? 'plain' : 'painted') : null;

if (gfx2Look && gaha3d[gfx2Look]) art.h2 = gaha3d[gfx2Look];
