"""표지 장면을 만드는 도구 모음 (Blender 5, Cycles)"""
import bpy, math, os, random
from mathutils import Vector, Matrix, Euler
from PIL import Image, ImageDraw, ImageFont
PH = os.environ['PH']; TMP = os.environ.get('ART_TMP', '/tmp'); FONT = os.environ['ART_FONT']
D = bpy.data
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.use_denoising = True; s.cycles.denoiser = 'OPENIMAGEDENOISE'
    s.view_settings.view_transform = 'Khronos PBR Neutral'; s.view_settings.exposure = .25
    s.cycles.max_bounces = 8; s.cycles.caustics_reflective = False; s.cycles.use_adaptive_sampling = True; s.cycles.sample_clamp_indirect = 6
    s.world = D.worlds.new('w'); return s
def rgb(h, a=1):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (a,)
def sky(hdr=None, strength=1, rot=0, color=None):
    """color를 주면 카메라에는 그 색만 보이고 조명은 hdr로 한다"""
    w = bpy.context.scene.world; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links; n.clear()
    out = n.new('ShaderNodeOutputWorld'); bg = n.new('ShaderNodeBackground'); bg.inputs[1].default_value = strength
    if hdr:
        e = n.new('ShaderNodeTexEnvironment'); e.image = D.images.load(f'{PH}/hdr/{hdr}.hdr'); m = n.new('ShaderNodeMapping'); c = n.new('ShaderNodeTexCoord')
        m.inputs['Rotation'].default_value[2] = math.radians(rot); l.new(c.outputs['Generated'], m.inputs[0]); l.new(m.outputs[0], e.inputs[0]); l.new(e.outputs[0], bg.inputs[0])
    elif color: bg.inputs[0].default_value = rgb(color)
    if hdr and color:
        lp = n.new('ShaderNodeLightPath'); mx = n.new('ShaderNodeMixShader'); b2 = n.new('ShaderNodeBackground'); b2.inputs[0].default_value = rgb(color)
        l.new(lp.outputs['Is Camera Ray'], mx.inputs[0]); l.new(bg.outputs[0], mx.inputs[1]); l.new(b2.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], out.inputs[0])
    else: l.new(bg.outputs[0], out.inputs[0])
def mat(color='#ffffff', rough=.45, metal=0, coat=0, trans=0, sss=0, emit=0, tex=None, scale=1, img=None, tint=None, bump=1, ior=1.45, sheen=0, noise=0):
    m = D.materials.new('m'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']; I = b.inputs
    I['Base Color'].default_value = rgb(color); I['Roughness'].default_value = rough; I['Metallic'].default_value = metal; I['Coat Weight'].default_value = coat; I['Coat Roughness'].default_value = .08
    I['Transmission Weight'].default_value = trans; I['IOR'].default_value = ior; I['Subsurface Weight'].default_value = sss; I['Subsurface Radius'].default_value = (.3, .15, .1); I['Subsurface Scale'].default_value = .15; I['Sheen Weight'].default_value = sheen
    if emit: I['Emission Color'].default_value = rgb(color); I['Emission Strength'].default_value = emit
    if tex or img:
        c = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale,) * 3; l.new(c.outputs['UV' if img else 'Object'], mp.inputs[0])
        def T(p, nc=False):
            t = n.new('ShaderNodeTexImage'); t.image = D.images.load(p, check_existing=True)
            if nc: t.image.colorspace_settings.name = 'Non-Color'
            if tex: t.projection = 'BOX'; t.projection_blend = .2
            l.new(mp.outputs[0], t.inputs[0]); return t
        d = T(img or f'{PH}/tex/{tex}_diff.jpg'); o = d.outputs[0]
        if tint:
            h = n.new('ShaderNodeRGBToBW'); mr = n.new('ShaderNodeMapRange'); mr.inputs[3].default_value = .45; mr.inputs[4].default_value = 1.9; mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1
            l.new(o, h.inputs[0]); l.new(h.outputs[0], mr.inputs[0]); mx.inputs[6].default_value = rgb(tint); l.new(mr.outputs[0], mx.inputs[7]); o = mx.outputs[2]
        l.new(o, I['Base Color'])
        if tex:
            l.new(T(f'{PH}/tex/{tex}_rough.jpg', 1).outputs[0], I['Roughness'])
            nm = n.new('ShaderNodeNormalMap'); nm.inputs[0].default_value = bump; l.new(T(f'{PH}/tex/{tex}_nor_gl.jpg', 1).outputs[0], nm.inputs[1]); l.new(nm.outputs[0], I['Normal'])
    if noise:
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = noise; bp = n.new('ShaderNodeBump'); bp.inputs[0].default_value = .25; bp.inputs[1].default_value = .02
        c = n.new('ShaderNodeTexCoord'); l.new(c.outputs['Object'], t.inputs[0]); l.new(t.outputs[0], bp.inputs['Height']); l.new(bp.outputs[0], I['Normal'])
    return m
def rays(c1, c2, n_=14, strength=1, cx=0, cy=0):
    """뒤 배경용 햇살 무늬(빛나는 면)"""
    m = D.materials.new('rays'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.clear()
    N = lambda t: n.new('ShaderNode' + t); c = N('TexCoord'); s = N('SeparateXYZ'); l.new(c.outputs['Object'], s.inputs[0])
    def M(op, a, b=None):
        q = N('Math'); q.operation = op
        for i, v in enumerate((a, b)):
            if v is None: continue
            if isinstance(v, (int, float)): q.inputs[i].default_value = v
            else: l.new(v, q.inputs[i])
        return q.outputs[0]
    x, y = M('SUBTRACT', s.outputs[0], cx), M('SUBTRACT', s.outputs[1], cy)
    w = M('SINE', M('MULTIPLY', M('ARCTAN2', y, x), n_)); r = M('SQRT', M('ADD', M('MULTIPLY', x, x), M('MULTIPLY', y, y)))
    ramp = N('MapRange'); ramp.inputs[1].default_value = -.06; ramp.inputs[2].default_value = .06; l.new(w, ramp.inputs[0])
    mx = N('Mix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = rgb(c1); mx.inputs[7].default_value = rgb(c2); l.new(ramp.outputs[0], mx.inputs[0])
    e = N('Emission'); l.new(mx.outputs[2], e.inputs[0]); fall = N('MapRange'); fall.inputs[1].default_value = 0; fall.inputs[2].default_value = 9; fall.inputs[3].default_value = strength * 1.5; fall.inputs[4].default_value = strength * .3; l.new(r, fall.inputs[0]); l.new(fall.outputs[0], e.inputs[1])
    o = N('OutputMaterial'); l.new(e.outputs[0], o.inputs[0]); return m
def obj(me, m=None, loc=(0, 0, 0), rot=(0, 0, 0), scale=1, smooth=True):
    o = D.objects.new('o', me); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = [math.radians(a) for a in rot]
    o.scale = (scale,) * 3 if isinstance(scale, (int, float)) else scale
    if m is not None and not me.materials: me.materials.append(m)
    if smooth and me.polygons: me.shade_smooth()
    return o
def bm_mesh(fn):
    import bmesh
    b = bmesh.new(); b.loops.layers.uv.verify(); fn(bmesh, b); me = D.meshes.new('me'); b.to_mesh(me); b.free(); return me
def bevel(o, w, seg=4):
    md = o.modifiers.new('b', 'BEVEL'); md.width = w; md.segments = seg; md.limit_method = 'ANGLE'; md.harden_normals = False
    o.modifiers.new('wn', 'WEIGHTED_NORMAL'); return o
def box(sx, sy, sz, m, loc=(0, 0, 0), rot=(0, 0, 0), r=.04, seg=4):
    me = bm_mesh(lambda B, b: (B.ops.create_cube(b, size=1, calc_uvs=True), B.ops.scale(b, vec=(sx, sy, sz), verts=b.verts)))
    o = obj(me, m, loc, rot); return bevel(o, r, seg) if r else o
def ball(r, m, loc=(0, 0, 0), scale=1, rot=(0, 0, 0)): return obj(bm_mesh(lambda B, b: B.ops.create_uvsphere(b, u_segments=48, v_segments=32, radius=r)), m, loc, rot, scale)
def cyl(r, h, m, loc=(0, 0, 0), rot=(0, 0, 0), r2=None, bev=.02, seg=64):
    o = obj(bm_mesh(lambda B, b: B.ops.create_cone(b, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)), m, loc, rot); return bevel(o, bev, 3) if bev else o
def plane(sx, sy, m, loc=(0, 0, 0), rot=(0, 0, 0)):
    return obj(bm_mesh(lambda B, b: (B.ops.create_grid(b, x_segments=1, y_segments=1, size=.5, calc_uvs=True), B.ops.scale(b, vec=(sx, sy, 1), verts=b.verts))), m, loc, rot)
def lathe(pts, m, loc=(0, 0, 0), rot=(0, 0, 0), scale=1, seg=72):
    vs, fs = [], []
    for x, z in pts:
        for k in range(seg): a = k / seg * math.tau; vs.append((x * math.cos(a), x * math.sin(a), z))
    for i in range(len(pts) - 1):
        for k in range(seg): j = (k + 1) % seg; fs.append((i * seg + k, i * seg + j, (i + 1) * seg + j, (i + 1) * seg + k))
    me = D.meshes.new('l'); me.from_pydata(vs, [], fs); return obj(me, m, loc, rot, scale)
def smooth_pts(p, n=8):
    out = []
    q = [Vector(a) for a in p]
    for i in range(len(q) - 1):
        a, b, c, d = q[max(0, i - 1)], q[i], q[i + 1], q[min(len(q) - 1, i + 2)]
        for k in range(n): t = k / n; out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [q[-1]]
def tube(pts, r, m, radii=None, n=12):
    cu = D.curves.new('c', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 10; cu.use_fill_caps = True
    p = smooth_pts(pts, n); s = cu.splines.new('POLY'); s.points.add(len(p) - 1)
    for i, v in enumerate(p):
        s.points[i].co = (*v, 1)
        if radii: t = i / (len(p) - 1) * (len(radii) - 1); a = int(min(t, len(radii) - 2)); s.points[i].radius = radii[a] + (radii[a + 1] - radii[a]) * (t - a)
    s.use_smooth = True
    o = D.objects.new('t', cu); bpy.context.collection.objects.link(o); cu.materials.append(m); return o
def text(s, size, m, loc=(0, 0, 0), rot=(90, 0, 0), depth=.08, bev=.015):
    cu = D.curves.new('t', 'FONT'); cu.body = s; cu.font = D.fonts.load(FONT, check_existing=True); cu.size = size; cu.extrude = depth; cu.bevel_depth = bev; cu.bevel_resolution = 4; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    cu.materials.append(m); o = D.objects.new('t', cu); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = [math.radians(a) for a in rot]; return o
PIPS = {1: [(0, 0)], 2: [(-1, -1), (1, 1)], 3: [(-1, -1), (0, 0), (1, 1)], 4: [(-1, -1), (1, -1), (-1, 1), (1, 1)], 5: [(-1, -1), (1, -1), (0, 0), (-1, 1), (1, 1)], 6: [(-1, -1), (1, -1), (-1, 0), (1, 0), (-1, 1), (1, 1)]}
_die = {}
def die(size, loc, rot=(0, 0, 0), body=None, pip=None):
    """눈이 실제로 파인 주사위. +z=1 -z=6 +x=2 -x=5 -y=3 +y=4"""
    key = (id(body), id(pip))
    if key not in _die or _die[key] not in list(D.meshes):
        body_, pip_, red = body or mat('#fff6e2', .22, sss=.25, coat=.5), pip or mat('#10131c', .3), mat('#d5281c', .3)
        o = obj(bm_mesh(lambda B, b: B.ops.create_cube(b, size=1)), body_); md = o.modifiers.new('b', 'BEVEL'); md.width = .13; md.segments = 8
        cut = []
        for v, ax in {1: (0, 0, 1), 6: (0, 0, -1), 2: (1, 0, 0), 5: (-1, 0, 0), 3: (0, -1, 0), 4: (0, 1, 0)}.items():
            a = Vector(ax); u = Vector((0, 1, 0)) if abs(a.x) else Vector((1, 0, 0)); w = a.cross(u)
            for px, py in PIPS[v]:
                r = .15 if v == 1 else .1; c = ball(r, red if v == 1 else pip_, a * (.5 + r * .45) + u * px * .26 + w * py * .26); cut.append(c)
        bpy.context.view_layer.update()
        col = D.collections.new('cut')
        for c in cut: col.objects.link(c)
        bo = o.modifiers.new('x', 'BOOLEAN'); bo.operand_type = 'COLLECTION'; bo.collection = col; bo.solver = 'EXACT'; bo.material_mode = 'TRANSFER'
        me = D.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        for c in cut + [o]: D.objects.remove(c)
        me.shade_smooth(); _die[key] = me
    o = obj(_die[key], None, loc, rot, size); o.modifiers.new('wn', 'WEIGHTED_NORMAL').weight = 100; return o
def pawn(m, loc=(0, 0, 0), rot=(0, 0, 0), s=1):
    p = smooth_pts([(0, 0, 0), (.42, 0, 0), (.45, 0, .06), (.42, 0, .15), (.3, 0, .24), (.18, 0, .5), (.14, 0, .78), (.24, 0, .84), (.24, 0, .9), (.13, 0, .95), (0, 0, .96)], 6)
    e = lathe([(max(0, v.x), v.z) for v in p], m, loc, rot, s); h = ball(.27, m, (0, 0, 1.12)); h.parent = e; return e
SUIT = '♠♥♦♣'; _f = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
def card_img(r, s, back=False, joker=False, accent='#d5281c'):
    W, H = 500, 700; im = Image.new('RGB', (W, H), '#fffaf0'); d = ImageDraw.Draw(im); col = '#c4261a' if s in (1, 2) else '#12182a'
    if back:
        d.rounded_rectangle((22, 22, W - 22, H - 22), 26, fill='#7d1420')
        for y in range(9):
            for x in range(6):
                cx, cy = 60 + x * 76 + (y % 2) * 0, 62 + y * 72; d.polygon([(cx, cy - 26), (cx + 26, cy), (cx, cy + 26), (cx - 26, cy)], fill='#e9b949' if (x + y) % 2 else '#a8283a')
        d.rounded_rectangle((36, 36, W - 36, H - 36), 20, outline='#e9b949', width=6)
    else:
        big = ImageFont.truetype(FONT, 118); sm = ImageFont.truetype(_f, 92); ct = ImageFont.truetype(_f, 330)
        lab = r
        if joker:
            for i, ch in enumerate('JOKER'): d.text((56, 70 + i * 62), ch, font=ImageFont.truetype(FONT, 62), fill=accent, anchor='mm')
            d.ellipse((130, 190, 420, 510), fill='#f3b52c'); d.polygon([(150, 260), (90, 120), (215, 200), (275, 70), (335, 200), (460, 120), (400, 260)], fill=accent)
            for p in ((90, 120), (275, 70), (460, 120)): d.ellipse((p[0] - 20, p[1] - 20, p[0] + 20, p[1] + 20), fill='#12182a')
            for x in (215, 335): d.ellipse((x - 20, 320, x + 20, 370), fill='#12182a')
            d.chord((190, 340, 360, 480), 10, 170, fill='#7d1420')
        else:
            d.text((74, 82), lab, font=big, fill=col, anchor='mm'); d.text((74, 186), SUIT[s], font=sm, fill=col, anchor='mm')
            if lab in 'JQK':
                d.rounded_rectangle((140, 110, 440, 590), 18, fill='#f7e3b4', outline=col, width=5); c = (290, 330)
                d.polygon([(185, 590), (215, 430), (365, 430), (395, 590)], fill=col); d.polygon([(290, 430), (260, 590), (320, 590)], fill='#e9b949'); d.ellipse((215, 270, 365, 445), fill='#f6cfa2')
                d.polygon([(200, 290), (185, 170), (245, 225), (290, 150), (335, 225), (395, 170), (380, 290)], fill='#e9b949', outline=col)
                for x in (262, 318): d.ellipse((x - 9, 340, x + 9, 362), fill='#12182a')
                d.arc((260, 370, 320, 410), 10, 170, fill='#9a2a1c', width=6); d.text((290, 520), SUIT[s], font=ImageFont.truetype(_f, 80), fill='#fffaf0', anchor='mm')
            else: d.text((W / 2 + 18, H / 2 + 24), SUIT[s], font=ct, fill=col, anchor='mm')
            c2 = im.crop((10, 10, 138, 250)).rotate(180); im.paste(c2, (W - 138, H - 250))
    p = f"{TMP}/card_{r}{s}{int(back)}{int(joker)}{accent[1:]}.png"; im.save(p); return p
_c = {}
def card(r='A', s=0, loc=(0, 0, 0), rot=(90, 0, 0), w=1, back=False, joker=False, bend=0, accent='#d5281c'):
    """앞면이 +z인 카드"""
    import bmesh
    h = w * 1.4; b = bmesh.new(); N = 16; rr = .07 * w
    ps = [(sx * (w / 2 - rr) + rr * math.cos(a), sy * (h / 2 - rr) + rr * math.sin(a)) for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in [math.radians(a0 + k * 15) for k in range(7)]]
    f = b.faces.new([b.verts.new((x, y, 0)) for x, y in ps]); uv = b.loops.layers.uv.new()
    if bend:
        for k in range(1, N): bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=(0, -h / 2 + h * k / N, 0), plane_no=(0, 1, 0))
    for f in b.faces:
        for l in f.loops: l[uv].uv = (l.vert.co.x / w + .5, l.vert.co.y / h + .5)
    for v in b.verts: v.co.z = bend * (v.co.y / h) ** 2 * 2
    me = D.meshes.new('card'); b.to_mesh(me); b.free()
    o = obj(me, mat(rough=.35, coat=.3, img=card_img(r, s, back, joker, accent)), loc, rot); so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = .012 * w; so.offset = -1
    me.materials.append(mat(rough=.35, coat=.3, img=card_img('b', 0, True))); so.material_offset = 1; so.material_offset_rim = 0; return o
def coin(loc, rot=(0, 0, 0), r=.25, m=None):
    m = m or mat('#e8a92a', .22, 1); o = cyl(r, r * .16, m, loc, rot, bev=.02 * r / .25); i = lathe([(r * .82, r * .08), (r * .82, r * .13), (r * .74, r * .13), (r * .74, r * .08)], m); i.parent = o; return o
def chip(color, loc, rot=(0, 0, 0), r=.42):
    m, w = mat(color, .4, coat=.3), mat('#fffaf0', .4, coat=.3); o = cyl(r, .11, m, loc, rot, bev=.02)
    for k in range(6): a = k * math.tau / 6; b = box(.13 * r / .42, .2 * r / .42, .113, w, (math.cos(a) * r * .92, math.sin(a) * r * .92, 0), (0, 0, math.degrees(a) + 90), 0); b.parent = o; b.scale = (1, .5, 1)
    i = lathe([(r * .66, .05), (r * .66, .062), (r * .58, .062), (r * .58, .05)], w); i.parent = o; return o
def model(name, loc=(0, 0, 0), rot=(0, 0, 0), size=1, pick=None):
    """받아 둔 모델을 바닥 가운데 기준으로 놓는다. size는 가장 긴 변"""
    old = {q_.name for q_ in D.objects}; bpy.ops.import_scene.gltf(filepath=f'{PH}/models/{name}/{name}.gltf'); new = [o for o in D.objects if o.name not in old]
    if pick:
        for o in new:
            if o.type == 'MESH' and not pick(o.name): D.objects.remove(o)
        new = [o for o in D.objects if o.name not in old]
    bpy.context.view_layer.update(); ms = [o for o in new if o.type == 'MESH']; pts = [o.matrix_world @ Vector(c) for o in ms for c in o.bound_box]
    lo, hi = [Vector([f(p[i] for p in pts) for i in range(3)]) for f in (min, max)]; e = D.objects.new('e', None); bpy.context.collection.objects.link(e)
    k = size / max(hi - lo); c = (lo + hi) / 2
    for o in new:
        if o.parent is None: o.parent = e; o.matrix_world = Matrix.Translation(-Vector((c.x, c.y, lo.z))) @ o.matrix_world
    e.scale = (k,) * 3; e.location = loc; e.rotation_euler = [math.radians(a) for a in rot]; return e
def light(kind, loc, power, color='#ffffff', size=1, to=(0, 0, 0), spot=45, blend=.5):
    L = D.lights.new('l', kind); L.energy = power; L.color = rgb(color)[:3]
    if kind == 'AREA': L.size = size
    elif kind != 'SUN': L.shadow_soft_size = size
    else: L.angle = math.radians(size)
    if kind == 'SPOT': L.spot_size = math.radians(spot); L.spot_blend = blend
    o = D.objects.new('l', L); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
def cam(loc, to, lens=50, fstop=None, focus=None):
    c = D.cameras.new('c'); c.lens = lens; c.sensor_fit = 'VERTICAL'; c.sensor_height = 36; o = D.objects.new('c', c); bpy.context.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.camera = o
    if fstop: c.dof.use_dof = True; c.dof.aperture_fstop = fstop; c.dof.focus_distance = (Vector(focus or to) - Vector(loc)).length
    return o
def back(m, dist=9, size=26):
    """카메라 정면 뒤에 세우는 배경"""
    c = bpy.context.scene.camera; bpy.context.view_layer.update(); p = plane(size, size, m); p.matrix_world = c.matrix_world @ Matrix.Translation((0, 0, -dist)); return p
def fog(density, loc=(0, 0, 0), size=30, color='#ffffff', aniso=.4):
    m = D.materials.new('fog'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.clear(); v = n.new('ShaderNodeVolumePrincipled'); v.inputs['Density'].default_value = density; v.inputs['Color'].default_value = rgb(color); v.inputs['Anisotropy'].default_value = aniso
    o = n.new('ShaderNodeOutputMaterial'); l.new(v.outputs[0], o.inputs['Volume']); return box(size, size, size, m, loc, r=0)
def confetti(n, colors, center, spread, s=.06, seed=1):
    R = random.Random(seed); ms = [mat(c, .4) for c in colors]
    for i in range(n): box(s, s * .6, .006, ms[i % len(ms)], [center[k] + R.uniform(-1, 1) * spread[k] for k in range(3)], [R.uniform(0, 360) for _ in range(3)], 0)
