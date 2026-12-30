"""방(책장·벽·바닥)을 모델링하고 빛을 구워 room.glb + 라이트맵으로 내보낸다: python room.py <출력 폴더>
단위와 위치는 client/three/stage.ts, shelf.ts와 같다 (여기서는 z가 위, -y가 앞)."""
import sys, numpy as np
from kit import *
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
COLS, ROWS, CW, CH, T, DEP = 5, 5, 1.78, 2.06, .16, 1.5
W, H = COLS * CW + T * 2, ROWS * CH + T; FL = -5.2; Y = 22; CZ = FL + H / 2 + .35  # 받침대 높이만큼 올린다
s = reset(); s.view_settings.view_transform = 'Standard'; s.view_settings.exposure = 0
groups = {}
def add(g, o): groups.setdefault(g, []).append(o); return o
wh = mat('#c9c9c9', .8); blue = mat('#2a5fcc', .6); yel = mat('#d9962a', .9); wood = mat('#8a5a34', .7); dark = mat('#4a2c1a', .7); cream = mat('#efe6d2', .7)
B = lambda g, sx, sy, sz, x, y, z, m, r=.025: add(g, box(sx, sy, sz, m, (x, Y + y, z), r=r, seg=2))
top, bot = CZ + H / 2, CZ - H / 2
# 책장: 옆판, 선반, 뒤판, 세로 홈 장식, 받침, 처마
B('shelf', W, .08, H, 0, DEP, CZ, blue, 0)
for x in (-1, 1):
    B('shelf', T, DEP + .06, H, x * (W / 2 - T / 2), DEP / 2, CZ, blue); B('shelf', .42, .12, H + .02, x * (W / 2 + .1), -.02, CZ, blue, .03)
    for k in (-1, 0, 1): B('shelf', .045, .05, H - .9, x * (W / 2 + .1) + k * .1, -.085, CZ, blue, .02)
    B('shelf', .5, .2, .34, x * (W / 2 + .1), -.04, bot + .15, blue, .03); B('shelf', .5, .2, .3, x * (W / 2 + .1), -.04, top - .16, blue, .03)
for r in range(ROWS + 1):
    z = top - T / 2 - r * CH; B('shelf', W - T * 2, DEP, T, 0, DEP / 2, z, blue, .02); B('shelf', W - T * 2, .05, T + .07, 0, -.01, z - .03, blue, .015)
B('shelf', W + .72, DEP + .3, .35, 0, DEP / 2 - .13, bot - .17, blue, .04)
for i, (e, h) in enumerate(((.62, .14), (.8, .12), (1.02, .16))): B('shelf', W + e, DEP + e / 2, h, 0, DEP / 2 - e / 4 + .02, top + .07 + (0, .13, .27)[i], blue, .04)
# 벽: 위는 회벽, 아래는 나무 패널
yw = DEP + .42
add('wall', plane(60, 24, yel, (0, Y + yw, FL + 12), (90, 0, 0)))
B('panel', 60, .12, 4.0, 0, yw - .06, FL + 2.0, cream, 0); B('panel', 60, .3, .16, 0, yw - .14, FL + 4.05, cream, .04); B('panel', 60, .24, .5, 0, yw - .12, FL + .25, cream, .04)
for i in range(-8, 9):
    x = i * 3.1 + 1.55
    if abs(x) < 4: continue
    for sx, sz, dx, dz in ((2.5, .09, 0, 1.35), (2.5, .09, 0, -1.35), (.09, 2.79, 1.25, 0), (.09, 2.79, -1.25, 0)): B('panel', sx, .09, sz, x + dx, yw - .15, FL + 2.25 + dz, cream, .02)
add('floor', plane(60, 60, wood, (0, Y - 24, FL)))
# 벽 액자
for x, z, w, h in ((-8.7, 1.9, 2.6, 3.555), (8.7, 1.9, 2.6, 3.555)):
    for sx, sz, dx, dz in ((w + .3, .15, 0, h / 2 + .075), (w + .3, .15, 0, -h / 2 - .075), (.15, h, w / 2 + .075, 0), (.15, h, -w / 2 - .075, 0)): B('frame', sx, .16, sz, x + dx, yw - .09, z + dz, dark, .03)
# 구울 때만 쓰는 빛: 선반마다 따뜻한 LED, 천장 조명, 앞쪽 은은한 빛
em = mat('#ffcf8a', emit=26)
for r in range(ROWS): z = top - T - r * CH - .025; led = box(W - T * 2 - .3, .05, .02, em, (0, Y + .12, z), r=0)
sp = lambda x, y, p, sz=95: light('SPOT', (x, y, 10.5), p, '#ffe0b4', .5, (x * .96, Y + yw, 0), sz, .8)
sp(-8.7, Y - 3.2, 1500, 60); sp(8.7, Y - 3.2, 1500, 60); sp(0, Y - 7, 5200, 74)
light('AREA', (0, 2, 11), 4600, '#ffedd0', 9, (0, 0, FL)); light('AREA', (-6, Y - 13, 7), 2900, '#fff0dc', 8, (0, Y, 0)); sky(color='#ffe8cc', strength=.34)
tb = cyl(6.3, .3, wood, (0, 0, -.15), bev=0); leg = cyl(.6, 5, dark, (0, 0, -2.7), bev=0)
# 합치고, UV 두 장(무늬용 / 라이트맵용) 만들기
SCALE = {'shelf': 3.2, 'wall': 9, 'panel': 6, 'floor': 7, 'frame': 2, 'art': 1}
final = {}
for g, os_ in groups.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in os_: o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o = bpy.context.object; o.name = g; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    me = o.data
    while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
    u = me.uv_layers.new(name='UVMap'); 
    if g == 'art':
        for p in me.polygons:
            c = [me.vertices[v].co for v in p.vertices]; x0, x1 = min(v.x for v in c), max(v.x for v in c); z0, z1 = min(v.z for v in c), max(v.z for v in c)
            for l in p.loop_indices: v = me.vertices[me.loops[l].vertex_index].co; u.data[l].uv = ((v.x - x0) / (x1 - x0), (v.z - z0) / (z1 - z0))
    else:
        for p in me.polygons:
            n = [abs(a) for a in p.normal]; k = n.index(max(n)); sz = p.loop_indices
            e = [me.vertices[v].co for v in p.vertices]; ext = [max(v[i] for v in e) - min(v[i] for v in e) for i in range(3)]
            for l in sz:
                v = me.vertices[me.loops[l].vertex_index].co; a, b = [(v.y, v.z), (v.x, v.z), (v.x, v.y)][k]
                ea, eb = [(1, 2), (0, 2), (0, 1)][k]
                if g in ('shelf', 'frame') and ext[ea] > ext[eb]: a, b = b, a  # 나뭇결은 긴 쪽으로
                u.data[l].uv = (a / SCALE[g], b / SCALE[g])
    me.uv_layers.new(name='Light'); me.uv_layers.active_index = 1
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.004, area_weight=0) if g not in ('wall', 'floor') else bpy.ops.uv.reset(); bpy.ops.object.mode_set(mode='OBJECT'); final[g] = o
s.cycles.samples = int(sys.argv[2]) if len(sys.argv) > 2 else 200; s.render.bake.use_pass_direct = s.render.bake.use_pass_indirect = True; s.render.bake.use_pass_color = False; s.render.bake.margin = 6
MAXV = 2.0
for g, res in (('shelf', 2048), ('wall', 512), ('floor', 768), ('panel', 1024), ('frame', 256)):
    o = final[g]; im = D.images.new('L' + g, res, res, float_buffer=True); 
    for ms in o.material_slots:
        n = ms.material.node_tree.nodes; t = n.new('ShaderNodeTexImage'); t.image = im; uvn = n.new('ShaderNodeUVMap'); uvn.uv_map = 'Light'; ms.material.node_tree.links.new(uvn.outputs[0], t.inputs[0]); n.active = t
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='DIFFUSE')
    a = np.empty(res * res * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(res, res, 4)[::-1, :, :3]
    print('LM', g, a.mean(), np.percentile(a, 99)); 
    from PIL import ImageFilter
    e = np.clip(a / MAXV, 0, 1) ** (1 / 2.2); p = Image.fromarray((e * 255 + np.random.rand(*e.shape) * .99).astype('uint8')).filter(ImageFilter.MedianFilter(3)); p = p.filter(ImageFilter.GaussianBlur(.6 if g in ('shelf', 'panel', 'frame') else 2.5)); p.save(f'{OUT}/light_{g}.webp', quality=88)
bpy.ops.object.select_all(action='DESELECT')
for o in final.values(): o.data.materials.clear(); o.select_set(True)
bpy.ops.export_scene.gltf(filepath=f'{OUT}/room.glb', use_selection=True, export_format='GLB', export_materials='NONE', export_normals=True, export_yup=True)
