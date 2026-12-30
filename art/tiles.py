"""성벽과 길 타일 24종과 작은 왕국 땅 6종을 위에서 내려다보고 렌더링한다: python tiles.py <출력 폴더> <픽셀> <샘플> [c0 … c23 l0 … l5 castle]"""
import sys
from kit import *
from people import clay
from meshes import pine, oak
TAU = math.tau
F = [[('M', [], 0), ('R', [2], 0)], [('M', [], 0)], [('C', [0, 1, 2, 3], 1)], [('C', [0], 0), ('R', [1, 3], 0)], [('C', [0], 0)], [('C', [1, 3], 1)], [('C', [1, 3], 0)], [('C', [1], 0), ('C', [3], 0)], [('C', [0], 0), ('C', [1], 0)], [('C', [0], 0), ('R', [1, 2], 0)], [('C', [0], 0), ('R', [2, 3], 0)], [('C', [0], 0), ('R', [1], 0), ('R', [2], 0), ('R', [3], 0)], [('C', [0, 3], 1)], [('C', [0, 3], 0)], [('C', [0, 3], 1), ('R', [1, 2], 0)], [('C', [0, 3], 0), ('R', [1, 2], 0)], [('C', [0, 1, 3], 1)], [('C', [0, 1, 3], 0)], [('C', [0, 1, 3], 1), ('R', [2], 0)], [('C', [0, 1, 3], 0), ('R', [2], 0)], [('R', [0, 2], 0)], [('R', [2, 3], 0)], [('R', [1], 0), ('R', [2], 0), ('R', [3], 0)], [('R', [0], 0), ('R', [1], 0), ('R', [2], 0), ('R', [3], 0)]]
rnd = random.Random(1)
def rot(p, r):  # 시계 방향으로 90도씩
    x, y = p
    for _ in range(r % 4): x, y = y, -x
    return x, y
MIDS = [(0, 1), (1, 0), (0, -1), (-1, 0)]
def arc(a, b, bow, n=16): # a에서 b로, 안쪽으로 휘는 성벽
    mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2; q = (mx + bow[0], my + bow[1]); return [((1 - t) ** 2 * a[0] + 2 * t * (1 - t) * q[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * q[1] + t * t * b[1]) for t in [k / n for k in range(n + 1)]]
def city(es):
    """(바닥 모양, 성벽 선들)"""
    s = sorted(es); c = [(-1, 1), (1, 1), (1, -1), (-1, -1)]
    if len(s) == 4: return c, []
    if len(s) == 1: w = [rot(p, s[0]) for p in arc((1, 1), (-1, 1), (0, -.95))]; return [rot((-1, 1), s[0]), rot((1, 1), s[0])] + w[1:-1], [w]
    if len(s) == 3: r = [e for e in range(4) if e not in s][0]; w = [rot(p, r) for p in arc((-1, 1), (1, 1), (0, -.62))]; return w + [rot((1, -1), r), rot((-1, -1), r)], [w]
    if (s[1] - s[0]) == 2: r = 0 if s == [1, 3] else 1; a = [rot(p, r) for p in arc((-1, 1), (1, 1), (0, -.8))]; b = [rot(p, r) for p in arc((1, -1), (-1, -1), (0, .8))]; return a + b, [a, b]
    r = 0 if s == [0, 3] else s[0] + 1; w = [rot(p, r) for p in arc((1, 1), (-1, -1), (-.3, .3))]; return [rot((-1, 1), r)] + w, [w]
def inside(poly, x, y):
    c = False
    for i in range(len(poly)):
        (a, b), (d, e) = poly[i], poly[i - 1]
        if (b > y) != (e > y) and x < (d - a) * (y - b) / (e - b) + a: c = not c
    return c
def near(lines, x, y): return min([math.hypot(px - x, py - y) for l in lines for px, py in l] or [9])
def slab(pts, z0, z1, m):
    def f(B, b): v = [b.verts.new((x, y, z0)) for x, y in pts]; fc = b.faces.new(v); fc.normal_update(); q = B.ops.extrude_face_region(b, geom=[fc]); B.ops.translate(b, vec=(0, 0, z1 - z0), verts=[k for k in q['geom'] if isinstance(k, type(v[0]))]); B.ops.recalc_face_normals(b, faces=b.faces)
    return obj(bm_mesh(f), m, smooth=False)
def house(x, y, a, roof, s=1.0):
    from things import prism
    w, d, h = .2 * s, .28 * s, .13 * s; box(w, d, h, mat('#f4e2c0', .8), (x, y, .05 + h / 2), (0, 0, a), .005, 1); o = prism([(-w * .62, 0), (w * .62, 0), (0, w * .62)], d * 1.12, mat(roof, .7, noise=30), (x, y, .05 + h), (0, 0, a), .008); box(.035, .035, .1, mat('#8a5a40', .9), (x + math.cos(math.radians(a)) * w * .28, y + math.sin(math.radians(a)) * w * .28, .05 + h + w * .5), (0, 0, a), .004, 1)
def wall(line):
    st, dk = mat('#c8bca8', .85, noise=26), mat('#a89a86', .85, noise=26); L = smooth = line; d = 0; prev = L[0]
    for a, b in zip(L, L[1:]): x, y = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2; l = math.hypot(b[0] - a[0], b[1] - a[1]); t = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])); box(l * 1.12, .11, .2, dk, (x, y, .1), (0, 0, t), .008, 1); [box(l * .34, .035, .06, st, (x + math.cos(math.radians(t + 90)) * o, y + math.sin(math.radians(t + 90)) * o, .225), (0, 0, t), .004, 1) for o in (-.038, .038)]
    n = len(L); [(cyl(.1, .32, st, (x, y, .16), bev=.01, seg=20), lathe([(.125, 0), (0, .17)], mat('#3a5a9a', .6), (x, y, .32), seg=20)) for x, y in (L[n // 4], L[n // 2], L[3 * n // 4])]
def shieldm(x, y):
    from things import prism
    p = [(-.13, .15), (.13, .15), (.13, 0), (0, -.17), (-.13, 0)]; slab([(x + a * 1.22, y + b * 1.22) for a, b in p][::-1], .3, .34, mat('#f0c040', .25, .8)); slab([(x + a, y + b) for a, b in p][::-1], .33, .365, mat('#1f58c8', .3, coat=1)); slab([(x + a * .3, y + b * .8) for a, b in p][::-1], .36, .375, mat('#ffffff', .4)); slab([(x + a * .8, y + b * .22 + .02) for a, b in p][::-1], .36, .376, mat('#ffffff', .4))
def road(es, stop):
    m, e = mat('#f0e0b8', .95, noise=20), mat('#c0a070', .95, noise=20)
    if len(es) == 1: a = MIDS[es[0]]; pts = [(a[0] * t, a[1] * t) for t in [stop + (1 - stop) * k / 8 for k in range(9)]]
    elif (es[1] - es[0]) == 2: r = es[0]; pts = [rot((.05 * math.sin(k / 12 * TAU), 1 - 2 * k / 12), r) for k in range(13)]
    else: a, b = MIDS[es[0]], MIDS[es[1]]; pts = [((1 - t) ** 2 * a[0] + t * t * b[0], (1 - t) ** 2 * a[1] + t * t * b[1]) for t in [k / 14 for k in range(15)]]
    def ribbon(w, z, m_):
        q = []
        for i, (x, y) in enumerate(pts): a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]; l = math.hypot(b[0] - a[0], b[1] - a[1]); nx, ny = -(b[1] - a[1]) / l * w, (b[0] - a[0]) / l * w; q.append(((x + nx, y + ny), (x - nx, y - ny)))
        slab([p[0] for p in q] + [p[1] for p in q[::-1]], 0, z, m_)
    ribbon(.115, .012, e); ribbon(.085, .018, m); return pts
def abbey():
    from things import prism
    s, r, g = mat('#f0e4cc', .8, noise=20), mat('#a8402a', .7, noise=30), mat('#f0c040', .25, .9); cyl(.6, .01, mat('#d8c890', .95), (0, .06, .005), seg=40)
    box(.3, .74, .24, s, (0, .05, .12), r=.01, seg=1); prism([(-.19, 0), (.19, 0), (0, .17)], .78, r, (0, .05, .24), r=.008); box(.66, .24, .2, s, (0, .16, .1), r=.01, seg=1); prism([(-.15, 0), (.15, 0), (0, .14)], .7, r, (0, .16, .2), (0, 0, 90), .008); box(.2, .2, .48, s, (0, -.32, .24), r=.01, seg=1); lathe([(.17, 0), (0, .3)], r, (0, -.32, .48), (0, 0, 45), seg=4); box(.02, .02, .16, g, (0, -.32, .84), r=0); box(.09, .02, .02, g, (0, -.32, .87), r=0)
    [pine(x, y, .26, '#2f7a3a') for x, y in ((-.42, -.2), (.44, -.24), (-.46, .4), (.44, .44))]
def tile(i):
    global rnd; rnd = random.Random(40 + i); feats = F[i]; grass = mat('#7cc048', .95, noise=6); plane(2.2, 2.2, grass); polys, walls, roads = [], [], []; R_ = [f for f in feats if f[0] == 'R']; monk = any(f[0] == 'M' for f in feats)
    for k, es, sh in feats:
        if k == 'C': p, w = city(es); polys.append(p); walls += w; slab([(max(-1.05, min(1.05, x * 1.04)), max(-1.05, min(1.05, y * 1.04))) for x, y in p] if len(es) == 4 else p, 0, .03, mat('#d8a868', .9, noise=14)); [wall(l) for l in w]
        if k == 'R': roads.append(road(es, .62 if monk else (.14 if len(R_) > 1 else .66)))
    if len(R_) > 1: house(0, 0, 20, '#a8402a', .9) if len(R_) == 4 else (cyl(.17, .02, mat('#f0e0b8', .95), (0, 0, .01)), cyl(.09, .1, mat('#a89a86', .8), (0, 0, .05)), cyl(.06, .02, mat('#3a8ad8', .1, coat=1), (0, 0, .1)))
    if monk: abbey()
    spots = []
    for k, es, sh in feats:
        if sh: p = polys[0]; x, y = {4: (.0, .0), 3: (0, .3), 2: (0, 0) if es == [1, 3] else (-.52, .52)}[len(es)]; shieldm(x, y); spots.append((x, y, .3))
    for p in polys:
        for _ in range(500):
            x, y = rnd.uniform(-.88, .88), rnd.uniform(-.88, .88)
            if not inside(p, x, y) or near(walls, x, y) < .24 or any(math.hypot(x - a, y - b) < c + .17 for a, b, c in spots): continue
            house(x, y, rnd.choice([0, 90, 20, -25, 70]), rnd.choice(['#c8482c', '#b83a24', '#d8643a', '#a84a3a']), rnd.uniform(.85, 1.1)); spots.append((x, y, .17))
    for _ in range(260):
        x, y = rnd.uniform(-.86, .86), rnd.uniform(-.86, .86)
        if any(inside(p, x, y) for p in polys) or near(walls, x, y) < .24 or near(roads, x, y) < .24 or (monk and math.hypot(x, y) < .74) or any(math.hypot(x - a, y - b) < c + .15 for a, b, c in spots): continue
        t = rnd.random(); spots.append((x, y, .16 if t < .5 else .2))
        if t < .55: (pine if rnd.random() < .5 else oak)(x, y, rnd.uniform(.2, .3), rnd.choice(['#2f7a3a', '#3f8f3a', '#4a9a3a']))
        elif t < .8: ball(.09, mat('#5aa038', .9), (x, y, .02), (1, 1, .6)); ball(.06, mat('#68b040', .9), (x + .08, y - .04, .02), (1, 1, .6))
# ── 왕국의 땅 ──
def land(k):
    global rnd; rnd = random.Random(k + 5)
    def scatter(n, d, fn):
        s = []
        for _ in range(900):
            x, y = rnd.uniform(-.88, .88), rnd.uniform(-.88, .88)
            if any(math.hypot(x - a, y - b) < d for a, b in s): continue
            s.append((x, y)); fn(x, y)
            if len(s) >= n: return
    if k == 0:
        plane(2.2, 2.2, mat('#e0a828', .95, noise=5)); g, h = mat('#f8cc48', .8), mat('#f0bc30', .8)
        for i in range(-9, 10):
            for j in range(-14, 15): x, y = i * .105, j * .07; ball(.05, (g, h)[(i // 3) % 2], (x + rnd.uniform(-.015, .015), y, .08 + .02 * math.sin(i + j * .6)), (.62, .8, 1.5))
        [(cyl(.15, .22, mat('#d89820', .9), (x, y, .2), (90, 0, a), bev=.02)) for x, y, a in ((-.45, .4, 20), (.5, -.35, -30))]
    if k == 1: plane(2.2, 2.2, mat('#2f6a30', .95, noise=6)); scatter(46, .23, lambda x, y: (pine if rnd.random() < .65 else oak)(x, y, rnd.uniform(.34, .48), rnd.choice(['#1f6a34', '#2a7a3a', '#35883c', '#246a30'])))
    if k == 2:
        plane(2.2, 2.2, mat('#2a90d8', .08, coat=1, noise=2)); w = mat('#8ad0f8', .3, coat=1); scatter(9, .5, lambda x, y: tube([(x - .13, y, .01), (x - .06, y + .035, .015), (x, y, .01), (x + .06, y + .035, .015), (x + .13, y, .01)], .012, w))
        from things import prism; clay([ball(.14, mat('#c8884a', .6), (.3, -.3, .02), (1, 2, .5))], mat('#a8683a', .6), .02, 2); cyl(.01, .4, mat('#7a4a28'), (.3, -.3, .2), bev=0); slab([(.3, -.48), (.52, -.34), (.3, -.12)], .3, .32, mat('#ffffff', .7)); [ball(.1, mat('#3a9a4a', .7), (x, y, 0), (1, 1, .12)) for x, y in ((-.55, .5), (-.4, .62), (-.62, .3))]
    if k == 3:
        plane(2.2, 2.2, mat('#8cd050', .95, noise=6)); scatter(26, .3, lambda x, y: ball(.045, mat(rnd.choice(['#ffffff', '#ffe04a', '#ff8ab0']), .7), (x, y, .02), (1, 1, .6)))
        def sheep(x, y): a = rnd.uniform(0, 6.28); clay([ball(.09, mat('#ffffff'), (x + math.cos(t) * .06, y + math.sin(t) * .06, .1)) for t in range(6)], mat('#fffaf0', .95), .02, 1); ball(.055, mat('#3a3040', .6), (x + math.cos(a) * .15, y + math.sin(a) * .15, .11), (1, 1, .9))
        scatter(5, .55, sheep)
    if k == 4:
        plane(2.2, 2.2, mat('#7a7a4a', .8, noise=7)); [cyl(r, .012, mat('#3a5a4a', .08, coat=1), (x, y, .004), seg=30, bev=0) for x, y, r in ((-.4, .3, .38), (.45, -.4, .42), (.5, .5, .26), (-.5, -.55, .24))]
        def reed(x, y): [cyl(.012, .34, mat('#8a9a3a', .8), (x + dx, y + dy, .17), (rnd.uniform(-12, 12), rnd.uniform(-12, 12), 0), bev=0, seg=5) for dx, dy in ((0, 0), (.05, .02), (-.04, .04), (.01, -.05))]; cyl(.03, .12, mat('#6a3a20', .9), (x, y, .36), bev=.01, seg=10)
        scatter(15, .32, reed); scatter(7, .5, lambda x, y: ball(.08, mat('#5a8a3a', .7), (x, y, .01), (1, 1, .2)))
        for x, y in ((-.15, -.1), (.1, .75)): tube([(x, y, 0), (x + .04, y, .3), (x - .05, y + .05, .5)], .05, mat('#5a4a3a', .9), [1.3, .9, .3]); tube([(x + .03, y, .25), (x + .2, y + .06, .42)], .03, mat('#5a4a3a', .9), [1, .3])
    if k == 5:
        plane(2.2, 2.2, mat('#5a5460', .95, noise=6)); R = rnd
        def rk(x, y): s = R.uniform(.13, .24); o = ball(s, mat(R.choice(['#7a7280', '#686070', '#8a8290']), .9, noise=6), (x, y, s * .3), (1.1, 1, .9), (R.uniform(0, 90), R.uniform(0, 90), 0)); q = o.modifiers.new('d', 'DECIMATE'); q.ratio = .06; o.data.polygons.foreach_set('use_smooth', [False] * len(o.data.polygons))
        scatter(17, .36, rk); [ball(R.uniform(.04, .07), mat('#ffc42a', .15, 1), (R.uniform(-.8, .8), R.uniform(-.8, .8), .1), (1.2, .9, .8)) for _ in range(16)]; box(.42, .3, .3, mat('#2a1c18', .9), (0, .05, .1), r=.02); [box(.07, .1, .36, mat('#8a5a30', .7), (x, -.12, .18), r=.01) for x in (-.2, .2)]; box(.54, .12, .09, mat('#8a5a30', .7), (0, -.12, .38), r=.01); [box(.03, .9, .02, mat('#b8c0cc', .3, 1), (x, -.6, .02), r=0) for x in (-.07, .07)]
def keep():
    slab([(-1.1, -1.1), (1.1, -1.1), (1.1, 1.1), (-1.1, 1.1)], -.02, 0, mat('#c8b48a', .95, noise=8)); wall([(-.75 + k * .1, -.75) for k in range(16)]); wall([(-.75 + k * .1, .75) for k in range(16)]); wall([(-.75, -.75 + k * .1) for k in range(16)]); wall([(.75, -.75 + k * .1) for k in range(16)]); s = mat('#e0d4c0', .8, noise=20); box(.7, .7, .5, s, (0, 0, .25), r=.02)
    [(cyl(.17, .75, s, (x * .38, y * .38, .38), bev=.01), lathe([(.22, 0), (0, .34)], mat('#2f5ac0', .5), (x * .38, y * .38, .75))) for x in (-1, 1) for y in (-1, 1)]; lathe([(.42, 0), (0, .36)], mat('#c8382c', .6), (0, 0, .5), (0, 0, 45), seg=4); [cyl(.15, .3, s, (x * .75, y * .75, .15)) for x in (-1, 1) for y in (-1, 1)]
if __name__ == '__main__':
    out, px, spp, *ids = sys.argv[1:]; os.makedirs(out, exist_ok=True)
    for k in ids or [f'c{i}' for i in range(24)] + [f'l{i}' for i in range(6)] + ['castle']:
        s = reset(); sky('studio_small_09', .5, 40); (keep() if k == 'castle' else tile(int(k[1:])) if k[0] == 'c' else land(int(k[1:])))
        light('SUN', (-3.5, 3.5, 7), 3.0, '#fff2d8', 3); c = cam((0, -.001, 20), (0, 0, 0), 50); c.data.type = 'ORTHO'; c.data.ortho_scale = 2; s.render.resolution_x = s.render.resolution_y = int(px); s.cycles.samples = int(spp)
        s.render.image_settings.file_format = 'PNG'; s.render.filepath = f'{out}/{k}.png'; bpy.ops.render.render(write_still=True)
