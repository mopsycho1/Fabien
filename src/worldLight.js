// Fighters in the world (roadmap 11.10, 30 Nov): on the Blender board only (?map=blender).
//   - a soft contact shadow under every fighter: a blurred dark patch where the feet touch and a
//     wider, fainter one round it (in place of the two hard-edged ellipses of the painted board);
//   - a rim of firelight from the nearest fire: a copy of the fighter's picture, filled with a
//     warm white and added as light, peeping out a pixel or two behind the figure on the side
//     that faces the fire. It fades with distance from that fire, so a fighter in the dark
//     between two fires has almost none.
// The flames are the board's own (boardArt.js flamePoints, filled by board3d.js as it draws them).
// Cheap: one extra picture per fighter, and the nearest fire is looked up a few times a second.
import Phaser from 'phaser';
import { board3dOn } from './board3d.js';
import { flamePoints } from './boardArt.js';

const RIM = {
  color: 0xffe9cf,  // a warm white: the fire's light, not its orange
  alpha: 0.75,      // at its strongest (a fighter right by a fire)
  width: 1.6,       // how far (game pixels) the rim peeps out on the fire's side
  reach: 330,       // game pixels: beyond this from the nearest fire there is no rim
};
const SHADOW_KEY = 'world:softShadow';

// One soft round shadow picture (a radial fade), made once and squashed flat where it is used.
function shadowTexture(scene) {
  if (scene.textures.exists(SHADOW_KEY)) return SHADOW_KEY;
  const size = 128;
  const tex = scene.textures.createCanvas(SHADOW_KEY, size, size);
  if (!tex) return null;
  const ctx = tex.getContext();
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(0.35, 'rgba(0,0,0,0.8)');
  g.addColorStop(0.7, 'rgba(0,0,0,0.3)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  tex.refresh();
  return SHADOW_KEY;
}

// The two shadows under a figure on the Blender board, or null (then the painted board's are used).
export function softShadows(scene) {
  if (!board3dOn()) return null;
  const key = shadowTexture(scene);
  if (!key) return null;
  const wide = scene.add.image(0, 4, key).setDisplaySize(104, 44).setAlpha(0.42);
  const contact = scene.add.image(0, 4, key).setDisplaySize(54, 21).setAlpha(0.78);
  return [wide, contact];
}

// A fighter's rim picture, placed just behind its figure in its container.
function addFireRim(scene, u) {
  const s = u.sprite;
  if (!s || !u.view || !u.view.getIndex) return null;
  const r = scene.add.image(s.x, s.y, s.texture.key, s.frame && s.frame.name)
    .setTintFill(RIM.color).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
  u.view.addAt(r, u.view.getIndex(s));
  return r;
}

// The nearest fire to a place, and how far it is.
function nearestFire(x, y) {
  let best = null, bd = Infinity;
  for (const p of flamePoints) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bd) { bd = d; best = p; }
  }
  return best ? { p: best, d: bd } : null;
}

export function installWorldLight(scene) {
  if (!board3dOn()) return;
  let tick = 0;
  scene.events.on('update', () => {
    tick++;
    for (const u of scene.units || []) {
      const s = u.sprite;
      if (!s || !s.active || !u.view) continue;
      if (!u.fireRim || !u.fireRim.active) u.fireRim = addFireRim(scene, u);
      const r = u.fireRim;
      if (!r) continue;
      // where the light comes from: looked up every 6th frame (or when it has none yet)
      if (!u.fireDir || tick % 6 === 0) {
        const chestY = u.view.y - (u.centerY || 40);
        const f = nearestFire(u.view.x, chestY);
        if (f) {
          const k = Math.max(0, 1 - f.d / RIM.reach);
          const len = Math.max(1, Math.hypot(f.p.x - u.view.x, f.p.y - chestY));
          u.fireDir = { x: (f.p.x - u.view.x) / len, y: (f.p.y - chestY) / len, k: k * k * (3 - 2 * k) };
        } else u.fireDir = { x: 0, y: 0, k: 0 };
      }
      const show = u.alive && s.visible && !u.hidden && s.alpha > 0.5 && u.fireDir.k > 0.02;
      r.setVisible(show);
      if (!show) continue;
      if (r.texture.key !== s.texture.key || (s.frame && r.frame.name !== s.frame.name)) r.setTexture(s.texture.key, s.frame && s.frame.name);
      r.setOrigin(s.originX, s.originY).setFlipX(s.flipX).setScale(s.scaleX, s.scaleY).setAngle(s.angle);
      // the fire's side: offset towards it (in the container's own space, which is not scaled)
      r.setPosition(s.x + u.fireDir.x * RIM.width, s.y + u.fireDir.y * RIM.width);
      r.setAlpha(RIM.alpha * u.fireDir.k * s.alpha);
    }
  });
}
