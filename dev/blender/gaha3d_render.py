# Gaha in 3D (6.102), part 3: pose his moves and render them for the game.
#
#   blender -b <gaha3d.blend> -P dev/blender/gaha3d_render.py -- <out dir> [preview|full] [moves,...] [facings,...] [looks,...]
#
# preview: down-right only, plain look, small, for checking poses by eye.
# full:    every frame of every move in all 4 facings, both looks (plain, painted) and a normal map, into
#          <out>/plain, <out>/painted, <out>/normal as <move>_<facing>_<n>.png. dev/tools/make_gaha3d.py cuts them for the game.
#
# The camera is the game's own (as dev/blender/cavern_board.py): orthographic, turned 45 degrees, tilted so a tile is
# 112 by 70 game pixels. The light is the Blender map's: its soft warm fill from above the far corner and its faint cool
# bounce from the camera side, plus one warm key standing in for the nearest lamps (in the game the real torches are
# added live by the fighter light, 18.58). Pictures are drawn at 2 render pixels per picture pixel and shrunk by the cutter.
import bpy, sys, os, math, json
from mathutils import Vector, Matrix, Quaternion, Euler

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gaha3d_moves as M

ARGS = sys.argv[sys.argv.index('--') + 1:]
OUT = os.path.abspath(ARGS[0])
MODE = ARGS[1] if len(ARGS) > 1 else 'full'
ONLY = ARGS[2].split(',') if len(ARGS) > 2 and ARGS[2] not in ('', 'all') else list(M.MOVES)
FACINGS = ARGS[3].split(',') if len(ARGS) > 3 and ARGS[3] else ['downRight', 'downLeft', 'upRight', 'upLeft']
LOOKS = ARGS[4].split(',') if len(ARGS) > 4 and ARGS[4] else ['plain', 'painted', 'normal']
if MODE == 'preview':
    FACINGS = FACINGS if len(ARGS) > 3 and ARGS[3] else ['downRight']
    LOOKS = ['plain']

sc = bpy.context.scene
rig = bpy.data.objects['rig']
body = bpy.data.objects['gaha']
spear = bpy.data.objects['spear']

# ---------------------------------------------------------------- the game's numbers
TW, TH = 112, 70
SIN = TH / TW
COS = math.sqrt(1 - SIN * SIN)
S = TW / math.sqrt(2)                  # game pixels per Blender unit across the screen (1 unit = 1 tile)
PIC = 170 / 87.5                       # his picture pixels per game pixel (standing picture 170 tall, drawn 87.5 high)
SS = 2                                 # render pixels per picture pixel (the cutter shrinks them)
FIG = 0.947                            # his height in model units (sole to the top of his hair)
K = (87.5 / (S * COS)) / FIG           # model units -> tiles, so he stands 87.5 game pixels tall like his drawn self
BOX_W, BOX_H, GROUND_AT = 380, 300, 0.80   # the render's window in game pixels, and where the ground point sits down it
FACE = {'downLeft': 0, 'downRight': 90, 'upRight': 180, 'upLeft': -90}   # he faces -Y; turned so he looks that way on screen

# ---------------------------------------------------------------- rig helpers
pbs = rig.pose.bones
REST = {b.name: b.matrix_local.copy() for b in rig.data.bones}
for n in ['upper_arm_parent.L', 'upper_arm_parent.R', 'thigh_parent.L', 'thigh_parent.R']:
    pbs[n]['IK_Stretch'] = 0.0          # no rubber limbs: a pose must be within reach
CTRL = ['torso', 'hips', 'chest', 'head', 'foot_ik.L', 'foot_ik.R', 'hand_ik.L', 'hand_ik.R', 'spear']
for n in CTRL:
    pbs[n].rotation_mode = 'QUATERNION'

S_REST = REST['spear']
S_DIR = S_REST.col[1].to_3d().normalized()
S_BUTT = S_REST.translation.copy()
FIST = Vector(rig['fist_L'])
G_REST = (FIST - S_BUTT).dot(S_DIR)     # where his left fist holds the shaft at rest
REL_L = S_REST.inverted() @ REST['hand_ik.L']
# the right hand round the shaft: the left hand's hold turned half round the shaft
REL_R = Matrix.Rotation(math.pi, 4, 'Y') @ REL_L


def rot(t):
    """A turn given as the pose table writes it: turn_x > 0 leans back (Blender's own X turn tips him forward, as he faces -Y)."""
    return Euler([math.radians(-t[0]), math.radians(t[1]), math.radians(t[2])], 'XYZ').to_matrix()


def set_local(name, d=Vector(), R=None):
    """Move a control by d and turn it by R, both given in the rig's own axes (as at rest)."""
    r3 = REST[name].to_3x3()
    pb = pbs[name]
    pb.location = r3.inverted() @ Vector(d)
    pb.rotation_quaternion = (r3.inverted() @ (R or Matrix.Identity(3)) @ r3).to_quaternion()


def set_world(name, m):
    """Put a control at this matrix in the rig's space. Blender works out the local values from its parent as posed now
    (Rigify's hand and foot controls follow the torso), so call it after the torso is placed."""
    bpy.context.view_layer.update()
    pbs[name].matrix = m


def spear_matrix(butt, d):
    y = Vector(d).normalized()
    x = y.cross(Vector((0, 0, 1)))
    if x.length < 1e-4: x = Vector((1, 0, 0))
    x.normalize()
    z = x.cross(y)
    m = Matrix((x, y, z)).transposed().to_4x4()
    m.translation = Vector(butt)
    return m


def spear_of(p):
    if p.get('spear') is None: return S_BUTT.copy(), S_DIR.copy()
    s = p['spear']
    return Vector(s[:3]), Vector(s[3:]).normalized()


def hand_of(p, side, sm):
    """Where a hand goes: on the shaft (grip = how far from the butt) or free (moved from rest)."""
    key = 'grip' + side
    grip = p.get(key, G_REST if side == 'L' else None)
    if grip is not None:
        rel = REL_L if side == 'L' else REL_R
        return sm @ Matrix.Translation((0, grip - G_REST, 0)) @ rel
    m = REST['hand_ik.' + side].copy()
    off = p.get('hand' + side) or (0, 0, 0)
    m.translation += Vector(off)
    return m


def tup(p, k, n):
    return list(p.get(k) or [0] * n)


def lerp_m(a, b, t):
    q = a.to_quaternion().slerp(b.to_quaternion(), t)
    m = q.to_matrix().to_4x4()
    m.translation = a.translation.lerp(b.translation, t)
    return m


def ease(t):
    return t * t * (3 - 2 * t)


def evaluate(keys, f, linear=False):
    """The pose at frame f: the two key poses round it, eased (smooth start and stop)."""
    if f <= keys[0][0]: a, b, t = keys[0][1], keys[0][1], 0.0
    elif f >= keys[-1][0]: a, b, t = keys[-1][1], keys[-1][1], 0.0
    else:
        i = max(i for i, (k, _) in enumerate(keys) if k <= f)
        (f0, a), (f1, b) = keys[i], keys[i + 1]
        t = (f - f0) / (f1 - f0)
        if not linear: t = ease(t)
    out = {}
    for k, n in [('torso', 6), ('hips', 3), ('chest', 3), ('head', 3), ('footL', 6), ('footR', 6), ('tilt', 3)]:
        out[k] = [x + (y - x) * t for x, y in zip(tup(a, k, n), tup(b, k, n))]
    out['lift'] = (a.get('lift') or 0) * (1 - t) + (b.get('lift') or 0) * t
    ba, da = spear_of(a)
    bb, db = spear_of(b)
    butt, d = ba.lerp(bb, t), da.lerp(db, t).normalized()
    sm = spear_matrix(butt, d) if (a.get('spear') or b.get('spear')) else S_REST.copy()
    if a.get('spear') is None and b.get('spear') is None: sm = S_REST.copy()
    elif t in (0.0,) and a.get('spear') is None: sm = S_REST.copy()
    out['spear'] = sm
    for sd in 'LR': out['grip' + sd] = a.get('grip' + sd, G_REST if sd == 'L' else None) if t < 0.5 else b.get('grip' + sd, G_REST if sd == 'L' else None)
    for side in 'LR':
        ga = a.get('grip' + side, G_REST if side == 'L' else None)
        gb = b.get('grip' + side, G_REST if side == 'L' else None)
        if ga is not None and gb is not None:
            # both keys hold the shaft: the hand slides along the moving spear, so it never leaves it
            out['hand' + side] = sm @ Matrix.Translation((0, ga + (gb - ga) * t - G_REST, 0)) @ (REL_L if side == 'L' else REL_R)
        else:
            out['hand' + side] = lerp_m(hand_of(a, side, spear_matrix(*spear_of(a)) if a.get('spear') else S_REST),
                                        hand_of(b, side, spear_matrix(*spear_of(b)) if b.get('spear') else S_REST), t)
    return out


ARM = {sd: (REST['DEF-upper_arm.' + sd].to_translation() - REST['DEF-forearm.' + sd].to_translation()).length
           + (REST['DEF-forearm.' + sd].to_translation() - REST['DEF-hand.' + sd].to_translation()).length for sd in 'LR'}


def reach_spear(p):
    """Slide the spear (keeping its angle) until every hand holding it can reach it from its shoulder, as posed now."""
    held = [sd for sd in 'LR' if p.get('grip' + sd) is not None]
    if not held: return
    bpy.context.view_layer.update()
    sm = p['spear']
    shift = Vector()
    for _ in range(60):
        moved = False
        for sd in held:
            want = (Matrix.Translation(shift) @ p['hand' + sd]).translation
            sh = pbs['DEF-upper_arm.' + sd].head
            r = ARM[sd] * 0.94
            d = want - sh
            if d.length > r:
                shift += (sh + d.normalized() * r - want) * 0.6
                moved = True
        if not moved: break
    if shift.length > 0:
        T = Matrix.Translation(shift)
        p['spear'] = T @ sm
        for sd in 'LR': p['hand' + sd] = T @ p['hand' + sd] if p.get('grip' + sd) is not None else p['hand' + sd]


# the game's camera looks down on him and his fringe hides his face: his chin is a little up in every pose (his drawings
# always show his face)
HEAD_UP = 16


def apply(p):
    tq = p['torso']
    set_local('torso', Vector(tq[:3]), rot(tq[3:]))
    set_local('hips', Vector(), rot(p['hips']))
    set_local('chest', Vector(), rot(p['chest']))
    hd = p['head']
    set_local('head', Vector(), rot((hd[0] + HEAD_UP, hd[1], hd[2])))
    reach_spear(p)
    for side in 'LR':
        fq = p['foot' + side]
        r = REST['foot_ik.' + side]
        m = Matrix.Translation(r.translation + Vector(fq[:3])) @ rot(fq[3:]).to_4x4() @ r.to_3x3().to_4x4()
        set_world('foot_ik.' + side, m)
        set_world('hand_ik.' + side, p['hand' + side])
    set_world('spear', p['spear'])


def place(facing, p):
    """The whole figure: turned to its facing, sized to the game, lifted or tipped over (falls)."""
    pivot = Vector((0, 0.06, 0))
    tilt = rot(p['tilt']).to_4x4()
    m = (Matrix.Rotation(math.radians(FACE[facing]), 4, 'Z') @ Matrix.Scale(K, 4)
         @ Matrix.Translation((0, 0, p['lift'])) @ Matrix.Translation(pivot) @ tilt @ Matrix.Translation(-pivot))
    rig.matrix_world = m


def key_all(frame):
    for n in CTRL:
        pbs[n].keyframe_insert('location', frame=frame)
        pbs[n].keyframe_insert('rotation_quaternion', frame=frame)


# ---------------------------------------------------------------- camera, light, render
def setup():
    a = 1 / math.sqrt(2)
    right = Vector((a, a, 0))
    up = Vector((-SIN * a, SIN * a, COS))
    fwd = Vector((-COS * a, COS * a, -SIN))
    cd = bpy.data.cameras.new('cam')
    cd.type = 'ORTHO'
    w_units, h_units = BOX_W / S, BOX_H / S
    cd.sensor_fit = 'HORIZONTAL'
    cd.ortho_scale = w_units
    cd.clip_start = 0.1
    cd.clip_end = 100
    cam = bpy.data.objects.new('cam', cd)
    sc.collection.objects.link(cam)
    centre = up * (h_units * (GROUND_AT - 0.5))     # so the ground point (0, 0, 0) sits GROUND_AT down the picture
    cam.matrix_world = Matrix.Translation(centre - fwd * 30) @ Matrix((right, up, -fwd)).transposed().to_4x4()
    sc.camera = cam
    r = sc.render
    r.resolution_x = round(BOX_W * PIC * SS)
    r.resolution_y = round(BOX_H * PIC * SS)
    r.resolution_percentage = 50 if MODE == 'preview' else 100
    r.film_transparent = True
    r.image_settings.file_format = 'PNG'
    r.image_settings.color_mode = 'RGBA'
    r.dither_intensity = 0
    engines = [i.identifier for i in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
    r.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in engines else 'BLENDER_EEVEE'
    sc.eevee.taa_render_samples = 16 if MODE == 'preview' else 48
    try: sc.eevee.use_shadows = True
    except AttributeError: pass
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'
    world = bpy.data.worlds.new('cave')
    world.use_nodes = True
    bg = next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs['Color'].default_value = (0.20, 0.15, 0.12, 1)     # the cave's warm dark, as soft light from all round
    bg.inputs['Strength'].default_value = 1.7
    sc.world = world
    # where he stands on the map (its middle tile, 5,5) -> the map's lights, measured from there
    at = Vector((5, -5, 0))
    def light(name, kind, loc, energy, color, size=None, aim=None, rot_euler=None, track=None):
        ld = bpy.data.lights.new(name, kind)
        ld.energy = energy
        ld.color = color
        if size: ld.size = size
        ob = bpy.data.objects.new(name, ld)
        ob.location = Vector(loc) - at
        if rot_euler is not None: ob.rotation_euler = [math.radians(v) for v in rot_euler]
        if track is not None: ob.rotation_euler = Vector(track).to_track_quat('Z', 'Y').to_euler()
        if aim is not None: ob.rotation_euler = (Vector(aim) - at - ob.location).to_track_quat('-Z', 'Y').to_euler()
        sc.collection.objects.link(ob)
        return ob
    # the map's warm fill and cool bounce, exactly as cavern_board.py places and turns them
    fl = light('fill', 'AREA', (2, 2, 12), 900, (1.0, 0.82, 0.62), 10, rot_euler=(25, -25, 0))
    fl.data.shape = 'DISK'
    light('bounce', 'AREA', (17, -17, 8), 160, (0.62, 0.72, 0.9), 14, track=(-1, 1, 1.3))
    # the lamps along the back walls, as one warm key from up and behind his left (the map's fire colour)
    light('lamps', 'AREA', (1, 1, 4), 1500, (1.0, 0.52, 0.22), 3, aim=(5, -5, 0.8))


def set_look(look):
    plain, painted, normal = (bpy.data.materials[n] for n in ('plain', 'painted', 'normal'))
    for o in (body, spear):
        o.data.materials[0] = painted if look == 'painted' else plain
        o.modifiers['outline'].show_render = look == 'painted'
    sc.view_layers[0].material_override = normal if look == 'normal' else None
    try: sc.view_settings.view_transform = 'Raw' if look == 'normal' else 'Standard'
    except TypeError: sc.view_settings.view_transform = 'Standard'
    sc.eevee.taa_render_samples = 8 if look == 'normal' else (16 if MODE == 'preview' else 48)


def reach_check(tag, p):
    """How far each hand is from where the pose wants it (IK cannot always get there)."""
    bpy.context.view_layer.update()
    if os.environ.get('G3D_DEBUG'):
        from bpy_extras.object_utils import world_to_camera_view
        dg = bpy.context.evaluated_depsgraph_get()
        ev = body.evaluated_get(dg)
        ws = [ev.matrix_world @ v.co for v in ev.data.vertices]
        zs = [w.z for w in ws]
        cv = [world_to_camera_view(sc, sc.camera, w) for w in ws]
        cam = sc.camera
        print('DBG cam', cam.data.type, round(cam.data.ortho_scale, 3), cam.data.sensor_fit, tuple(round(v, 3) for v in cam.matrix_world.to_scale()), sc.render.resolution_x, sc.render.resolution_y, sc.render.pixel_aspect_x, sc.render.pixel_aspect_y, 'unit', sc.unit_settings.scale_length, 'shift', cam.data.shift_x, cam.data.shift_y)
        print('DBG', tag, 'world z', round(min(zs), 3), round(max(zs), 3), 'rows', round(1 - max(c.y for c in cv), 3), round(1 - min(c.y for c in cv), 3), 'scale', tuple(round(v, 3) for v in rig.matrix_world.to_scale()))
        for sd in 'LR':
            print('DBG', tag, sd, 'shoulder', tuple(round(v, 3) for v in pbs['DEF-upper_arm.' + sd].head), 'want', tuple(round(v, 3) for v in p['hand' + sd].translation),
                  'got', tuple(round(v, 3) for v in pbs['DEF-hand.' + sd].head), 'ik', tuple(round(v, 3) for v in pbs['hand_ik.' + sd].head), 'arm', round(ARM[sd], 3))
    for side in 'LR':
        want = p['hand' + side].translation
        got = (pbs['DEF-hand.' + side].matrix.translation if 'DEF-hand.' + side in pbs else want)
        off = (got - want).length
        if off > 0.015: print('REACH', tag, side, round(off, 3))


def main():
    setup()
    os.makedirs(OUT, exist_ok=True)
    report = {}
    base = 0
    for name in ONLY:
        mv = M.MOVES[name]
        keys = mv['keys']
        for i, f in enumerate(mv['frames']):
            p = evaluate(keys, f, mv.get('linear', False))
            sc.frame_set(base + f)   # (keys already on the timeline would otherwise replay over this pose)
            apply(p)
            place('downLeft', p)
            key_all(base + f)
            reach_check('%s_%d' % (name, i), p)
            for facing in FACINGS:
                place(facing, p)
                for look in LOOKS:
                    set_look(look)
                    folder = os.path.join(OUT, look)
                    os.makedirs(folder, exist_ok=True)
                    sc.render.filepath = os.path.join(folder, '%s_%s_%d.png' % (name, facing, i))
                    bpy.ops.render.render(write_still=True)
            report.setdefault(name, len(mv['frames']))
        base += 100
    sc.frame_end = base
    set_look('plain')
    json.dump({'moves': report, 'px_per_game_px': PIC, 'ground_at': GROUND_AT, 'box': [BOX_W, BOX_H], 'scale_k': K},
              open(os.path.join(OUT, 'render.json'), 'w'), indent=1)
    if MODE == 'full':
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'gaha3d_posed.blend'))
    print('DONE', report)


main()
