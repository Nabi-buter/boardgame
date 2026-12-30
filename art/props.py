"""받아 둔 소품을 가볍게 줄여 props.glb 하나로 묶는다: python props.py <출력 폴더>"""
import sys
from kit import *
reset(); OUT = sys.argv[1]
P = {'potted_plant_02': (1.35, 3000), 'potted_plant_04': (1.3, 3500), 'book_encyclopedia_set_01': (1.35, 2200), 'mantel_clock_01': (1.3, 2500), 'ceramic_vase_01': (1.35, 1500), 'horse_statue_01': (1.4, 3500), 'Camera_01': (.95, 2500), 'potted_plant_01': (5.2, 6000), 'wooden_stool_01': (3.3, 1200)}
keep = []
for k, (size, faces) in P.items():
    e = model(k, size=size); bpy.context.view_layer.update(); ms = [o for o in e.children_recursive if o.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in ms: o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    if len(ms) > 1: bpy.ops.object.join()
    o = bpy.context.object
    if o.data.shape_keys: o.shape_key_clear()
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); n = len(o.data.polygons)
    if n > faces: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = faces / n; bpy.ops.object.modifier_apply(modifier='d')
    o.name = k; o.data.name = k; keep.append(o); print('PROP', k, n, len(o.data.polygons), [tuple(round(v, 2) for v in o.dimensions)])
os.makedirs(f'{OUT}/props', exist_ok=True)
for o in keep:  # 그림은 재질마다 색 한 장만 따로 저장한다 (투명도가 있으면 함께)
    for k, sl in enumerate(o.material_slots):
        m = sl.material; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        def src(inp, depth=0):
            for l in inp.links:
                if l.from_node.type == 'TEX_IMAGE': return l.from_node.image
                if depth < 4:
                    for q in l.from_node.inputs:
                        r = src(q, depth + 1)
                        if r: return r
        c, a = src(b.inputs['Base Color']), src(b.inputs['Alpha']); m.name = f'{o.name}_{k}'
        if not c: print('색 없음', m.name); continue
        def pil(im):
            import numpy as np
            v = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(v); return Image.fromarray((v.reshape(im.size[1], im.size[0], 4)[::-1] * 255).astype('uint8'))
        p = pil(c)
        if a is None: p = p.convert('RGB')
        elif a != c: q = pil(a).resize(p.size); p.putalpha(q.split()[0])
        print('TEX', m.name, c.name, a and a.name); p.resize((512, 512), Image.LANCZOS).save(f'{OUT}/props/{m.name}.webp', quality=80, method=6)
bpy.ops.object.select_all(action='DESELECT')
for o in keep: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=f'{OUT}/props.glb', use_selection=True, export_format='GLB', export_image_format='NONE', export_yup=True)
