"""Gaha in 3D (roadmap 6.102): cut the Blender renders into game pictures.

Run:  ~/.fabien-tools/venv/bin/python -I dev/tools/make_gaha3d.py "<renders folder>"
      (the folder dev/blender/gaha3d_render.py wrote: plain/, painted/, normal/, render.json)

For each look (plain, painted) it writes public/art/gaha3d_<look>_<move>_<facing>_<n>.png and, for the fighter light
(18.58), public/art/normals/<same name>.png at half size. Then src/data/gaha3d.json: one art entry per look, read by
src/gfx2.js when the address has ?gfx=2.

Size: the renders are drawn at 2 pixels per picture pixel; they are shrunk to the drawn Gaha's own picture size
(his tallest standing picture and his "height" in art.json give picture pixels per game pixel), so he stands exactly as
tall as before. Every picture is cut round the figure, its bottom at the ground point (or the lowest pixel, if a toe is
lower: it stands nearer the camera); the ruler gets "feet" (the ground point down the picture) and "footX" (across), so
every frame of a move stands on the same spot of the tile. "scale" is 1 for all: they share one camera.

Normal maps: the render holds world normals (colour = n * 0.5 + 0.5). Here they are turned to the screen's axes with the
game camera's right, up and toward-us directions (red = right, green = up, blue = toward us, as make_normals.py).
Then run make_webp.py for the WebP twins.
"""
import sys, os, json, math, copy
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
ART = os.path.join(ROOT, 'public', 'art')
SRC = os.path.abspath(sys.argv[1])
META = json.load(open(os.path.join(SRC, 'render.json')))
LOOKS = ['plain', 'painted']
FACINGS = ['downRight', 'downLeft', 'upRight', 'upLeft']
SS = 2

# the game camera's axes in the world (dev/blender/cavern_board.py build_camera)
A = 1 / math.sqrt(2)
SIN = 70 / 112
COS = math.sqrt(1 - SIN * SIN)
RIGHT = np.array([A, A, 0])
UP = np.array([-SIN * A, SIN * A, COS])
TOWARD = np.array([COS * A, -COS * A, SIN])

art = json.load(open(os.path.join(ROOT, 'src', 'data', 'art.json')))
drawn = art['h2']
# picture pixels per game pixel of the drawn Gaha: his tallest standing picture over his "height"
tallest_drawn = max(Image.open(os.path.join(ART, v['file'])).height for v in drawn['standing'].values())
PIC = tallest_drawn / drawn['height']
FIX = PIC / META['px_per_game_px']        # the renders assumed 170 / 87.5; correct to the real number
print('drawn Gaha: tallest standing %d px, height %.1f -> %.3f picture px per game px (fix %.3f)' % (tallest_drawn, drawn['height'], PIC, FIX))


def shrink(im, size):
    return im.convert('RGBa').resize(size, Image.LANCZOS).convert('RGBA')   # (premultiplied: no dark fringe)


def cut(path):
    """Shrink one render and cut it round the figure. Returns the picture, ground row and ground column in it."""
    im = Image.open(path).convert('RGBA')
    W, H = im.size
    k = FIX / SS
    w2, h2 = max(1, round(W * k)), max(1, round(H * k))
    im = shrink(im, (w2, h2))
    gx, gy = w2 / 2, META['ground_at'] * h2          # the ground point (his feet, the middle of the tile)
    a = np.asarray(im)[..., 3]
    ys, xs = np.where(a > 8)
    x0, x1, y0 = xs.min(), xs.max() + 1, ys.min()
    y1 = max(ys.max() + 1, int(math.ceil(gy)))
    return im.crop((x0, y0, x1, y1)), (gy - y0) / (y1 - y0), (gx - x0) / (x1 - x0), (x0, y0, x1, y1)


def normal_picture(path, box):
    """The world normals of one render -> the game's screen normal map for the same cut, at half size."""
    im = Image.open(path).convert('RGBA')
    W, H = im.size
    k = FIX / SS
    im = im.resize((max(1, round(W * k)), max(1, round(H * k))), Image.BILINEAR).crop(box)
    a = np.asarray(im).astype(np.float32) / 255
    n = a[..., :3] * 2 - 1
    out = np.stack([n @ RIGHT, n @ UP, n @ TOWARD], axis=-1)
    out /= np.maximum(np.linalg.norm(out, axis=-1, keepdims=True), 1e-6)
    rgb = out * 0.5 + 0.5
    mask = a[..., 3] > 0.5
    rgb[~mask] = [0.5, 0.5, 1.0]
    pic = Image.fromarray((np.dstack([rgb, a[..., 3]]) * 255).astype(np.uint8))
    return pic.resize((max(1, pic.width // 2), max(1, pic.height // 2)), Image.LANCZOS)


# which 3D move plays for which of the game's poses: (move, its frames play in before the last one) or (move, None)
POSES = {
    'ready': ('battle', None), 'guard': ('battle', None), 'clashGuard': ('battle', None),
    'windup': ('windup', 'seq'), 'strikeWindup': ('windup', 'seq'),
    'attack': ('attack', 'seq'), 'clashPress': ('attack', 'seq'),
    'lungeLeap': ('leap', 'seq'), 'lungeAttack': ('thrust', 'seq'),
    'hurt': ('hurt', 'seq'), 'dodge': ('dodge', 'seq'), 'clashSlip': ('dodge', 'seq'),
    'fallAir': ('fallAir', 'seq'), 'knocked': ('fallAir', None), 'fallLand': ('fallLand', 'seq'),
    'fallRise': ('fallRise', 'seq'), 'down': ('down', None),
}
SEQ_MS = {'windup': 45, 'attack': 40, 'leap': 50, 'thrust': 35, 'hurt': 35, 'dodge': 32, 'fallAir': 45, 'fallLand': 45, 'fallRise': 60}
WALK_MS = 60

out = {}
made = 0
for look in LOOKS:
    ruler = {}
    files = {}   # (move, facing) -> [frame entries]
    for move, count in META['moves'].items():
        for facing in FACINGS:
            frames = []
            for i in range(count):
                src = os.path.join(SRC, look, '%s_%s_%d.png' % (move, facing, i))
                pic, feet, footX, box = cut(src)
                name = 'gaha3d_%s_%s_%s_%d.png' % (look, move, facing, i)
                pic.save(os.path.join(ART, name), optimize=True)
                os.makedirs(os.path.join(ART, 'normals'), exist_ok=True)
                normal_picture(os.path.join(SRC, 'normal', '%s_%s_%d.png' % (move, facing, i)), box).save(os.path.join(ART, 'normals', name), optimize=True)
                ruler[name] = {'scale': 1, 'feet': round(feet, 4), 'footX': round(footX, 4)}
                frames.append({'file': name, 'originX': round(footX, 4)})
                made += 1
            files[(move, facing)] = frames

    e = copy.deepcopy(drawn)
    e['note'] = ('Gaha in 3D (roadmap 6.102, Graphics 2.0): Suleiman\'s Tripo model, rigged with Rigify and posed to his sheets in '
                 'Blender (dev/blender/gaha3d_*.py), %s look. Shown only with ?gfx=2 in the address (src/gfx2.js). Moves not made in 3D '
                 'yet (Sonic Javelin, the throws, Fury Dive, the victory pose) keep his drawn pictures.' % look)
    # his drawn standing looks would pop back in (a Verse, badly hurt, rooted): in 3D he keeps his own stance for now
    for k in ('buffed', 'weak', 'rooted', 'auraPainted', 'note_facing', 'note_fury', 'note_rooted'):
        e.pop(k, None)
    one = lambda move, facing: files[(move, facing)][-1]
    e['standing'] = {f: one('stand', f) for f in FACINGS}
    e['battle'] = {f: one('battle', f) for f in FACINGS}
    e['walk'] = {'frameMs': WALK_MS, **{f: files[('walk', f)] for f in FACINGS}}
    poses = e.setdefault('poses', {})
    for pose, (move, how) in POSES.items():
        sets = {}
        for f in FACINGS:
            fr = files[(move, f)]
            v = dict(fr[-1])
            if how == 'seq' and len(fr) > 1:
                v['seq'] = fr[:-1]
                v['seqMs'] = SEQ_MS.get(move, 40)
            sets[f] = v
        poses[pose] = sets
    # the drawn pictures it keeps still need their own ruler lines
    e['ruler'] = {**{k: v for k, v in drawn.get('ruler', {}).items()}, **ruler}
    # size: the same picture pixels per game pixel as the drawn Gaha, from the tallest 3D standing picture
    # (his tallest 3D standing picture is the down-left view, the long spear pointed up at the camera: not his body. So the
    # entry keeps the drawn "height" for his health bar, effects and tap box, and says which picture height it stands for)
    tallest = max(Image.open(os.path.join(ART, v['file'])).height for v in e['standing'].values())
    e['height'] = drawn['height']
    e['heightPx'] = tallest_drawn
    e['gfx2'] = look
    out[look] = e
    print(look, 'tallest standing', tallest, 'px; height', e['height'], 'for', tallest_drawn, 'px')

json.dump(out, open(os.path.join(ROOT, 'src', 'data', 'gaha3d.json'), 'w'), indent=1)
print('pictures', made, '(and as many normal maps) -> src/data/gaha3d.json')
