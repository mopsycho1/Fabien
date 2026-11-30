"""The Songstress's pictures in art.json (roadmap 19.10, 29 Nov). Cut by make_newclass.py (songstress). Facings read by the figure
(contact sheet, 29 Nov): on every 2 by 2 sheet figures 1 and 4 are her back, 2 and 3 her front; 3 and 4 are turned left. Her
standing turnaround runs NW, NE, SE, SW (four true views).
Run:  python3 dev/tools/wire_songstress.py
"""
import json, os
ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'data', 'art.json')
GRID = {'upRight': 1, 'downRight': 2, 'downLeft': 3, 'upLeft': 4}
# 1.131 (30 Nov, Baiyee: she faced the wrong way at the start of a battle): the turnaround's plates say NW, NE but the
# figures are the other way round. Read by the drum on her left hip: turned up-left her left side comes toward us and the
# drum shows big (figure 2); turned up-right it goes behind her (figure 1). So 2 is up-left and 1 up-right; the fronts are right.
TURN = {'upLeft': 2, 'upRight': 1, 'downRight': 3, 'downLeft': 4}
def views(fam, order=None):
    if order:
        return {k: {'file': 'songstress_%s_%d.png' % (fam, n)} for k, n in order.items()}
    # facing_check.py (29 Nov): on the 2 by 2 sheets her two back views (1, 4) and two front views (2, 3) are almost the same
    # drawing (the drum always on her left hip), so a left view and its right view faced one way. One true view per side:
    # the left-turned ones (3 front, 4 back; 4 and 1 for the lying down sheet), mirrored for the right.
    up, down = (1, 4) if fam == 'down' else (4, 3)
    f = lambda n: 'songstress_%s_%d.png' % (fam, n)
    return {'upLeft': {'file': f(up)}, 'upRight': {'file': f(up), 'flip': True},
            'downLeft': {'file': f(down)}, 'downRight': {'file': f(down), 'flip': True}}
art = json.load(open(ART))
h = art.setdefault('h7', {})
keep = {k: v for k, v in h.items() if k in ('ruler', 'clash', 'note_ruler', 'height', 'portrait', 'portraitHurt', 'shout', 'faces')}
h.clear()
h['note'] = ("The Songstress (Akéwì, roadmap 19.10, art 6.97; cut 29 Nov by dev/tools/make_newclass.py from the Chanter sheets of the "
             "24 Nov email, wired by dev/tools/wire_songstress.py). Facings read by the figure. \"drum\" is her drumming (Drumbeat and "
             "every song), \"kneel\" her Catch Breath rest and the fall's last stage. No guard, walk or victory sheet yet: guard and the "
             "clash poses use the battle stance, victory the drumming, the walk is made in code.")
h['name'] = 'Songstress'
h['height'] = keep.pop('height', 90)
h['standing'] = views('stand', TURN)
h['battle'] = views('battle')
h['weak'] = views('weak')
h['poses'] = {
    'ready': views('battle'), 'windup': views('battle'), 'guard': views('battle'),
    'attack': views('drum'), 'cast': views('drum'), 'chant': views('battle'),
    'hurt': views('hurt'), 'knocked': views('hurt'), 'dodge': views('dodge'),
    'kneel': views('kneel'), 'meditate': views('kneel'), 'down': views('down'), 'victory': views('drum'),
}
h.update(keep)
open(ART, 'w').write(json.dumps(art, indent=2, ensure_ascii=False) + '\n')
print('wired h7')
