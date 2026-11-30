# Look at Suleiman's Tripo model of Gaha (roadmap 6.102): sizes, parts, materials, pose.
# blender -b -P dev/blender/gaha3d_inspect.py -- <fbx>
import bpy, sys, os
from mathutils import Vector
fbx = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=fbx)
for ob in bpy.data.objects:
    print('OBJ', ob.name, ob.type, 'loc', tuple(round(v, 3) for v in ob.location), 'rot', tuple(round(v, 3) for v in ob.rotation_euler), 'scale', tuple(round(v, 3) for v in ob.scale), 'parent', ob.parent and ob.parent.name)
    if ob.type == 'MESH':
        me = ob.data
        ws = [ob.matrix_world @ v.co for v in me.vertices]
        lo = Vector((min(p[i] for p in ws) for i in range(3))); hi = Vector((max(p[i] for p in ws) for i in range(3)))
        print('  verts', len(me.vertices), 'faces', len(me.polygons), 'bbox', tuple(round(v, 3) for v in lo), tuple(round(v, 3) for v in hi))
        print('  materials', [m.name for m in me.materials], 'uv', [u.name for u in me.uv_layers])
        import bmesh
        bm = bmesh.new(); bm.from_mesh(me)
        # loose parts
        seen = set(); parts = []
        for v in bm.verts:
            if v.index in seen: continue
            stack = [v]; seen.add(v.index); n = 0; pts = []
            while stack:
                x = stack.pop(); n += 1; pts.append(ob.matrix_world @ x.co)
                for e in x.link_edges:
                    o = e.other_vert(x)
                    if o.index not in seen: seen.add(o.index); stack.append(o)
            lo2 = [round(min(p[i] for p in pts), 3) for i in range(3)]; hi2 = [round(max(p[i] for p in pts), 3) for i in range(3)]
            parts.append((n, lo2, hi2))
        parts.sort(reverse=True)
        print('  loose parts', len(parts))
        for p in parts[:12]: print('   ', p)
        nm = sum(1 for e in bm.edges if not e.is_manifold); print('  non-manifold edges', nm)
for m in bpy.data.materials:
    if m.use_nodes:
        print('MAT', m.name, [(n.type, getattr(getattr(n, 'image', None), 'name', None)) for n in m.node_tree.nodes])
