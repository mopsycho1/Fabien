# Gaha in 3D (roadmap 6.102, Graphics 2.0 step 3 characters), part 1: build the rigged model.
# Suleiman's Tripo model -> one .blend with a Rigify rig, his skin weights, the spear as its own object,
# two looks (plain 3D and painted), the game's camera and the Blender map's light.
#
#   blender -b -P dev/blender/gaha3d_build.py -- <fbx> <out.blend>
#
# What it does, in order:
#   1. imports the .fbx, drops the square base plate, puts his soles on the ground (z = 0)
#   2. takes the spear out as its own object (Tripo skinned it to the arms) and makes the shaft longer
#   3. fits Rigify's basic human metarig onto Tripo's joints (Tripo's left arm hangs down to the horn at his hip,
#      but his real left arm is folded up holding the spear: that arm gets new joints), generates the rig
#   4. gives the mesh Tripo's own skin weights under Rigify's names, and new weights for the left arm
#   5. materials: "plain" (his textures, normal map) and "painted" (soft cel steps and a thin dark outline)
import bpy, bmesh, sys, os, math
from mathutils import Vector, Matrix
from mathutils.geometry import intersect_point_line

ARGS = sys.argv[sys.argv.index('--') + 1:]
FBX, OUT = ARGS[0], os.path.abspath(ARGS[1])

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.preferences.addon_enable(module='rigify')
bpy.ops.import_scene.fbx(filepath=FBX)
old_arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
body = next(o for o in bpy.data.objects if o.type == 'MESH')
body.name = 'gaha'
J = {b.name.split(':')[-1]: (b.head_local.copy(), b.tail_local.copy()) for b in old_arm.data.bones}  # Tripo's joints

# ---------------------------------------------------------------- 1. base plate off, soles on the ground
def loose_parts(me):
    bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
    seen, parts = set(), []
    for v in bm.verts:
        if v.index in seen: continue
        stack, ids = [v], []
        seen.add(v.index)
        while stack:
            x = stack.pop(); ids.append(x.index)
            for e in x.link_edges:
                o = e.other_vert(x)
                if o.index not in seen: seen.add(o.index); stack.append(o)
        parts.append(ids)
    bm.free()
    return sorted(parts, key=len, reverse=True)

me = body.data
# the mesh is in its rest shape already (Tripo's rest pose is the modelled pose); take it off the old armature
body.parent = None
for m in list(body.modifiers): body.modifiers.remove(m)
parts = loose_parts(me)
plate = [p for p in parts if max(me.vertices[i].co.z for i in p) < 0.06]
GROUND = max(me.vertices[i].co.z for p in plate for i in p) if plate else 0.0
bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
bmesh.ops.delete(bm, geom=[bm.verts[i] for p in plate for i in p], context='VERTS')
bm.to_mesh(me); bm.free()
me.transform(Matrix.Translation((0, 0, -GROUND)))
J = {k: (h - Vector((0, 0, GROUND)), t - Vector((0, 0, GROUND))) for k, (h, t) in J.items()}
bpy.data.objects.remove(old_arm)
print('ground was', round(GROUND, 3), 'plate parts', len(plate))

# ---------------------------------------------------------------- 2. the spear
parts = loose_parts(me)
def extent(p):
    pts = [me.vertices[i].co for i in p]
    return max((pts[a] - pts[b]).length for a in range(0, len(pts), 9) for b in range(0, len(pts), 9))
spear_ids = max(parts[1:4], key=extent)   # the longest loose piece
for p in parts[:5]:
    pts_ = [me.vertices[i].co for i in p]
    print('PIECE', len(p), round(extent(p), 3), [round(min(q[k] for q in pts_), 2) for k in range(3)], [round(max(q[k] for q in pts_), 2) for k in range(3)])
bpy.ops.object.select_all(action='DESELECT')
for el in (*me.vertices, *me.edges, *me.polygons): el.select = False   # (faces stay selected otherwise)
ids_ = set(spear_ids)
for i in spear_ids: me.vertices[i].select = True
for e in me.edges: e.select = e.vertices[0] in ids_
for f in me.polygons: f.select = all(i in ids_ for i in f.vertices)
bpy.context.view_layer.objects.active = body
body.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.separate(type='SELECTED')
bpy.ops.object.mode_set(mode='OBJECT')
spear = next(o for o in bpy.context.selected_objects if o != body)
spear.name = 'spear'
spear.vertex_groups.clear()
# its axis: from the butt (the ball, in front, low) to the blade (behind, high)
pts = [v.co.copy() for v in spear.data.vertices]
a, b = max(((p, q) for p in pts[::5] for q in pts[::5]), key=lambda t: (t[0] - t[1]).length)
butt, tip = (a, b) if a.z < b.z else (b, a)
L = (tip - butt).length
print('butt', tuple(round(c, 3) for c in butt), 'tip', tuple(round(c, 3) for c in tip))
axis = (tip - butt).normalized()
# a longer shaft (his drawings: the spear is longer than he is tall; Tripo's is shorter than him): only the plain middle
# of the shaft stretches, the ball, the feather tuft and the blade keep their size
STRETCH = 0.42 * L
for v in spear.data.vertices:
    t = (v.co - butt).dot(axis) / L
    s = min(max((t - 0.14) / (0.50 - 0.14), 0.0), 1.0)
    v.co += axis * STRETCH * s
L2 = L + STRETCH
# the spear's own frame: origin at the butt, +Y along the shaft (so poses can say "the spear points this way")
up = Vector((0, 0, 1))
x_ax = axis.cross(up).normalized(); z_ax = x_ax.cross(axis).normalized()
frame = Matrix((x_ax, axis, z_ax)).transposed().to_4x4(); frame.translation = butt
spear.data.transform(frame.inverted())
spear.matrix_world = frame
SPEAR_REST = frame.copy()
print('spear length', round(L, 3), '->', round(L2, 3))

# ---------------------------------------------------------------- 3. the rig
# his real left fist: the body vertices round the shaft, in front of his left shoulder
fist_pts = [body.matrix_world @ v.co for v in me.vertices]
def near_shaft(p):
    q, t = intersect_point_line(p, butt, tip)
    return (p - q).length < 0.045 and 0.05 < t < 0.45
grip = [p for p in fist_pts if near_shaft(p) and p.x > 0.05]
FIST = sum(grip, Vector()) / max(len(grip), 1)
# his real left elbow: the lowest part of the upper arm's skin (Tripo's elbow sits halfway up the folded arm,
# which left a forearm a third as long as the right one)
old_idx = {g.name.split(':')[-1]: g.index for g in body.vertex_groups}
ua = [v.co for v in me.vertices for x in v.groups if x.group == old_idx['LeftArm'] and x.weight > 0.5]
zlow = min(p.z for p in ua)
low = [p for p in ua if p.z < zlow + 0.03]
ELBOW = sum(low, Vector()) / len(low)
print('left elbow', tuple(round(c, 3) for c in ELBOW), 'was', tuple(round(c, 3) for c in J['LeftForeArm'][0]))
WRIST = FIST + (ELBOW - FIST).normalized() * 0.035
print('left fist', tuple(round(c, 3) for c in FIST), 'from', len(grip), 'points')

bpy.ops.object.armature_basic_human_metarig_add()
meta = bpy.context.object
bpy.ops.object.mode_set(mode='EDIT')
eb = meta.data.edit_bones
for n in ['breast.L', 'breast.R', 'pelvis.L', 'pelvis.R']:
    eb.remove(eb[n])
def put(name, h, t):
    eb[name].head = h; eb[name].tail = t
H = lambda n: J[n][0]
T = lambda n: J[n][1]
mid_neck = (H('Neck') + H('Head')) / 2
put('spine', H('Hips'), H('Spine')); put('spine.001', H('Spine'), H('Spine1')); put('spine.002', H('Spine1'), H('Spine2'))
put('spine.003', H('Spine2'), H('Neck')); put('spine.004', H('Neck'), mid_neck); put('spine.005', mid_neck, H('Head'))
put('spine.006', H('Head'), T('Head'))
for s, m in [('L', 'Left'), ('R', 'Right')]:
    put('thigh.' + s, H(m + 'UpLeg'), H(m + 'Leg')); put('shin.' + s, H(m + 'Leg'), H(m + 'Foot'))
    put('foot.' + s, H(m + 'Foot'), H(m + 'ToeBase')); put('toe.' + s, H(m + 'ToeBase'), T(m + 'Toe_End'))
    f = H(m + 'Foot'); side = 1 if s == 'L' else -1
    put('heel.02.' + s, Vector((f.x - 0.03 * side, f.y + 0.03, 0)), Vector((f.x + 0.03 * side, f.y + 0.03, 0)))
    put('shoulder.' + s, H(m + 'Shoulder'), H(m + 'Arm'))
put('upper_arm.R', H('RightArm'), H('RightForeArm')); put('forearm.R', H('RightForeArm'), H('RightHand'))
put('hand.R', H('RightHand'), H('RightHand') + (H('RightHand') - H('RightForeArm')).normalized() * 0.06)
# the left arm folded up to the spear (his real arm, not Tripo's)
put('upper_arm.L', H('LeftArm'), ELBOW); put('forearm.L', ELBOW, WRIST); put('hand.L', WRIST, WRIST + (WRIST - ELBOW).normalized() * 0.06)
# rolls: each limb bends round its own X axis (Rigify's rule): Z lies in the plane of the bend
for s in ['L', 'R']:
    for chain in [('upper_arm.', 'forearm.', 'hand.'), ('thigh.', 'shin.', 'foot.')]:
        a0, a1, a2 = (eb[c + s] for c in chain)
        hinge = (a0.tail - a0.head).cross(a1.tail - a1.head)
        if hinge.length < 1e-6: hinge = Vector((1, 0, 0))
        for bone in (a0, a1):
            y = (bone.tail - bone.head).normalized()
            bone.align_roll(hinge.normalized().cross(y))
bpy.ops.object.mode_set(mode='POSE')
for n in ['upper_arm.L', 'upper_arm.R', 'thigh.L', 'thigh.R']:
    meta.pose.bones[n].rigify_parameters.segments = 1   # one deform bone per limb part (Tripo's weights are per part)
bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.pose.rigify_generate()
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE' and o != meta)
rig.name = 'rig'
meta.hide_render = True; meta.hide_viewport = True
print('rig bones', len(rig.data.bones))

# ---------------------------------------------------------------- 4. skin weights under Rigify's names
NAME = {'Hips': 'DEF-spine', 'Spine': 'DEF-spine.001', 'Spine1': 'DEF-spine.002', 'Spine2': 'DEF-spine.003',
        'Neck': 'DEF-spine.004', 'Head': 'DEF-spine.006', 'HeadTop_End': 'DEF-spine.006'}
for s, m in [('L', 'Left'), ('R', 'Right')]:
    NAME.update({m + 'Shoulder': 'DEF-shoulder.' + s, m + 'Arm': 'DEF-upper_arm.' + s, m + 'ForeArm': 'DEF-forearm.' + s,
                 m + 'Hand': 'DEF-hand.' + s, m + 'UpLeg': 'DEF-thigh.' + s, m + 'Leg': 'DEF-shin.' + s,
                 m + 'Foot': 'DEF-foot.' + s, m + 'ToeBase': 'DEF-toe.' + s, m + 'Toe_End': 'DEF-toe.' + s})
# Tripo's left forearm and hand hang down to the horn at his hip: those weights belong to the hips
for m in ['LeftForeArm', 'LeftHand']: NAME[m] = 'DEF-spine'
def target(n):
    n = n.split(':')[-1]
    if n in NAME: return NAME[n]
    for f in ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']:
        if f in n: return 'DEF-spine' if n.startswith('Left') else 'DEF-hand.R'
    return None
old = {g.index: g.name for g in body.vertex_groups}
w = [dict() for _ in me.vertices]
for v in me.vertices:
    for g in v.groups:
        t = target(old[g.group])
        if t: w[v.index][t] = w[v.index].get(t, 0) + g.weight
# the horn at his left hip (a loose piece Tripo tied to the hanging arm): it rides on the hips as one piece
parts = loose_parts(me)
for p in parts[1:]:
    c = sum((me.vertices[i].co for i in p), Vector()) / len(p)
    if c.x > 0.1 and c.z < 0.5:
        for i in p: w[i] = {'DEF-spine': 1.0}
        print('horn piece', len(p), 'verts on the hips')
# the real left arm: weights by distance to its three bones, near the arm only
SEG = {'DEF-upper_arm.L': (H('LeftArm'), ELBOW), 'DEF-forearm.L': (ELBOW, WRIST), 'DEF-hand.L': (WRIST, FIST + (FIST - WRIST) * 1.2)}
def seg_dist(p, a, b):
    q, t = intersect_point_line(p, a, b)
    t = min(max(t, 0), 1)
    return (p - (a + (b - a) * t)).length
n_arm = 0
for v in me.vertices:
    d = {k: seg_dist(v.co, a, b) for k, (a, b) in SEG.items()}
    if min(d['DEF-forearm.L'], d['DEF-hand.L']) < 0.042:
        raw = {k: 1 / (x + 0.004) ** 4 for k, x in d.items()}
        s = sum(raw.values())
        w[v.index] = {k: x / s for k, x in raw.items() if x / s > 0.02}
        n_arm += 1
print('left arm verts reweighted', n_arm)
for g in list(body.vertex_groups): body.vertex_groups.remove(g)
for v in me.vertices:
    tot = sum(w[v.index].values()) or 1
    if not w[v.index]: w[v.index] = {'DEF-spine': 1.0}; tot = 1
    for k, x in w[v.index].items():
        g = body.vertex_groups.get(k) or body.vertex_groups.new(name=k)
        g.add([v.index], x / tot, 'REPLACE')
mod = body.modifiers.new('rig', 'ARMATURE'); mod.object = rig
body.parent = rig
# the spear follows a bone of its own, added to the rig: "spear" (poses place it; hands hold it)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='EDIT')
sb = rig.data.edit_bones.new('spear')
sb.head = SPEAR_REST.translation; sb.tail = SPEAR_REST.translation + SPEAR_REST.col[1].to_3d() * 0.3
sb.align_roll(SPEAR_REST.col[2].to_3d())
sb.parent = rig.data.edit_bones['root']
bpy.ops.object.mode_set(mode='OBJECT')
spear.parent = rig; spear.parent_type = 'BONE'; spear.parent_bone = 'spear'
spear.matrix_world = SPEAR_REST
rig['spear_len'] = L2
rig['fist_L'] = list(FIST)

# ---------------------------------------------------------------- 5. the two looks
src = body.data.materials[0]
for o in (body, spear):
    o.data.materials.clear(); o.data.materials.append(src)
src.name = 'plain'
nodes = src.node_tree.nodes
tex = next(n for n in nodes if n.type == 'TEX_IMAGE' and n.image and 'tripo_image' in n.image.name and n.outputs['Color'].links
           and any(l.to_socket.name == 'Base Color' for l in n.outputs['Color'].links))
nmap = next(n for n in nodes if n.type == 'NORMAL_MAP')
bsdf = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')
# Tripo's metallic map makes his skin and feathers look like brass under a warm light: none of him is metal
for inp in ('Metallic',):
    for l in list(bsdf.inputs[inp].links): src.node_tree.links.remove(l)
    bsdf.inputs[inp].default_value = 0.0

painted = src.copy(); painted.name = 'painted'
pn, pl = painted.node_tree.nodes, painted.node_tree.links
ptex = next(n for n in pn if n.type == 'TEX_IMAGE' and n.image == tex.image)
pnm = next(n for n in pn if n.type == 'NORMAL_MAP')
out = next(n for n in pn if n.type == 'OUTPUT_MATERIAL')
for n in list(pn):
    if n.type == 'BSDF_PRINCIPLED': pn.remove(n)
dif = pn.new('ShaderNodeBsdfDiffuse'); dif.inputs['Color'].default_value = (1, 1, 1, 1)
pl.new(pnm.outputs['Normal'], dif.inputs['Normal'])
s2r = pn.new('ShaderNodeShaderToRGB'); pl.new(dif.outputs['BSDF'], s2r.inputs['Shader'])
# soft cel: three steps of light with soft edges, light colour kept
ramp = pn.new('ShaderNodeValToRGB')
cr = ramp.color_ramp; cr.interpolation = 'EASE'
cr.elements[0].position = 0.0; cr.elements[0].color = (0.42, 0.36, 0.40, 1)
cr.elements[1].position = 0.30; cr.elements[1].color = (0.70, 0.62, 0.62, 1)
e = cr.elements.new(0.20); e.color = (0.42, 0.36, 0.40, 1)
e = cr.elements.new(0.55); e.color = (0.98, 0.94, 0.90, 1)
e = cr.elements.new(0.44); e.color = (0.70, 0.62, 0.62, 1)
bw = pn.new('ShaderNodeRGBToBW'); pl.new(s2r.outputs['Color'], bw.inputs['Color'])
mul = pn.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs['Factor'].default_value = 1.0
pl.new(ptex.outputs['Color'], mul.inputs[6]); pl.new(ramp.outputs['Color'], mul.inputs[7])
pl.new(bw.outputs['Val'], ramp.inputs['Fac'])
# the light's colour (warm fire, cool bounce) tints the steps a little, as a painter would
tint = pn.new('ShaderNodeMix'); tint.data_type = 'RGBA'; tint.blend_type = 'MULTIPLY'; tint.inputs['Factor'].default_value = 0.35
pl.new(mul.outputs[2], tint.inputs[6]); pl.new(s2r.outputs['Color'], tint.inputs[7])
sat = pn.new('ShaderNodeHueSaturation'); sat.inputs['Saturation'].default_value = 1.18; sat.inputs['Value'].default_value = 1.12
pl.new(tint.outputs[2], sat.inputs['Color'])
em = pn.new('ShaderNodeEmission'); pl.new(sat.outputs['Color'], em.inputs['Color'])
pl.new(em.outputs['Emission'], out.inputs['Surface'])
# the thin dark outline: an inverted hull (a slightly bigger copy, seen only from inside)
line = bpy.data.materials.new('outline')
line.use_nodes = True
ln = line.node_tree.nodes
for n in list(ln):
    if n.type != 'OUTPUT_MATERIAL': ln.remove(n)
le = ln.new('ShaderNodeEmission'); le.inputs['Color'].default_value = (0.035, 0.018, 0.010, 1)
line.node_tree.links.new(le.outputs['Emission'], next(n for n in ln if n.type == 'OUTPUT_MATERIAL').inputs['Surface'])
line.use_backface_culling = True
for o in (body, spear):
    o.data.materials.append(line)
    sol = o.modifiers.new('outline', 'SOLIDIFY')
    sol.thickness = -0.0045 if o == body else -0.003
    sol.use_flip_normals = True
    sol.material_offset = 1
    sol.use_rim = False
    sol.show_render = False   # on only for the painted look

# the camera-space normal, for the game's fighter light (a normal map like make_normals.py's, but true)
nrm = bpy.data.materials.new('normal')
nrm.use_nodes = True
nn, nlk = nrm.node_tree.nodes, nrm.node_tree.links
for n in list(nn):
    if n.type != 'OUTPUT_MATERIAL': nn.remove(n)
ntex = nn.new('ShaderNodeTexImage'); ntex.image = pnm.inputs['Color'].links[0].from_node.image
ntex.image.colorspace_settings.name = 'Non-Color'
nm2 = nn.new('ShaderNodeNormalMap'); nlk.new(ntex.outputs['Color'], nm2.inputs['Color'])
# the WORLD-space normal, as colour = n * 0.5 + 0.5; dev/tools/make_gaha3d.py turns it to the screen's axes with the
# game camera's known right / up / toward-us directions (easy to check, unlike a camera-space transform in the shader)
mad = nn.new('ShaderNodeVectorMath'); mad.operation = 'MULTIPLY_ADD'
mad.inputs[1].default_value = (0.5, 0.5, 0.5); mad.inputs[2].default_value = (0.5, 0.5, 0.5)
nlk.new(nm2.outputs['Normal'], mad.inputs[0])
ne = nn.new('ShaderNodeEmission'); nlk.new(mad.outputs['Vector'], ne.inputs['Color'])
nlk.new(ne.outputs['Emission'], next(n for n in nn if n.type == 'OUTPUT_MATERIAL').inputs['Surface'])

for m in (src, painted, line, nrm): m.use_fake_user = True   # kept in the file even while no object wears them
bpy.ops.wm.save_as_mainfile(filepath=OUT)
print('SAVED', OUT)
