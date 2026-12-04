# The Hidden Cavern built in Blender from src/data/maps/cavern.json (Graphics 2.0 step 3).
# Second pass (roadmap 11.10, 30 Nov): the layered cavern built as real 3D, not painted boxes.
#
# Run (Blender 5.2 is in /Applications):
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup \
#     --python dev/blender/cavern_board.py -- <out dir> [rotations 0,1,2,3] [px per game px 2] [samples 64]
#
# For each camera turn it writes into <out dir>:
#   beauty_r<n>.png  the board, lit by its fires (see-through where there is nothing)
#   ids_r<n>.png     the same view in flat colours: one colour per tile block (for the top layer cut)
#   meta.json        the camera's region in game pixels, the colour of each tile, every flame's place
# dev/tools/make_board3d.py turns these into the game's pictures.
#
# What is built (all by script, nothing painted on boxes):
#   - every cliff face is stacked stone blocks of uneven size, each block standing a little proud
#     or sunk, with worn (bevelled) edges and dark mortar between them;
#   - every tile top is flagstones with real gaps (moss and earth in the gaps), Suleiman's own floor
#     painting running across them; sand tiles are a rippled sand bed;
#   - the two tall rocks are sculpted (a lumpy, layered column, cracked, moss on its ledges);
#   - the sunken pool is glossy water that mirrors the fires and walls, with low mist over it;
#   - grass, ferns and hanging roots on the ledges and cliff edges, glowing crystals in dark
#     corners, embers round every fire;
#   - the shader darkens where surfaces meet (ambient occlusion), cracks run over the stone.
# Light: strong warm pools at each fire, real darkness between them, light shafts from above on
# the sigil island and the two rocks, soft shadows.
#
# The camera is the game's own: an orthographic view turned 45 degrees and tilted so a tile is
# 112 by 70 game pixels and one level of height is 28. One Blender unit is one tile across, so
# a tile at view column vc and view row vr sits at X = vc, Y = -vr, and its top at Z = height * LU.
# Game pixel x = 360 + 56 (X + Y), y = 400 + 35 (X - Y) - 61.82 Z  (grid.js tileToScreen).
# The camera looks at the faces turned to +X and -Y; only those get the stone blocks.

import bpy, bmesh, json, math, os, random, sys
from mathutils import Vector, Matrix, noise

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(ARGS[0]) if ARGS else os.path.join(ROOT, 'dev', 'blender', 'out')
ROTS = [int(r) for r in ARGS[1].split(',')] if len(ARGS) > 1 else [0, 1, 2, 3]
K = float(ARGS[2]) if len(ARGS) > 2 else 2.0           # render pixels per game pixel
SAMPLES = int(ARGS[3]) if len(ARGS) > 3 else 64
os.makedirs(OUT, exist_ok=True)

MAP = json.load(open(os.path.join(ROOT, 'src', 'data', 'maps', 'cavern.json')))
B = MAP['board']
N = B['size']
TW, TH, LH, BASE = B['tileWidth'], B['tileHeight'], B['levelHeight'], B['baseDepth']
CX, TOPY = 360, 400                                     # config.js BOARD_CENTER_X, BOARD_TOP_Y
SIN = TH / TW                                           # the camera's tilt: sin = 70 / 112
COS = math.sqrt(1 - SIN * SIN)
S = TW / math.sqrt(2)                                   # game pixels per unit across the screen
LU = LH / (S * COS)                                     # one level of height in units
BU = BASE / (S * COS)                                   # the block under a height 0 tile
HEIGHTS = MAP['heights']
# Ramps (roadmap 12.1, 4 Dec): one letter per tile, '.' flat, or the side the ramp rises toward
# (N = the row above). A ramp rises one level across its tile; HEIGHTS holds its middle.
SLOPES = MAP.get('slopes')
SLOPE_DIRS = {'N': (0, -1), 'S': (0, 1), 'E': (1, 0), 'W': (-1, 0)}
TERRAIN = MAP['terrain']
TEX = os.path.join(ROOT, 'public', 'art', 'terrain')
WATER_Z = -0.02                                         # the pool's surface, just under level 0 (lower and taps at its edge miss)
SLAB = 0.055                                            # flagstone thickness
# The colour grade (roadmap 11.12, 30 Nov): 'cool' = less orange, more depth of colour (stone
# 25 percent less saturated, floors a dusty grey-brown, a cool blue-grey fill in the shadows,
# on the water and far walls, more moss; the fires stay warm). GRADE=warm renders the old look.
COOL = os.environ.get('GRADE', 'cool') != 'warm'
FIRE_COL = tuple(float(v) for v in os.environ.get('FIRE_COL', '1.0,0.66,0.4').split(','))   # (tried by measuring, 30 Nov)
FIRE_K = float(os.environ.get('FIRE_K', '0.6'))
# The region of the game world the render covers (game pixels): the board, the walls behind,
# the floor in front. Anything outside is the game's own cave backdrop.
X0, Y0, WG, HG = -400, -90, 1520, 1350


def to_view(col, row, rot):
    n = N - 1
    if rot == 1: return n - row, col
    if rot == 2: return n - col, n - row
    if rot == 3: return row, n - col
    return col, row


def from_view(vc, vr, rot):
    n = N - 1
    if rot == 1: return vr, n - vc
    if rot == 2: return n - vc, n - vr
    if rot == 3: return n - vr, vc
    return vc, vr


def game_px(X, Y, Z):
    return CX + 56 * (X + Y) * TW / 112, TOPY + (TH / 2) * (X - Y) - S * COS * Z


def tile_at_view(vc, vr, rot):
    """(height, kind) of the tile at a view place, or None off the board."""
    if not (0 <= vc < N and 0 <= vr < N): return None
    c, r = from_view(vc, vr, rot)
    return HEIGHTS[r][c], TERRAIN[r][c]


def slope_of(col, row):
    return SLOPE_DIRS.get(SLOPES[row][col]) if SLOPES else None


def tilt_ramp(bm, col, row, vc, vr, z, rot):
    """Lay a ramp's top on its slope (12.1): every point of the tile is lifted by how far it is
    toward the high side (half a level at the high edge, minus half at the low edge), fully at
    the top and less and less down the block, so the foot stays flat and the sides follow."""
    s = slope_of(col, row)
    hc, hr = from_view(vc, vr, rot)
    for v in bm.verts:
        mc, mr = from_view(vc + (v.co.x - vc), vr + (-v.co.y - vr), rot)
        fc = max(-0.5, min(0.5, mc - hc))
        fr = max(-0.5, min(0.5, mr - hr))
        w = max(0.0, min(1.0, (v.co.z + BU) / (z + BU)))
        v.co.z += (s[0] * fc + s[1] * fr) * LU * w


def top_z(h, kind):
    return WATER_Z if kind == 'W' else h * LU


# ---------------------------------------------------------------- materials
def srgb_lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def lin(rgb):
    return tuple(srgb_lin(c) for c in rgb)


def image(path):
    name = os.path.basename(path)
    return bpy.data.images.get(name) or bpy.data.images.load(path)


def principled(mat):
    return next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')


class NT:
    """A small helper for building shader node trees in a few lines."""
    def __init__(self, mat):
        self.nt = mat.node_tree

    def node(self, kind, **inputs):
        n = self.nt.nodes.new(kind)
        for k, v in inputs.items():
            self.set(n.inputs[k], v)
        return n

    def set(self, sock, v):
        if v is None: return
        if hasattr(v, 'is_output'): self.nt.links.new(v, sock)
        else: sock.default_value = v

    def math(self, op, a, b=None, clamp=False):
        n = self.nt.nodes.new('ShaderNodeMath')
        n.operation = op
        n.use_clamp = clamp
        self.set(n.inputs[0], a)
        if b is not None: self.set(n.inputs[1], b)
        return n.outputs[0]

    def mix(self, fac, a, b, blend='MIX'):
        n = self.nt.nodes.new('ShaderNodeMix')
        n.data_type = 'RGBA'
        n.blend_type = blend
        self.set(n.inputs[0], fac)
        self.set(n.inputs[6], a if hasattr(a, 'is_output') else (*a, 1) if len(a) == 3 else a)
        self.set(n.inputs[7], b if hasattr(b, 'is_output') else (*b, 1) if len(b) == 3 else b)
        return n.outputs[2]

    def ramp(self, v, a, b, lo=0.0, hi=1.0):
        n = self.nt.nodes.new('ShaderNodeMapRange')
        n.clamp = True
        self.set(n.inputs['Value'], v)
        n.inputs['From Min'].default_value = a
        n.inputs['From Max'].default_value = b
        n.inputs['To Min'].default_value = lo
        n.inputs['To Max'].default_value = hi
        return n.outputs['Result']

    def link(self, a, b):
        self.nt.links.new(a, b)


def stone(name, file=None, rgb=None, box=None, tint=(1, 1, 1), crack=0.6, crack_scale=5.0, moss=0.3,
          ao=0.35, rough=0.88, bump=0.45, zdark=None, emit=0.0, sat=None):
    """A stone material: Suleiman's painting (or a plain colour) for the colour, then cracks,
    worn colour variation, moss on what faces up and in the corners, and darkening where
    surfaces meet (ambient occlusion). box = world box projection scale; otherwise the UVs."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = NT(m)
    bsdf = principled(m)
    tc = t.node('ShaderNodeTexCoord')
    obj = tc.outputs['Object']
    if file:
        tex = t.node('ShaderNodeTexImage')
        tex.image = image(os.path.join(TEX, file))
        if box:
            mp = t.node('ShaderNodeMapping', Scale=(box, box, box))
            t.link(obj, mp.inputs['Vector'])
            t.link(mp.outputs['Vector'], tex.inputs['Vector'])
            tex.projection = 'BOX'
            tex.projection_blend = 0.3
        col = tex.outputs['Color']
    else:
        col = t.mix(0.0, lin(rgb), lin(rgb))
    col = t.mix(1.0, col, lin(tint), 'MULTIPLY')
    # the cool grade: pull the colour toward its own grey (25 percent less orange; floors more)
    s = sat if sat is not None else (0.75 if COOL else 1.0)
    if s != 1.0:
        hs = t.node('ShaderNodeHueSaturation', Saturation=s)
        t.link(col, hs.inputs['Color'])
        col = hs.outputs['Color']
    # worn colour: large soft patches a little lighter or darker
    nz = t.node('ShaderNodeTexNoise', Scale=2.2, Detail=4.0, Roughness=0.6)
    t.link(obj, nz.inputs['Vector'])
    var = t.ramp(nz.outputs['Fac'], 0.3, 0.7, 0.78, 1.12)
    col = t.mix(1.0, col, t.mix(var, (0, 0, 0), (1, 1, 1)), 'MULTIPLY')
    # cracks: the edges of a warped Voronoi pattern, thin dark lines that also dent the surface
    warp = t.node('ShaderNodeTexNoise', Scale=3.0, Detail=3.0)
    t.link(obj, warp.inputs['Vector'])
    wv = t.node('ShaderNodeVectorMath')
    wv.operation = 'MULTIPLY_ADD'
    t.link(warp.outputs['Color'], wv.inputs[0])
    wv.inputs[1].default_value = (0.18, 0.18, 0.18)
    t.link(obj, wv.inputs[2])
    vor = t.node('ShaderNodeTexVoronoi', Scale=crack_scale)
    vor.feature = 'DISTANCE_TO_EDGE'
    t.link(wv.outputs[0], vor.inputs['Vector'])
    crack_mask = t.ramp(vor.outputs['Distance'], 0.0, 0.022, 1.0, 0.0)
    # only some of the Voronoi edges are cracks (so the stone is not crazed all over)
    sel = t.node('ShaderNodeTexNoise', Scale=1.4, Detail=2.0)
    t.link(obj, sel.inputs['Vector'])
    crack_mask = t.math('MULTIPLY', crack_mask, t.ramp(sel.outputs['Fac'], 0.48, 0.6, 0.0, crack))
    col = t.mix(crack_mask, col, t.math('MULTIPLY', 1.0, 0.0) if False else (0.05, 0.035, 0.025))
    # ambient occlusion: darker where surfaces meet
    aon = t.node('ShaderNodeAmbientOcclusion', Distance=0.22)
    aon.samples = 8
    aof = t.ramp(aon.outputs['AO'], 0.0, 1.0, 1.0 - ao, 1.0)
    # moss: on faces turned up, in patches, and creeping into the corners
    if moss > 0:
        geo = t.node('ShaderNodeNewGeometry')
        sep = t.node('ShaderNodeSeparateXYZ')
        t.link(geo.outputs['Normal'], sep.inputs[0])
        up = t.ramp(sep.outputs['Z'], 0.25 if COOL else 0.35, 0.85)
        mz = t.node('ShaderNodeTexNoise', Scale=4.5, Detail=8.0, Roughness=0.65)
        t.link(obj, mz.inputs['Vector'])
        patches = t.ramp(mz.outputs['Fac'], 0.5, 0.62)
        corners = t.ramp(aon.outputs['AO'], 0.75, 0.35)
        mm = t.math('MAXIMUM', t.math('MULTIPLY', up, patches), t.math('MULTIPLY', corners, t.ramp(mz.outputs['Fac'], 0.4, 0.55)))
        if COOL:
            # more moss, and on the edges too: worn convex edges (pointiness) get a green line
            pt = geo.outputs['Pointiness']
            edge = t.math('MULTIPLY', t.ramp(pt, 0.52, 0.6), t.ramp(mz.outputs['Fac'], 0.38, 0.52))
            mm = t.math('MAXIMUM', mm, t.math('MULTIPLY', edge, 0.8))
            moss = moss * 1.9
        mm = t.math('MULTIPLY', mm, moss, clamp=True)
        if COOL:
            mosscol = t.mix(t.ramp(mz.outputs['Fac'], 0.45, 0.75), lin((0.12, 0.26, 0.08)), lin((0.24, 0.42, 0.14)))
        else:
            mosscol = t.mix(t.ramp(mz.outputs['Fac'], 0.45, 0.75), lin((0.20, 0.24, 0.09)), lin((0.33, 0.37, 0.14)))
        col = t.mix(mm, col, mosscol)
    if zdark:
        sp = t.node('ShaderNodeSeparateXYZ')
        t.link(obj, sp.inputs[0])
        col = t.mix(1.0, col, t.mix(t.ramp(sp.outputs['Z'], zdark[0], zdark[1], 1.0, zdark[2]), (0, 0, 0), (1, 1, 1)), 'MULTIPLY')
    col = t.mix(1.0, col, t.mix(aof, (0, 0, 0), (1, 1, 1)), 'MULTIPLY')
    t.link(col, bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = rough
    if emit:
        t.link(col, bsdf.inputs['Emission Color'])
        bsdf.inputs['Emission Strength'].default_value = emit
    # the surface: fine grain, plus the cracks pressed in
    fine = t.node('ShaderNodeTexNoise', Scale=38.0, Detail=6.0)
    t.link(obj, fine.inputs['Vector'])
    height = t.math('SUBTRACT', t.math('MULTIPLY', fine.outputs['Fac'], 0.5), crack_mask)
    if file:
        height = t.math('ADD', height, t.math('MULTIPLY', tex.outputs['Color'], 0.6))
    bn = t.node('ShaderNodeBump', Strength=bump, Distance=0.015)
    t.link(height, bn.inputs['Height'])
    t.link(bn.outputs['Normal'], bsdf.inputs['Normal'])
    return m


def plain(name, rgb, rough=0.7, emit=None, metal=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = principled(m)
    b.inputs['Base Color'].default_value = (*lin(rgb), 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*lin(emit[0]), 1)
        b.inputs['Emission Strength'].default_value = emit[1]
    return m


def water_mat(name, file):
    """The pool: dark, glossy water that mirrors the fires and walls, his water painting faint in
    its depths, slow ripples."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = NT(m)
    b = principled(m)
    tex = t.node('ShaderNodeTexImage')
    tex.image = image(os.path.join(TEX, file))
    col = t.mix(1.0, tex.outputs['Color'], lin((0.42, 0.66, 0.95) if COOL else (0.7, 0.85, 0.92)), 'MULTIPLY')
    t.link(col, b.inputs['Base Color'])
    t.link(col, b.inputs['Emission Color'])
    b.inputs['Emission Strength'].default_value = 0.55
    b.inputs['Roughness'].default_value = 0.035
    b.inputs['IOR'].default_value = 1.33
    b.inputs['Specular IOR Level'].default_value = 0.9
    tc = t.node('ShaderNodeTexCoord')
    rip = t.node('ShaderNodeTexNoise', Scale=9.0, Detail=2.0)
    rip.noise_dimensions = '3D'
    sc = t.node('ShaderNodeMapping', Scale=(1.0, 2.6, 1.0))
    t.link(tc.outputs['Object'], sc.inputs['Vector'])
    t.link(sc.outputs['Vector'], rip.inputs['Vector'])
    bn = t.node('ShaderNodeBump', Strength=0.12, Distance=0.01)
    t.link(rip.outputs['Fac'], bn.inputs['Height'])
    t.link(bn.outputs['Normal'], b.inputs['Normal'])
    return m


def volume_mat(name, rgb, density, noisy=None, top=None, aniso=0.3):
    """A volume (mist, light shafts). noisy = noise scale for patchy mist; top = (z0, z1): it thins
    out from z0 to z1 (object space)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = NT(m)
    out = next(n for n in m.node_tree.nodes if n.type == 'OUTPUT_MATERIAL')
    for n in list(m.node_tree.nodes):
        if n.type == 'BSDF_PRINCIPLED': m.node_tree.nodes.remove(n)
    v = t.node('ShaderNodeVolumePrincipled', Color=(*lin(rgb), 1), Anisotropy=aniso)
    d = density
    tc = t.node('ShaderNodeTexCoord')
    if noisy:
        nz = t.node('ShaderNodeTexNoise', Scale=noisy, Detail=3.0)
        t.link(tc.outputs['Object'], nz.inputs['Vector'])
        d = t.math('MULTIPLY', t.ramp(nz.outputs['Fac'], 0.38, 0.68), density)
    if top:
        sp = t.node('ShaderNodeSeparateXYZ')
        t.link(tc.outputs['Object'], sp.inputs[0])
        d = t.math('MULTIPLY', d, t.math('POWER', t.ramp(sp.outputs['Z'], top[0], top[1], 1.0, 0.0), 1.8))
    t.set(v.inputs['Density'], d)
    t.link(v.outputs[0], out.inputs['Volume'])
    return m


def ground_fade(m):
    """The cave floor round the board fades into the dark: see-through beyond about 2.5 tiles
    from the board's edge (front sides only)."""
    t = NT(m)
    bsdf = principled(m)
    out = next(n for n in m.node_tree.nodes if n.type == 'OUTPUT_MATERIAL')
    tc = t.node('ShaderNodeTexCoord')
    sep = t.node('ShaderNodeSeparateXYZ')
    t.link(tc.outputs['Object'], sep.inputs[0])
    dx = t.math('MAXIMUM', t.math('SUBTRACT', sep.outputs['X'], N - 0.5), 0.0)
    dy = t.math('MAXIMUM', t.math('SUBTRACT', t.math('MULTIPLY', sep.outputs['Y'], -1.0), N - 0.5), 0.0)
    d = t.math('MAXIMUM', dx, dy)
    keep = t.math('POWER', t.math('MAXIMUM', t.math('SUBTRACT', 1.0, t.math('DIVIDE', d, 2.6)), 0.0), 1.6)
    mix = t.node('ShaderNodeMixShader')
    tr = t.node('ShaderNodeBsdfTransparent')
    t.link(keep, mix.inputs[0])
    t.link(tr.outputs[0], mix.inputs[1])
    t.link(bsdf.outputs[0], mix.inputs[2])
    t.link(mix.outputs[0], out.inputs['Surface'])
    return m


MATS = {}


def make_materials():
    # tile tops: his floor, sand and sigil paintings run across the flagstones (UVs per tile)
    for kind, file in (('F', 'floor'), ('S', 'sand'), ('G', 'sigil'), ('R', 'rubble')):
        for v in range(4):
            # cool grade: the floor and sand a neutral, dusty grey-brown (half the colour, a cooler tint)
            MATS['%s%d' % (kind, v)] = stone('top_%s_%d' % (kind, v), 'cave_%s_%d.jpg' % (file, v),
                                             tint=((0.84, 0.83, 0.81) if COOL else (0.86, 0.83, 0.79)),
                                             sat=(0.55 if kind in 'FS' else 0.7) if COOL else 1.0,
                                             crack=0.75 if kind != 'S' else 0.0, crack_scale=7.0,
                                             moss=0.34 if kind != 'S' else 0.08, bump=0.35 if kind != 'S' else 0.25, ao=0.3)
        if kind == 'S':
            for v in range(4): principled(MATS['S%d' % v]).inputs['Roughness'].default_value = 0.95
    for v in range(4):
        MATS['W%d' % v] = water_mat('water_%d' % v, 'cave_water_%d.jpg' % v)
    MATS['ring'] = stone('top_ring', 'cave_sigilring.jpg', crack=0.4, moss=0.05, bump=0.6, ao=0.2)
    # stone blocks of the cliffs (his lit wall painting, box projected), the mortar between them
    MATS['block'] = stone('block', 'cave_wall_lit.jpg', box=0.9, tint=(0.82, 0.77, 0.72) if COOL else (0.86, 0.76, 0.66), crack=0.8, crack_scale=4.0, moss=0.32, ao=0.45, bump=0.55)
    MATS['mortar'] = stone('mortar', rgb=(0.16, 0.11, 0.075), crack=0.0, moss=0.45, ao=0.6, rough=0.95)
    MATS['slabSide'] = stone('slab_side', 'cave_wall_lit.jpg', box=1.6, tint=(0.8, 0.7, 0.6), crack=0.3, moss=0.25, ao=0.4)
    MATS['grout'] = stone('grout', rgb=(0.15, 0.11, 0.07), crack=0.0, moss=0.7, ao=0.55, rough=0.95)
    MATS['rock'] = stone('rock', 'cave_wall_lit.jpg', box=0.55, tint=(0.9, 0.8, 0.7), crack=1.0, crack_scale=2.5, moss=0.5, ao=0.55, bump=0.8)
    MATS['wall'] = stone('wall_rock', 'cave_wall_dark.jpg', box=0.45, tint=(0.64, 0.67, 0.71) if COOL else (0.75, 0.68, 0.6), crack=0.8, crack_scale=2.0, moss=0.35, ao=0.5, bump=0.7, zdark=(3 * LU, 9 * LU, 0.25))
    MATS['wallTop'] = stone('wall_top', 'cave_rubble_1.jpg', box=0.8, tint=(0.4, 0.41, 0.42) if COOL else (0.45, 0.4, 0.36), moss=0.5, zdark=(3 * LU, 9 * LU, 0.25))
    MATS['ledgeTop'] = stone('ledge_top', 'cave_floor_2.jpg', box=0.9, moss=0.35, crack=0.6)
    MATS['poolBed'] = stone('pool_bed', 'cave_rubble_2.jpg', box=1.2, tint=(0.45, 0.42, 0.4), moss=0.4)
    MATS['floorOut'] = ground_fade(stone('floor_out', 'cave_rubble_0.jpg', box=0.9, tint=(0.8, 0.74, 0.68), moss=0.3))
    MATS['wood'] = stone('wood', rgb=(0.34, 0.21, 0.12), crack=0.0, moss=0.15, ao=0.4, rough=0.8, bump=0.2)
    MATS['plank'] = stone('plank', rgb=(0.5, 0.33, 0.19), crack=0.0, moss=0.12, ao=0.35, rough=0.78, bump=0.3)
    MATS['rope'] = plain('rope', (0.42, 0.33, 0.2), rough=0.9)
    MATS['iron'] = plain('iron', (0.16, 0.13, 0.11), rough=0.45, metal=0.8)
    MATS['clay'] = plain('clay', (0.62, 0.3, 0.14), rough=0.55)
    MATS['clayDark'] = plain('clay_dark', (0.24, 0.11, 0.06), rough=0.6)
    MATS['bone'] = plain('bone', (0.78, 0.68, 0.5), rough=0.55)
    MATS['ember'] = plain('ember', (0.3, 0.1, 0.02), rough=0.9, emit=((1.0, 0.38, 0.08), 1.6))
    MATS['spark'] = plain('spark', (0.4, 0.15, 0.02), rough=0.9, emit=((1.0, 0.5, 0.15), 5.0))
    MATS['stoneBowl'] = stone('stone_bowl', rgb=(0.32, 0.24, 0.17), crack=0.3, moss=0.1)
    MATS['grass'] = plain('grass', (0.27, 0.31, 0.11), rough=0.6)
    MATS['grassDry'] = plain('grass_dry', (0.42, 0.38, 0.17), rough=0.65)
    MATS['fern'] = plain('fern', (0.19, 0.27, 0.09), rough=0.55)
    MATS['root'] = stone('root', rgb=(0.3, 0.2, 0.12), crack=0.0, moss=0.3, ao=0.3, rough=0.85)
    MATS['crystal'] = plain('crystal', (0.35, 0.75, 0.85), rough=0.15, emit=((0.45, 0.85, 1.0), 3.2))
    MATS['pebble'] = stone('pebble', rgb=(0.4, 0.33, 0.26), crack=0.0, moss=0.2)
    MATS['mist'] = volume_mat('mist', (0.78, 0.87, 0.97) if COOL else (0.86, 0.9, 0.94), 1.4, noisy=2.2, top=(WATER_Z, WATER_Z + 0.55))
    MATS['shaft'] = volume_mat('shaft', (0.9, 0.95, 1.0) if COOL else (1.0, 0.97, 0.9), 0.09, aniso=0.55)


# ---------------------------------------------------------------- geometry helpers
OBJS = []   # (object, tile id or 0)
FX = []     # volumes and sparks: shown in the colour render only (not in the tile id render)


def new_obj(name, bm, mats, tile=0, smooth=False):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for m in mats:
        me.materials.append(m)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    for p in me.polygons:
        p.use_smooth = smooth or p.use_smooth
    OBJS.append((ob, tile))
    return ob


def bevel(ob, w=0.02, segs=2):
    md = ob.modifiers.new('bevel', 'BEVEL')
    md.width = w
    md.segments = segs
    md.limit_method = 'ANGLE'


def add_box(bm, x0, x1, y0, y1, z0, z1, top_mat=0, side_mat=1, top_uv=None, bottom=False):
    v = [bm.verts.new(p) for p in ((x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
                                   (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1))]
    top = bm.faces.new((v[4], v[5], v[6], v[7]))
    top.material_index = top_mat
    for a, b in ((0, 1), (1, 2), (2, 3), (3, 0)):
        f = bm.faces.new((v[a], v[b], v[b + 4], v[a + 4]))
        f.material_index = side_mat
    if bottom:
        f = bm.faces.new((v[3], v[2], v[1], v[0]))
        f.material_index = side_mat
    uv = bm.loops.layers.uv.verify()
    if top_uv:
        for loop in top.loops:
            loop[uv].uv = top_uv(loop.vert.co.x, loop.vert.co.y)
    return top


def lumpy_rock(bm, cx, cy, cz, sx, sy, sz, rng, subdiv=2, mat=0):
    res = bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=1.0)
    seed = Vector((rng.random() * 50, rng.random() * 50, rng.random() * 50))
    for v in res['verts']:
        k = 1 + noise.noise(v.co * 1.7 + seed) * 0.35 + (rng.random() - 0.5) * 0.1
        v.co = Vector((cx + v.co.x * sx * k, cy + v.co.y * sy * k, cz + max(v.co.z, -0.3) * sz * k))
    for f in {f for v in res['verts'] for f in v.link_faces}:
        f.material_index = mat
    return res['verts']


def spike(bm, cx, cy, z, r, h, rng, segs=9, rings=7):
    """A stalagmite: rings narrowing to a point, roughened."""
    lean = Vector(((rng.random() - 0.5) * 0.15 * h, (rng.random() - 0.5) * 0.15 * h, 0))
    ring_list = []
    for i in range(rings):
        t = i / rings
        rr = r * (1 - t) ** 1.25
        ring = []
        for s in range(segs):
            a = 2 * math.pi * s / segs
            k = 1 + (rng.random() - 0.5) * 0.4
            ring.append(bm.verts.new((cx + math.cos(a) * rr * k + lean.x * t * t, cy + math.sin(a) * rr * k + lean.y * t * t, z + h * t - (0.1 * r if i == 0 else 0))))
        ring_list.append(ring)
    tip = bm.verts.new((cx + lean.x, cy + lean.y, z + h))
    for a, b in zip(ring_list, ring_list[1:]):
        for s in range(segs):
            bm.faces.new((a[s], a[(s + 1) % segs], b[(s + 1) % segs], b[s]))
    last = ring_list[-1]
    for s in range(segs):
        bm.faces.new((last[s], last[(s + 1) % segs], tip))


def lathe(bm, cx, cy, z, profile, segs=20, mat=0):
    """profile: [(radius, height)] bottom to top (a pot)."""
    rings = []
    for r, h in profile:
        rings.append([bm.verts.new((cx + math.cos(2 * math.pi * s / segs) * r, cy + math.sin(2 * math.pi * s / segs) * r, z + h)) for s in range(segs)])
    out = []
    for a, b in zip(rings, rings[1:]):
        for s in range(segs):
            f = bm.faces.new((a[s], a[(s + 1) % segs], b[(s + 1) % segs], b[s]))
            f.material_index = mat
            f.smooth = True
            out.append(f)
    return out


def cylinder(bm, p0, p1, r, segs=8, mat=0, r1=None):
    p0, p1 = Vector(p0), Vector(p1)
    d = (p1 - p0).normalized()
    a = d.orthogonal().normalized()
    b = d.cross(a)
    r1 = r if r1 is None else r1
    ra = [bm.verts.new(p0 + (a * math.cos(2 * math.pi * s / segs) + b * math.sin(2 * math.pi * s / segs)) * r) for s in range(segs)]
    rb = [bm.verts.new(p1 + (a * math.cos(2 * math.pi * s / segs) + b * math.sin(2 * math.pi * s / segs)) * r1) for s in range(segs)]
    for s in range(segs):
        f = bm.faces.new((ra[s], ra[(s + 1) % segs], rb[(s + 1) % segs], rb[s]))
        f.smooth = True
        f.material_index = mat
    for f in (bm.faces.new(list(reversed(ra))), bm.faces.new(rb)):
        f.material_index = mat


def strand(bm, pts, r, mat=0, segs=5):
    """A bendy rope or root through a list of points, narrowing towards the end."""
    for i, (p0, p1) in enumerate(zip(pts, pts[1:])):
        t0, t1 = i / (len(pts) - 1), (i + 1) / (len(pts) - 1)
        cylinder(bm, p0, p1, r * (1 - 0.7 * t0), segs, mat, r * (1 - 0.7 * t1))


# ---------------------------------------------------------------- plants, roots, crystals, sparks
def tuft(bm, x, y, z, rng, size=1.0, mat=0):
    """A clump of grass blades leaning out from a point."""
    for i in range(rng.randrange(7, 13)):
        a = rng.random() * 2 * math.pi
        r0 = rng.random() * 0.035 * size
        bx, by = x + math.cos(a) * r0, y + math.sin(a) * r0
        h = (0.09 + rng.random() * 0.13) * size
        lean = (0.25 + rng.random() * 0.5) * h
        w = 0.012 * size
        px, py = math.cos(a + math.pi / 2) * w, math.sin(a + math.pi / 2) * w
        mid = (bx + math.cos(a) * lean * 0.45, by + math.sin(a) * lean * 0.45, z + h * 0.6)
        tip = (bx + math.cos(a) * lean, by + math.sin(a) * lean, z + h)
        v0 = bm.verts.new((bx - px, by - py, z - 0.005))
        v1 = bm.verts.new((bx + px, by + py, z - 0.005))
        v2 = bm.verts.new((mid[0] + px * 0.6, mid[1] + py * 0.6, mid[2]))
        v3 = bm.verts.new((mid[0] - px * 0.6, mid[1] - py * 0.6, mid[2]))
        v4 = bm.verts.new(tip)
        f1 = bm.faces.new((v0, v1, v2, v3))
        f2 = bm.faces.new((v3, v2, v4))
        f1.material_index = f2.material_index = mat if rng.random() < 0.8 else mat + 1


def bush(bm, x, y, z, rng, size=1.0, mat=0):
    """A leafy shrub: many small leaves on a low dome."""
    R = 0.11 * size
    for i in range(int(34 * size)):
        u, w = rng.random() * 2 * math.pi, rng.random() ** 0.6
        c = Vector((x + math.cos(u) * R * w * 1.2, y + math.sin(u) * R * w * 1.2, z + R * 0.9 * math.sqrt(max(0.0, 1 - w * w)) + 0.01))
        n = (c - Vector((x, y, z - R * 0.3))).normalized()
        a = n.orthogonal().normalized()
        b = n.cross(a)
        rot = rng.random() * math.pi
        d1 = (a * math.cos(rot) + b * math.sin(rot)) * 0.045 * size
        d2 = (a * -math.sin(rot) + b * math.cos(rot)) * 0.018 * size
        f = bm.faces.new((bm.verts.new(c - d1), bm.verts.new(c + d2), bm.verts.new(c + d1), bm.verts.new(c - d2)))
        f.material_index = mat if rng.random() < 0.75 else mat + 1


def fern(bm, x, y, z, rng, size=1.0, mat=0):
    """A low fern: a ring of arching fronds."""
    n = rng.randrange(5, 8)
    for i in range(n):
        a = 2 * math.pi * i / n + rng.random() * 0.5
        L = (0.16 + rng.random() * 0.1) * size
        rise = (0.07 + rng.random() * 0.05) * size
        prev = None
        for s in range(5):
            t = s / 4
            cx = x + math.cos(a) * L * t
            cy = y + math.sin(a) * L * t
            cz = z + rise * math.sin(t * math.pi * 0.85)
            w = 0.035 * size * math.sin(math.pi * min(0.95, t * 0.9 + 0.08))
            px, py = math.cos(a + math.pi / 2) * w, math.sin(a + math.pi / 2) * w
            pair = (bm.verts.new((cx - px, cy - py, cz)), bm.verts.new((cx + px, cy + py, cz)))
            if prev:
                f = bm.faces.new((prev[0], prev[1], pair[1], pair[0]))
                f.material_index = mat
            prev = pair


def crystals(bm, x, y, z, rng, size=1.0, mat=0, out=Vector((0, 0, 1))):
    """A cluster of six-sided crystals with pointed tips, fanning out of the rock."""
    for i in range(rng.randrange(4, 7)):
        d = (out + Vector(((rng.random() - 0.5) * 1.1, (rng.random() - 0.5) * 1.1, (rng.random() - 0.2) * 0.8))).normalized()
        L = (0.1 + rng.random() * 0.16) * size
        r = (0.018 + rng.random() * 0.016) * size
        base = Vector((x, y, z)) + Vector(((rng.random() - 0.5) * 0.06, (rng.random() - 0.5) * 0.06, 0)) * size
        a = d.orthogonal().normalized()
        b = d.cross(a)
        ring0 = [bm.verts.new(base + (a * math.cos(k * math.pi / 3) + b * math.sin(k * math.pi / 3)) * r) for k in range(6)]
        ring1 = [bm.verts.new(base + d * L + (a * math.cos(k * math.pi / 3) + b * math.sin(k * math.pi / 3)) * r) for k in range(6)]
        tip = bm.verts.new(base + d * (L + r * 2.2))
        for k in range(6):
            f = bm.faces.new((ring0[k], ring0[(k + 1) % 6], ring1[(k + 1) % 6], ring1[k]))
            f.material_index = mat
            f2 = bm.faces.new((ring1[k], ring1[(k + 1) % 6], tip))
            f2.material_index = mat


def hanging_roots(bm, x, y, z, drop, face, rng, mat=0):
    """Roots hanging over a cliff edge at (x, y, z), down the face that looks along `face`."""
    fx, fy = face
    for i in range(rng.randrange(2, 5)):
        ox = (rng.random() - 0.5) * 0.22
        sx, sy = x + (-fy) * ox, y + fx * ox
        L = drop * (0.35 + rng.random() * 0.6)
        pts = []
        for s in range(6):
            t = s / 5
            sway = math.sin(t * 3 + i) * 0.025
            out = 0.012 + 0.02 * math.sin(t * math.pi)
            pts.append((sx + fx * out + (-fy) * sway, sy + fy * out + fx * sway, z + 0.01 - L * t))
        strand(bm, pts, 0.011 + rng.random() * 0.006, mat)


def sparks(x, y, z, rng, n=16, spread=0.35):
    bm = bmesh.new()
    for i in range(n):
        a = rng.random() * 2 * math.pi
        d = rng.random() * spread
        h = 0.15 + rng.random() * 0.85
        e = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.006 + rng.random() * 0.006)
        for v in e['verts']:
            v.co += Vector((x + math.cos(a) * d * h, y + math.sin(a) * d * h, z + h * 0.7))
    ob = new_obj('sparks', bm, [MATS['spark']])
    FX.append(ob)


# ---------------------------------------------------------------- the board
def tile_uv(col, row, rot, ring=None):
    """UVs for a tile top, in MAP columns and rows, so the ground turns with the board.
    ring: the sigil tile shows his whole sigil ring on its one tile."""
    def f(x, y):
        c, r = from_view(x, -y, rot)
        if ring:
            return (0.04 + 0.92 * (c - ring[0] + 0.5), 1 - (0.04 + 0.92 * (r - ring[1] + 0.5)))
        return (c - col + 0.5, 1 - (r - row + 0.5))
    return f


def split_rect(x0, x1, y0, y1, rng, depth=0):
    """Cut a tile top into a few flagstones of uneven size."""
    w, h = x1 - x0, y1 - y0
    if depth >= 2 or (max(w, h) < 0.6 and rng.random() < 0.5) or max(w, h) < 0.4:
        return [(x0, x1, y0, y1)]
    if w > h or (w == h and rng.random() < 0.5):
        m = x0 + w * (0.35 + rng.random() * 0.3)
        return split_rect(x0, m, y0, y1, rng, depth + 1) + split_rect(m, x1, y0, y1, rng, depth + 1)
    m = y0 + h * (0.35 + rng.random() * 0.3)
    return split_rect(x0, x1, y0, m, rng, depth + 1) + split_rect(x0, x1, m, y1, rng, depth + 1)


def masonry(bm, axis, edge, u0, u1, z0, z1, rng, out, mat=0):
    """A cliff face of stacked stone blocks. axis 'x': the face is at X = edge and looks along +X
    (out = +1); axis 'y': at Y = edge, looking along -Y (out = -1). u runs along the face."""
    z = z0
    course = 0
    while z < z1 - 0.02:
        ch = min(z1 - z, 0.15 + rng.random() * 0.1)
        if z1 - (z + ch) < 0.06: ch = z1 - z
        u = u0 - (0.12 if course % 2 else 0) * rng.random()
        while u < u1 - 0.01:
            bw = 0.2 + rng.random() * 0.24
            a, b = max(u, u0), min(u + bw, u1)
            if b - a > 0.03:
                proud = 0.004 + rng.random() * 0.022 - (0.02 if rng.random() < 0.12 else 0)
                g = 0.006   # the mortar gap round each block
                # a worn block: its top a little lower at one end sometimes
                zt = z + ch - g - (rng.random() * 0.03 if rng.random() < 0.25 else 0)
                if axis == 'x':
                    add_box(bm, edge - 0.07, edge + proud, -b + g, -a - g, z + g, zt, mat, mat)
                else:
                    add_box(bm, a + g, b - g, edge - proud, edge + 0.07, z + g, zt, mat, mat)
            u += bw
        z += ch
        course += 1


def build_board(rot, rng):
    ring = MAP.get('sigilCircle')
    tiles = {}
    lamps = MAP.get('lamps', [])
    for row in range(N):
        for col in range(N):
            vc, vr = to_view(col, row, rot)
            h = HEIGHTS[row][col]
            kind = TERRAIN[row][col]
            tid = row * N + col + 1
            tiles[tid] = (col, row)
            trng = random.Random(col * 7919 + row * 131 + rot * 17)
            v = (col * 131 + row * 17 + 5) % 4
            x0, x1, y0, y1 = vc - 0.5, vc + 0.5, -vr - 0.5, -vr + 0.5
            z = top_z(h, kind)
            # the neighbours the camera looks past: +X (view column + 1) and -Y (view row + 1)
            nx = tile_at_view(vc + 1, vr, rot)
            ny = tile_at_view(vc, vr + 1, rot)
            low_x = -BU if nx is None else top_z(*nx)
            low_y = -BU if ny is None else top_z(*ny)
            if kind == 'R':
                build_rock(col, row, vc, vr, h, tid, trng, rot)
                continue
            # materials: 0 top, 1 block, 2 mortar, 3 slab side, 4 grout, 5 plank, 6 wood,
            # 7 grass, 8 dry grass, 9 fern, 10 root, 11 pebble, 12 stone bowl, 13 ember, 14 rope
            mats = [None, MATS['block'], MATS['mortar'], MATS['slabSide'], MATS['grout'], MATS['plank'], MATS['wood'],
                    MATS['grass'], MATS['grassDry'], MATS['fern'], MATS['root'], MATS['pebble'], MATS['stoneBowl'], MATS['ember'], MATS['rope']]
            bm = bmesh.new()
            if kind in 'WB':
                mats[0] = MATS['W%d' % v]
                add_box(bm, x0, x1, y0, y1, -BU, WATER_Z, 0, 2, tile_uv(col, row, rot))
                # the pool's own stone edge where the board ends
                if nx is None: masonry(bm, 'x', x1, -y1, -y0, -BU, WATER_Z + 0.02, trng, 1, 1)
                if ny is None: masonry(bm, 'y', y0, x0, x1, -BU, WATER_Z + 0.02, trng, -1, 1)
                if kind == 'B':
                    build_bridge(bm, col, row, vc, vr, h, rot, trng)
                ob = new_obj('tile_%d_%d' % (col, row), bm, mats, tid)
                continue
            # the core of the column (its hidden sides and the mortar between blocks)
            add_box(bm, x0, x1 - 0.03, y0 + 0.03, y1, -BU, z - SLAB, 4, 2)
            # stone blocks down the faces the camera sees, where the ground drops away
            if low_x < z - 0.02: masonry(bm, 'x', x1 - 0.03, -y1, -y0 - 0.03, max(low_x, -BU) - 0.02, z - SLAB, trng, 1, 1)
            if low_y < z - 0.02: masonry(bm, 'y', y0 + 0.03, x0, x1 - 0.03, max(low_y, -BU) - 0.02, z - SLAB, trng, -1, 1)
            # the top: flagstones with gaps (sand: one rippled bed with a few pebbles)
            if kind == 'G' and ring:
                mats[0] = MATS['ring']
                add_box(bm, x0 + 0.015, x1 - 0.015, y0 + 0.015, y1 - 0.015, z - SLAB, z, 0, 3, tile_uv(col, row, rot, ring))
            elif kind == 'S':
                mats[0] = MATS['S%d' % v]
                add_box(bm, x0, x1, y0, y1, z - SLAB, z - 0.01, 0, 3, tile_uv(col, row, rot))
                for i in range(trng.randrange(2, 6)):
                    px, py = x0 + 0.08 + trng.random() * 0.84, y0 + 0.08 + trng.random() * 0.84
                    if abs(px - vc) < 0.25 and abs(py + vr) < 0.25: continue
                    s = 0.015 + trng.random() * 0.025
                    lumpy_rock(bm, px, py, z - 0.012, s, s * 0.9, s * 0.6, trng, 1, 11)
            else:
                mats[0] = MATS['%s%d' % (kind, v)]
                over = 0.012   # the stones at a cliff edge stand a little over it (coping)
                ex1 = x1 + (over if low_x < z - 0.02 else 0)
                ey0 = y0 - (over if low_y < z - 0.02 else 0)
                for (a0, a1, b0, b1) in split_rect(x0, x1, y0, y1, trng):
                    g = 0.009
                    a1 = ex1 if a1 >= x1 - 1e-6 else a1
                    b0 = ey0 if b0 <= y0 + 1e-6 else b0
                    dz = (trng.random() - 0.5) * 0.012
                    add_box(bm, a0 + g, a1 - g, b0 + g, b1 - g, z - SLAB, z + dz, 0, 3, tile_uv(col, row, rot))
            # plants and roots on the edges where the ground drops (never the tile's middle)
            # (the plants are their own object: they are left out of the tile id render, so a fern
            # hanging over the next tile never changes which tile a tap there picks)
            pbm = bmesh.new()
            if slope_of(col, row):
                # a ramp (12.1): worn stone treads across it, so the slope reads at a glance on a
                # phone, then the whole tile is laid on its slope. No plants on it: it is a path.
                sd = slope_of(col, row)
                a, b = to_view(col, row, rot), to_view(col + sd[0], row + sd[1], rot)
                dvc, dvr = b[0] - a[0], b[1] - a[1]          # the way up, in the view
                for k in (-0.34, -0.12, 0.1, 0.32):
                    cx_, cy_ = vc + dvc * k, -vr - dvr * k
                    ax, ay = (0.045, 0.43) if dvc else (0.43, 0.045)
                    add_box(bm, cx_ - ax, cx_ + ax, cy_ - ay, cy_ + ay, z - 0.01, z + 0.03, 3, 3)
                tilt_ramp(bm, col, row, vc, vr, z, rot)
            else:
                plant_edges(pbm, bm, vc, vr, z, low_x, low_y, trng, kind, rot)
            FX.append(new_obj('plants_%d_%d' % (col, row), pbm, mats))
            # a ritual lamp at the tile's outer corner (drawLamp)
            if [col, row] in lamps:
                cvc, cvr = to_view(ring[0], ring[1], rot)
                dvc = (vc > cvc) - (vc < cvc)
                dvr = (vr > cvr) - (vr < cvr)
                lx, ly = vc + dvc * 0.36, -(vr + dvr * 0.36)
                prof = [(0.07, 0), (0.1, 0.02), (0.12, 0.07), (0.1, 0.08), (0.08, 0.06)]
                lathe(bm, lx, ly, z, prof, 14, 12)
                disk = bmesh.ops.create_circle(bm, cap_ends=True, radius=0.08, segments=12)
                for vv in disk['verts']: vv.co += Vector((lx, ly, z + 0.065))
                for f in disk['verts'][0].link_faces: f.material_index = 13
                FLAMES.append({'kind': 'lamp', 'col': col, 'row': row, 'X': lx, 'Y': ly, 'Z': z + 0.07, 'front': dvc + dvr > 0})
            ob = new_obj('tile_%d_%d' % (col, row), bm, mats, tid)
            bevel(ob, 0.012)
    return tiles


def plant_edges(bm, rbm, vc, vr, z, low_x, low_y, rng, kind, rot):
    """Grass and ferns along the tile's edges where the ground falls away (or the board ends),
    roots hanging down the drops the camera sees. Never in the tile's middle."""
    for dvc, dvr in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nb = tile_at_view(vc + dvc, vr + dvr, rot)
        if nb is not None and top_z(*nb) >= z - 0.02: continue
        for _ in range(rng.randrange(1, 4)):
          if rng.random() > 0.8: continue
          t = rng.random() * 0.84 - 0.42
          if dvc: px, py = vc + dvc * 0.42, -(vr + t)
          else: px, py = vc + t, -(vr + dvr * 0.42)
          big = 1.0 if (dvc == 1 or dvr == 1) else 0.55   # the near edges (towards the camera) may hold big plants
          pick = rng.random()
          if pick < 0.25 and big == 1.0: bush(bm, px, py, z, rng, 1.0 + rng.random() * 0.6, 7)
          elif pick < 0.6: tuft(bm, px, py, z, rng, (1.3 + rng.random() * 0.9) * big, 7)
          else: fern(bm, px, py, z, rng, (1.4 + rng.random() * 0.8) * big, 9)
    # a tuft in a corner of the tile now and then (corners only: fighters stand in the middle)
    for cx_, cy_ in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
        if rng.random() < 0.22:
            tuft(bm, vc + cx_ * 0.4, -vr + cy_ * 0.4, z, rng, 0.8 + rng.random() * 0.5, 7)
    # roots over the visible drops
    if low_x < z - LU * 0.8 and rng.random() < 0.35:
        hanging_roots(rbm, vc + 0.5, -vr + (rng.random() - 0.5) * 0.6, z - 0.01, z - low_x, (1, 0), rng, 10)
    if low_y < z - LU * 0.8 and rng.random() < 0.35:
        hanging_roots(rbm, vc + (rng.random() - 0.5) * 0.6, -vr - 0.5, z - 0.01, z - low_y, (0, -1), rng, 10)


def build_bridge(bm, col, row, vc, vr, h, rot, rng):
    """A deck of planks at the tile's height on posts standing in the pool, low rope rails on the
    sides that have water."""
    x0, x1, y0, y1 = vc - 0.5, vc + 0.5, -vr - 0.5, -vr + 0.5
    deck = h * LU
    # the planks run across the walking direction: the bridge runs towards its land neighbours
    land = lambda c, r: 0 <= c < N and 0 <= r < N and TERRAIN[r][c] not in 'W'
    run_cols = land(col - 1, row) or land(col + 1, row)   # it carries you along the map's columns
    planks = 6
    for i in range(planks):
        t0 = -0.5 + i / planks + 0.01
        t1 = -0.5 + (i + 1) / planks - 0.01
        dz = (rng.random() - 0.5) * 0.016
        sag = 0.0
        # a plank is long ACROSS the way you walk
        across_view_x = (not run_cols) == (rot % 2 == 0)
        if across_view_x:
            add_box(bm, x0 + 0.005, x1 - 0.005, -vr + t0, -vr + t1, deck - 0.06 + dz, deck + dz - sag, 5, 5)
        else:
            add_box(bm, vc + t0, vc + t1, y0 + 0.005, y1 - 0.005, deck - 0.06 + dz, deck + dz - sag, 5, 5)
    # beams under the planks and posts down into the water
    for px, py in ((x0 + 0.07, y0 + 0.07), (x1 - 0.07, y0 + 0.07), (x0 + 0.07, y1 - 0.07), (x1 - 0.07, y1 - 0.07)):
        cylinder(bm, (px, py, -BU), (px, py, deck + 0.13), 0.04, 7, 6)
    # rope rails along the sides that look onto water
    walk_x = run_cols == (rot % 2 == 0)       # walking runs along view X
    if walk_x:
        for yy in (y0 + 0.07, y1 - 0.07):
            pts = [(x0 + 0.07 + 0.86 * t / 6, yy, deck + 0.12 - 0.03 * math.sin(math.pi * t / 6)) for t in range(7)]
            strand(bm, pts, 0.009, 14, 5)
    else:
        for xx in (x0 + 0.07, x1 - 0.07):
            pts = [(xx, y0 + 0.07 + 0.86 * t / 6, deck + 0.12 - 0.03 * math.sin(math.pi * t / 6)) for t in range(7)]
            strand(bm, pts, 0.009, 14, 5)


def build_rock(col, row, vc, vr, h, tid, rng, rot):
    """A tall sculpted rock filling its tile: a lumpy column in layers, narrowing as it rises,
    cracked, moss on its ledges, crystals growing out of its foot, roots hanging off it."""
    bm = bmesh.new()
    top = h * LU
    rings, segs = 22, 20
    seed = Vector((col * 3.1, row * 2.7, 5.0))
    grid = []
    for i in range(rings + 1):
        t = i / rings                       # 0 at the foot, 1 at the top
        zz = -BU + t * (top + BU)
        ring = []
        for k in range(segs):
            a = 2 * math.pi * k / segs
            d = Vector((math.cos(a), math.sin(a), 0))
            # layers: the rock steps in every so often, like stacked strata, and leans a little
            band = 0.045 * math.sin(zz * 8.0 + noise.noise(seed + d * 1.5) * 2.5)
            taper = 0.47 - 0.2 * t ** 1.3
            lump = noise.noise(seed + Vector((d.x * 1.3, d.y * 1.3, zz * 1.1))) * 0.11
            rr = max(0.05, taper + band + lump)
            ring.append(bm.verts.new((vc + d.x * rr + 0.04 * t * t, -vr + d.y * rr - 0.03 * t * t, zz)))
        grid.append(ring)
    for r0, r1 in zip(grid, grid[1:]):
        for k in range(segs):
            bm.faces.new((r0[k], r0[(k + 1) % segs], r1[(k + 1) % segs], r1[k]))
    # a rough, broken top
    tip = bm.verts.new((vc + 0.05, -vr - 0.03, top + 0.12))
    for k in range(segs):
        bm.faces.new((grid[-1][k], grid[-1][(k + 1) % segs], tip))
    # keep it inside its own tile (the top layer is cut per tile)
    for v in bm.verts:
        v.co.x = min(max(v.co.x, vc - 0.49), vc + 0.49)
        v.co.y = min(max(v.co.y, -vr - 0.49), -vr + 0.49)
    for f in bm.faces:
        f.smooth = True
        f.material_index = 0
    # boulders round its foot
    for i in range(5):
        a = rng.random() * 2 * math.pi
        lumpy_rock(bm, vc + math.cos(a) * 0.36, -vr + math.sin(a) * 0.36, 0.05, 0.12 + rng.random() * 0.07, 0.11, 0.1 + rng.random() * 0.08, rng, 2, 0)
    # crystals on the faces the camera sees
    crystals(bm, vc + 0.4, -vr - 0.1, top * 0.25, rng, 1.2, 1, Vector((1, -0.2, 0.6)))
    crystals(bm, vc + 0.05, -vr - 0.42, top * 0.12, rng, 0.9, 1, Vector((0.2, -1, 0.5)))
    CRYSTALS.append((vc + 0.55, -vr - 0.15, top * 0.25 + 0.1))
    # moss and ferns on the top, roots down its face
    fern(bm, vc, -vr, top + 0.18, rng, 1.0, 2)
    tuft(bm, vc + 0.15, -vr - 0.1, top + 0.15, rng, 1.0, 3)
    hanging_roots(bm, vc + 0.36, -vr - 0.1, top + 0.05, top * 0.6, (1, 0), rng, 5)
    mats = [MATS['rock'], MATS['crystal'], MATS['fern'], MATS['grass'], MATS['grassDry'], MATS['root']]
    ob = new_obj('rock_%d_%d' % (col, row), bm, mats, tid)
    # a light shaft falls on each rock
    SHAFTS.append((vc, -vr, top + 0.2, 0.38))


CRYSTALS = []
SHAFTS = []


def build_pool(rot, rng):
    """Low mist over the sunken pool (only in the colour render)."""
    pts = [to_view(c, r, rot) for r in range(N) for c in range(N) if TERRAIN[r][c] in 'WBG']
    if not pts: return
    a0 = min(p[0] for p in pts) - 0.5
    a1 = max(p[0] for p in pts) + 0.5
    b0 = min(p[1] for p in pts) - 0.5
    b1 = max(p[1] for p in pts) + 0.5
    bm = bmesh.new()
    add_box(bm, a0 - 0.2, a1 + 0.2, -b1 - 0.2, -b0 + 0.2, WATER_Z, WATER_Z + 0.55, 0, 0, bottom=True)
    ob = new_obj('mist', bm, [MATS['mist']])
    FX.append(ob)
    # a light shaft onto the sigil island
    ring = MAP.get('sigilCircle')
    if ring:
        cvc, cvr = to_view(ring[0], ring[1], rot)
        SHAFTS.append((cvc, -cvr, HEIGHTS[ring[1]][ring[0]] * LU, 0.62))


def build_shafts():
    for i, (x, y, z, r) in enumerate(SHAFTS):
        hgt = 9.0
        # the spot light, high above, pointing straight down
        ld = bpy.data.lights.new('shaft%d' % i, 'SPOT')
        ld.energy = 40000 * r * r
        ld.color = (0.88, 0.93, 1.0) if COOL else (1.0, 0.95, 0.86)   # cool daylight from above
        ld.spot_size = 2 * math.atan(r / hgt) * 1.15
        ld.spot_blend = 0.45
        ld.shadow_soft_size = 0.15
        ob = bpy.data.objects.new('shaft%d' % i, ld)
        ob.location = (x, y, z + hgt)
        bpy.context.scene.collection.objects.link(ob)
        # the visible beam: a cone of thin haze the spot light lights up
        bm = bmesh.new()
        cylinder(bm, (x, y, z + 5.5), (x, y, z - 0.05), r * 0.62, 24, 0, r * 1.05)
        o = new_obj('beam%d' % i, bm, [volume_mat('shaft%d' % i, (0.9, 0.95, 1.0) if COOL else (1.0, 0.97, 0.9), 0.07, top=(z + 0.2, z + 5.5), aniso=0.55)])
        FX.append(o)


def build_surround(rng):
    s = MAP.get('surround', {})
    ledge, wall = s.get('ledgeHeight', 3), s.get('wallHeight', 9)
    # the rock walls round the far sides, reaching up out of view: layers of stone, each layer
    # stepping back a little and broken into slabs of uneven width
    bm = bmesh.new()

    def strata(along0, along1, back_arm):
        top = (wall + rng.random() * 1.2) * LU
        z, inset = -BU, 0.0
        while z < top:
            dz = 0.25 + rng.random() * 0.45
            inset = min(0.7, inset + rng.random() * 0.12 - 0.02)
            cuts = sorted([along0, along1] + [along0 + rng.random() * (along1 - along0) for _ in range(rng.randrange(0, 3))])
            for u0, u1 in zip(cuts, cuts[1:]):
                if u1 - u0 < 0.08: continue
                f = inset + (rng.random() - 0.3) * 0.12
                if back_arm:
                    add_box(bm, u0, u1, 1.5 + f, 3.5, z, z + dz, 0, 1)
                else:
                    add_box(bm, -3.5, -1.5 - f, -u1, -u0, z, z + dz, 0, 1)
            z += dz
    for vc in range(-3, N + 1):
        strata(vc - 0.5, vc + 0.5, True)
    for vr in range(-1, N + 1):
        strata(vr - 0.5, vr + 0.5, False)
    ob = new_obj('walls', bm, [MATS['wallTop'], MATS['wall']])
    bevel(ob, 0.09, 3)
    # fallen rocks, grass and roots along the foot of the wall; crystals in its dark corners
    bm = bmesh.new()
    for i in range(36):
        t = rng.random() * (N + 2) - 2
        if rng.random() < 0.5:
            lumpy_rock(bm, t, 1.42, ledge * LU, 0.12 + rng.random() * 0.12, 0.1, 0.08 + rng.random() * 0.1, rng, 1)
        else:
            lumpy_rock(bm, -1.42, -t, ledge * LU, 0.1, 0.12 + rng.random() * 0.12, 0.08 + rng.random() * 0.1, rng, 1)
    for i in range(60):
        t = rng.random() * (N + 1) - 1
        if rng.random() < 0.5: px, py = t, 0.6 + rng.random() * 0.7
        else: px, py = -0.6 - rng.random() * 0.7, -t
        if rng.random() < 0.3: bush(bm, px, py, ledge * LU, rng, 2.0, 1)
        elif rng.random() < 0.5: tuft(bm, px, py, ledge * LU, rng, 2.0, 1)
        else: fern(bm, px, py, ledge * LU, rng, 2.2, 3)
    for vc in range(0, N, 2):
        if rng.random() < 0.6: hanging_roots(bm, vc + rng.random(), 0.5, ledge * LU, ledge * LU + BU, (0, -1), rng, 4)
    for vr in range(0, N, 2):
        if rng.random() < 0.6: hanging_roots(bm, -0.5, -vr - rng.random(), ledge * LU, ledge * LU + BU, (1, 0), rng, 4)
    for (px, py) in ((-1.2, 1.2), (3.6, 1.3), (N - 2.4, 1.3), (-1.3, -N + 2.6)):
        crystals(bm, px, py, ledge * LU, rng, 1.6, 5)
        CRYSTALS.append((px + 0.2, py - 0.2, ledge * LU + 0.25))
    new_obj('wall_lumps', bm, [MATS['rock'], MATS['grass'], MATS['grassDry'], MATS['fern'], MATS['root'], MATS['crystal']])
    # the ledge one tile deep, at ledge height
    bm = bmesh.new()
    for vc in range(-1, N + 1):
        add_box(bm, vc - 0.5, vc + 0.5, 0.5, 1.5, -BU, ledge * LU, 0, 1)
    for vr in range(0, N + 1):
        add_box(bm, -1.5, -0.5, -vr - 0.5, -vr + 0.5, -BU, ledge * LU, 0, 1)
    ob = new_obj('ledge', bm, [MATS['ledgeTop'], MATS['block']])
    bevel(ob, 0.03)
    # the cave floor in front of the board (it fades into the dark)
    bm = bmesh.new()
    add_box(bm, -0.5, N + 3.5, -N - 3.5, 0.5, -BU - 0.01, -BU, 0, 0)
    new_obj('floor_out', bm, [MATS['floorOut']])
    for item in s.get('props', []):
        vc, vr = item['at']
        prop(item['prop'], vc + 0.18, -(vr + 0.18), ledge * LU, rng, flip=item.get('flip'))


def prop(kind, x, y, z, rng, flip=False):
    bm = bmesh.new()
    mats = [MATS['rock']]
    if kind in ('stalagmiteTall', 'stalagmiteShort'):
        big = kind == 'stalagmiteTall'
        spike(bm, x, y, z, 0.34 if big else 0.3, 3.2 if big else 1.9, rng)
        for i in range(6 if big else 5):
            a = rng.random() * 2 * math.pi
            d = 0.25 + rng.random() * 0.3
            spike(bm, x + math.cos(a) * d, y + math.sin(a) * d, z, 0.1 + rng.random() * 0.12, (0.5 + rng.random() * 0.9) * (1.4 if big else 1.0), rng)
        for i in range(5):
            a = rng.random() * 2 * math.pi
            lumpy_rock(bm, x + math.cos(a) * 0.5, y + math.sin(a) * 0.5, z, 0.12, 0.12, 0.08, rng, 1)
    elif kind == 'pillar':
        add_box(bm, x - 0.2, x + 0.2, y - 0.2, y + 0.2, z, z + 2.3, 0, 0)
        add_box(bm, x - 0.28, x + 0.28, y - 0.28, y + 0.28, z, z + 0.22, 0, 0)
        add_box(bm, x - 0.24, x + 0.24, y - 0.24, y + 0.24, z + 2.25, z + 2.42, 0, 0)
        for i in range(6):
            a = rng.random() * 2 * math.pi
            lumpy_rock(bm, x + math.cos(a) * 0.38, y + math.sin(a) * 0.38, z, 0.1, 0.1, 0.08, rng, 1)
    elif kind == 'rockPile':
        for i in range(6):
            a = rng.random() * 2 * math.pi
            d = 0 if i == 0 else 0.2 + rng.random() * 0.25
            s_ = 0.42 if i == 0 else 0.15 + rng.random() * 0.15
            lumpy_rock(bm, x + math.cos(a) * d, y + math.sin(a) * d, z + s_ * 0.5, s_, s_ * 0.9, s_ * (1.3 if i == 0 else 1), rng)
    elif kind == 'pots':
        mats = [MATS['clay'], MATS['clayDark']]
        big = [(0.12, 0), (0.2, 0.08), (0.25, 0.25), (0.22, 0.42), (0.12, 0.55), (0.1, 0.62), (0.13, 0.66), (0.1, 0.66), (0.08, 0.5)]
        small = [(0.08, 0), (0.14, 0.06), (0.16, 0.17), (0.12, 0.3), (0.07, 0.36), (0.09, 0.4), (0.06, 0.4), (0.05, 0.3)]
        fs = lathe(bm, x - 0.06, y + 0.06, z, big, 22)
        fs2 = lathe(bm, x + 0.24, y - 0.16, z, small, 18)
        for f in fs[-2 * 22:] + fs2[-2 * 18:]: f.material_index = 1
        for f in fs[2 * 22:3 * 22]: f.material_index = 1
    elif kind == 'brazier':
        mats = [MATS['wood'], MATS['iron'], MATS['ember']]
        top = z + 1.0
        for i in range(3):
            a = 2 * math.pi * i / 3 + 0.3
            cylinder(bm, (x + math.cos(a) * 0.26, y + math.sin(a) * 0.26, z), (x + math.cos(a) * 0.06, y + math.sin(a) * 0.06, top - 0.05), 0.03, 6)
        lathe(bm, x, y, top - 0.1, [(0.08, 0), (0.16, 0.05), (0.2, 0.16), (0.21, 0.18), (0.18, 0.16)], 16, 1)
        disk = bmesh.ops.create_circle(bm, cap_ends=True, radius=0.18, segments=14)
        for v in disk['verts']: v.co += Vector((x, y, top + 0.05))
        for f in disk['verts'][0].link_faces: f.material_index = 2
        FLAMES.append({'kind': 'brazier', 'X': x, 'Y': y, 'Z': top + 0.1})
    elif kind == 'bones':
        mats = [MATS['bone'], MATS['clayDark']]
        res = bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=10, radius=0.13)
        for v in res['verts']:
            v.co = Vector((x + v.co.x, y + v.co.y * 1.15, z + 0.12 + v.co.z * 0.9))
        for f in bm.faces: f.smooth = True
        for dx in (-0.05, 0.05):
            e = bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=6, radius=0.035)
            for v in e['verts']: v.co += Vector((x + dx + 0.07, y - 0.1, z + 0.14))
            for f in {f for v in e['verts'] for f in v.link_faces}: f.material_index = 1
        for i in range(7):
            a = rng.random() * math.pi
            L = 0.25 + rng.random() * 0.25
            cx, cy = x + (rng.random() - 0.5) * 0.6, y + (rng.random() - 0.5) * 0.5
            p0 = (cx - math.cos(a) * L / 2, cy - math.sin(a) * L / 2, z + 0.03)
            p1 = (cx + math.cos(a) * L / 2, cy + math.sin(a) * L / 2, z + 0.03)
            cylinder(bm, p0, p1, 0.022, 6)
            for p in (p0, p1):
                k = bmesh.ops.create_uvsphere(bm, u_segments=6, v_segments=4, radius=0.04)
                for v in k['verts']: v.co += Vector(p)
    elif kind == 'rockPool':
        mats = [MATS['rock'], MATS['W1']]
        for i in range(11):
            a = 2 * math.pi * i / 11
            lumpy_rock(bm, x + math.cos(a) * 0.62, y + math.sin(a) * 0.45, z + 0.05, 0.16 + rng.random() * 0.08, 0.14, 0.12 + rng.random() * 0.1, rng, 1)
        disk = bmesh.ops.create_circle(bm, cap_ends=True, radius=0.6, segments=24)
        for v in disk['verts']: v.co = Vector((x + v.co.x, y + v.co.y * 0.75, z + 0.06))
        for f in disk['verts'][0].link_faces: f.material_index = 1
    else:
        bm.free()
        return
    ob = new_obj('prop_' + kind, bm, mats)
    if kind in ('stalagmiteTall', 'stalagmiteShort', 'rockPile', 'pillar'):
        bevel(ob, 0.015)


# ---------------------------------------------------------------- waterfalls (11.14)
# Water only where it would really come from (Baiyee 30 Nov: the old falls looked pasted on): out of a
# crevice in a cliff into the pool. The map's "waterfalls" are [col, row] of the cliff, [col, row] of the
# pool tile below. Each fall is a curved sheet of water with streaks flowing down it, a ring of ripples
# and foam where it lands, and mist over the landing, all lit by the board's own lights.
# FALLS=1 renders them as animated loops (FALL_FRAMES frames that join up) with everything else a holdout,
# so the board hides a fall exactly where the board stands in front of it; each loop is cropped to its fall:
#   fall_r<rot>_<i>_<frame>.png  and in meta.json "falls": {rot: [{tile, pool, px: [x, y, w, h]}]}
# dev/tools/make_falls3d.py turns them into the game's strips.
FALL_FRAMES = 12
FALL_PARTS = []   # (object, phase nodes) of the falls built for this camera turn


def fall_materials():
    """The sheet, the ripple ring and the mist. Each returns (material, [nodes whose phase loops])."""
    # the sheet: vertical streaks (stretched noise, still) times ripples running down it (wave bands whose
    # phase goes round once per loop), see-through at its sides, its top in the rock and its foot in the pool
    m = bpy.data.materials.new('fall_sheet')
    m.use_nodes = True
    t = NT(m)
    b = principled(m)
    tc = t.node('ShaderNodeTexCoord')
    uv = tc.outputs['UV']
    sep = t.node('ShaderNodeSeparateXYZ')
    t.link(uv, sep.inputs[0])
    u, v = sep.outputs['X'], sep.outputs['Y']
    st = t.node('ShaderNodeMapping', Scale=(14.0, 0.45, 1.0))
    t.link(uv, st.inputs['Vector'])
    streak = t.node('ShaderNodeTexNoise', Scale=3.0, Detail=6.0, Roughness=0.6)
    t.link(st.outputs['Vector'], streak.inputs['Vector'])
    wm = t.node('ShaderNodeMapping', Scale=(1.0, 2.0, 1.0))
    t.link(uv, wm.inputs['Vector'])
    wave = t.node('ShaderNodeTexWave', Scale=2.0, Distortion=12.0, Detail=6.0, **{'Detail Scale': 3.0})
    wave.wave_type = 'BANDS'
    wave.bands_direction = 'Y'
    t.link(wm.outputs['Vector'], wave.inputs['Vector'])
    body = t.math('MULTIPLY', t.ramp(streak.outputs['Fac'], 0.3, 0.68, 0.15, 1.0), t.ramp(wave.outputs['Fac'], 0.1, 0.9, 0.72, 1.0))   # long streaks; the flow only a soft pulse
    edge = t.math('MULTIPLY', t.ramp(u, 0.0, 0.25), t.ramp(u, 1.0, 0.75))
    ends = t.math('MULTIPLY', t.ramp(v, 0.0, 0.08), t.ramp(v, 1.0, 0.93, 0.35, 1.0))
    alpha = t.math('MULTIPLY', t.math('MULTIPLY', body, edge), ends, clamp=True)
    col = t.mix(t.ramp(wave.outputs['Fac'], 0.3, 0.9), lin((0.55, 0.7, 0.82)), lin((0.9, 0.96, 1.0)))
    t.link(col, b.inputs['Base Color'])
    t.link(alpha, b.inputs['Alpha'])
    b.inputs['Roughness'].default_value = 0.12
    t.link(col, b.inputs['Emission Color'])
    b.inputs['Emission Strength'].default_value = 0.18      # a little light of its own, so it reads in the dark between fires
    sheet = (m, [wave])

    # the ripple ring: rings spreading out from where it lands, foam near the middle
    m2 = bpy.data.materials.new('fall_ring')
    m2.use_nodes = True
    t = NT(m2)
    b = principled(m2)
    tc = t.node('ShaderNodeTexCoord')
    rings = t.node('ShaderNodeTexWave', Scale=5.0, Distortion=1.5, Detail=2.0)
    rings.wave_type = 'RINGS'
    rings.rings_direction = 'SPHERICAL'
    t.link(tc.outputs['Object'], rings.inputs['Vector'])
    ln = t.node('ShaderNodeVectorMath')
    ln.operation = 'LENGTH'
    t.link(tc.outputs['Object'], ln.inputs[0])
    r = ln.outputs['Value']
    fade = t.ramp(r, 0.36, 0.12)                         # gone at the ring's rim
    foam = t.ramp(r, 0.14, 0.04)                          # white foam where the water hits
    fz = t.node('ShaderNodeTexNoise', Scale=14.0, Detail=4.0)
    t.link(tc.outputs['Object'], fz.inputs['Vector'])
    foam = t.math('MULTIPLY', foam, t.ramp(fz.outputs['Fac'], 0.35, 0.6, 0.4, 1.0))
    alpha = t.math('MAXIMUM', t.math('MULTIPLY', t.ramp(rings.outputs['Fac'], 0.55, 0.95), t.math('MULTIPLY', fade, 0.75)), foam)
    t.link(alpha, b.inputs['Alpha'])
    b.inputs['Base Color'].default_value = (*lin((0.86, 0.93, 1.0)), 1)
    b.inputs['Emission Color'].default_value = (*lin((0.7, 0.82, 0.95)), 1)
    b.inputs['Emission Strength'].default_value = 0.15
    b.inputs['Roughness'].default_value = 0.2
    ring = (m2, [rings])

    # the mist over the landing: patchy, its noise drifting round a small circle once per loop
    m3 = volume_mat('fall_mist', (0.82, 0.9, 1.0), 6.0)
    t = NT(m3)
    v = next(n for n in m3.node_tree.nodes if n.type == 'PRINCIPLED_VOLUME')
    tc = t.node('ShaderNodeTexCoord')
    mp = t.node('ShaderNodeMapping')
    t.link(tc.outputs['Object'], mp.inputs['Vector'])
    nz = t.node('ShaderNodeTexNoise', Scale=3.5, Detail=3.0)
    t.link(mp.outputs['Vector'], nz.inputs['Vector'])
    ln = t.node('ShaderNodeVectorMath')
    ln.operation = 'LENGTH'
    t.link(tc.outputs['Object'], ln.inputs[0])
    d = t.math('MULTIPLY', t.ramp(nz.outputs['Fac'], 0.4, 0.7), t.ramp(ln.outputs['Value'], 1.0, 0.3))
    t.set(v.inputs['Density'], t.math('MULTIPLY', d, 6.0))
    mist = (m3, [mp])
    return sheet, ring, mist


def build_falls(rot, mats):
    """The map's falls for this camera turn. Returns [(fall entry, [objects], game px box)]."""
    sheet, ring, mist = mats
    out = []
    for i, (c, r, c2, r2) in enumerate(MAP.get('waterfalls', [])):
        vc, vr = to_view(c, r, rot)
        wc, wr = to_view(c2, r2, rot)
        cliff = Vector((vc, -vr, 0))
        d = Vector((wc - vc, -(wr - vr), 0)).normalized()      # out of the cliff, toward the pool
        side = Vector((-d.y, d.x, 0))
        top = HEIGHTS[r][c] * LU
        z0 = top * (0.72 if HEIGHTS[r][c] >= 4 else 0.92)     # a crevice high on the face
        lip = cliff + d * (0.34 if HEIGHTS[r][c] >= 4 else 0.5)
        lip.z = z0
        # the sheet: rows down the fall, columns across it; it leaves the crevice and drops almost straight
        bm = bmesh.new()
        uvl = bm.loops.layers.uv.new()
        rows, cols = 18, 7
        grid = []
        for a in range(rows + 1):
            s_ = a / rows
            z = z0 + (WATER_Z - 0.02 - z0) * s_
            out_d = 0.05 + 0.2 * math.sqrt(s_)                # the arc out from the cliff
            w = 0.07 + 0.13 * s_                               # it spreads as it falls
            row_ = []
            for k in range(cols + 1):
                q = k / cols
                p = lip + d * (out_d + 0.05 * math.sin(math.pi * q)) + side * (q - 0.5) * w * 2
                p.z = z
                row_.append(bm.verts.new(p))
            grid.append(row_)
        for a in range(rows):
            for k in range(cols):
                f = bm.faces.new((grid[a][k], grid[a][k + 1], grid[a + 1][k + 1], grid[a + 1][k]))
                for lp, (aa, kk) in zip(f.loops, ((a, k), (a, k + 1), (a + 1, k + 1), (a + 1, k))):
                    lp[uvl].uv = (kk / cols, aa / rows)
        so = new_obj('fall_%d' % i, bm, [sheet[0]])
        foot = lip + d * 0.25
        # the ripple ring on the pool
        bm = bmesh.new()
        bmesh.ops.create_circle(bm, cap_ends=True, radius=0.36, segments=32)
        ro = new_obj('fall_ring_%d' % i, bm, [ring[0]])
        ro.location = (foot.x, foot.y, WATER_Z + 0.008)
        # the mist: a soft ball, squashed, over the landing
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0)
        mo = new_obj('fall_mist_%d' % i, bm, [mist[0]])
        mo.location = (foot.x, foot.y, WATER_Z + 0.12)
        mo.scale = (0.45, 0.45, 0.34)
        objs = [so, ro, mo]
        for ob in objs:
            OBJS[:] = [(o, t_) for o, t_ in OBJS if o is not ob]   # (not a tile)
        # its box in game pixels: the sheet, the ring and the mist, with a margin
        pts = [lip + side * 0.2, lip - side * 0.2]
        for k in range(16):                                   # all round the ring and the mist
            a = 2 * math.pi * k / 16
            pts.append(Vector((foot.x + 0.5 * math.cos(a), foot.y + 0.5 * math.sin(a), WATER_Z)))   # (on the water, not at the crevice)
        for p in list(pts):
            pts.append(Vector((p.x, p.y, WATER_Z + 0.45)))
        gp = [game_px(p.x, p.y, p.z) for p in pts]
        box = [min(x for x, _ in gp) - 10, min(y for _, y in gp) - 10, max(x for x, _ in gp) + 10, max(y for _, y in gp) + 10]
        out.append(({'tile': [c, r], 'pool': [c2, r2]}, objs, box))
    return out


def render_falls(scene, rot, meta):
    """FALLS=1: each fall's loop, with the board as a holdout (it hides the fall but is not drawn)."""
    mats = fall_materials()
    falls = build_falls(rot, mats)
    ours = {ob.name for _, objs, _ in falls for ob in objs}
    for ob in bpy.data.objects:
        if ob.type != 'MESH' or ob.name in ours: continue
        if ob.name.startswith(('mist', 'beam')): ob.hide_render = True      # volumes: not drawn, not a holdout
        else: ob.is_holdout = True
    try:
        scene.render.engine = 'CYCLES'
    except TypeError as e:
        print(e)
    try:
        prefs = bpy.context.preferences.addons['cycles'].preferences
        prefs.compute_device_type = 'METAL'
        prefs.get_devices()
        for dv in prefs.devices: dv.use = True
        scene.cycles.device = 'GPU'
    except Exception as e:
        print('GPU not available, using the CPU:', e)
    scene.cycles.samples = int(os.environ.get('FALL_SAMPLES', '48'))
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 4
    scene.cycles.transparent_max_bounces = 16
    scene.cycles.volume_bounces = 0
    scene.render.use_persistent_data = True
    rx, ry = scene.render.resolution_x, scene.render.resolution_y
    entries = []
    for i, (entry, objs, box) in enumerate(falls):
        # the crop, on whole render pixels
        px0 = max(0, int(math.floor((box[0] - X0) * K))); px1 = min(rx, int(math.ceil((box[2] - X0) * K)))
        py0 = max(0, int(math.floor((box[1] - Y0) * K))); py1 = min(ry, int(math.ceil((box[3] - Y0) * K)))
        scene.render.use_border = True
        scene.render.use_crop_to_border = True
        scene.render.border_min_x, scene.render.border_max_x = px0 / rx, px1 / rx
        scene.render.border_min_y, scene.render.border_max_y = 1 - py1 / ry, 1 - py0 / ry
        for ob in objs: ob.hide_render = False
        for o2 in [o for _, oo, _ in falls for o in oo if o not in objs]: o2.hide_render = True
        for f in range(FALL_FRAMES):
            a = 2 * math.pi * f / FALL_FRAMES
            mats[0][1][0].inputs['Phase Offset'].default_value = -a           # ripples run down the sheet
            mats[1][1][0].inputs['Phase Offset'].default_value = -a           # rings spread outward
            mats[2][1][0].inputs['Location'].default_value = (0.35 * math.cos(a), 0.35 * math.sin(a), 0.0)
            scene.render.filepath = os.path.join(OUT, 'fall_r%d_%d_%02d.png' % (rot, i, f))
            bpy.ops.render.render(write_still=True)
        entry['px'] = [px0, py0, px1 - px0, py1 - py0]
        entries.append(entry)
        print('FALL %d of turn %d: %d by %d render pixels' % (i, rot, px1 - px0, py1 - py0))
    scene.render.use_border = False
    meta.setdefault('falls', {})[str(rot)] = entries


# ---------------------------------------------------------------- lights, camera
FLAMES = []


def build_lights(rng):
    for i, f in enumerate(FLAMES):
        ld = bpy.data.lights.new('fire%d' % i, 'POINT')
        ld.color = FIRE_COL if COOL else (1.0, 0.72, 0.48)   # the fires stay warm, but in smaller pools
        big = f['kind'] == 'brazier'
        ld.energy = (520 if big else 150) * (FIRE_K if COOL else 1.0)
        ld.shadow_soft_size = 0.18 if big else 0.1
        ob = bpy.data.objects.new('fire%d' % i, ld)
        ob.location = (f['X'], f['Y'], f['Z'] + (0.45 if big else 0.3))
        bpy.context.scene.collection.objects.link(ob)
        sparks(f['X'], f['Y'], f['Z'] + (0.2 if big else 0.08), rng, 9 if big else 5, 0.6 if big else 0.4)
    # each crystal cluster gives a faint cool glow round it
    for i, (x, y, z) in enumerate(CRYSTALS):
        ld = bpy.data.lights.new('crystal%d' % i, 'POINT')
        ld.color = (0.55, 0.85, 1.0)
        ld.energy = 14
        ld.shadow_soft_size = 0.2
        ob = bpy.data.objects.new('crystal%d' % i, ld)
        ob.location = (x, y, z)
        bpy.context.scene.collection.objects.link(ob)
    # a very low cool fill from high above, so the dark between the fires still reads
    ld = bpy.data.lights.new('fill', 'AREA')
    ld.shape = 'DISK'
    ld.size = 12
    ld.energy = 300 if COOL else 140                      # cool grade: a stronger blue-grey fill in the shadows
    ld.color = (0.48, 0.63, 1.0) if COOL else (0.78, 0.82, 0.95)
    ob = bpy.data.objects.new('fill', ld)
    ob.location = (N / 2, -N / 2, 14)
    bpy.context.scene.collection.objects.link(ob)
    # a faint warm bounce from the camera side (the fires lighting the cave behind us)
    ld = bpy.data.lights.new('bounce', 'AREA')
    ld.size = 14
    ld.energy = 280 if COOL else 320                      # cool grade: blue-grey on the far walls, not warm
    ld.color = (0.6, 0.72, 0.98) if COOL else (1.0, 0.86, 0.72)
    ob = bpy.data.objects.new('bounce', ld)
    ob.location = (N + 6, -N - 6, 8)
    ob.rotation_euler = Vector((-1, 1, 1.3)).to_track_quat('Z', 'Y').to_euler()
    bpy.context.scene.collection.objects.link(ob)


def build_camera():
    a = 1 / math.sqrt(2)
    right = Vector((a, a, 0))
    up = Vector((-SIN * a, SIN * a, COS))
    fwd = Vector((-COS * a, COS * a, -SIN))
    cd = bpy.data.cameras.new('cam')
    cd.type = 'ORTHO'
    cd.ortho_scale = WG / S
    cd.clip_start = 0.1
    cd.clip_end = 300
    cam = bpy.data.objects.new('cam', cd)
    bpy.context.scene.collection.objects.link(cam)
    gx, gy = X0 + WG / 2, Y0 + HG / 2
    p = (gx - CX) / 56.0
    q = (gy - TOPY) / 35.0
    centre = Vector(((p + q) / 2, (p - q) / 2, 0))
    cam.matrix_world = Matrix.Translation(centre - fwd * 60) @ Matrix((right, up, -fwd)).transposed().to_4x4()
    bpy.context.scene.camera = cam


def setup_render(scene):
    r = scene.render
    r.resolution_x = round(WG * K)
    r.resolution_y = round(HG * K)
    r.resolution_percentage = 100
    r.film_transparent = True
    r.image_settings.file_format = 'PNG'
    r.image_settings.color_mode = 'RGBA'
    r.dither_intensity = 0
    try:
        scene.view_settings.view_transform = os.environ.get('VIEW', 'AgX')   # fires bright without burning out
    except TypeError as e:
        print('view transform:', e)
    try:
        scene.view_settings.look = os.environ.get('LOOK', 'AgX - Medium High Contrast')
    except TypeError as e:
        print('look:', e)
    world = bpy.data.worlds.new('cave')
    world.use_nodes = True
    bg = next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs['Color'].default_value = (0.004, 0.005, 0.007, 1) if COOL else (0.006, 0.004, 0.003, 1)
    scene.world = world


def render_beauty(scene, path):
    try:
        scene.render.engine = 'CYCLES'
    except TypeError as e:
        print(e)
    try:
        prefs = bpy.context.preferences.addons['cycles'].preferences
        prefs.compute_device_type = 'METAL'
        prefs.get_devices()
        for d in prefs.devices: d.use = True
        scene.cycles.device = 'GPU'
    except Exception as e:
        print('GPU not available, using the CPU:', e)
    scene.cycles.samples = SAMPLES
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 4
    scene.cycles.volume_bounces = 0
    scene.cycles.volume_step_rate = 2.0
    for ob in FX: ob.hide_render = False
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def id_colour(tid):
    # tile ids 1..121 in steps of 16 on red and green (blue marks "a tile"), sure to survive 8 bits
    return ((tid % 16) * 16 + 8, (tid // 16) * 16 + 8, 200)


def render_ids(scene, path):
    try:
        scene.render.engine = 'BLENDER_WORKBENCH'
    except TypeError as e:
        print(e)
    sh = scene.display.shading
    sh.light = 'FLAT'
    sh.color_type = 'OBJECT'
    sh.show_shadows = False
    sh.show_cavity = False
    sh.show_object_outline = False
    sh.show_specular_highlight = False
    scene.display.render_aa = 'OFF'
    scene.view_settings.view_transform = 'Standard'
    scene.view_settings.look = 'None'
    for ob, tid in OBJS:
        if tid:
            c = id_colour(tid)
            ob.color = (srgb_lin(c[0] / 255), srgb_lin(c[1] / 255), srgb_lin(c[2] / 255), 1)
        else:
            ob.color = (0, 0, 0, 1)
    for ob in FX: ob.hide_render = True   # mist, beams and sparks are not tiles
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def clear():
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    for me in list(bpy.data.meshes):
        bpy.data.meshes.remove(me)
    for l in list(bpy.data.lights):
        bpy.data.lights.remove(l)
    OBJS.clear()
    FLAMES.clear()
    FX.clear()
    CRYSTALS.clear()
    SHAFTS.clear()
    for m in [m for m in bpy.data.materials if m.name.startswith('fall_')]: bpy.data.materials.remove(m)


def main():
    scene = bpy.context.scene
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    make_materials()
    meta_path = os.path.join(OUT, 'meta.json')
    meta = json.load(open(meta_path)) if os.path.exists(meta_path) else {}
    meta.update({'region': [X0, Y0, WG, HG], 'k': K, 'size': [round(WG * K), round(HG * K)],
                 'ids': {str(t): list(id_colour(t)) for t in range(1, N * N + 1)}})
    meta.setdefault('flames', {})
    for rot in ROTS:
        clear()
        setup_render(scene)
        rng = random.Random(1234 + rot)
        build_board(rot, rng)
        build_pool(rot, rng)
        build_surround(random.Random(99))   # the surround is the same from every side (it is in the view)
        build_shafts()
        build_lights(random.Random(7 + rot))
        build_camera()
        flames = []
        for f in FLAMES:
            x, y = game_px(f['X'], f['Y'], f['Z'])
            e = {'kind': f['kind'], 'x': round(x, 1), 'y': round(y, 1)}
            if f['kind'] == 'lamp':
                e.update({'col': f['col'], 'row': f['row'], 'front': f['front']})
            else:
                e['depth'] = round((f['X'] - f['Y']) * 2 - 0.2, 2)
            flames.append(e)
        meta['flames'][str(rot)] = flames
        if os.environ.get('FALLS'):
            render_falls(scene, rot, meta)            # the waterfall loops only (11.14)
            json.dump(meta, open(meta_path, 'w'), indent=1)
            print('ROTATION %d DONE' % rot)
            continue
        if not os.environ.get('NO_BEAUTY'):
            render_beauty(scene, os.path.join(OUT, 'beauty_r%d.png' % rot))
        if not os.environ.get('NO_IDS'):
            render_ids(scene, os.path.join(OUT, 'ids_r%d.png' % rot))
        json.dump(meta, open(meta_path, 'w'), indent=1)
        print('ROTATION %d DONE' % rot)


main()
