"""One sheet per screen from gaha3d.cjs photos: a row per look (drawn, painted, plain), a column per pose.
   ~/.fabien-tools/venv/bin/python -I dev/browser/gaha3d_sheet.py <photos dir> <out dir>"""
import sys, os
from PIL import Image, ImageDraw
src, out = sys.argv[1], sys.argv[2]
POSES = ['standing', 'battle', 'windup', 'lungeLeap', 'lungeAttack', 'hurt', 'dodge', 'fallLand']
LOOKS = ['drawn', 'painted', 'plain']
os.makedirs(out, exist_ok=True)
for view in ['phone', 'desktop']:
    cells = [[Image.open(os.path.join(src, '%s_%s_%s.png' % (l, view, p))).convert('RGB') for p in POSES] for l in LOOKS if os.path.exists(os.path.join(src, '%s_%s_standing.png' % (l, view)))]
    if not cells: continue
    H = 300
    cells = [[c.resize((int(c.width * H / c.height), H), Image.LANCZOS) for c in row] for row in cells]
    W = max(sum(c.width for c in row) for row in cells) + 90
    sh = Image.new('RGB', (W, (H + 4) * len(cells) + 24), (24, 20, 18))
    d = ImageDraw.Draw(sh)
    x = 90
    for i, p in enumerate(POSES):
        d.text((x + 6, 4), p, fill=(230, 220, 200)); x += cells[0][i].width
    for r, row in enumerate(cells):
        y = 24 + r * (H + 4)
        d.text((6, y + H // 2), LOOKS[r], fill=(230, 220, 200))
        x = 90
        for c in row:
            sh.paste(c, (x, y)); x += c.width
    sh.save(os.path.join(out, 'gaha 3d %s (drawn, painted, plain).jpg' % view), quality=90)
    print(view, sh.size)
