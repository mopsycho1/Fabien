"""The waterfalls of the Blender board (roadmap 11.14, 30 Nov) into the game.

Run after cavern_board.py with FALLS=1 (same render dir):
  FALLS=1 /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python dev/blender/cavern_board.py -- <render dir> [0,1,2,3]
  ~/.fabien-tools/venv/bin/python -I dev/tools/make_falls3d.py <render dir> [0,1,2,3]

Each fall's loop (fall_r<rot>_<i>_<frame>.png, cropped to the fall) becomes one strip, frames side by side, at
public/art/board3d/fall_r<rot>_<i>.webp. A fall hidden behind its rock on a camera turn (almost nothing drawn) is left
out. src/data/board3d.json gets "falls" per camera turn: the strip, the frame size in render pixels, where the frame's
top left corner goes in game pixels, and the cliff tile (its depth puts the fall in front of the rock and behind any
fighter standing in front of it). make_board3d.py keeps them when it re-cuts the board.
"""
import json, os, sys
from PIL import Image
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.abspath(sys.argv[1])
ROTS = [int(r) for r in sys.argv[2].split(',')] if len(sys.argv) > 2 else [0, 1, 2, 3]
OUT = os.path.join(ROOT, 'public', 'art', 'board3d')
DATA = os.path.join(ROOT, 'src', 'data', 'board3d.json')
FRAMES = 12
MS = 85   # each frame on screen (ms): about one fall's worth of water per second
meta = json.load(open(os.path.join(SRC, 'meta.json')))
data = json.load(open(DATA))
X0, Y0 = data['region'][0], data['region'][1]
K = meta['k']
bad = 0
for rot in ROTS:
    falls = []
    for i, f in enumerate(meta.get('falls', {}).get(str(rot), [])):
        frames = [Image.open(os.path.join(SRC, 'fall_r%d_%d_%02d.png' % (rot, i, n))).convert('RGBA') for n in range(FRAMES)]
        w, h = frames[0].size
        drawn = max(int((np.asarray(im)[:, :, 3] > 24).sum()) for im in frames)
        if drawn < 400:
            print('  turn %d fall %d (%s): hidden behind its cliff on this turn, left out' % (rot, i, f['tile']))
            continue
        strip = Image.new('RGBA', (w * FRAMES, h), (0, 0, 0, 0))
        for n, im in enumerate(frames):
            strip.paste(im, (n * w, 0))
        name = 'fall_r%d_%d.webp' % (rot, i)
        strip.save(os.path.join(OUT, name), quality=90, method=6)
        px = f['px']
        falls.append({'file': 'art/board3d/' + name, 'fw': w, 'fh': h, 'frames': FRAMES, 'ms': MS,
                      'x': round(X0 + px[0] / K, 2), 'y': round(Y0 + px[1] / K, 2), 'tile': f['tile'], 'pool': f['pool']})
        print('  turn %d fall %d (%s into %s): %d by %d, %d KB' % (rot, i, f['tile'], f['pool'], w, h, os.path.getsize(os.path.join(OUT, name)) // 1024))
    data['rotations'][str(rot)]['falls'] = falls
json.dump(data, open(DATA, 'w'), separators=(',', ':'))
print('DONE')
