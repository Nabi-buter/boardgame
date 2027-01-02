"""카드와 말에 쓰는 작은 물건들. 모두 바닥 z=0, 높이 약 2, 앞은 -y. 표지에서도 put()으로 다시 쓴다.
아이콘 렌더링: PH=… ART_FONT=… python things.py <출력 폴더> <픽셀> <샘플> [이름…]"""
import sys
from kit import *
def M(c, rough=.35, coat=.4, **k): return mat(c, rough, coat=coat, **k)
def put(name, loc=(0, 0, 0), rot=(0, 0, 0), s=1):
    """물건을 만들어 한 덩어리로 묶는다"""
    old = {o.name for o in D.objects}; import gear; gear.MARK = old; THINGS[name](); bpy.context.view_layer.update(); e = D.objects.new('g', None); bpy.context.collection.objects.link(e)
    for o in D.objects:
        if o.name not in old and o != e and o.parent is None and o.name in bpy.context.collection.objects: o.parent = e
    e.location = loc; e.rotation_euler = [math.radians(a) for a in rot]; e.scale = (s,) * 3; return e
def prism(pts, d, m, loc=(0, 0, 0), rot=(0, 0, 0), r=.04):
    """xz 평면 도형을 y로 두껍게"""
    def f(B, b):
        v = [b.verts.new((x, -d / 2, z)) for x, z in pts]; fc = b.faces.new(v); q = B.ops.extrude_face_region(b, geom=[fc]); B.ops.translate(b, vec=(0, d, 0), verts=[x for x in q['geom'] if isinstance(x, B.types.BMVert)]); B.ops.recalc_face_normals(b, faces=b.faces)
    o = obj(bm_mesh(f), m, loc, rot); return bevel(o, r, 4) if r else o
def starpts(n=5, R=1, r=.45, z=1): return [((R if k % 2 == 0 else r) * math.sin(k * math.pi / n), z + (R if k % 2 == 0 else r) * math.cos(k * math.pi / n)) for k in range(2 * n)]
def eyes(x, y, z, r=.11, gap=.3):
    for s in (-1, 1): ball(r, M('#10121c', .08, 1), (x + s * gap / 2, y, z)); ball(r * .35, M('#ffffff', .2, emit=1), (x + s * gap / 2 - r * .3, y - r * .85, z + r * .4))
def L(p): return [(max(0, v.x), v.z) for v in smooth_pts([(a, 0, b) for a, b in p], 8)]
# ── 물약 재료 ──
def mushroom():
    lathe(L([(0, 0), (.42, 0), (.5, .15), (.34, .6), (.36, 1.1), (0, 1.1)]), M('#fff0d8', .5, sss=.3)); lathe(L([(0, .95), (.7, .92), (1.02, 1.0), (.95, 1.4), (.55, 1.85), (0, 2.0)]), M('#e0321f', .25, .8))
    for a, h, r in ((-90, 1.5, .2), (-40, 1.25, .15), (-140, 1.22, .17), (-75, 1.86, .12), (-110, 1.2, .1), (0, 1.5, .16), (180, 1.5, .16)):
        q = {1.5: .86, 1.25: .99, 1.22: 1.0, 1.86: .52, 1.2: 1.0}[h]; ball(r, M('#fff6e6'), (math.cos(math.radians(a)) * q * .97, math.sin(math.radians(a)) * q * .97, h), .8)
def drop(c='#2f8df0'): lathe(L([(0, 0), (.45, .06), (.82, .5), (.72, .95), (.36, 1.45), (.1, 1.9), (0, 2.05)]), mat(c, .05, coat=1, trans=.35, ior=1.33, sss=.2)); ball(.16, M('#ffffff', .1, emit=.6), (-.38, -.62, .78), (.7, .4, 1.2))
def leaf(m, loc, rot, s=1):
    def f(B, b):
        B.ops.create_grid(b, x_segments=14, y_segments=20, size=1)
        for v in b.verts: t = (v.co.y + 1) / 2; w = math.sin(math.pi * t ** .8) * .42; x = v.co.x; v.co.x = x * w; v.co.z = abs(x) * .12 * w + math.sin(t * 2.6) * .16 - .02 * math.cos(t * 40) * abs(x); v.co.y = t * 1.5
    o = obj(bm_mesh(f), m, loc, rot, s); so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = .04; return o
def herb():
    g = M('#33a63e', .35, .4, sss=.1); tube([(0, 0, 0), (.05, 0, .8), (0, 0, 1.7)], .06, M('#1e7a30'))
    leaf(g, (0, 0, 1.0), (75, 0, 0), .95)
    for s in (-1, 1): leaf(g, (0, 0, .35), (60, 0, s * 62), .95); leaf(M('#5cc84c'), (0, -.05, .8), (68, 0, s * 48), .8)
def flower(c='#f0589a'):
    for k in range(6): a = k * 60; ball(.42, M(c, .4, sss=.2), (math.cos(math.radians(a)) * .58, 0, 1 + math.sin(math.radians(a)) * .58), (1, .35, .72), (0, -a, 0))
    ball(.34, M('#ffc92e', .5, noise=30), (0, -.1, 1), (1, .6, 1))
def moondust():
    prism([(math.cos(a) * .95 - .1, 1 + math.sin(a) * .95) for a in [math.radians(50 + k * 260 / 24) for k in range(25)]] + [(math.cos(a) * .72 + .22, 1.03 + math.sin(a) * .74) for a in [math.radians(290 - k * 220 / 20) for k in range(21)]], .36, M('#ffd23a', .2, .8, metal=.3), r=.08)
    for x, z, s in ((.62, 1.25, .34), (.45, .72, .22), (.92, .75, .16)): prism(starpts(4, s, s * .35, 0), .14, M('#fff2b0', .3, emit=.4), (x, -.1, z), r=.02)
def star(): prism(starpts(5, 1.05, .52, .95), .5, mat('#ffb81c', .15, .55, coat=1), r=.12)
def potion(c):
    def f():
        lathe(L([(0, .04), (.62, .05), (.84, .42), (.72, .88), (.3, 1.15), (.24, 1.3)]) + [(.24, 1.42), (0, 1.42)], mat(c, .08, coat=1, sss=.2, emit=.12)); lathe(L([(0, 0), (.7, 0), (.93, .42), (.78, .95), (.33, 1.2), (.3, 1.55), (.4, 1.62), (.36, 1.7), (.27, 1.66), (.27, 1.3)]), mat('#ffffff', .02, trans=1, ior=1.12)); cyl(.26, .36, M('#c98a4a', .8, 0), (0, 0, 1.75), r2=.31)
        for x, z, r in ((-.2, .5, .1), (.25, .75, .07), (.05, .95, .05)): ball(r, M('#ffffff', .2, emit=.7), (x, -.74 if z < .7 else -.62, z))
        tube([(.36 * math.cos(a), .36 * math.sin(a), 1.32) for a in [k * math.tau / 12 for k in range(13)]], .05, M('#e8b04a', .5), n=4)
    return f
# ── 분식 ──
def bowl(c='#ffffff', rim='#2f6fe0'): lathe(L([(0, 0), (.5, 0), (.55, .08), (.95, .5), (1.05, .78), (.98, .8), (.85, .5), (0, .3)]), M(c, .15, 1)); lathe([(1.03, .7), (1.075, .74), (1.075, .8), (1.0, .82)], M(rim, .15, 1))
def tteok():
    bowl('#2c2f3a', '#e8b04a'); cyl(.92, .1, mat('#d8280c', .1, coat=1, sss=.2), (0, 0, .66)); R = random.Random(2); w = mat('#ff6a3a', .12, coat=1, sss=.4)
    for i in range(9): a = R.uniform(0, 6.28); q = R.uniform(.1, .5); cyl(.17, .85, w, (math.cos(a) * q, math.sin(a) * q, .82 + i * .045), (90 + R.uniform(-14, 14), 0, R.uniform(0, 180)), bev=.07)
    for x, y in ((-.3, -.45), (.4, -.2)): prism([(0, 0), (.42, 0), (.21, .4)], .07, M('#e8a050', .4), (x, y, 1.12), (60, 20, 20))
    for i in range(8): cyl(.06, .1, M('#4cb84a'), (R.uniform(-.5, .5), R.uniform(-.6, .4), 1.3), (R.uniform(0, 60), 30, 0))
def fry():
    c = mat('#e89a2c', .7, noise=18, sss=.1)
    for x, a, l in ((-.45, -14, 1.35), (.05, 2, 1.5), (.52, 16, 1.3)):
        R = random.Random(int(x * 100)); e = tube([(x, 0, .1), (x + math.sin(math.radians(a)) * l * .5, -.08, .1 + l * .5), (x + math.sin(math.radians(a)) * l, 0, .1 + l)], .25, c, [.8, 1.1, 1, .7])
        for i in range(26): z = R.uniform(.05, 1); t = R.uniform(3.3, 6.1); ball(R.uniform(.05, .1), c, (x + math.sin(math.radians(a)) * l * z + math.cos(t) * .24, math.sin(t) * .24, .12 + l * z))
        tx, tz = x + math.sin(math.radians(a)) * (l + .2), .1 + l + .15
        for s in (-1, 1): ball(.2, M('#f0482a', .2, 1), (tx + s * .11, 0, tz + .08), (.5, .3, 1.1), (0, s * 24 + a, 0))
def sundae():
    s, w = M('#4a2620', .15, 1), M('#e8dcc8', .6)
    for x, z, y, r in ((-.52, .45, 0, -8), (.52, .45, .05, 10), (0, 1.25, .1, 0)):
        cyl(.5, .5, s, (x, y, z), (82, r, 0), bev=.1); f = cyl(.43, .51, M('#7a4632', .6, noise=14), (x, y - .01, z), (82, r, 0), bev=0); R = random.Random(int(z * 9 + x * 5))
        for i in range(16): a = R.uniform(0, 6.28); q = R.uniform(0, .36); ball(.055, w, (x + math.cos(a) * q, y - .26 + math.sin(a) * q * .14, z + math.sin(a) * q), (1.3, .4, .8), (0, R.uniform(0, 180), 0))
def mandu():
    d = mat('#fff0d4', .4, coat=.3, sss=.4); lathe(L([(0, 0), (.8, .02), (1.0, .3), (.86, .72), (.45, 1.08), (.16, 1.3), (0, 1.32)]), d)
    for k in range(14): a = k * math.tau / 14; tube([(math.cos(a) * .93, math.sin(a) * .93, .55), (math.cos(a + .2) * .68, math.sin(a + .2) * .68, .95), (math.cos(a + .5) * .2, math.sin(a + .5) * .2, 1.3)], .085, d, [.3, 1, .7])
    ball(.17, d, (0, 0, 1.36), (1, 1, .8)); eyes(0, -.96, .42, .08, .5); ball(.1, M('#ff9a9a'), (-.45, -.86, .3), (1, .3, .6)); ball(.1, M('#ff9a9a'), (.45, -.86, .3), (1, .3, .6))
def gimbap():
    k, r = M('#12241a', .45), M('#fffaf0', .5, noise=26)
    for x, z in ((-.52, .55), (.55, .52), (.02, 1.42)):
        cyl(.55, .5, k, (x, 0, z), (90, 0, 0), bev=.05); cyl(.49, .52, r, (x, 0, z), (90, 0, 0), bev=.03)
        for dx, dz, c in ((-.14, .12, '#ffcf2e'), (.14, .12, '#f0702a'), (-.14, -.13, '#3fa04a'), (.13, -.13, '#e85a6a'), (0, 0, '#8a4a2a')): box(.2, .55, .2, M(c), (x + dx, 0, z + dz), (0, 12, 0), .05)
def cheese():
    m = mat('#ffc423', .35, coat=.5, sss=.25); prism([(-1, 0), (1, 0), (1, .95), (-1, .95)], 1, m, (0, .1, .2), (0, 0, 0), .05)
    for x, z, r in ((-.6, .85, .16), (-.1, .5, .22), (.5, .9, .13), (.62, .5, .17), (-.65, .42, .1)): ball(r, M('#d88a10', .5), (x, -.4, z), (1, .25, 1))
    tube([(-1.0, -.4, 1.1), (-.7, -.44, .9), (-.62, -.45, .3), (-.6, -.46, .12)], .11, m); tube([(.2, -.4, 1.1), (.3, -.45, .7), (.3, -.45, .35)], .1, m)
def sikhye():
    lathe(L([(0, 0), (.52, 0), (.58, .1), (.72, 1.5), (.68, 1.52), (.52, .15), (0, .12)]), mat('#ffffff', .03, trans=1, ior=1.1)); lathe(L([(0, .12), (.5, .14), (.54, .3), (.65, 1.3), (0, 1.3)]), mat('#f0c878', .1, coat=1, sss=.4, emit=.12)); R = random.Random(5)
    for i in range(12): ball(.06, M('#fff8e4'), (R.uniform(-.45, .45), R.uniform(-.5, .1), 1.32), (1.6, .8, .6), (0, 0, R.uniform(0, 180)))
    for x in (-.15, .15): ball(.09, M('#b8501c'), (x, -.2, 1.34)); tube([(.25, .1, .4), (.42, .1, 1.5), (.62, .1, 2.0)], .06, M('#e4483b'))
# ── 해적 ──
ST, GO = lambda: mat('#d8e0ea', .14, .95), lambda: mat('#f0b030', .2, .95)
WD = lambda: M('#8a4e28', .5)
def sword():
    g = D.objects.new('sw', None); bpy.context.collection.objects.link(g)
    ps = [(-.13, .6), (.13, .6), (.2, 1.4), (.12, 1.95), (-.12, 2.25), (-.07, 1.5)]; a = prism(ps, .09, ST(), r=.03); b = box(.75, .18, .13, GO(), (0, 0, .56), r=.05); c = cyl(.085, .45, M('#a8281c'), (0, 0, .3)); d = ball(.13, GO(), (0, 0, .05))
    for o in (a, b, c, d): o.parent = g
    g.rotation_euler = (0, math.radians(35), 0); g.location = (-.68, 0, .15)
def shield():
    p = [(0, 0), (.55, .4), (.85, 1.0), (.85, 1.85), (0, 2.0), (-.85, 1.85), (-.85, 1.0), (-.55, .4)]; prism(p, .22, GO(), r=.06); prism([(x * .82, 1.05 + (z - 1.05) * .82) for x, z in p], .3, M('#2458c4', .2, 1), r=.04); prism(starpts(5, .42, .19, 1.15), .4, GO(), r=.03)
def cannon():
    b = M('#2a3040', .25, .8, metal=.6); e = lathe(L([(0, -.95), (.18, -.93), (.44, -.7), (.42, .2), (.34, .85), (.44, .95), (.42, 1.1), (.28, 1.1), (.26, .7), (0, .7)]), b, (0, .1, 1.0), (62, 0, 0)); box(.8, 1.3, .22, WD(), (0, .25, .42), (0, 0, 0))
    for s in (-1, 1): cyl(.4, .14, WD(), (s * .52, 0, .4), (0, 90, 0)); cyl(.12, .2, GO(), (s * .55, 0, .4), (0, 90, 0))
    e.rotation_euler = (math.radians(70), 0, math.radians(-28)); ball(.27, b, (.75, -.75, .27)); ball(.27, b, (1.05, -.25, .27))
def coconut():
    ball(.8, mat('#7a4524', .8, noise=20), (0, .1, .8)); cyl(.66, .1, M('#fffaf0', .3, sss=.2), (0, -.42, 1.12), (58, 0, 0)); cyl(.5, .12, mat('#d8f0ff', .05, coat=1), (0, -.43, 1.13), (58, 0, 0)); tube([(.15, -.4, 1.1), (.3, -.45, 1.7), (.55, -.4, 2.0)], .06, M('#e4483b')); flower_at = ball(.14, M('#ffcf2e'), (-.45, -.55, 1.5))
def hook():
    pts = [(0, 0, .95)] + [(-.42 + .42 * math.cos(a), 0, 1.35 + .5 * math.sin(a)) for a in [math.radians(k) for k in range(0, 250, 25)]]
    tube(pts, .11, ST(), [1, 1, 1, .9, .15]); lathe(L([(0, 0), (.34, 0), (.4, .1), (.42, .7), (.2, .95), (0, .97)]), M('#6a3a1c', .4)); t = lathe([(.4, .12), (.46, .18), (.46, .28), (.4, .34)], GO())
def chest():
    w, g = M('#9a5426', .45), GO(); box(1.7, 1.0, .8, w, (0, 0, .4)); e = cyl(.5, 1.7, w, (0, .1, .98), (0, 90, 0), bev=.04); e.scale = (.9, 1, 1); e.location = (0, .42, 1.28)
    for x in (-.7, 0, .7): box(.16, 1.06, .86, g, (x, 0, .4), r=.03)
    R = random.Random(1)
    for i in range(40): coin((R.uniform(-.7, .7), R.uniform(-.4, .25), .85 + R.uniform(0, .22)), (R.uniform(-40, 40), R.uniform(-40, 40), 0), .17, g)
    for x, c in ((-.4, '#e4283b'), (.35, '#2f8df0')): ball(.17, M(c, .05, 1), (x, -.3, 1.1))
    box(.3, .1, .34, g, (0, -.54, .62))
def wave():
    m = mat('#1e86d8', .08, coat=1, sss=.15); w = M('#ffffff', .5)
    for y, c, s in ((.25, m, 1), (-.1, mat('#3fb0f0', .08, coat=1), .8)):
        tube([(-1.1, y, .1), (-.75, y, .5 * s), (-.4, y, 1.2 * s), (.15, y, 1.7 * s), (.65, y, 1.45 * s), (.75, y, 1.0 * s), (.45, y, .85 * s)], .34, c, [1.4, 1.3, 1.2, .9, .7, .45, .1])
        for i in range(9): t = i / 8; ball(.13, w, (-.5 + t * 1.35, y - .1, (1.35 + math.sin(t * 2.6) * .62) * s + .05))
    box(2.3, 1, .4, m, (0, .1, .2), r=.18)
def spyglass():
    g = D.objects.new('sg', None); bpy.context.collection.objects.link(g)
    for z, r, m in ((0, .2, GO()), (.6, .27, WD()), (1.25, .34, GO())): o = cyl(r, .72, m, (0, 0, z), bev=.03); o.parent = g; q = lathe([(r, z + .28), (r + .05, z + .3), (r + .05, z + .38), (r, z + .4)], GO()); q.parent = g
    o = cyl(.3, .06, mat('#a8dcff', .03, coat=1, emit=.2), (0, 0, 1.62)); o.parent = g; g.rotation_euler = (math.radians(42), math.radians(48), 0); g.location = (-.55, .3, .45)
def hat(c='#1c2444', trim=None, skull=True):
    m, g = M(c, .5, 0, sheen=.5), trim or GO(); lathe(L([(0, .35), (.72, .35), (.7, .9), (.5, 1.25), (0, 1.35)]), m)
    p = [(-1.15, .75), (-.95, .3), (0, .12), (.95, .3), (1.15, .75), (.75, 1.0), (.35, 1.45), (0, 1.55), (-.35, 1.45), (-.75, 1.0)]; prism(p, .14, m, (0, -.62, .1), (-8, 0, 0)); tube([(x * 1.02, -.7 - (z - .8) * .14, z + .12) for x, z in p[4:] + p[:1]], .05, g, n=5)
    if skull: ball(.27, M('#fffaf0', .4), (0, -.76, .92), (1, .5, .95)); box(.26, .12, .16, M('#fffaf0', .4), (0, -.78, .66), r=.04); [ball(.075, M('#10121c'), (s * .1, -.9, .92)) for s in (-1, 1)]
def captain(): hat(); 
def mate():
    w, g = WD(), GO(); lathe([(.62, -.1), (.8, -.1), (.8, .1), (.62, .1), (.62, -.1)], w, (0, 0, 1), (90, 0, 0)); cyl(.22, .3, g, (0, 0, 1), (90, 0, 0))
    for k in range(8): a = k * math.pi / 4; cyl(.06, 1.95 if k < 4 else .01, w, (0, 0, 1), (0, k * 45, 0)); ball(.1, g, (math.sin(a) * 1.0, 0, 1 + math.cos(a) * 1.0))
def rebel():
    m = M('#c4241c', .6, 0, sheen=.4); ball(.72, M('#fffaf0', .4), (0, 0, 1.05), (1, .95, 1)); box(.72, .6, .42, M('#fffaf0', .4), (0, -.22, .4), r=.12)
    for s in (-1, 1): ball(.21, M('#10121c'), (s * .28, -.58, 1.0), (1, .5, 1.1)); prism([(-.18, 0), (.2, 0), (.16, .14), (-.22, .14)], .06, m, (s * .3, -.72, 1.24), (0, s * -14, 0), .01)
    for x in (-.2, 0, .2): box(.04, .05, .28, M('#10121c'), (x, -.53, .38), r=0)
    lathe(L([(.74, 1.2), (.78, 1.3), (.6, 1.68), (0, 1.85)]), m); ball(.16, m, (.75, .1, 1.3)); leaf(m, (.78, .1, 1.3), (200, 30, -60), .5)
def ghost():
    m = mat('#dff0ff', .35, coat=.3, sss=.5, emit=.12); lathe(L([(.72, .1), (.74, .6), (.7, 1.3), (.45, 1.85), (0, 2.02)]), m)
    for k in range(9): a = k * math.tau / 9; ball(.26, m, (math.cos(a) * .5, math.sin(a) * .5, .15), (1, 1, 1.1))
    for s in (-1, 1): ball(.13, M('#10121c', .1, 1), (s * .24, -.6, 1.35), (1, .5, 1.4)); ball(.2, m, (s * .78, -.25, .95), (1.2, .7, .7), (0, s * 30, 0))
    ball(.13, M('#5a2a6a'), (0, -.7, 1.02), (1, .4, 1.2))
# ── 동물 ──
def sheep(c='#ffffff', face='#3a3040'):
    w = mat(c, .9, sss=.2, noise=8); R = random.Random(3)
    for i in range(60): a, b = R.uniform(0, 6.28), math.acos(R.uniform(-.8, 1)); ball(.3, w, (math.cos(a) * math.sin(b) * .72, .25 + math.sin(a) * math.sin(b) * .75, 1.0 + math.cos(b) * .52))
    f = M(face, .5); ball(.42, f, (0, -.68, 1.15), (.85, .8, 1.05)); [ball(.2, f, (s * .5, -.6, 1.3), (1.2, .4, .55), (0, s * 24, 0)) for s in (-1, 1)]; [ball(.24, w, (x, -.62, 1.62)) for x in (-.2, .05, .22)]
    for s in (-1, 1): ball(.11, M('#ffffff', .1, 1), (s * .17, -.98, 1.25)); ball(.06, M('#10121c', .1, 1), (s * .17, -1.07, 1.25)); [cyl(.11, .6, f, (s * .35, y, .28)) for y in (-.2, .7)]
def rabbit(c='#ffffff'):
    m, p = mat(c, .7, sss=.2), M('#ffa0b0'); ball(.6, m, (0, .1, .55), (1, 1, .95)); ball(.5, m, (0, -.2, 1.25), (1.05, .95, .95)); [ball(.2, m, (s * .3, -.42, .15), (.8, 1.3, .7)) for s in (-1, 1)]
    for s in (-1, 1): ball(.4, m, (s * .22, -.05, 1.95), (.38, .25, 1.1), (0, s * 10, 0)); ball(.3, p, (s * .225, -.13, 1.95), (.3, .15, 1.05), (0, s * 10, 0)); ball(.1, p, (s * .32, -.6, 1.12), (1, .4, .6)); ball(.17, m, (s * .3, -.45, .72), (.8, 1, 1.2))
    eyes(0, -.65, 1.32, .08, .36); ball(.06, p, (0, -.69, 1.18)); ball(.2, m, (0, .75, .5))
def mole():
    m, p = mat('#6a4a3a', .7, sheen=.5), M('#ffa090', .3); lathe(L([(0, 0), (1.1, 0), (.95, .25), (.6, .45), (0, .5)]), mat('#8a5a34', .9, noise=9)); ball(.66, m, (0, 0, .95), (1, .95, 1.1)); ball(.2, p, (0, -.68, 1.05), (1.1, .9, .8)); eyes(0, -.55, 1.32, .06, .34)
    for s in (-1, 1): ball(.22, p, (s * .55, -.42, .55), (1, .6, .8))
    lathe(L([(.68, 1.45), (.72, 1.5), (.5, 1.85), (0, 1.95)]), M('#ffc92e', .3)); 
def octopus():
    m = mat('#c83ad0', .2, coat=.8, sss=.2); ball(.72, m, (0, 0, 1.2), (1, .95, 1.08))
    for k in range(8): a = k * math.tau / 8 + .2; tube([(math.cos(a) * .35, math.sin(a) * .35, .75), (math.cos(a) * .7, math.sin(a) * .7, .25), (math.cos(a) * 1.05, math.sin(a) * 1.0, .14), (math.cos(a + .25) * 1.15, math.sin(a + .25) * 1.1, .42)], .2, m, [1.2, 1, .7, .3])
    for s in (-1, 1): ball(.2, M('#ffffff', .1, 1), (s * .27, -.58, 1.2)); ball(.1, M('#10121c', .1, 1), (s * .24, -.75, 1.2)); box(.34, .1, .08, M('#7a1a88'), (s * .28, -.72, 1.42), (0, s * 20, 0), .03)
def fan(m, loc, rot, s=1):
    def f(B, b):
        n, k = 60, 14; vs = [[None] * (k + 1) for _ in range(n + 1)]
        for i in range(n + 1):
            for j in range(k + 1): a = math.radians(-82 + 164 * i / n); r = j / k; rr = r * (1 + .035 * math.cos(i / n * math.tau * 9)); vs[i][j] = b.verts.new((math.sin(a) * rr, math.sin(r * math.pi * .55) * -.42 - r * .05 * math.cos(i / n * math.tau * 9), math.cos(a) * rr))
        for i in range(n):
            for j in range(k):
                if j: b.faces.new((vs[i][j], vs[i + 1][j], vs[i + 1][j + 1], vs[i][j + 1]))
    o = obj(bm_mesh(f), m, loc, rot, s); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .06; return o
def shell(): fan(mat('#ff9a7a', .25, coat=.8, sss=.2), (0, .2, .35), (0, 0, 0), 1.12); box(.55, .3, .26, M('#e87a5a', .3), (0, .1, .35), r=.1)
def pearl():
    m = mat('#ffb0c4', .25, coat=.8, sss=.2); fan(m, (0, .55, .35), (-12, 0, 0), 1.45); fan(M('#f090b0', .25, .8), (0, .5, .3), (-100, 0, 180), 1.25); ball(.45, mat('#fff8f4', .08, coat=1, sss=.3), (0, -.3, .72))
# ── 섬·광산·철길 ──
def tree():
    cyl(.16, .7, WD(), (0, 0, .35)); [lathe(L([(0, z), (r, z), (r * .55, z + .35), (0, z + .8)]), M('#2f9a4a', .6)) for z, r in ((.5, .85), (.95, .68), (1.35, .48))]
def clay():
    m = mat('#d8643a', .8, noise=14)
    for x, y, z in ((-.5, 0, .28), (.55, .05, .28), (0, 0, .86), (-.02, .05, 1.42)): box(1.0, .6, .5, m, (x, y, z), (0, 0, (x + z) * 9), .08)
def sprout(): ball(.62, mat('#a8703a', .8, noise=9), (0, 0, .25), (1.2, 1, .55)); tube([(0, 0, .4), (.03, 0, 1.1)], .08, M('#5cc84c')); [leaf(M('#6cd84c', .3), (0, 0, 1.05), (50, 0, s * 80), .85) for s in (-1, 1)]
def rock():
    for x, y, z, r, c in ((0, .1, .75, .8, '#98a4b4'), (-.75, -.2, .35, .45, '#7c8898'), (.7, -.25, .35, .42, '#b4bec8')):
        o = obj(bm_mesh(lambda B, b: B.ops.create_icosphere(b, subdivisions=1, radius=r)), mat(c, .7, noise=5), (x, y, z), (20, 30, x * 60), (1, .9, 1), False); bevel(o, .07)
def hut():
    prism([(-.75, 0), (.75, 0), (.75, .85), (0, 1.5), (-.75, .85)], 1.3, M('#ffe9c0', .6), (0, .1, 0)); [box(1.25, 1.6, .16, M('#e4483b', .4), (s * .45, .1, 1.24), (0, s * 41, 0)) for s in (-1, 1)]; box(.42, .1, .7, WD(), (0, -.57, .35)); ball(.05, GO(), (.12, -.65, .36)); cyl(.14, .6, M('#b0a8a0'), (.45, .3, 1.5))
def goldbar():
    g = GO()
    for x, y, z, r in ((-.55, 0, 0, 0), (.55, .05, 0, 0), (0, 0, .56, 0)): prism([(-.5, 0), (.5, 0), (.38, .52), (-.38, .52)], 1.5, g, (x, y, z), (0, 0, r), .05)
def pickaxe():
    g = D.objects.new('pk', None); bpy.context.collection.objects.link(g); a = cyl(.085, 2.0, WD(), (0, 0, 0)); b = tube([(-.95, 0, .55), (-.5, 0, .85), (0, 0, .95), (.5, 0, .85), (.95, 0, .55)], .15, ST(), [.15, .8, 1.1, .8, .15]); c = box(.3, .3, .34, M('#e4483b'), (0, 0, .93))
    for o in (a, b, c): o.parent = g
    g.location = (.1, 0, .95); g.rotation_euler = (0, math.radians(28), 0)
def train(c='#e4483b'):
    m, k, g = M(c, .2, 1), M('#262c3c', .3, .6), GO(); box(1.15, 2.0, .2, k, (0, .2, .42)); cyl(.48, 1.3, m, (0, -.15, 1.0), (90, 0, 0)); cyl(.5, .1, k, (0, -.8, 1.0), (90, 0, 0)); cyl(.42, .08, g, (0, -.86, 1.0), (90, 0, 0)); eyes(0, -.92, 1.08, .09, .34)
    box(1.05, .7, 1.25, m, (0, .8, 1.15)); box(1.25, .9, .12, k, (0, .8, 1.82)); cyl(.13, .5, k, (0, -.45, 1.6), r2=.22); ball(.16, g, (0, .1, 1.5)); prism([(-.6, 0), (.6, 0), (.35, .4), (-.35, .4)], .25, g, (0, -.95, .12), r=.03)
    for s in (-1, 1): [cyl(r, .14, g if r > .3 else k, (s * .55, y, r), (0, 90, 0)) for y, r in ((-.5, .26), (.05, .26), (.7, .36))]; box(.5, .1, .45, mat('#bfe8ff', .1, coat=1), (s * .54, .8, 1.35), (0, 0, 90), .03)
def lock():
    tube([(-.42, 0, .9), (-.42, 0, 1.4), (-.3, 0, 1.8), (0, 0, 1.95), (.3, 0, 1.8), (.42, 0, 1.4), (.42, 0, .9)], .13, ST()); box(1.45, .6, 1.15, GO(), (0, 0, .6), r=.16); cyl(.2, .1, M('#2a1c10'), (0, -.31, .72), (90, 0, 0)); prism([(-.09, .3), (.09, .3), (.05, .7), (-.05, .7)], .1, M('#2a1c10'), (0, -.31, 0), r=.01)
def carrot(): lathe(L([(0, 0), (.1, .1), (.38, 1.1), (.4, 1.35), (.2, 1.5), (0, 1.5)]), mat('#ff7a1c', .4, coat=.4, noise=6)); [leaf(M('#3fae44'), (0, 0, 1.4), (60 + 20 * (k % 2), 0, k * 60), .5) for k in range(6)]
# ── 우주 ──
def planet(a, b, kind=''):
    def f():
        m = mat(a, .45, coat=.5); n, l = m.node_tree.nodes, m.node_tree.links; t = n.new('ShaderNodeTexNoise' if kind != 'band' else 'ShaderNodeTexWave'); t.inputs['Scale'].default_value = 1.6; t.inputs['Detail'].default_value = 5; c = n.new('ShaderNodeTexCoord'); l.new(c.outputs['Object'], t.inputs[0])
        if kind == 'band': t.bands_direction = 'Z'; t.inputs['Distortion'].default_value = 3
        r = n.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position, e[1].position = .42, .56; e[0].color, e[1].color = rgb(a), rgb(b); l.new(t.outputs[0], r.inputs[0]); l.new(r.outputs[0], n['Principled BSDF'].inputs[0]); ball(.82 if kind == 'ring' else .95, m, (0, 0, 1))
        if kind == 'ring': [lathe([(q, 0), (q + .16, 0), (q + .16, .03), (q, .03), (q, 0)], M(h, .3), (0, 0, 1), (22, 14, 0)) for q, h in ((1.0, b), (1.2, '#fff0c8'))]
        if kind == 'crown': prism([(-.5, 0), (.5, 0), (.62, .55), (.3, .28), (0, .65), (-.3, .28), (-.62, .55)], .3, GO(), (0, -.1, 1.72))
        if kind == 'sprout': [leaf(M('#6cd84c'), (0, 0, 1.85), (50, 0, s * 80), .5) for s in (-1, 1)]
    return f
def station(): cyl(.5, .9, M('#e8eef8', .2, .8), (0, 0, 1), (90, 0, 0)); lathe([(.92, -.1), (1.1, -.1), (1.1, .1), (.92, .1), (.92, -.1)], M('#5a7ae8', .2, .8), (0, 0, 1), (75, 0, 0)); cyl(.3, .1, mat('#8ae0ff', .1, coat=1, emit=.6), (0, -.47, 1), (90, 0, 0)); [box(.6, .06, .5, M('#2a4a9a', .15, 1), (s * .75, .1, 1.0)) for s in (-1, 1)]; [cyl(.05, 2.0, ST(), (0, .1, 1), (0, k * 60, 0)) for k in range(3)]
def comet(): prism(starpts(5, .6, .28, 0), .35, mat('#ffd23a', .15, .4, coat=1, emit=.2), (-.45, 0, .65), (0, -14, 0), .08); [tube([(-.2 + d, .1, .9 + d * .3), (.4 + d * .8, .15, 1.45), (1.0, .2, 1.95 + d * .2)], .15, mat(c, .3, emit=.8), [1, .6, .05]) for d, c in ((-.15, '#ff9a4a'), (.1, '#ff5a8a'), (.3, '#ffe08a'))]
def hole(): ball(.5, mat('#04040a', .1, coat=.3), (0, 0, 1)); [lathe([(q, 0), (q + .12, 0), (q + .12, .03), (q, .03), (q, 0)], mat(c, .4, emit=1.2), (0, 0, 1), (24 + i * 2, 12, 0)) for i, (q, c) in enumerate(((.6, '#fff0c0'), (.75, '#ff9a3a'), (.9, '#d84ad8'), (1.05, '#5a3ad8')))]
def rocket(): lathe(L([(0, .45), (.4, .45), (.5, .9), (.42, 1.5), (0, 2.1)]), M('#ffffff', .2, 1)); lathe(L([(.4, 1.5), (.3, 1.75), (0, 2.12)]), M('#e4483b', .2, 1), scale=1.02); cyl(.2, .1, mat('#8ae0ff', .1, coat=1), (0, -.47, 1.2), (90, 0, 0)); [prism([(0, 0), (.42, -.1), (0, .7)], .1, M('#e4483b', .2, 1), (0, 0, .45), (0, 0, a)) for a in (0, 180, 270)]; lathe(L([(0, -.1), (.12, .1), (.26, .4), (0, .45)]), mat('#ffb03a', .4, emit=1.4))
def fest(): R = random.Random(2); [tube([(0, 0, 1.0), (math.sin(a) * .5, 0, 1 + math.cos(a) * .5), (math.sin(a) * .95, 0, 1 + math.cos(a) * .95)], .07, mat(['#ff5a6a', '#ffd23a', '#5ad8ff', '#8aff8a'][k % 4], .3, emit=.6), [.3, .7, 1.3]) for k, a in enumerate([i * math.tau / 12 for i in range(12)])]; ball(.2, mat('#ffffff', .3, emit=1), (0, 0, 1))
def warp(): [lathe([(q, -.08), (q + .12, -.08), (q + .12, .08), (q, .08), (q, -.08)], mat(c, .3, coat=.5, emit=e), (0, 0, 1), (90, 0, 0)) for q, c, e in ((.86, '#d8e0ea', 0), (.68, '#4ae0ff', .8), (.48, '#8a6aff', .8), (.28, '#ff6ad8', .8))]; ball(.2, mat('#ffffff', .3, emit=1.2), (0, 0, 1))
def heart(): prism([(x * .058, .95 + z * .058) for x, z in [(16 * math.sin(t) ** 3, 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) for t in [k * math.tau / 40 for k in range(40)]]], .5, M('#f0283b', .12, 1), r=.13)
def fence():
    m = M('#fff2d8', .6)
    for x in (-.75, 0, .75): prism([(-.2, 0), (.2, 0), (.2, 1.4), (0, 1.75), (-.2, 1.4)], .16, m, (x, -.08, 0), r=.03)
    for z in (.5, 1.1): box(2.2, .12, .2, m, (0, .06, z))
# ── 동물 친구들 ──
def critter(c, belly='#fff4e0', ear='round', earin='#ffb8b0', nose='#2a1c1c', snout=.24, sn=None, tail=None):
    """둥근 머리와 몸. ear: round, point, none"""
    m, b = mat(c, .7, sss=.15, sheen=.3), mat(belly, .7, sss=.2); ball(.56, m, (0, .12, .52), (1, .95, .95)); ball(.42, b, (0, -.16, .5), (.95, .8, .95)); ball(.62, m, (0, -.1, 1.32), (1.12, .95, .95))
    [ball(.19, m, (s * .3, -.42, .13), (.85, 1.2, .7)) for s in (-1, 1)]; [ball(.16, m, (s * .5, -.3, .68), (.75, .9, 1.3), (0, s * -25, 0)) for s in (-1, 1)]
    for s in (-1, 1):
        if ear == 'round': ball(.22, m, (s * .5, 0, 1.82), (1, .5, 1)); ball(.14, M(earin), (s * .5, -.1, 1.82), (1, .4, 1))
        if ear == 'point': e = cyl(.27, .52, m, (s * .42, 0, 1.93), (0, s * 14, 0), r2=.02); e.scale = (1, .55, 1); q = cyl(.17, .36, M(earin), (s * .415, -.1, 1.9), (0, s * 14, 0), r2=.02); q.scale = (1, .4, 1)
    if snout: ball(snout, mat(sn or belly, .7, sss=.2), (0, -.62, 1.16), (1.25, .9, .85)); ball(.085, M(nose, .1, 1), (0, -.62 - snout * .85, 1.24), (1.25, .8, .85))
    eyes(0, -.65, 1.42, .085, .5)
    if tail: tail(m)
    return m
def cat():
    critter('#ffa94a', ear='point', snout=.17); d = M('#d87a1c', .7); [box(.06, .1, .26, d, (x, -.5, 1.8), (-34, 0, 0), .02) for x in (-.14, 0, .14)]
    [tube([(s * .26, -.72, 1.16 + k * .06), (s * .75, -.66, 1.14 + k * .14)], .012, M('#ffffff')) for s in (-1, 1) for k in (0, 1)]; tube([(.4, .5, .3), (.95, .5, .5), (.95, .45, 1.05)], .1, mat('#ffa94a', .7))
def fox():
    critter('#f0641e', '#fff6ea', 'point', '#4a2418', snout=.24); w = mat('#fff6ea', .7); [ball(.27, w, (s * .4, -.42, 1.17), (1, .7, .75)) for s in (-1, 1)]; ball(.3, mat('#f0641e', .7), (.85, .35, .6), (.8, .8, 1.5), (0, 28, 0)); ball(.2, w, (1.06, .32, 1.02), (.85, .85, 1.2), (0, 28, 0))
def bear(): critter('#8a5430', '#f0d0a0', snout=.27, earin='#d8a070'); lathe([(.42, .8), (.5, .86), (.5, .95), (.42, 1.0)], M('#e4483b'), (0, -.02, .02))
def otter():
    m, b = mat('#8a5a3c', .6, sheen=.4), mat('#f0dcb8', .7, sss=.2); ball(.5, m, (0, .1, .62), (.95, .9, 1.3)); ball(.36, b, (0, -.2, .62), (.9, .7, 1.3)); ball(.55, m, (0, -.08, 1.45), (1.2, .92, .88)); [ball(.12, m, (s * .55, 0, 1.78), (1, .6, 1)) for s in (-1, 1)]; ball(.3, b, (0, -.46, 1.3), (1.45, .7, .85)); ball(.1, M('#2a1c1c', .1, 1), (0, -.7, 1.42), (1.3, .7, .8)); eyes(0, -.55, 1.56, .08, .56)
    [tube([(s * .2, -.66, 1.28 + k * .06), (s * .8, -.58, 1.24 + k * .15)], .012, M('#ffffff')) for s in (-1, 1) for k in (0, 1)]; ball(.24, m, (.62, .4, .3), (1.9, .7, .6), (0, 24, 0)); [ball(.17, m, (s * .27, -.38, .1), (.85, 1.3, .6)) for s in (-1, 1)]; prism([(-.12, .62), (.2, .24), (.04, .2), (.16, -.3), (-.2, .12), (-.02, .16)], .1, M('#ffd23a', .2, emit=.4), (-.78, -.4, .95), r=.02); ball(.15, m, (-.5, -.35, .85), (1.2, .9, .8)); ball(.15, m, (.45, -.35, .8), (.8, .9, 1.2))
def seal():
    m = mat('#8a9ab8', .25, coat=.8); ball(.62, m, (0, .15, .6), (1, 1.05, 1)); ball(.44, mat('#e4ecf6', .4), (0, -.24, .56), (.95, .75, .95)); ball(.55, m, (0, -.1, 1.38), (1.08, .95, .95)); ball(.23, mat('#e4ecf6', .4), (0, -.58, 1.24), (1.35, .8, .8)); ball(.09, M('#1a1c28', .1, 1), (0, -.78, 1.34)); eyes(0, -.6, 1.5, .11, .48)
    for s in (-1, 1): ball(.3, m, (s * .72, -.15, .45), (1.1, .5, .3), (0, s * 28, 0)); [tube([(s * .2, -.74, 1.2 + k * .05), (s * .62, -.7, 1.16 + k * .13)], .012, M('#ffffff')) for k in (0, 1)]
def turtle():
    g = mat('#6cc04a', .5, sss=.2); sh = mat('#8a5a2a', .3, coat=.8); ball(.8, sh, (0, .25, .72), (1.08, .9, .85)); lathe([(.78, .42), (.92, .46), (.9, .58), (.76, .6)], M('#e8c070'), (0, .25, 0)); [ball(.24, M('#b07a3a', .3, .8), (x, y, z), (1, .6, 1)) for x, y, z in ((0, -.45, 1.1), (-.5, -.28, 1.0), (.5, -.28, 1.0))]
    ball(.44, g, (0, -.55, 1.38), (1.05, .95, .95)); eyes(0, -.94, 1.46, .09, .42); tube([(-.14, -.96, 1.24), (0, -1.0, 1.2), (.14, -.96, 1.24)], .02, M('#2a5a1c')); [ball(.23, g, (s * .55, -.45, .2), (.9, 1.1, .85)) for s in (-1, 1)]
    for s in (-1, 1): lathe([(.13, -.015), (.16, -.015), (.16, .015), (.13, .015), (.13, -.015)], GO(), (s * .21, -1.02, 1.46), (90, 0, 0))
def parrot():
    r = mat('#e4322a', .5, sheen=.4); ball(.56, r, (0, .1, .75), (.95, .9, 1.2)); ball(.38, mat('#ffd23a', .6), (0, -.2, .7), (.9, .75, 1.15)); ball(.5, r, (0, -.05, 1.5)); [ball(.2, M('#ffffff', .4), (s * .24, -.42, 1.55), (1, .5, 1.1)) for s in (-1, 1)]; eyes(0, -.52, 1.57, .085, .5)
    ball(.21, M('#ffb42a', .2, 1), (0, -.58, 1.36), (.85, 1.1, .75)); ball(.12, M('#3a2a1c', .2, 1), (0, -.74, 1.24), (.7, .7, 1)); [prism([(-.09, 0), (.09, 0), (.05, .38), (-.05, .38)], .06, mat(c, .5), (x, 0, 1.92), (0, x * 90, 0), .02) for x, c in ((-.14, '#2f8df0'), (0, '#ffd23a'), (.14, '#2f8df0'))]
    for s in (-1, 1): ball(.42, mat('#2f78e8', .5), (s * .55, .15, .8), (.35, .8, 1.25), (0, s * -14, 0)); ball(.13, M('#ffb42a'), (s * .2, -.3, .08), (1, 1.4, .5))
def hedgehog():
    sp = mat('#5a4030', .7); f = mat('#f0cfa0', .7, sss=.2); ball(.72, sp, (0, .25, .85), (1.05, .95, 1.05)); R = random.Random(5)
    for i in range(150):
        a, b = R.uniform(0, math.tau), math.acos(R.uniform(-.5, 1)); d = Vector((math.cos(a) * math.sin(b), math.sin(a) * math.sin(b), math.cos(b)))
        if d.y < -.55 and d.z < .72: continue
        o = cyl(.055, .42, mat(('#6a4a36', '#4a3226', '#c8a070')[i % 3], .6), Vector((0, .25, .85)) + Vector((d.x * .84, d.y * .78, d.z * .86)), r2=.004, seg=8, bev=0); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    ball(.5, f, (0, -.32, .95), (1.05, .7, .95)); ball(.2, f, (0, -.72, .85), (1, 1.1, .8)); ball(.1, M('#2a1c1c', .1, 1), (0, -.95, .92)); eyes(0, -.68, 1.12, .085, .46); [ball(.15, f, (s * .3, -.5, .14), (.9, 1.3, .7)) for s in (-1, 1)]
def crow():
    b = mat('#2c3048', .35, coat=.5, sheen=.4); ball(.58, b, (0, .1, .72), (.98, .95, 1.15)); ball(.5, b, (0, -.08, 1.48)); [ball(.19, M('#ffffff', .3), (s * .2, -.46, 1.55), (1, .5, 1)) for s in (-1, 1)]; eyes(0, -.56, 1.56, .085, .36); cyl(.17, .5, M('#ffb42a', .25, 1), (0, -.74, 1.34), (98, 0, 0), r2=.02)
    for s in (-1, 1): ball(.44, b, (s * .55, .12, .75), (.35, .85, 1.25), (0, s * -16, 0)); ball(.12, M('#ffb42a'), (s * .2, -.3, .07), (1, 1.4, .5))
    lathe(L([(.52, 1.72), (.55, 1.78), (.4, 2.0), (0, 2.06)]), M('#c4241c', .6, 0, sheen=.4))
def crab():
    r = mat('#f0482a', .25, coat=.8, sss=.15); ball(.8, r, (0, .1, .72), (1.05, .75, .62)); [ball(.13, M('#ffb08a'), (x, -.42, .92), (1, .4, .8)) for x in (-.3, 0, .3)]
    for s in (-1, 1):
        tube([(s * .24, -.2, 1.05), (s * .27, -.28, 1.42)], .06, r); ball(.17, M('#ffffff', .1, 1), (s * .28, -.3, 1.52)); ball(.09, M('#10121c', .1, 1), (s * .27, -.44, 1.53)); tube([(s * .7, -.2, .75), (s * 1.02, -.35, 1.0), (s * .95, -.4, 1.3)], .11, r); ball(.3, r, (s * .92, -.42, 1.55), (.9, .55, 1.1), (0, s * -20, 0)); prism([(-.1, 0), (.1, 0), (0, .42)], .5, M('#10121c'), (s * .84, -.45, 1.6), (0, s * -20, 0), 0) if 0 else None
        ball(.16, r, (s * .7, -.44, 1.8), (.55, .5, 1.3), (0, s * 34, 0)); ball(.15, r, (s * 1.08, -.44, 1.83), (.55, .5, 1.3), (0, s * -4, 0))
        for k in range(3): tube([(s * .65, -.1 + k * .25, .55), (s * 1.05, -.2 + k * .3, .5), (s * 1.12, -.25 + k * .32, .05)], .07, r, [1, .9, .4])
    tube([(-.16, -.55, .66), (0, -.58, .6), (.16, -.55, .66)], .025, M('#7a1c10'))
def wolfy(c, belly):  # 눈썹은 안쪽이 낮아야 사나워 보인다
    m = critter(c, belly, 'point', '#2a2438', snout=.29); [prism([(-.05, 0), (.05, 0), (0, -.15)], .05, M('#ffffff', .2), (s * .15, -.84, 1.08), r=.01) for s in (-1, 1)]; [box(.3, .08, .07, M('#1c1828'), (s * .27, -.68, 1.58), (0, s * -22, 0), .02) for s in (-1, 1)]; ball(.3, m.copy(), (.82, .35, .55), (.8, .8, 1.5), (0, 30, 0)); return m
def wolf(): wolfy('#6a7490', '#c8d0e0')
def boss(): wolfy('#3c3450', '#a898c0'); [box(.12, .06, .5, M('#e4483b', .3), (-.32, -.66, 1.42), (0, 28, 0), .02)]; crown_at((0, -.02, 1.76), .4)
def penguin():
    b = mat('#26304e', .35, coat=.6); w = mat('#ffffff', .5, sss=.2); o = M('#ff9a1c', .3, .8); ball(.66, b, (0, .1, .82), (.98, .9, 1.2)); ball(.54, w, (0, -.17, .74), (.92, .75, 1.15)); ball(.52, b, (0, -.03, 1.5)); [ball(.26, w, (s * .19, -.32, 1.46), (1, .7, 1.05)) for s in (-1, 1)]; eyes(0, -.52, 1.55, .08, .38); cyl(.12, .28, o, (0, -.6, 1.4), (95, 0, 0), r2=.02)
    for s in (-1, 1): ball(.36, b, (s * .66, .05, .85), (.3, .6, 1.25), (0, s * -22, 0)); ball(.2, o, (s * .26, -.35, .08), (1, 1.4, .45))
    lathe([(.4, 1.06), (.5, 1.1), (.5, 1.22), (.4, 1.26)], M('#e4283b', .6), (0, -.02, 0)); box(.2, .1, .42, M('#e4283b', .6), (.3, -.52, .94), (0, -12, 0))
# ── 해적 장비 ──
def barrel(): lathe(L([(0, 0), (.6, 0), (.8, .55), (.86, 1.0), (.8, 1.45), (.6, 2.0), (0, 2.0)]), mat(tex='wood_table_001', scale=1.2) if 0 else WD()); [lathe([(r, z - .08), (r + .05, z - .08), (r + .05, z + .08), (r, z + .08)], ST()) for r, z in ((.72, .32), (.72, 1.68), (.83, .8), (.83, 1.2))]
def sail():
    cyl(.07, 2.1, WD(), (0, .1, 1.05)); cyl(.05, 1.7, WD(), (0, .02, 1.8), (0, 90, 0)); cyl(.05, 1.7, WD(), (0, .02, .5), (0, 90, 0)); w = M('#eef4ff', .7, 0)
    def f(B, b):
        B.ops.create_grid(b, x_segments=20, y_segments=20, size=1)
        for v in b.verts: x, y = v.co.x, v.co.y; v.co = (x * .8, -.45 * math.cos(x * 1.3) * math.cos(y * 1.3), 1.15 + y * .62)
    o = obj(bm_mesh(f), w); o.modifiers.new('s', 'SOLIDIFY').thickness = .04; [ball(r, mat('#cfe0ff', .9, emit=.5), (x, -.55, z), (1.4, .7, .8)) for x, z, r in ((-.75, .25, .28), (-.35, .18, .34), (.2, .2, .3), (.65, .28, .32))]
def twin():
    for s in (-1, 1): e = put('sword', (s * .25, s * .12, .1), (0, -35 + s * 38, 0), .78); e.location.x = s * -.32; e.location.z = .25
def chain():
    m = ST(); ball(.56, mat('#2a3040', .25, .6, coat=.8), (-.42, -.1, .56)); cyl(.14, .12, m, (-.2, -.1, 1.08), (0, 24, 0))
    for k, (x, z, t) in enumerate(((-.05, 1.3, 40), (.2, 1.52, 30), (.5, 1.62, 5), (.78, 1.5, -40), (.92, 1.22, -75))):
        o = lathe([(.13, -.05), (.23, -.05), (.23, .05), (.13, .05), (.13, -.05)], m, (x, -.1, z), (90 if k % 2 == 0 else 35, -t, 0)); o.scale = (1.3, 1, 1)
    lathe([(.26, -.1), (.38, -.1), (.38, .1), (.26, .1), (.26, -.1)], m, (.9, -.1, .75), (70, 0, 0))
def powder():
    e = put('barrel', (0, 0, 0), (0, 0, 0), .82); ball(.36, M('#fffaf0', .4), (0, -.66, .92), (1, .3, .95)); [ball(.09, M('#10121c'), (s * .13, -.76, .95)) for s in (-1, 1)]; box(.3, .1, .16, M('#fffaf0', .4), (0, -.72, .6), r=.04); tube([(0, 0, 1.6), (.15, -.1, 1.85), (.45, -.2, 1.9)], .04, M('#f0e0c0')); prism(starpts(8, .26, .12, 0), .1, mat('#ffb03a', .3, emit=2), (.52, -.22, 1.92), r=.02)
def duel():
    for s in (-1, 1):
        a = lathe(L([(0, 0), (.13, 0), (.12, .9), (.17, 1.0), (0, 1.0)]), ST(), (s * -.12, s * .1, .95), (0, s * 52, 0)); b = tube([(s * -.15, s * .1, .98), (s * -.42, s * .1, .8), (s * -.55, s * .1, .35)], .15, WD(), [.9, 1, 1.15]); lathe([(.1, -.03), (.16, -.03), (.16, .03), (.1, .03), (.1, -.03)], GO(), (s * -.22, s * .1, .68), (90, 0, 0))
    prism(starpts(8, .28, .13, 0), .1, mat('#ffb03a', .3, emit=1.6), (0, -.2, 1.85), r=.02)
def feast(): put('sikhye', (-.6, .2, 0), s=.8); ball(.42, mat('#b8622a', .35, coat=.7, noise=5), (.35, -.1, .5), (1.15, .95, .95)); cyl(.075, .7, M('#fff4e0'), (.85, -.1, .95), (0, 48, 0)); [ball(.12, M('#fff4e0'), (1.1, -.1 + s * .07, 1.2)) for s in (-1, 1)]; lathe([(0, .02), (.75, .02), (.95, .14), (.9, .16), (.7, .07), (0, .07)], M('#ffffff', .1, 1), (.3, -.1, 0))
def arrows():
    for k, (x, r) in enumerate(((-.5, 24), (0, 0), (.5, -24))): g = D.objects.new('a', None); bpy.context.collection.objects.link(g); q = [cyl(.05, 1.5, WD(), (0, 0, .85)), prism([(-.17, 1.45), (.17, 1.45), (0, 1.85)], .1, ST(), r=.02), ball(.2, mat('#ff7a1c', .4, emit=1.6), (0, -.05, 1.58), (.9, .9, 1.5)), ball(.12, mat('#ffe08a', .4, emit=2.4), (0, -.18, 1.55), (.9, .8, 1.5)), prism([(-.18, .0), (0, .15), (.18, 0), (.18, .3), (0, .45), (-.18, .3)], .05, M('#e4483b'), r=.01)]; [setattr(o, 'parent', g) for o in q]; g.location = (x * .6, k * .1, .05); g.rotation_euler = (0, math.radians(-r), 0)
def broom():
    g = D.objects.new('b', None); bpy.context.collection.objects.link(g); q = [cyl(.065, 1.4, WD(), (0, 0, 1.45)), lathe(L([(0, 0), (.48, 0), (.42, .35), (.18, .8), (0, .85)]), mat('#e8b84a', .8, noise=30)), lathe([(.2, .66), (.27, .68), (.25, .8), (.18, .82)], M('#c4241c'))]; [setattr(o, 'parent', g) for o in q]; g.rotation_euler = (0, math.radians(30), 0); g.location = (-.5, 0, .15); [ball(r, mat('#f0ead8', .9, emit=.2), (x, -.2, r * .8)) for x, r in ((.35, .16), (.65, .22), (.98, .14))]
# ── 왕궁, 과일, 바다 ──
def crown_at(loc, s):
    g = GO(); e = D.objects.new('cr', None); bpy.context.collection.objects.link(e); q = [lathe([(.8, 0), (.86, 0), (.9, .32), (.84, .32)], g)]
    for k in range(8): a = k * math.tau / 8; o = prism([(-.32, 0), (.32, 0), (0, .62)], .07, g, (math.cos(a) * .86, math.sin(a) * .86, .28), (0, 0, math.degrees(a) + 90), .02); q += [o, ball(.11, M('#fffaf0', .1, 1), (math.cos(a) * .87, math.sin(a) * .87, .94)), ball(.09, M(('#e4283b', '#2f8df0')[k % 2], .05, 1), (math.cos(a) * .92, math.sin(a) * .92, .16))]
    for o in q: o.parent = e
    e.location = loc; e.scale = (s,) * 3; return e
def crown(): crown_at((0, 0, .45), 1.12)
def letter():
    p = M('#fff6e2', .6, 0); box(2.0, .1, 1.35, p, (0, 0, .95), r=.03); prism([(-.98, .66), (.98, .66), (0, -.18)], .06, M('#f4e2c0', .6, 0), (0, -.08, .96), r=.02); [tube([(s * .98, -.06, .3), (s * .1, -.06, .95)], .012, M('#d8bc90')) for s in (-1, 1)]; cyl(.26, .1, M('#c4182a', .25, .8), (0, -.13, .82), (90, 0, 0), bev=.04); h = put('heart', (0, -.2, .7), s=.13)
def strawberry():
    r = mat('#e8202a', .2, coat=.8, sss=.2); lathe(L([(0, 0), (.3, .12), (.72, .8), (.78, 1.25), (.5, 1.6), (0, 1.66)]), r); R = random.Random(2)
    for i in range(46): z = R.uniform(.25, 1.5); a = R.uniform(0, math.tau); q = [(0, 0), (.12, .3), (.3, .43), (.8, .72), (1.25, .79), (1.5, .62), (1.6, .5)]; w = next(a1[1] + (b1[1] - a1[1]) * (z - a1[0]) / (b1[0] - a1[0]) for a1, b1 in zip(q, q[1:]) if a1[0] <= z <= b1[0]); ball(.035, M('#ffe08a'), (math.cos(a) * w, math.sin(a) * w, z), (1, 1, 1.5))
    [leaf(M('#3aa83a', .5), (0, 0, 1.62), (-8, 0, a), .55) for a in range(0, 360, 60)]; cyl(.05, .3, M('#3aa83a'), (0, 0, 1.8))
def banana():
    m = mat('#ffd42a', .35, coat=.5, sss=.2)
    for k, y in ((0, .22), (1, -.02), (2, -.26)): tube([(-.85 + k * .1, y, 1.65 - k * .1), (-.72 + k * .1, y, .95 - k * .1), (-.25 + k * .1, y, .42 - k * .06), (.4 + k * .1, y, .34 - k * .04), (.95 + k * .05, y, .72 - k * .05)], .25, m, [.35, .95, 1.15, 1, .28])
    cyl(.13, .36, M('#7a5a1c'), (-.82, 0, 1.75), (0, -10, 0))
def plum():
    ball(.78, mat('#7a2ab0', .15, coat=.9, sss=.2), (0, 0, .78), (1.02, 1, 1)); ball(.76, mat('#8a34c4', .15, coat=.9, sss=.2), (.06, -.04, .78), (.98, 1, .99)); tube([(0, 0, 1.5), (.05, 0, 1.85)], .05, M('#6a4a1c')); leaf(M('#4fb83a', .5), (.05, 0, 1.75), (0, 20, -60), .7)
def kiwi():
    ball(.86, mat('#8a6a3a', .9, noise=30), (0, .25, .95), (1, .55, 1)); cyl(.8, .08, mat('#8ad03a', .25, coat=.8, sss=.3), (0, -.3, .95), (90, 0, 0), bev=.03); cyl(.27, .1, mat('#f4f8d0', .4, sss=.3), (0, -.31, .95), (90, 0, 0)); [ball(.05, M('#1c1c14', .1, 1), (math.cos(a) * .42, -.35, .95 + math.sin(a) * .42), (1, .5, 1.6), (0, 90 - math.degrees(a), 0)) for a in [k * math.tau / 14 for k in range(14)]]
def anchor(): m = mat('#3a5a8a', .25, .7, coat=.6); cyl(.1, 1.5, m, (0, 0, .95)); tube([(-.85, 0, .75), (-.6, 0, .3), (0, 0, .12), (.6, 0, .3), (.85, 0, .75)], .11, m, [.6, 1, 1.2, 1, .6]); [prism([(-.22, 0), (.22, 0), (0, .36)], .12, m, (s * .86, 0, .66), (0, s * -8, 0)) for s in (-1, 1)]; cyl(.08, .9, m, (0, 0, 1.45), (0, 90, 0)); lathe([(.14, -.06), (.27, -.06), (.27, .06), (.14, .06), (.14, -.06)], m, (0, 0, 1.85), (90, 0, 0))
def fishy():
    b = mat('#ff8a2a', .25, coat=.8, sss=.2); ball(.72, b, (-.12, 0, 1.0), (1.15, .5, .82)); [prism([(0, 0), (.62, .5), (.5, 0), (.62, -.5)], .1, b, (.62, 0, 1.0), r=.04)]; prism([(-.35, 0), (.3, 0), (.15, .42), (-.05, .4)], .09, b, (-.1, 0, 1.5), r=.03); [cyl(.02, .02, b, (0, 0, 1))]
    for x in (-.2, .2): ball(.5, M('#ffffff', .3, .8), (x, 0, 1.0), (.16, .76, 1.08)); 
    ball(.16, M('#ffffff', .1, 1), (-.58, -.24, 1.15)); ball(.09, M('#10121c', .1, 1), (-.61, -.36, 1.15)); ball(.09, M('#d8480c'), (-.95, -.05, .9), (.6, 1, .7))
def bell(): cyl(.95, .22, WD(), (0, 0, .11), bev=.05); lathe(L([(0, 1.12), (.3, 1.08), (.7, .78), (.8, .4), (.86, .3), (.78, .28)]), mat('#e8eef6', .08, 1)); cyl(.1, .26, GO(), (0, 0, 1.2)); ball(.17, M('#e4283b', .15, 1), (0, 0, 1.36), (1.1, 1.1, .7)); [tube([(s * .95, -.2, 1.0 + k * .28), (s * (1.12 + k * .04), -.2, 1.08 + k * .34)], .04, mat('#ffd23a', .3, emit=.8)) for s in (-1, 1) for k in (0, 1)]
PC = ['#e8463a', '#3a86f0', '#43b84a', '#f06aa8', '#ffc42e']
THINGS = {k: v for k, v in dict(mushroom=mushroom, dew=drop, herb=herb, flower=flower, moondust=moondust, star=star, tteok=tteok, fry=fry, sundae=sundae, mandu=mandu, gimbap=gimbap, cheese=cheese, sikhye=sikhye, sword=sword, shield=shield, cannon=cannon, coconut=coconut, hook=hook, chest=chest, wave=wave, spyglass=spyglass, captain=captain, mate=mate, rebel=rebel, ghost=ghost, sheep=sheep, rabbit=rabbit, mole=mole, octopus=octopus, shell=shell, pearl=pearl, tree=tree, clay=clay, sprout=sprout, rock=rock, hut=hut, goldbar=goldbar, pickaxe=pickaxe, train=train, lock=lock, carrot=carrot, station=station, comet=comet, hole=hole, rocket=rocket, fest=fest, warp=warp, heart=heart, fence=fence, cat=cat, fox=fox, bear=bear, otter=otter, seal=seal, turtle=turtle, parrot=parrot, hedgehog=hedgehog, crow=crow, crab=crab, wolf=wolf, boss=boss, penguin=penguin, barrel=barrel, sail=sail, twin=twin, chain=chain, powder=powder, duel=duel, feast=feast, arrows=arrows, broom=broom, crown=crown, letter=letter, strawberry=strawberry, banana=banana, plum=plum, kiwi=kiwi, anchor=anchor, fishy=fishy, bell=bell,
    potion0=potion(PC[0]), potion1=potion(PC[1]), potion2=potion(PC[2]), potion3=potion(PC[3]), potion4=potion(PC[4]),
    planet0=planet('#ffb0c8', '#ffe0ea'), planet1=planet('#3f9a4a', '#a8d85a', 'sprout'), planet2=planet('#1f78d8', '#7ad0ff'), planet3=planet('#ff7ab8', '#ffe08a', 'ring'), planet4=planet('#d8963a', '#ffd88a', 'band'), planet5=planet('#3a1a1a', '#ff5a1c'), planet6=planet('#8ad8f0', '#ffffff', 'ring'), planet7=planet('#e8a01c', '#fff0a0', 'crown')).items()}
from people import PEOPLE
from gear import PROPS
THINGS.update(PROPS)
from more import MORE
THINGS.update(MORE)
from korea import KOREA
THINGS.update(KOREA)
from world import WORLD
THINGS.update(WORLD)
from sea import SEA
THINGS.update(SEA, x_chest=chest)
THINGS.update({'p_' + k: v for k, v in PEOPLE.items()})
if __name__ == '__main__':
    out, px, spp, *ids = sys.argv[1:]; os.makedirs(out, exist_ok=True)
    for k in ids or THINGS:
        s = reset(); sky('studio_small_09', .8, 40); s.render.film_transparent = True
        try: put(k)
        except Exception: import traceback; traceback.print_exc(); print('실패', k); continue
        light('AREA', (-3, -5, 5), 330, '#fff4e4', 2, (0, 0, 1)); light('AREA', (4, 2, 3), 160, '#cfe4ff', 2, (0, 0, 1))
        c = cam((0, -9, 1.9), (0, 0, 1.16), 108) if k[:2] in ('p_', 'd_', 'c_') else cam((0, -9, 3.2), (0, 0, 1.0), 122); s.render.resolution_x = s.render.resolution_y = int(px); s.cycles.samples = int(spp)
        s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.filepath = f'{out}/{k}.png'; bpy.ops.render.render(write_still=True)
