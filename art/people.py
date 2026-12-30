"""카드에 나오는 사람들. 여러 덩어리를 하나로 녹여 붙인 뒤 다듬어 점토 인형처럼 만든다.
흉상은 바닥 z=0, 높이 약 2, 앞은 -y."""
from kit import *
import bmesh
TAU = math.tau
def WD(): return mat('#7a4c28', .6, noise=18)
def ST(): return mat('#c8d0dc', .22, 1)
def clay(parts, m, vox=.03, smooth=6, k=.6):
    """겹친 덩어리들을 이음매 없는 한 덩어리로"""
    for o in parts:
        if o.parent: o.matrix_world = o.matrix_world
    with bpy.context.temp_override(active_object=parts[0], selected_editable_objects=parts, object=parts[0]): bpy.ops.object.join()
    o = parts[0]
    with bpy.context.temp_override(active_object=o, selected_editable_objects=[o], object=o): bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o.data.materials.clear(); o.data.materials.append(m)
    q = o.modifiers.new('r', 'REMESH'); q.mode = 'VOXEL'; q.voxel_size = vox; q.use_smooth_shade = True; q = o.modifiers.new('s', 'SMOOTH'); q.factor = k; q.iterations = smooth; return o
def surf(fn, nu, nv, m, thick=.03, close=True, sub=1):
    """u(둘레) v(안에서 밖으로) 함수로 만드는 천이나 모자"""
    def f(B, b):
        g = [[b.verts.new(fn(i / nu, j / nv)) for j in range(nv + 1)] for i in range(nu if close else nu + 1)]; n = len(g)
        for i in range(n if close else n - 1):
            for j in range(nv): b.faces.new((g[i][j], g[(i + 1) % n][j], g[(i + 1) % n][j + 1], g[i][j + 1]))
        B.ops.remove_doubles(b, verts=b.verts[:], dist=.0005); B.ops.recalc_face_normals(b, faces=b.faces)
    o = obj(bm_mesh(f), m)
    if thick: q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = thick; q.offset = 0
    if sub: q = o.modifiers.new('u', 'SUBSURF'); q.levels = q.render_levels = sub
    return o
def cut(o, keep):
    """조건에 맞는 면만 남긴다"""
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b, geom=[v for v in b.verts if not keep(v.co)], context='VERTS'); b.to_mesh(o.data); b.free(); return o
def cloth(c, r=.85, sheen=.4): return mat(c, r, sheen=sheen, noise=60)
def leather(c): return mat(c, .5, coat=.15, noise=14)
def steel(c='#aab4c4'): return mat(c, .28, 1)
def gold(): return mat('#f0b83a', .22, 1)
SKIN = {'fair': '#f2c4a0', 'rosy': '#eeb291', 'tan': '#d59a6c', 'brown': '#a4683f', 'dark': '#74452b', 'pale': '#e6d2c2'}
def skin(t): return mat(SKIN[t], .48, coat=.12, sss=.22)

def head(t='fair', eye='#5a3a1c', jaw=1.0, nose=1.0, fem=False, old=False, brow='#3a2418', frown=0, smile=.5, lips=None, open_=.5, wide=1.0):
    s = skin(t); p = [ball(.52, s, (0, .06, 1.42), (.92, 1.0, 1.0)), ball(.4, s, (0, -.06, 1.14), (.9 * jaw, .95, .92)), ball(.13 if fem else .17, s, (0, -.36, .89), (1.15 * jaw, .8, .8)), cyl(.2 if fem else .25, .6, s, (0, .08, .72))]
    for x in (-1, 1):
        p += [ball(.17, s, (x * .25, -.32, 1.13), (1, .75, .95)), ball(.15, s, (x * .49, .08, 1.25), (.42, .8, 1.15), (0, x * 14, 0)), ball(.075 * nose, s, (x * .068 * nose, -.545, 1.14), (1, 1, .85))]
        if not fem: p.append(tube([(x * .06, -.47, 1.5), (x * .2, -.45, 1.53), (x * .35, -.34, 1.48)], .06, s, [.6, 1, .6]))
    p.append(tube([(0, -.42, 1.46), (0, -.5, 1.3), (0, -.61 - .03 * nose, 1.17)], .07 * nose, s, [.7, .85, 1.35])); clay(p, s, .024, 5)
    for x in (-1, 1):
        ex, ey, ez, r = x * .195 * wide, -.345, 1.335, .118 if fem else .108
        ball(r, mat('#fbf8f2', .12, coat=1), (ex, ey, ez)); ball(r * .66, mat(eye, .15, coat=1), (ex * .97, ey - r * .62, ez), (1, .55, 1)); ball(r * .36, mat('#0c0a0c', .1, coat=1), (ex * .97, ey - r * .9, ez), (1, .4, 1)); ball(r * .15, mat('#ffffff', .2, emit=2), (ex * .97 - r * .24, ey - r * 1.08, ez + r * .26))
        lid = ball(r * 1.17, s, (0, 0, 0)); cut(lid, lambda v: v.z > r * (.95 * open_ - .02) - v.y * .15); lid.location = (ex, ey - .002, ez); lid.rotation_euler = (math.radians(-4), 0, math.radians(x * 6)); q = lid.modifiers.new('t', 'SOLIDIFY'); q.thickness = .02
        low = ball(r * 1.12, s, (0, 0, 0)); cut(low, lambda v: v.z < -r * .62); low.location = (ex, ey, ez)
        if fem: h = r * (.95 * open_ - .02) + .02; w = math.sqrt(max(.001, (r * 1.2) ** 2 - h ** 2)); tube([(ex - w * .95, ey - .02, ez + h * .7), (ex - w * .5, ey - w * .8, ez + h), (ex, ey - w * .98, ez + h * 1.12), (ex + w * .5, ey - w * .8, ez + h), (ex + w * (1.15 if x > 0 else .95), ey - .02, ez + h * .85)] if x > 0 else [(ex - w * 1.15, ey - .02, ez + h * .85), (ex - w * .5, ey - w * .8, ez + h), (ex, ey - w * .98, ez + h * 1.12), (ex + w * .5, ey - w * .8, ez + h), (ex + w * .95, ey - .02, ez + h * .7)], .016, mat('#1c1214', .4), [.5, 1, 1.2, 1, .5])
        bz = 1.52 + (.02 if fem else 0); hb = mat(brow, .8); tube([(x * .075, -.485, bz - frown * .07), (x * .2, -.475, bz + .035), (x * .35, -.375, bz - .02 + frown * .03)], .024 if fem else .04, hb, [.8, 1.1, .35], n=8)
    lc = mat(lips or ('#c24a4c' if fem else '#a85a48'), .35, coat=.4); w = .115 if fem else .14; z = .975
    tube([(-w, -.42, z + smile * .06), (-w * .4, -.475, z + .008), (0, -.485, z), (w * .4, -.475, z + .008), (w, -.42, z + smile * .06)], .026 if fem else .02, lc, [.35, 1, .8, 1, .35], n=8); tube([(-w * .7, -.43, z - .02), (0, -.475, z - .042), (w * .7, -.43, z - .02)], .03 if fem else .022, lc, [.3, 1, .3], n=8)
    if old:
        d = mat('#b98262' if t != 'dark' else '#54301c', .7)
        for x in (-1, 1): tube([(x * .12, -.505, 1.13), (x * .2, -.44, 1.02), (x * .21, -.4, .93)], .009, d, [.4, 1, .2], n=6)

def strands(paths, c, r=.05, vox=.02, smooth=2, extra=()):
    h = mat(c, .42, coat=.25, sheen=.3); return clay([tube(p, r, h, [.7, 1, .85, .25][:len(p)] if len(p) == 4 else None, n=8) for p in paths] + list(extra), h, vox, smooth, .5)
def scalp(a, e, r=1.0):
    """a: 둘레(앞이 0), e: 정수리에서 내려온 각도"""
    a, e = math.radians(a), math.radians(e); return Vector((math.sin(a) * math.sin(e) * .5 * r, .07 - math.cos(a) * math.sin(e) * .54 * r, 1.42 + math.cos(e) * .54 * r))
def cap(m_, front=62, back=118, r=1.0):
    h = ball(.55 * r, m_, (0, 0, 0), (.95, 1.02, 1.0)); cut(h, lambda v: v.z > .55 * math.cos(math.radians(front + (back - front) * min(1, max(0, (math.atan2(abs(v.x), -v.y) / math.pi - .22) * 2.2))))); h.location = (0, .07, 1.43); q = h.modifiers.new('t', 'SOLIDIFY'); q.thickness = .05; q.offset = 0; return h
def hair(style, c):
    R = random.Random(7); P = []
    m_ = mat(c, .42)
    if style in ('short', 'slick', 'side'):
        for i in range(96):
            a = i * 137.5 % 360; e = 12 + 96 * math.sqrt(i / 96); lim = 58 if min(a, 360 - a) < 55 else 112
            if e > lim: continue
            sw = 34 if style == 'side' else 0; d = 24 if style != 'slick' else 30; P.append([scalp(a, max(2, e - d), 1.0), scalp(a + sw * .4, e - 6, 1.09), scalp(a + sw, e + 9, 1.07), scalp(a + sw, e + 18, 1.0)])
        return strands(P, c, .062, extra=[cap(m_, 52, 112)])
    if style == 'curly':
        ps = [ball(R.uniform(.12, .19), m_, scalp(i * 137.5 % 360, 8 + 104 * math.sqrt(i / 70), 1.12)) for i in range(70) if not (min(i * 137.5 % 360, 360 - i * 137.5 % 360) < 58 and 8 + 104 * math.sqrt(i / 70) > 62)]; return clay(ps + [cap(m_, 52, 118)], mat(c, .6, sheen=.4), .028, 2)
    if style in ('long', 'wavy', 'half', 'bob'):
        L_ = {'long': .15, 'wavy': .12, 'half': .1, 'bob': .82}[style]
        for i in range(44):
            a = 52 + i * (256 / 43); s = math.sin(math.radians(a)); cc = math.cos(math.radians(a)); w = .09 * math.sin(i * 1.9) * (style == 'wavy'); bx = lambda k, z: Vector((s * (.56 + k) + w * (1.5 - z), .09 - cc * (.56 + k * .8), z)); P.append([scalp(a, 28, 1.07), scalp(a, 84, 1.12), bx(.03, (1.0 + L_) / 2 + .1), bx(.05 if style != 'bob' else -.05, L_ + .05 * math.sin(i * 2.7))])
        for i in range(26): a = -90 + i * 180 / 25; P.append([scalp(a * .2, 6, 1.05), scalp(a * .55 + (18 if a > 0 else -18), 38, 1.12), scalp(a * .8 + (26 if a > 0 else -26), 62, 1.11), scalp(a * .9 + (30 if a > 0 else -30), 86, 1.08)])
        return strands(P, c, .068, extra=[cap(m_, 48, 120)])
    if style in ('bun', 'braid', 'pony'):
        for i in range(60): a = i * 6; e0 = 60 if min(a, 360 - a) < 60 else 108; P.append([scalp(a, e0, 1.02), scalp(a, e0 * .72, 1.1), scalp(a, e0 * .4, 1.1), scalp(180, 18, 1.06)])
        ex = [cap(m_, 58, 116)]
        if style == 'bun':
            for k in range(3): ex.append(tube([Vector((math.cos(q + k * 2) * .15, .2 + math.sin(q + k * 2) * .15, 1.98 + .07 * k * .8 + .05 * math.sin(q))) for q in [j * TAU / 10 for j in range(11)]], .09, m_))
        else:
            for x in ((-1, 1) if style == 'braid' else (1,)):
                for k in range(9): ex.append(ball(.13 - k * .006, m_, (x * (.47 + .1 * min(1, k / 3)), -.02 - k * .045, 1.12 - k * .115), (1, .85, .85), (0, 30 if k % 2 else -30, 0)))
        return strands(P, c, .05, extra=ex)
def beard(c, L_=.5, w=1.0, full=True, tache=True):
    P = []; R = random.Random(3)
    if full:
        for i in range(46):
            a = -1 + 2 * i / 45; x = a * .4 * w; y0 = -.44 + abs(a) ** 2 * .36; z0 = .95 + abs(a) ** 2 * .22; ln = L_ * (1 - abs(a) ** 1.6 * .72) * R.uniform(.88, 1.08); P.append([(x, y0 + .02, z0), (x * 1.06, y0 - .07, z0 - ln * .3), (x * .9 + .02 * math.sin(i * 1.7), y0 - .07, z0 - ln * .7), (x * .62 + .02 * math.sin(i), y0 - .01, z0 - ln)])
        for i in range(24): a = -1 + 2 * i / 23; P.append([(a * .33 * w, -.41 + a * a * .2, .92), (a * .35, -.44 + a * a * .2, .85), (a * .3, -.42 + a * a * .2, .78), (a * .2, -.33, .74)])
    if tache:
        for x in (-1, 1):
            for k in range(8): P.append([(x * .015, -.555 + k * .006, 1.055 - k * .007), (x * .1, -.55 + k * .008, 1.045 - k * .012), (x * (.2 + .012 * k), -.47 + k * .004, .99 - k * .012), (x * (.29 - .012 * k), -.4, .985 + (.05 if not full else -.06) - k * .012)])
    return strands(P, c, .036, .016, 1)

# ── 몸과 옷 ──
def torso(m, fem=False, big=1.0, name=None):
    w = (.62 if fem else .76) * big; p = [ball(.5, m, (0, .1, .28), (w * 1.12, .74, .78)), ball(.42, m, (0, .1, .02), (w * 1.3, .8, .9)), cyl(.27, .3, m, (0, .1, .62), r2=.2)]
    for x in (-1, 1): p += [ball(.25 if not fem else .2, m, (x * w * .74, .1, .36), (1, .95, .95)), ball(.22 if not fem else .17, m, (x * w * .84, .08, .08), (1, 1, 1.5))]
    if fem: p += [ball(.2, m, (x * .19, -.16, .2), (1, .8, .95)) for x in (-1, 1)]
    o = clay(p, m, .03, 10); bpy.context.view_layer.update(); return bake(o)
def bake(o):
    d = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(d)); m = o.data.materials[0]; o.modifiers.clear(); o.data = me; me.materials.clear(); me.materials.append(m); cut(o, lambda v: v.z > -.02); return o
def shell(t, m, k=1.05, keep=lambda v: True, thick=.045):
    """몸 위에 덧입히는 옷: 몸을 조금 부풀려 필요한 만큼만 남긴다"""
    o = obj(t.data.copy(), m); o.data.materials.clear(); o.data.materials.append(m)
    b = bmesh.new(); b.from_mesh(o.data); b.normal_update()
    for v in b.verts: v.co += v.normal * (k - 1)
    b.to_mesh(o.data); b.free(); cut(o, keep); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = thick; q.offset = 1; q = o.modifiers.new('b', 'BEVEL'); q.width = .012; q.segments = 2; return o
def folds(o, amt=.02, n=9, seed=1):
    R = random.Random(seed); K = [(R.uniform(-1, 1), R.uniform(3, 9), R.uniform(0, 6)) for _ in range(n)]
    b = bmesh.new(); b.from_mesh(o.data); b.normal_update()
    for v in b.verts: v.co += v.normal * amt * sum(math.sin(v.co.x * q * (1.5 + s) + v.co.z * q * 1.3 * s + p) for s, q, p in K) / n * 1.8
    b.to_mesh(o.data); b.free(); return o
def bandana(c, mask=False):
    m = cloth(c)
    if mask: # 코와 입을 가린 수건
        return surf(lambda u, v: Vector((math.sin((u - .5) * 4.4) * (.5 - .06 * v), .06 - math.cos((u - .5) * 4.4) * (.62 - .1 * v) , 1.2 - v * (.62 - abs(u - .5) * .9) + .015 * math.sin(u * 40) * v)), 48, 14, m, .025, False)
    surf(lambda u, v: Vector((math.sin(u * TAU) * (.29 + .07 * math.sin(v * math.pi)), .06 - math.cos(u * TAU) * (.3 + .09 * math.sin(v * math.pi)), .66 - v * .16 + .02 * math.sin(u * 50 + v * 6))), 60, 8, m, .03)
    return surf(lambda u, v: Vector(((u - .5) * .74 * (1 - v), -.3 - .14 * math.sin(v * 2.2) - .03 * math.cos((u - .5) * 26), .62 - v * .42)), 24, 12, m, .025, False)
def collar(c, h=.17, open_=.5):
    m = cloth(c, .7)
    for x in (-1, 1): surf(lambda u, v: Vector((x * (math.sin(.25 + u * 2.6) * (.27 + v * .09)), .06 - math.cos(.25 + u * 2.6) * (.31 + v * .1), .6 + h * .35 * (1 - v * 1.5) + (.05 if u > .3 else 0) - v * (.12 if u < .3 else .02))), 24, 5, m, .022, False)
def buttons(c, x=0, zs=(.44, .28, .12), y=-.32, metal=True):
    for z in zs: cyl(.032, .03, mat(c, .25, 1 if metal else 0, coat=.5), (x, y - (.03 if z < .3 else 0), z), (90, 0, 0), bev=.012)
def star(loc, r=.17, m=None, n=5):
    m = m or gold(); from things import prism, starpts; e = D.objects.new('st', None); bpy.context.collection.objects.link(e); q = [prism(starpts(n, r, r * .48, 0), .05, m, r=.012)] + [ball(r * .16, m, (math.sin(k * TAU / n) * r, 0, math.cos(k * TAU / n) * r)) for k in range(n)] + [cyl(r * .3, .07, m, (0, 0, 0), (90, 0, 0), bev=.015)]
    for o in q: o.parent = e
    e.location = loc; e.rotation_euler = (math.radians(-14), 0, math.radians(18 if loc[0] > 0 else -18)); return e

# ── 모자 ──
def cowboy(c, band='#2a1a10', tilt=0, curl=1.0, s=1.0, z=1.72):
    def f(u, v):
        a = u * TAU; sx, sy = math.sin(a), -math.cos(a)
        if v < .5:
            t = v / .5; r = .46 * min(1, t ** .55 * 1.02) * (1 - .1 * (1 - t)); h = .54 - .06 * t ** 3 - (0 if t < .75 else ((t - .75) / .25) ** 1.2 * .46); x, y = sx * r, sy * r * 1.12
            if t < .8: h -= .17 * math.exp(-(x / .11) ** 2) * (1 - t * .5) + .05 * max(0, -y / .5)
            if y < -.1: x *= 1 - .24 * min(1, max(0, h) / .5) * min(1, (-y - .1) / .25)
            return Vector((x, y, h))
        t = (v - .5) / .5; r = .45 + t * .47; x, y = sx * r * .98, sy * r * 1.14; return Vector((x * (1 - .16 * curl * abs(sx) ** 3 * t), y, .02 + curl * .36 * abs(sx) ** 2.4 * t ** 1.5 - .1 * abs(sy) ** 3 * t ** 1.4))
    o = surf(f, 72, 44, mat(c, .75, sheen=.35, noise=40), .035); b = surf(lambda u, v: Vector((math.sin(u * TAU) * .468, -math.cos(u * TAU) * .468 * 1.12, .06 + v * .08)), 60, 3, leather(band), .03); e = D.objects.new('hat', None); bpy.context.collection.objects.link(e)
    for q in (o, b): q.parent = e
    e.location = (0, .05, z); e.rotation_euler = (math.radians(-7), math.radians(tilt), 0); e.scale = (1.12 * s,) * 3; return e
def brimhat(c, band, r=.4, h=.62, brim=.22, z=1.74, flare=1.0, round_=False, tilt=0):
    p = [(0, h), (r * .7, h), (r * flare, h - .02), (r * flare * 1.0, h - .06), (r, .06), (r + .03, .01), (r + brim, .03), (r + brim + .02, .06)] if not round_ else [(0, h), (r * .5, h * .95), (r * .88, h * .66), (r, .08), (r + .03, .01), (r + brim * .7, .02), (r + brim, .08)]
    a = lathe([(x * 1.08, y) for x, y in (smooth_pts2(p) if round_ else p)], mat(c, .6, sheen=.5)); q = a.modifiers.new('t', 'SOLIDIFY'); q.thickness = .03; b = lathe([(r * 1.09, .03), (r * 1.12, .04), (r * 1.115, .15), (r * 1.09, .16)], cloth(band)); e = D.objects.new('hat', None); bpy.context.collection.objects.link(e)
    for q in (a, b): q.parent = e
    e.location = (0, .06, z); e.rotation_euler = (math.radians(-6), math.radians(tilt), 0); e.scale = (1.08, 1.18, 1.1); return e
def smooth_pts2(p): return [(max(0, v.x), v.z) for v in smooth_pts([(a, 0, b) for a, b in p], 8)]
def crown(s=.56, z=1.78, gems=True, tall=1.0, pts=8):
    from things import prism
    g = gold(); e = D.objects.new('cr', None); bpy.context.collection.objects.link(e); q = [lathe([(.93, 0), (.99, 0), (1.01, .3), (.95, .3), (.93, 0)], g), lathe([(.97, -.02), (1.03, -.02), (1.03, .05), (.97, .05), (.97, -.02)], g), lathe([(.98, .26), (1.05, .26), (1.05, .33), (.98, .33), (.98, .26)], g)]
    for k in range(pts):
        a = k * TAU / pts; x, y = math.cos(a), math.sin(a); r = math.degrees(a) + 90; q += [prism([(-.3, 0), (.3, 0), (.16, .22 * tall), (.13, .4 * tall), (0, .62 * tall), (-.13, .4 * tall), (-.16, .22 * tall)], .06, g, (x, y, .28), (0, 0, r), .02), ball(.085, g, (x, y, .3 + .64 * tall))]
        if gems: q.append(ball(.1, mat(('#d8142a', '#1c54d8', '#12a04a')[k % 3], .04, coat=1), (x * 1.02, y * 1.02, .16), (1, 1, .8)))
    for o in q: o.parent = e
    e.location = (0, .06, z); e.rotation_euler = (math.radians(-6), 0, 0); e.scale = (s * .98, s * 1.05, s); return e
def hood(c, deep=0):
    m = cloth(c); return surf(lambda u, v: Vector((math.sin((u - .5) * 5.0) * (.62 + .08 * v + (.05 if v > .9 else 0)) * (1 - max(0, (abs(v - .5) - .1)) * .2) * math.sin(.14 + (1 - v) * 0 + 1.45) , .16 - math.cos((u - .5) * 5.0) * .6, 1.4)), 4, 4, m) if 0 else clay_hood(m, deep)
def clay_hood(m, deep):
    o = ball(.66, m, (0, 0, 0), (1.0, 1.06, 1.12)); cut(o, lambda v: not (v.y < -.28 - deep * .1 and (v.x / .46) ** 2 + ((v.z + .02) / .6) ** 2 < 1.0 + 0 * v.z)); o.location = (0, .1, 1.4); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = .06; q.offset = 1; q = o.modifiers.new('b', 'BEVEL'); q.width = .02
    surf(lambda u, v: Vector((math.sin(u * TAU) * (.4 + v * .42 + .02 * math.sin(u * 44)), .1 - math.cos(u * TAU) * (.42 + v * .26 + .02 * math.sin(u * 44)), .86 - v ** 1.3 * .5)), 70, 10, m, .04); return o

# ── 사람들 ──
def western(shirt, vest=None, scarf=None, coat=None, fem=False, big=1.0, badge=None, bx=.3):
    t = folds(torso(cloth(shirt), fem, big), .016); y = lambda v: v.y < .02
    if vest: shell(t, leather(vest), 1.03, lambda v: abs(v.x) > .1 + max(0, .52 - v.z) * -.12 + max(0, v.z - .34) * .55 and v.z < .62 and abs(v.x) < .56 * big, .03)
    if coat: folds(shell(t, leather(coat), 1.05, lambda v: v.y > -.02 or abs(v.x) > .17 + (v.z - .1) * .25, .05), .01)
    if not scarf: collar(shirt)
    else: bandana(scarf)
    if not fem or vest: buttons('#d8b060', 0)
    if badge: star((bx, -.33 * big, .3), .17, badge)
def P_sheriff(): western('#e8dcc0', '#5a3418', '#b8241c', '#3a2a20', badge=gold()); head('tan', '#4a3420', 1.05, brow='#4a3020', smile=.3, frown=.4); hair('short', '#4a3020'); beard('#5a3a22', full=False); cowboy('#e0cda4', '#5a3418')
def P_deputy(): western('#6a8ab0', '#8a5a30', None, badge=steel('#d8dee8')); head('fair', '#3a6a9a', .95, brow='#a8702c', smile=.8); hair('short', '#b8803a'); cowboy('#8a5c34', '#2a1a10', tilt=-4)
def P_outlaw(): western('#2a2628', None, None, '#3c2c22', big=1.05); head('tan', '#2a1a10', 1.1, brow='#1a1210', frown=1.2, open_=.3); hair('short', '#1a1412'); bandana('#b01c1c', True); cowboy('#241c1a', '#7a1c14', tilt=5)
def P_renegade(): western('#7a7468', '#2c2a30', '#4a5a3a', '#4a4438'); head('fair', '#5a7a4a', 1.0, brow='#5a4a3a', frown=.8, smile=-.5, open_=.35); hair('short', '#6a5442'); beard('#6a5442', .12, tache=True); cowboy('#5a5248', '#1a1a1a', tilt=-9)
def P_cooper(): western('#c8b890', '#6a4a2c', '#4a6a8a', big=1.08); head('rosy', '#4a6a8a', 1.1, 1.25, old=True, brow='#e8e4dc', smile=.8); beard('#efebe2', .62, 1.1); hair('short', '#e8e4dc'); brimhat('#a88a5a', '#5a3a1c', .42, .3, .26, round_=True)
def P_quick(): western('#a83a2a', '#4a2c1a', '#f0d8a0', fem=True); head('fair', '#3a8a4a', fem=True, brow='#a84818', smile=1); hair('wavy', '#c4501c'); cowboy('#6a4022', '#e8c87a', tilt=6)
def P_hawk(): western('#e8e0d0', None, None, '#6a4a2a', fem=True); head('brown', '#3a2010', fem=True, brow='#1a1210', smile=.4); hair('braid', '#1c1412'); cowboy('#c89a5a', '#7a2a1c')
def P_rider(): western('#5a7a4a', '#7a5a34', '#e0a83a'); head('dark', '#2a1810', 1.0, 1.15, brow='#120c0a', smile=1); hair('curly', '#16100e'); beard('#16100e', full=False); cowboy('#7a5230', '#1a1210', tilt=4)
def P_tough(): western('#8a4a3a', None, None, '#2c2420', big=1.18); head('tan', '#4a5a6a', 1.2, 1.25, brow='#2a1e18', frown=1.1, smile=-.3, open_=.35); beard('#2a1e18', .26, 1.05); d = mat('#e8b090', .5); tube([(.16, -.47, 1.56), (.24, -.44, 1.4), (.28, -.45, 1.18)], .016, d, [.3, 1, .3]); brimhat('#3a2e28', '#8a1c14', .42, .34, .24, round_=True)
def P_pick(): western('#d8d0c0', '#3a4a5a', '#8a2a4a'); head('fair', '#6a4a20', .88, 1.3, brow='#1c1410', smile=1.3, open_=.4, wide=.95); hair('slick', '#1c1410'); beard('#1c1410', full=False); brimhat('#4a3a34', '#c8a04a', .41, .36, .18, round_=True, tilt=-10)
def P_barkeep(): western('#f0e6d8', '#8a2a34', None, fem=True, big=1.12); head('rosy', '#4a3018', fem=True, brow='#5a3418', smile=1.2); hair('bun', '#6a3c1c'); star((0, -.33, .55), .07, gold(), 4)
def P_gambler(): western('#f4f0e8', '#8a6a1c', None, '#26242c'); head('fair', '#4a4a5a', .92, 1.05, brow='#3a3430', smile=.7, open_=.42); hair('slick', '#3a322c'); beard('#3a322c', .2, .5); lathe([(.115, -.012), (.14, -.012), (.14, .012), (.115, .012), (.115, -.012)], gold(), (.19, -.49, 1.335), (90, 0, 0)); prism_bow('#8a1420'); brimhat('#201e26', '#8a1420', .4, .66, .2, flare=1.06, tilt=5)
def prism_bow(c):
    m = cloth(c, .5, .8); clay([ball(.11, m, (x * .13, -.35, .56), (1.2, .45, .8)) for x in (-1, 1)] + [ball(.05, m, (0, -.38, .56))], m, .015, 3)
def P_sniper(): western('#b0a890', None, '#3a5a4a', '#7a6a4a'); head('pale', '#5a8aa0', .86, 1.1, brow='#8a7a5a', frown=.6, smile=0, open_=.3); hair('short', '#a08a5a'); cowboy('#9a8a64', '#3a3020', tilt=-3, curl=.7)
def P_kid(): western('#d89a4a', None, '#3a6aa8', fem=True, big=.94); head('fair', '#4a7ac0', .95, .85, fem=True, brow='#a87a3a', smile=1.2, open_=.7); hair('braid', '#d8a04a'); [ball(.011, mat('#c07a50'), (x * (.2 + .04 * k), -.475 + .02 * k, 1.17 + .03 * (k % 2))) for x in (-1, 1) for k in range(3)]
def P_undertaker(): western('#d8d4cc', '#2a2a2e', None, '#1c1c22', big=.95); head('pale', '#6a6a7a', .84, 1.3, old=True, brow='#6a6a6a', frown=-.4, smile=-.6, open_=.36); hair('slick', '#6a6a6e'); prism_bow('#1a1a1e'); brimhat('#1a1a20', '#4a4a56', .39, .6, .17, flare=1.02)
def P_acrobat(): western('#7a3a8a', '#d8a83a', None, fem=True); head('tan', '#4a3018', fem=True, brow='#1c1210', smile=1.1); hair('pony', '#1c1210'); brimhat('#8a2a6a', '#f0c84a', .4, .28, .22, round_=True, tilt=12)
def dress(c, trim='#f4e4c0', skin_='fair', puff=True):
    t = torso(skin(skin_), True); d = mat(c, .45, sheen=.7, coat=.15); o = folds(shell(t, d, 1.02, lambda v: v.z < .34 + abs(v.x) * .42 - (0 if v.y < .1 else -.12), .03), .02)
    if puff: [folds(ball(.24, d, (x * .5, .1, .33), (1, .95, .85)), .06, 7, 4) for x in (-1, 1)]
    g = cloth(trim, .6); surf(lambda u, v: Vector((math.sin((u - .5) * 2.6) * (.42 + .02 * v), .1 - math.cos((u - .5) * 2.6) * .42 + .015 * math.sin(u * 60), .37 + abs(u - .5) * .3 - v * .08 + .012 * math.sin(u * 60))), 90, 4, g, .02, False)
def necklace(c='#ffffff', n=17, r=.032, gem=None):
    m = mat(c, .1, coat=1, sss=.2) if c != 'gold' else gold(); [ball(r, m, (math.sin(a) * .27, .06 - math.cos(a) * .33, .6 - math.cos(a) * .12)) for a in [(-1.5 + 3 * k / (n - 1)) for k in range(n)]]
    if gem: ball(.07, mat(gem, .04, coat=1), (0, -.31, .4), (1, .6, 1.2))
def fur(z=.5, w=.6):
    m = cloth('#fbf7ee', .95, .8); o = clay([ball(.13 + .02 * math.sin(k * 2.1), m, (math.sin(a) * w, .1 - math.cos(a) * w * .72, z + .05 * math.cos(a) - .06)) for k, a in enumerate([k * TAU / 22 for k in range(22)])], m, .025, 3)
    for k in range(-5, 6): a = k * .36; ball(.028, mat('#1c1818', .8), (math.sin(a) * w * 1.13, .1 - math.cos(a) * w * .74 - .125, z - .08 + .05 * math.cos(a)), (.7, .5, 1.5))
def plate_armor(m, trim=None):
    t = torso(m, big=1.02); g = trim or gold(); surf(lambda u, v: Vector((math.sin(u * TAU) * (.36 - .1 * v), .07 - math.cos(u * TAU) * (.36 - .06 * v), .54 + v * .22)), 50, 6, m, .035); lathe([(.36, 0), (.4, .01), (.4, .05), (.36, .06)], g, (0, .07, .52), scale=1)
    for x in (-1, 1):
        for k in range(3): o = ball(.3 - k * .025, m, (0, 0, 0), (1, .98, .8)); cut(o, lambda v: v.z > -.02); o.location = (x * (.6 + k * .05), .1, .32 - k * .11); o.rotation_euler = (0, math.radians(x * (24 + k * 8)), 0); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = .035
        tube([(x * .34, -.17, .46), (x * .56, -.21, .34), (x * .82, -.13, .28)], .018, g)
    tube([(0, -.33, .5), (0, -.36, .3), (0, -.33, .05)], .02, g); return t
def helm(m, plume=None, open_=True):
    g = gold(); o = ball(.62, m, (0, 0, 0), (.96, 1.06, 1.05)); cut(o, (lambda v: not (v.y < -.12 and abs(v.x) < .42 and v.z < .16) and v.z > -.62) if open_ else (lambda v: not (v.y < -.3 and .0 < v.z < .09) and v.z > -.6)); o.location = (0, .07, 1.42); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = .045; q.offset = 1
    surf(lambda u, v: Vector((-.035 + .07 * v, .07 + math.sin((u - .5) * 3.6) * .7, 1.42 + math.cos((u - .5) * 3.6) * .7)), 30, 1, g, .03, False, 0)
    if open_: tube([(-.42, -.3, 1.1), (-.42, -.36, 1.45), (-.38, -.4, 1.585), (0, -.63, 1.6), (.38, -.4, 1.585), (.42, -.36, 1.45), (.42, -.3, 1.1)], .025, g)
    else:
        surf(lambda u, v: Vector((math.sin((u - .5) * 2.6) * .6, .05 - math.cos((u - .5) * 2.6) * (.62 + .2 * math.exp(-((u - .5) * 7) ** 2) * math.sin(v * 2.6)), 1.4 - v * .5)), 40, 14, m, .04, False); [cyl(.018, .06, mat('#0c0a10', .9), (x * (.1 + k * .07), -.72 + k * .05, 1.18 - j * .09), (90, 0, 0)) for x in (-1, 1) for k in range(2) for j in range(3)]
    if plume: strands([[(0, .1 + k * .035, 2.05), (.02 * math.sin(k), .2 + k * .06, 2.36 - k * .02), (.03 * math.sin(k * 2), .45 + k * .05, 2.32 - k * .06), (0, .68 + k * .02, 1.9 - k * .06)] for k in range(12)], plume, .06)
def P_guard(): plate_armor(steel()); head('fair', '#4a3a28', 1.05, brow='#4a3020', smile=.2); beard('#4a3020', full=False); helm(steel(), '#c4182a'); w = WD(); cyl(.035, 2.5, w, (.98, -.15, 1.0)); from things import prism; prism([(-.05, 1.55), (-.38, 1.45), (-.42, 1.9), (-.05, 1.8), (-.04, 2.4), (.04, 2.4), (.05, 1.8), (.26, 1.72), (.05, 1.6)], .05, ST(), (.98, -.15, 0), r=.015)
def P_priest(): t = folds(torso(cloth('#5a3a2a'), big=1.05), .03); surf(lambda u, v: Vector((math.sin(u * TAU) * (.32 + v * .14), .06 - math.cos(u * TAU) * (.34 + v * .12), .66 - v * .16)), 50, 6, cloth('#f4efe4'), .03); head('rosy', '#5a4030', 1.05, 1.1, old=True, brow='#8a7a6a', smile=.7, open_=.4); strands([[scalp(a, 66, 1.02), scalp(a, 80, 1.1), scalp(a, 94, 1.09), scalp(a, 106, 1.02)] for a in range(48, 314, 7)], '#8a7a6a', .07); g = gold(); tube([(-.26, -.2, .5), (0, -.36, .3), (.26, -.2, .5)], .014, g); box(.05, .04, .3, g, (0, -.4, .18), r=.01); box(.18, .04, .05, g, (0, -.4, .23), r=.01)
def P_baron(): western('#f4ecd8', None, None, '#4a1c2a'); surf(lambda u, v: Vector((math.sin(u * TAU) * (.28 + v * .2), .06 - math.cos(u * TAU) * (.3 + v * .2), .62 - v * .05 + .035 * math.sin(u * TAU * 16) * v)), 128, 6, cloth('#ffffff', .7), .015); head('fair', '#3a3a4a', 1.05, 1.15, brow='#4a3a30', frown=.7, smile=.1, open_=.4); hair('side', '#4a3a30'); beard('#4a3a30', .22, .55); brimhat('#4a1c2a', '#e0b84a', .42, .26, .24, round_=True, tilt=8); strands([[(.4, -.05 + k * .02, 1.85), (.62, .1 + k * .03, 2.15), (.66, .4 + k * .03, 2.2 - k * .03), (.55, .7, 2.0 - k * .03)] for k in range(8)], '#f4ead0', .06)
def P_maid(): dress('#4a6a9a', '#ffffff'); head('rosy', '#5a3a1c', fem=True, brow='#6a4424', smile=.8); hair('bun', '#7a4a24'); surf(lambda u, v: Vector((math.sin((u - .5) * 3.4) * (.56 + .06 * v), .0 - math.cos((u - .5) * 3.4) * .1 * (1 - v), 1.5 + math.cos((u - .5) * 3.4) * (.5 + .16 * v) + .02 * math.sin(u * 60) * v)), 80, 5, cloth('#ffffff', .8), .025, False); surf(lambda u, v: Vector(((u - .5) * (.5 + .2 * v), -.39 - .03 * math.cos((u - .5) * 3), .34 - v * .36)), 16, 8, cloth('#ffffff', .8), .03, False)
def P_prince(): western('#f4f0e4', None, None, '#2458a8'); fur(.5, .5); head('fair', '#2f78c8', .95, .95, brow='#b8863a', smile=.9); hair('side', '#d8a84a'); crown(.44, 1.86, tall=.7, pts=8)
def P_king(): torso(mat('#a81c2a', .6, sheen=.8), big=1.12); fur(.5, .66); necklace('gold', 15, .045, '#d8142a'); head('rosy', '#4a3a28', 1.1, 1.15, old=True, brow='#c8bcac', smile=.7); beard('#d8cebe', .5, 1.05); hair('short', '#d8cebe'); crown(.58, 1.78)
def P_queen(): dress('#6a2a8a'); necklace(gem='#1c9a5a'); head('fair', '#4a7a5a', fem=True, brow='#5a3420', smile=.5); hair('bun', '#6a3a20'); crown(.42, 1.78, tall=.8)
def P_countess(): dress('#1c6a5a'); necklace(gem='#d8142a'); head('tan', '#3a2414', fem=True, brow='#1c1210', smile=.5, open_=.4, lips='#a81c34'); hair('half', '#201412'); [ball(.045, gold(), (x * .53, .0, 1.02), (1, 1, 1.5)) for x in (-1, 1)]; brimhat('#1c5a4c', '#e8c86a', .38, .2, .4, round_=True, tilt=14, z=1.82); strands([[(.3, -.1 + k * .03, 1.95), (.55, .1 + k * .03, 2.3), (.7, .4 + k * .03, 2.3 - k * .03), (.8, .7, 2.0 - k * .03)] for k in range(8)], '#ffffff', .07)
def P_princess(): dress('#e86a9a', '#ffffff'); necklace(); head('fair', '#3a78c0', fem=True, brow='#b8863a', smile=.9, open_=.62, lips='#d8506a'); hair('wavy', '#e8b84a'); crown(.34, 1.9, tall=.75, pts=7)
def P_merlin(): t = folds(torso(cloth('#2c3a8a'), big=1.05), .03); head('pale', '#4a8ac0', 1.0, 1.25, old=True, brow='#f0eee8', smile=.5); beard('#f2f0ea', .82, 1.0); hair('long', '#eceae4'); m = cloth('#2c3a8a'); surf(lambda u, v: Vector((math.sin(u * TAU) * r_(v) + .16 * (1 - v) ** 2, -math.cos(u * TAU) * r_(v) * 1.1 + .06, 1.72 + z_(v))), 60, 30, m, .035); [star((x, y, z), .07, gold()) for x, y, z in ((-.12, -.36, 2.05), (.16, -.3, 2.22), (.02, -.2, 2.45))]
def r_(v): return .02 + .44 * (v / .7) ** .9 if v < .7 else .46 + (v - .7) / .3 * .38
def z_(v): return 1.05 - 1.05 * (v / .7) + .03 * math.sin(v * 40) if v < .7 else -.02 - .05 * ((v - .7) / .3) ** 2
def P_knight(): plate_armor(steel('#c4ccd8')); head('fair', '#3a6a9a', 1.05, brow='#7a5028', smile=.5, frown=.2); hair('short', '#8a5a2c'); helm(steel('#c4ccd8'), '#2f68d0'); shell_cape('#2f58b8')
def P_minion(): plate_armor(steel('#4a4654'), mat('#a81c2a', .3, .6)); ball(.4, mat('#0a080c', .9), (0, .0, 1.36)); helm(steel('#4a4654'), '#8a1420', False); [ball(.035, mat('#ff3a1c', .3, emit=5), (x * .15, -.5, 1.465), (1.7, .5, .8)) for x in (-1, 1)]
def P_assassin(): t = folds(torso(cloth('#2a2430'), big=.98), .025); head('pale', '#7a1c1c', .9, 1.1, brow='#1c1418', frown=1.2, smile=.8, open_=.3); beard('#1c1418', .16, .45); hood('#2a2430'); from things import prism; e = prism([(-.05, 0), (.05, 0), (.045, .62), (0, .8), (-.045, .62)], .035, ST(), (.62, -.62, .55), (0, 16, 0), .012); box(.26, .06, .06, gold(), (.62, -.62, .53), (0, 16, 0), .02); cyl(.035, .24, leather('#5a1c14'), (.585, -.62, .41), (0, 16, 0)); ball(.13, leather('#3a2a24'), (.57, -.58, .36), (1, 1, .9))
def P_merchant(): western('#e8d8b0', None, None, '#8a4a1c', big=1.15); fur(.5, .62); head('rosy', '#4a3418', 1.18, 1.15, brow='#6a4a2a', smile=1.1); beard('#7a5430', .22, 1.0); hair('short', '#7a5430'); brimhat('#6a1c3a', '#e8b83a', .46, .24, .16, round_=True, tilt=-9)
def shell_cape(c): return surf(lambda u, v: Vector((math.sin((u - .5) * 4.4) * (.45 + .55 * v), .16 - math.cos((u - .5) * 4.4) * -.0 + .3 * abs(math.cos((u - .5) * 3)) + .02 * math.sin(u * 40), .6 - v * .6)), 50, 10, cloth(c), .04, False)
PEOPLE = {k[2:]: v for k, v in list(globals().items()) if k.startswith('P_')}
