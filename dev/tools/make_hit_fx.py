"""Cuts Suleiman's hit impact flashes (roadmap 6.68) and the Sonic Burst shockwave ring (6.40).

  6.68  "General attack effects" (email 19 Nov, INBOX/2026-11-19/email/General attack effects): three GIFs, 883 by 883,
        2 frames each on pure black: slash (a gold crescent, then its trail), blunt (a starburst, then a ring of sparks),
        piercing (a spear-point flare, then sparks). Saved as public/art/fx/hit_<kind>_<n>.png at a third of their size,
        the whole canvas kept so the hit point stays in the middle. Their frame times go in src/data/fxSlots.json "hits".
  6.40  The shockwave ring (chat 1304, 9 Nov 21:00, a 1536 by 1024 photo on black, seen from above): saved as
        public/art/fx/sonic_ring.png at half size. Tayo's Sonic Burst (the clap, 13.31) spreads it over the ground.

Black becomes see-through by colour to alpha (how bright a pixel is is how solid it is), as make_gif_fx.py does;
the game draws them with ADD blending.

  ~/.fabien-tools/venv/bin/python -I dev/tools/make_hit_fx.py [<INBOX folder>]
then make_webp.py.
"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageSequence

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
INBOX = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser('~/Documents/Fabien Blueprint/INBOX')
OUT = os.path.join(ROOT, 'public', 'art', 'fx')
SLOTS = os.path.join(ROOT, 'src', 'data', 'fxSlots.json')

HITS = {  # kind: GIF file
    'slash': 'slash damage fx.gif',
    'blunt': 'Blunt damage.gif',
    'pierce': 'piercing damage.gif',
}
HIT_DIR = os.path.join(INBOX, '2026-11-19', 'email', 'General attack effects', 'General attack effects')
RING = os.path.join(INBOX, '2026-11-19', 'x', '00001304-PHOTO-2026-11-09-21-00-36.jpg')


def to_alpha(rgb):
    """Colour to alpha from black."""
    a = rgb.astype(float)
    alpha = a.max(axis=2)
    # the JPEG's near-black noise (a few levels) is not part of the drawing
    alpha = np.clip((alpha - 6) * 255.0 / 249.0, 0, 255)
    safe = np.maximum(a.max(axis=2), 1.0)[..., None]
    col = np.clip(a * 255.0 / safe, 0, 255)
    return Image.fromarray(np.dstack([col, alpha]).astype(np.uint8))


def main():
    slots = json.load(open(SLOTS))
    hits = {'note': 'Roadmap 6.68: his hit flashes (dev/tools/make_hit_fx.py). Two frames each, played on the target as a blow lands, by the attack: slash (a cut), blunt (a bash), pierce (a spear Thrust or an arrow). frameMs is his own; size is the picture across, in body heights (the drawing fills about half of it).'}
    for kind, name in HITS.items():
        im = Image.open(os.path.join(HIT_DIR, name))
        ms = []
        for n, fr in enumerate(ImageSequence.Iterator(im)):
            rgb = np.asarray(fr.convert('RGB'))
            pic = to_alpha(rgb)
            pic = pic.resize((pic.width // 3, pic.height // 3), Image.LANCZOS)
            pic.save(os.path.join(OUT, 'hit_%s_%d.png' % (kind, n)), optimize=True)
            ms.append(fr.info.get('duration', 80))
        hits[kind] = {'frames': len(ms), 'frameMs': ms[0], 'size': 1.8}
        print('hit', kind, len(ms), 'frames', ms)
    slots['hits'] = hits
    json.dump(slots, open(SLOTS, 'w'), indent=1, ensure_ascii=False)
    open(SLOTS, 'a').write('\n')

    ring = to_alpha(np.asarray(Image.open(RING).convert('RGB')))
    ring = ring.resize((ring.width // 2, ring.height // 2), Image.LANCZOS)
    ring.save(os.path.join(OUT, 'sonic_ring.png'), optimize=True)
    print('ring', ring.size)


if __name__ == '__main__':
    main()
