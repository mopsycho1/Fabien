"""Leol's, the Thief's and the Songstress's clash banners (roadmap 6.100, Suleiman 29 Nov "Missing Character Clash sheets.7z").
Cuts them with cut_banners31.py (cream paper see-through, back edge faded, a name patch for the flipped side)
and wires each into art.json "clash", like the others. The Songstress (h7) is wired only once she is in art.json.
Run:  ~/.fabien-tools/venv/bin/python -I dev/tools/make_clash_banners_29nov.py [<folder with the three pngs>]
"""
import json, os, shutil, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser('~/Documents/Fabien Blueprint/INBOX/2026-11-29/clash_sheets')
FILES = {'leol': ('h6', 'Leol Clash Profile.png'), 'thief': ('e6', 'Thief Clash profile.png'),
         'songstress': ('h7', 'Songstress_ Rhythms of Gold.png')}
WORK = tempfile.mkdtemp() + '/'
env = dict(os.environ, CREAM_CHROMA='34',
           CLASH_SRC=';'.join('%s=%s' % (k, os.path.join(SRC, f)) for k, (_, f) in FILES.items()))
subprocess.check_call([sys.executable, '-I', os.path.join(HERE, 'cut_banners31.py'), WORK], env=env)
man = json.load(open(WORK + 'manifest.json'))
PUB = os.path.join(ROOT, 'public/art/clash/')
ART = os.path.join(ROOT, 'src/data/art.json')
art = json.load(open(ART))
for name, (uid, _) in FILES.items():
    for f in (name + '_clash.webp', name + '_clash_name.webp'):
        shutil.copy(WORK + f, PUB + f)
    if uid not in art:
        print('not wired yet (no', uid, 'in art.json):', name); continue
    m = man[name]
    art[uid]['clash'] = {'file': 'clash/%s_clash.webp' % name, 'tip': m['tip'],
                         'name': {'file': 'clash/%s_clash_name.webp' % name, 'x': m['name']['x'], 'y': m['name']['y']}}
    print('wired', uid, art[uid]['clash'])
open(ART, 'w').write(json.dumps(art, indent=2, ensure_ascii=False) + '\n')
