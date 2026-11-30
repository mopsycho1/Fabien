# Four plain views of the Tripo Gaha (front, three-quarter, side, back) for the contact sheet (6.102).
# blender -b -P dev/blender/gaha3d_preview.py -- <fbx> <out dir>
import bpy, sys, os, math
from mathutils import Vector, Matrix
a = sys.argv[sys.argv.index('--') + 1:]
fbx, out = a[0], a[1]
os.makedirs(out, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=fbx)
arm = next((o for o in bpy.data.objects if o.type == 'ARMATURE'), None)
if arm:
    print('BONES', len(arm.data.bones))
    for b in arm.data.bones:
        print('  B', b.name, 'parent', b.parent and b.parent.name, 'head', tuple(round(v, 3) for v in b.head_local), 'tail', tuple(round(v, 3) for v in b.tail_local))
    me = next(o for o in bpy.data.objects if o.type == 'MESH')
    print('VGROUPS', len(me.vertex_groups), [g.name for g in me.vertex_groups][:10])
sc = bpy.context.scene
try: sc.render.engine = 'BLENDER_EEVEE_NEXT'
except TypeError:
    try: sc.render.engine = 'BLENDER_EEVEE'
    except TypeError as e: print(e)
sc.render.resolution_x = 600; sc.render.resolution_y = 800
sc.render.film_transparent = True
sc.view_settings.view_transform = 'Standard'
w = bpy.data.worlds.new('w'); w.use_nodes = True
next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND').inputs['Strength'].default_value = 1.0
sc.world = w
ld = bpy.data.lights.new('sun', 'SUN'); ld.energy = 3
lo = bpy.data.objects.new('sun', ld); lo.rotation_euler = (math.radians(50), 0, math.radians(30)); sc.collection.objects.link(lo)
cd = bpy.data.cameras.new('c'); cd.type = 'ORTHO'; cd.ortho_scale = 1.15
cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam
for name, ang in [('front', 0), ('threeq', 45), ('side', 90), ('back', 180)]:
    t = math.radians(ang)
    d = Vector((math.sin(t), -math.cos(t), 0))   # Blender front is -Y
    cam.location = Vector((0, 0, 0.5)) + d * 5
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(out, name + '.png')
    bpy.ops.render.render(write_still=True)
