"""The Songstress's faces (roadmap 19.10, 29 Nov) from the bottom row of "Regal Songstress Character Design Sheet.png" (24 Nov email):
seven heads on white. 1 calm (portrait), 2 singing (the cut-in cry, "shout"), 3 profile, 4 back, 5 looking up, 6 eyes closed,
7 startled (the hurt face). The white joined to the edge goes see-through; each head is sized like the others' faces (160 wide).
Run:  ~/.fabien-tools/venv/bin/python -I dev/tools/make_songstress_faces.py
"""
import os, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
SRC = os.path.expanduser('~/Documents/Fabien Blueprint/INBOX/2026-11-26/email/Chanter character sheet/Chanter character sheet/Regal Songstress Character Design Sheet.png')
NAMES = ['calm', 'singing', 'profile', 'back', 'up', 'closed', 'startled']
im = np.array(Image.open(SRC).convert('RGB')).astype(int)
H, W = im.shape[:2]
white = im.min(-1) > 236
# the face row: below the last row that is white all across under the full figures
rows = white.all(1)
y0 = max(y for y in range(int(H * 0.6), int(H * 0.85)) if rows[y]) + 1
band = im[y0:]; wb = white[y0:]
# the first three heads touch (braids), so the row is split into seven equal columns (the heads are evenly spaced)
spans = [(round(k * W / 7), round((k + 1) * W / 7)) for k in range(7)]
for name, (x0, x1) in zip(NAMES, spans):
    rgb = band[:, x0:x1]; w = wb[:, x0:x1]
    l2, _ = nd.label(w)
    edge = set(np.unique(np.concatenate([l2[0], l2[:, 0], l2[:, -1]]))) - {0}
    bg = np.isin(l2, list(edge))
    keep = ~bg; l3, n3 = nd.label(keep)
    if n3 > 1:   # a neighbour's braid tip at the column edge goes: only the biggest piece stays
        sz = nd.sum(keep, l3, range(1, n3 + 1)); keep = l3 == 1 + int(np.argmax(sz))
    alpha = keep.astype(float)
    alpha = nd.gaussian_filter(alpha, 0.7) * 255
    pic = Image.fromarray(np.dstack([rgb, alpha]).astype(np.uint8))
    pic = pic.crop(pic.getbbox())
    pic = pic.resize((160, round(pic.height * 160 / pic.width)), Image.LANCZOS)
    f = 'songstress_face.png' if name == 'calm' else 'songstress_face_%s.png' % name
    pic.save(os.path.join(ROOT, 'public', 'art', f), optimize=True)
    print(f, pic.size)
ART = os.path.join(ROOT, 'src', 'data', 'art.json')
art = json.load(open(ART))
if 'h7' in art:
    art['h7'].update({'portrait': 'songstress_face.png', 'shout': 'songstress_face_singing.png', 'portraitHurt': 'songstress_face_startled.png',
                      'note_expressions': 'Her seven faces (design sheet, dev/tools/make_songstress_faces.py): calm is the portrait, singing the cut-in cry (shout), startled the hurt face. Profile, back, looking up and eyes closed are cut but not wired.'})
    open(ART, 'w').write(json.dumps(art, indent=2, ensure_ascii=False) + '\n')
    print('wired h7 faces')
