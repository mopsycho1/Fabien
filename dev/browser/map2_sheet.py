# Side-by-side sheets for the layered cavern (roadmap 11.10): today's board, the new board, and
# Suleiman's phone mock-up, on phone and desktop.
#   ~/.fabien-tools/venv/bin/python -I dev/browser/map2_sheet.py <today dir> <today blender dir> <new dir> <mock-up png> <out dir>
# Each dir holds phone_play.png, phone_whole.png, desktop_play.png, desktop_whole.png.
import os, sys
from PIL import Image, ImageDraw, ImageFont

today, today3d, new, mock, out = sys.argv[1:6]
os.makedirs(out, exist_ok=True)
try:
    F = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf', 30)
except OSError:
    F = ImageFont.load_default()


def fit(im, h):
    return im.resize((round(im.width * h / im.height), h), Image.LANCZOS)


def sheet(parts, h, name):
    ims = [(t, fit(Image.open(p).convert('RGB'), h)) for t, p in parts if os.path.exists(p)]
    gap, top = 24, 56
    W = sum(i.width for _, i in ims) + gap * (len(ims) + 1)
    S = Image.new('RGB', (W, h + top + gap), (16, 12, 10))
    d = ImageDraw.Draw(S)
    x = gap
    for t, i in ims:
        S.paste(i, (x, top))
        d.text((x, 12), t, fill=(240, 220, 180), font=F)
        x += i.width + gap
    S.save(os.path.join(out, name), quality=90)
    print('wrote', name)


for view in ('phone', 'desktop'):
    h = 1100 if view == 'phone' else 720
    for shot in ('play', 'whole'):
        sheet([('Today', os.path.join(today, '%s_%s.png' % (view, shot))),
               ('Blender, first pass', os.path.join(today3d, '%s_%s.png' % (view, shot))),
               ('New layered cavern', os.path.join(new, '%s_%s.png' % (view, shot))),
               ("Suleiman's mock-up", mock)], h, 'compare_%s_%s.jpg' % (view, shot))
