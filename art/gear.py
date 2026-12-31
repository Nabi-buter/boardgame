"""게임에 쓰이는 물건들: 서부의 총과 마차, 보석, 초밥, 세계 명소, 개척 재료."""
from kit import *
from people import clay, surf, cloth, leather, steel, gold, WD, ST, TAU, strands, folds, bake, cut, smooth_pts2
import bmesh
MARK = set()  # 이미 놓인 물건. put()이 채운다
def prism(*a, **k): from things import prism as p; return p(*a, **k)
def starpts(*a): from things import starpts as p; return p(*a)
def leaf(*a, **k): from things import leaf as p; return p(*a, **k)
def G(objs, loc=(0, 0, 0), rot=(0, 0, 0), s=1):
    e = D.objects.new('g', None); bpy.context.collection.objects.link(e)
    for o in objs:
        if o.parent is None: o.parent = e
    e.location = loc; e.rotation_euler = [math.radians(a) for a in rot]; e.scale = (s,) * 3 if isinstance(s, (int, float)) else s; return e
def new(fn, *a, loc=(0, 0, 0), rot=(0, 0, 0), s=1, **k):
    old = {q_.name for q_ in D.objects}; fn(*a, **k); return G([o for o in D.objects if o.name not in old], loc, rot, s)
def X(r, l, m, x, z, y=0, r2=None, bev=.01, seg=48): return cyl(r, l, m, (x + l / 2, y, z), (0, 90, 0), r2, bev, seg)  # 가로 막대: x에서 시작
def grip(m, pts, w): o = prism(pts, w, m, r=min(w * .42, .08)); return o
# ── 기관차 ── 앞이 -y
def loco(c='#a8241c'):
    k, r, g, st = mat('#23262e', .32, .6, coat=.4), mat(c, .3, coat=.7), gold(), steel(); Y = lambda q, l, m, x, y, z, q2=None: cyl(q, l, m, (x, y, z), (90, 0, 0), q2)
    Y(.4, 1.55, k, 0, -.1, 1.05); [Y(.415, .05, g, 0, y, 1.05) for y in (-.8, -.35, .1, .55)]; Y(.42, .1, k, 0, -.92, 1.05); Y(.3, .06, r, 0, -.98, 1.05); lathe([(.3, -.03), (.34, -.03), (.34, .03), (.3, .03), (.3, -.03)], g, (0, -.98, 1.05), (90, 0, 0)); [ball(.025, g, (math.cos(a) * .37, -.975, 1.05 + math.sin(a) * .37)) for a in [i * TAU / 12 for i in range(12)]]; ball(.05, g, (0, -1.02, 1.05))
    lathe(smooth_pts2([(.14, 0), (.13, .2), (.12, .34), (.3, .62), (.31, .7), (.24, .82)]), k, (0, -.72, 1.36)); lathe([(.3, 0), (.33, 0), (.33, .05), (.3, .05), (.3, 0)], g, (0, -.72, 1.98)); lathe(smooth_pts2([(.19, 0), (.17, .1), (.16, .2), (.1, .3), (0, .33)]), g, (0, -.02, 1.42)); lathe(smooth_pts2([(.19, 0), (.17, .12), (.17, .24), (.08, .33), (0, .34)]), r, (0, .38, 1.42))
    box(.3, .24, .3, r, (0, -.98, 1.58), r=.04); Y(.12, .08, mat('#fff4c0', .2, emit=2.5), 0, -1.11, 1.58); lathe([(.12, -.05), (.155, -.05), (.155, .03), (.12, .03), (.12, -.05)], g, (0, -1.12, 1.58), (90, 0, 0)); lathe(smooth_pts2([(.12, 0), (.09, .06), (.06, .17), (0, .2)]), g, (0, -.38, 1.55)); [cyl(.018, .3, g, (x, -.38, 1.58)) for x in (-.14, .14)]; cyl(.018, .28, g, (0, -.38, 1.73), (0, 90, 0))
    for y0, w in ((.62, .14), (1.48, .14)): [box(.1, w, 1.05, r, (x, y0, 1.35), r=.02) for x in (-.5, .5)]
    box(1.12, .06, .5, r, (0, .58, 1.05), r=.02); box(1.12, .06, .22, r, (0, .58, 1.8), r=.02); [box(.08, .06, .6, r, (x, .58, 1.5), r=.01) for x in (-.52, 0, .52)]; [box(.06, .95, .55, r, (x, 1.05, 1.05), r=.02) for x in (-.52, .52)]; prism([(-.68, 0), (.68, 0), (.62, .1), (.3, .22), (-.3, .22), (-.62, .1)], 1.25, k, (0, 1.05, 1.88), r=.03)
    box(.85, 2.55, .14, k, (0, .2, .56), r=.03); box(1.05, .12, .16, r, (0, -1.1, .52), r=.03); [box(.1, 1.45, .05, g, (x, -.1, .82), r=.015) for x in (-.5, .5)]
    for i in range(9): x = (i - 4) * .115; tube([(x, -1.12, .5), (x * 1.12, -1.3, .28), (x * 1.2, -1.52 + abs(x) * .55, .08)], .03, r, n=4)
    tube([(-.56, -1.12 , .08), (0, -1.52, .08), (.56, -1.12, .08)], .035, g, n=4)
    for x in (-1, 1):
        Y(.15, .42, r, x * .55, -.72, .42); Y(.155, .05, g, x * .55, -.95, .42)
        for y, q in ((-.45, .17), (-.88, .17), (.28, .36), (1.0, .36)): new(wheel, q, 10 if q > .2 else 6, loc=(x * .5, y, q + .02), rot=(0, 0, 90))
        box(.04, .85, .07, st, (x * .62, .64, .38), r=.01); box(.04, 1.0, .05, st, (x * .64, -.2, .4), r=.01)
def wagon(col='#ff00ff'):
    r, k, c = mat(col, .35, coat=.3), mat('#2a2c34', .6), mat('#fff6e0', .5); box(1.0, .36, .3, r, (0, 0, .27), r=.03, seg=1); prism([(-.21, 0), (.21, 0), (.17, .07), (.07, .12), (-.07, .12), (-.17, .07)], 1.06, r, (0, 0, .42), (0, 0, 90), 0); box(1.06, .3, .05, k, (0, 0, .1), r=0)
    [box(.13, .38, .13, c, (x, 0, .31), r=0) for x in (-.36, -.12, .12, .36)]; [cyl(.085, .07, k, (x, y, .085), (90, 0, 0), seg=10, bev=0) for x in (-.36, -.16, .16, .36) for y in (-.14, .14)]
# ── 총 ── 총구가 +x, 방아쇠 근처가 원점
def revolver(L_=1.15, metal='#59606c', wood='#7a3f1c', eng=False):
    s, g, w = steel(metal), gold(), mat(wood, .35, coat=.7, noise=22); f = g if eng else s
    X(.085, L_, s, .3, .3, seg=8, bev=.008); X(.05, .02, mat('#08080a'), .3 + L_, .3); X(.05, L_ * .82, s, .3, .17); X(.03, .12, s, .3 + L_ * .3, .13); prism([(.3 + L_ - .1, .37), (.3 + L_ - .02, .37), (.3 + L_ - .03, .45), (.3 + L_ - .07, .45)], .03, f, r=.008)
    c = X(.2, .46, s, -.17, .2, bev=.02); [X(.045, .36, mat('#20242c', .4, 1), -.06, .2 + math.sin(a) * .2, math.cos(a) * .2) for a in [k * TAU / 6 + .5 for k in range(6)]]; [ball(.035, g, (-.18, math.cos(a) * .12, .2 + math.sin(a) * .12)) for a in [k * TAU / 6 for k in range(6)]]
    prism([(-.46, -.04), (.32, -.04), (.32, .04), (-.2, .04), (-.2, .37), (.32, .37), (.32, .45), (-.3, .45), (-.42, .32), (-.5, .1)], .13, f, r=.03); prism([(-.42, .3), (-.34, .38), (-.4, .52), (-.56, .6), (-.6, .55), (-.5, .46)], .07, s, r=.02)
    grip(w, [(-.24, -.03), (-.5, .12), (-.62, .0), (-.72, -.3), (-.86, -.62), (-.8, -.74), (-.5, -.74), (-.46, -.6), (-.42, -.3)], .2); cyl(.05, .23, g, (-.52, 0, -.2), (90, 0, 0), bev=.01)
    tube([(-.26, 0, -.03), (-.24, 0, -.2), (-.1, 0, -.27), (.05, 0, -.2), (.08, 0, -.03)], .025, f); tube([(-.08, 0, -.03), (-.06, 0, -.1), (-.1, 0, -.17)], .022, s)
    if eng: [tube([(x, -.075, .0 + .02 * math.sin(k)), (x + .06, -.08, .02), (x + .1, -.075, -.02)], .008, s) for k, x in enumerate((-.4, -.28, .12))]
def gun(): new(revolver, loc=(-.18, 0, .95), rot=(0, -24, 14), s=1.28)
def pistol2(): new(revolver, .8, '#c8ccd4', '#e8dcc4', loc=(-.05, 0, .95), rot=(0, -24, 14), s=1.4)
def pistol3(): new(revolver, 1.6, '#3e444e', '#4a2412', loc=(-.42, 0, .8), rot=(0, -26, 14), s=1.12)
def duel(): new(revolver, loc=(-.35, -.2, .72), rot=(0, -50, 0), s=1.05); new(revolver, .95, '#c8ccd4', '#e8dcc4', loc=(.35, .1, .72), rot=(0, -50, 180), s=1.05)
def rifle(L_=1.7, brass=False, wood='#7a3f1c', metal='#4a505c'):
    s, w, r = steel(metal), mat(wood, .35, coat=.7, noise=22), (gold() if brass else steel(metal))
    X(.055, L_, s, .3, .2); X(.035, .02, mat('#08080a'), .3 + L_, .2); X(.045, L_ * .9, s, .3, .09); X(.095, L_ * .42, w, .3, .13, bev=.03); [X(.105, .05, r, .3 + L_ * q, .14) for q in (.42, .88)]; prism([(.3 + L_ - .12, .25), (.3 + L_ - .04, .25), (.3 + L_ - .06, .33)], .025, s, r=.006)
    prism([(-.35, -.02), (.32, -.02), (.32, .26), (-.28, .27), (-.38, .16)], .14, r, r=.025); prism([(-.4, .26), (-.32, .3), (-.4, .42), (-.5, .42)], .05, s, r=.015)
    grip(w, [(-.32, .22), (-.32, .0), (-.55, -.12), (-1.3, -.36), (-1.36, -.3), (-1.3, .1), (-1.24, .13), (-.62, .12)], .15); prism([(-1.3, -.37), (-1.37, -.31), (-1.31, .11), (-1.25, .12)], .16, r, r=.01)
    tube([(.14, 0, -.03), (.12, 0, -.17), (-.02, 0, -.2), (-.12, 0, -.06), (-.22, 0, -.14), (-.42, 0, -.24), (-.5, 0, -.18), (-.38, 0, -.06)], .024, s); tube([(-.0, 0, -.02), (.01, 0, -.1), (-.03, 0, -.15)], .02, s)
def carbine(): new(rifle, 1.25, False, '#8a5228', loc=(.05, 0, .95), rot=(0, -36, 12), s=.98)
def winchester(): new(rifle, 1.75, True, '#6a2f14', loc=(-.16, 0, .82), rot=(0, -36, 12), s=.86)
def volcanic(): new(rifle, 1.05, True, '#4a2412', '#c8ccd4', loc=(-.2, 0, .55), rot=(0, -22, 12), s=.92); [new(shot, loc=(.35 + k * .2, -.5, .25 + .03 * k), rot=(0, 14, k * 20), s=.8) for k in range(4)]
def shot(): g = gold(); cyl(.07, .26, g, (0, 0, .13), bev=.01); lathe(smooth_pts2([(.066, .25), (.06, .36), (0, .46)]), mat('#c86a3a', .25, 1)); cyl(.08, .03, g, (0, 0, .015), bev=.005)
def gatling():
    s, g, w = steel('#5a606c'), gold(), WD(); old = {q_.name for q_ in D.objects}
    for k in range(8): a = k * TAU / 8; X(.055, 1.25, s, .1, math.sin(a) * .15, math.cos(a) * .15); X(.03, .02, mat('#08080a'), 1.35, math.sin(a) * .15, math.cos(a) * .15)
    [X(.24, .07, g, x, 0) for x in (.12, .7, 1.2)]; X(.23, .7, g, -.55, 0, bev=.05); X(.12, .14, g, -.68, 0, bev=.04); tube([(-.45, -.2, 0), (-.45, -.42, 0), (-.45, -.42, -.28)], .035, s); ball(.07, w, (-.45, -.42, -.32)); box(.16, .16, .55, g, (-.1, 0, .42), r=.03)
    G([o for o in D.objects if o.name not in old], (-.1, 0, 1.2), (0, -14, 14))
    for y in (-.5, .5): new(wheel, .62, loc=(0, y, .62), rot=(0, 0, 14))
    X(.05, 1.1, s, -.55, 0).rotation_euler = (math.radians(90), 0, math.radians(14)); D.objects[-1]; tube([(0, 0, .75), (-.7, .1, .35), (-1.15, .2, .08)], .09, w); cyl(.09, .5, s, (0, 0, .85))
def wheel(r=.6, n=10):
    w, s = WD(), steel('#4a4e58'); lathe([(r * .84, -.05), (r * .96, -.05), (r * .96, .05), (r * .84, .05), (r * .84, -.05)], w, rot=(90, 0, 0)); lathe([(r * .95, -.06), (r, -.06), (r, .06), (r * .95, .06), (r * .95, -.06)], s, rot=(90, 0, 0)); cyl(r * .17, .16, w, rot=(90, 0, 0)); cyl(r * .08, .2, s, rot=(90, 0, 0)); [cyl(r * .045, r * .8, w, (math.sin(a) * r * .46, 0, math.cos(a) * r * .46), (0, math.degrees(a), 0), bev=0) for a in [k * TAU / n for k in range(n)]]
# ── 서부 물건 ──
def dodge(): new(dodge_, loc=(-.02, 0, .22), s=.8)
def dodge_():
    from people import cowboy
    new(cowboy, '#a87440', '#3a2012', loc=(-.1, 0, -.75), rot=(16, -10, 0), s=1.12); ball(.12, mat('#140c08', 1), (.1, -.62, 1.42), (1, .35, 1)); lathe([(.11, 0), (.17, .012), (.13, .04), (.11, 0)], mat('#5a3a1c', .9), (.1, -.64, 1.42), (78, 0, 0)); new(shot, loc=(1.0, -.4, 1.5), rot=(0, 76, 0), s=1.1); [tube([(.15 + k * .1, -.6, 1.4 + (k - 1) * .12), (.6, -.5, 1.46 + (k - 1) * .11), (.98, -.35, 1.52 + (k - 1) * .07)], .014, mat('#fff0c0', .3, emit=.8), [.2, 1, .6]) for k in range(3)]
def beer():
    g = mat('#f0a01c', .05, coat=1, sss=.25); lathe([(0, .02), (.56, .02), (.6, .08), (.58, .3), (.6, 1.3), (0, 1.3)], g, (-.12, 0, 0)); gl = mat('#fff4dc', .05, coat=1, trans=.7)
    for k in range(10): a = k * TAU / 10; tube([(-.12 + math.cos(a) * .6, math.sin(a) * .6, .12), (-.12 + math.cos(a) * .625, math.sin(a) * .625, .7), (-.12 + math.cos(a) * .62, math.sin(a) * .62, 1.32)], .085, gl)
    lathe([(0, 0), (.68, 0), (.7, .05), (.68, .12), (.0, .12)], gl, (-.12, 0, 0)); lathe([(.6, 1.28), (.68, 1.28), (.68, 1.42), (.6, 1.42), (.6, 1.28)], gl, (-.12, 0, 0)); tube([(.5, 0, 1.18), (.86, 0, 1.16), (1.02, 0, .9), (1.0, 0, .55), (.8, 0, .34), (.48, 0, .36)], .1, gl)
    f = mat('#fffaf0', .6, sss=.3); R = random.Random(4); clay([ball(R.uniform(.16, .26), f, (-.12 + math.cos(a) * r, math.sin(a) * r, 1.48 + R.uniform(0, .14) + (.14 if r < .3 else 0))) for r, n in ((.48, 12), (.22, 7), (0, 1)) for a in [k * TAU / n for k in range(n)]] + [ball(.13, f, (-.4, -.62, 1.3), (1, .6, 1.5)), ball(.08, f, (-.4, -.66, 1.08))], f, .03, 3)
def robbery():
    m = cloth('#c8a468'); b = folds(bake(clay([ball(.72, m, (0, 0, .62), (1, .85, .9)), ball(.45, m, (0, 0, 1.15), (.9, .8, .8)), cyl(.2, .4, m, (0, 0, 1.5))], m, .03, 10)), .035); surf(lambda u, v: Vector((math.sin(u * TAU) * (.2 + v * .26), math.cos(u * TAU) * (.2 + v * .22), 1.58 + v * .22 + .05 * math.sin(u * TAU * 7) * v)), 84, 8, m, .03); tube([(math.cos(a) * .25, math.sin(a) * .23, 1.56 + .01 * math.sin(a * 3)) for a in [k * TAU / 14 for k in range(15)]], .05, mat('#6a4420', .8)); text('$', .85, mat('#2a5a2c', .6), (0, -.63, .68), (84, 0, 0), .02)
    [coin((-.95 + k * .1, -.45 + .1 * (k % 2), .05 + k * .085), (4, 6 * (k % 2), 0), .24) for k in range(4)]; coin((.85, -.6, .24), (72, 0, 20), .25); new(bill, loc=(.75, -.25, .1), rot=(0, 0, 24), s=.7)
def bill(v=None, c='#5f9a62'):
    from PIL import Image, ImageDraw, ImageFont
    p = f'{TMP}/bill{v}{c[1:]}.png'; im = Image.new('RGB', (600, 260), '#e8efdc'); d = ImageDraw.Draw(im); d.rectangle((14, 14, 586, 246), outline=c, width=12); d.rectangle((34, 34, 566, 226), outline=c, width=3); d.ellipse((210, 40, 390, 220), fill=c); d.ellipse((222, 52, 378, 208), outline='#e8efdc', width=5); f = ImageFont.truetype(FONT, 100); d.text((300, 128), '$', '#f4f8ea', f, anchor='mm'); f = ImageFont.truetype(FONT, 52); [d.text((x, y), v or '$', c, f, anchor='mm') for x in (90, 510) for y in (74, 186)]; im.save(p)
    m = mat('#ffffff', .75, img=p); o = obj(bm_mesh(lambda B, b: (B.ops.create_grid(b, x_segments=20, y_segments=2, size=.5, calc_uvs=True), B.ops.scale(b, vec=(1.5, .65, 1), verts=b.verts), [setattr(q_[b.loops.layers.uv.verify()], 'uv', (q_.vert.co.x / 1.5 + .5, q_.vert.co.y / .65 + .5)) for f_ in b.faces for q_ in f_.loops], [setattr(v_.co, 'z', .05 * math.sin(v_.co.x * 4.5)) for v_ in b.verts])), m); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = .012
def cash():
    [new(bill, loc=(.02 * math.sin(k * 3), .02 * math.cos(k * 5), .1 + k * .05), rot=(0, 0, 3 * math.sin(k * 2)), s=1.3) for k in range(9)]; b = mat('#e8b84a', .6); box(.3, .9, .02, b, (0, 0, .62), r=0); box(.3, .02, .52, b, (0, -.45, .36), r=0); new(bill, loc=(-.15, .1, 1.3), rot=(62, -10, 0), s=1.25)
def coachbody(c='#a8301c'):
    m, g, w, k = mat(c, .35, coat=.6), gold(), WD(), mat('#1c1410', .6); prism([(-.72, .55), (-.86, .8), (-.8, 1.4), (.8, 1.4), (.86, .8), (.72, .55), (.5, .46), (-.5, .46)], .9, m, r=.06); box(1.78, 1.06, .07, w, (0, 0, 1.44), r=.03); [box(.36, .02, .34, k, (x, -.462, 1.14), r=.02) for x in (-.5, .5)]; box(.42, .03, .78, mat('#c8482a', .35, coat=.6), (0, -.465, .96), r=.03); box(.3, .02, .3, k, (0, -.49, 1.14), r=.02); ball(.03, g, (.15, -.5, .85)); [box(1.6, .02, .03, g, (0, -.468, z), r=0) for z in (.62, .86)]; [tube([(x - .21, -.48, 1.34), (x - .1, -.49, 1.2), (x - .19, -.48, .98)], .03, mat('#e8d8a8', .8)) for x in (-.5, .5)]
    [box(.42, .5, .26, leather(q), (x, 0, 1.6), r=.06) for x, q in ((-.45, '#7a4a24'), (.05, '#4a2c18'))]; box(.32, .4, .18, leather('#a8743a'), (.48, 0, 1.57), r=.05); box(.5, .8, .07, w, (1.0, 0, 1.02), r=.03); box(.07, .8, .4, w, (.86, 0, 1.2), r=.03)
def coach(): new(coachbody, loc=(-.2, 0, .1), rot=(0, 0, 16), s=1.0); [new(wheel, r, 12, loc=(x, y, r + .02), rot=(0, 0, 16)) for x, y, r in ((-.75, -.72, .56), (.72, -.32, .44), (-1.0, .4, .56))]; tube([(.8, .1, .5), (1.35, .3, .42)], .05, WD())
def bankcoach():
    s, g = steel('#6a7280'), gold(); box(1.5, 1.0, .95, mat('#3f5a4a', .4, .3, coat=.4), (0, 0, .55), (0, 0, 18), .07); e = [box(1.56, .06, 1.0, s, (0, -.5, .5), r=.02)]; G([], (0, 0, 0)); o = D.objects[-2]
    [D.objects.remove(q) for q in e]; q = [cyl(.3, .07, s, (0, -.53, .58), (90, 0, 0)), cyl(.07, .14, g, (0, -.58, .58), (90, 0, 0))] + [cyl(.022, .62, g, (0, -.6, .58), (0, k * 60, 0)) for k in range(3)] + [ball(.045, g, (math.sin(a) * .31, -.6, .58 + math.cos(a) * .31)) for a in [k * TAU / 6 for k in range(6)]] + [box(.1, .06, 1.0, s, (x, -.5, .55), r=.02) for x in (-.7, .7)] + [ball(.035, g, (x, -.54, z)) for x in (-.7, .7) for z in (.15, .42, .7, .95)]
    G(q, (0, 0, 0), (0, 0, 18)); [new(bill, loc=(-.3 + k * .3, .05 * k, 1.1 + .03 * k), rot=(6, 0, 30 * k - 10), s=.7) for k in range(3)]; [coin((.95, -.55, .05 + k * .075), (0, 0, 0), .22) for k in range(5)]; [coin((-1.0, -.5, .05 + k * .075), (0, 0, 0), .22) for k in range(3)]
def scope(): s, g = steel('#3a3e48'), gold(); old = {q_.name for q_ in D.objects}; X(.13, 1.5, s, -.75, 0, bev=.02); X(.2, .4, s, .6, 0, r2=.24, bev=.03); X(.17, .3, s, -.95, 0, bev=.03); [X(r, .05, g, x, 0) for r, x in ((.255, .96), (.18, -.97), (.145, -.35), (.145, .3))]; X(.2, .02, mat('#6ac0f0', .03, coat=1), 1.0, 0); cyl(.07, .14, g, (0, 0, .17)); cyl(.07, .14, g, (0, -.17, 0), (90, 0, 0)); [box(.12, .16, .2, s, (x, 0, -.2), r=.03) for x in (-.35, .3)]; X(.05, 1.0, s, -.55, -.32); G([o for o in D.objects if o.name not in old], (0, 0, 1.05), (0, -24, 28), 1.05)
def barrel(): model('wine_barrel_01', (0, 0, 0), (0, 0, 20), 1.95)
def coat(e, c):
    m = mat(c, .5, coat=.25, sheen=.3, noise=9)
    for o in [e] + list(e.children_recursive):
        if o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(m)
    return e
def mustang(): coat(model('horse_head', (0, 0, 0), (0, 0, 62), 2.05), '#8a4f28')
def jail():
    s, st = steel('#5a606c'), mat('#b8a890', .9, noise=9); [box(.42, .5, .3, st, (x + (.03 if k % 2 else -.03), 0, .15 + k * .32), r=.05) for x in (-1.0, 1.0) for k in range(6)]; [box(.62, .5, .3, st, (-.98 + k * .65, 0, 2.05), r=.05) for k in range(4)]
    [cyl(.05, 1.9, s, (-.62 + k * .25, -.1, .95), bev=0) for k in range(6)]; [box(1.6, .1, .1, s, (0, -.1, z), r=.02) for z in (.12, 1.0, 1.75)]; box(.34, .16, .4, gold(), (.42, -.2, .95), r=.04); cyl(.05, .04, mat('#1a1208'), (.42, -.29, 1.0), (90, 0, 0)); prism([(-.03, 0), (.03, 0), (.045, -.14), (-.045, -.14)], .03, mat('#1a1208'), (.42, -.285, 1.0), r=0)
def dynamite():
    r, p = mat('#d0281c', .5, coat=.2, noise=20), mat('#f0dcb0', .7); L_ = [(0, 0)] + [(math.cos(k * TAU / 6) * .33, math.sin(k * TAU / 6) * .33) for k in range(6)]; old = {q_.name for q_ in D.objects}
    for x, y in L_: cyl(.16, 1.3, r, (x, y, .65), bev=.02); cyl(.13, .04, p, (x, y, 1.31), bev=.01)
    for z in (.35, .95): tube([(math.cos(a) * .5, math.sin(a) * .5, z) for a in [k * TAU / 24 for k in range(25)]], .04, mat('#c8a468', .9))
    box(.44, .02, .34, p, (0, -.5, .65), r=.01); tube([(0, 0, 1.3), (.05, 0, 1.6), (.3, -.1, 1.8), (.55, -.1, 1.72), (.72, -.1, 1.95)], .03, mat('#3a3028', .9)); f = mat('#ffd23a', .3, emit=4); [tube([(.8, -.1, 1.97), (.8 + math.cos(a) * .24, -.1, 1.97 + math.sin(a) * .24)], .03, f, [1, .05]) for a in [k * TAU / 9 for k in range(9)]]; ball(.09, mat('#fff6d0', .3, emit=6), (.8, -.1, 1.97)); G([o for o in D.objects if o.name not in old], (-.25, 0, 0), (0, -6, 0))
def saloon(): facade('#a8542c', '#f0d8a0', 'SALOON')
def store(): facade('#4a7a5a', '#f4e8c8', 'STORE')
def facade(c, t, s):
    w, tr, dk = mat(c, .7, noise=16), mat(t, .6), mat('#1c1410', .7); [box(2.1, .8, .125, w, (0, .2, .1 + k * .135), r=.02) for k in range(10)]; [box(2.1, .1, .125, w, (0, -.18, 1.42 + k * .135), r=.02) for k in range(4)]; prism([(-1.12, 0), (1.12, 0), (1.12, .1), (.5, .1), (.3, .32), (-.3, .32), (-.5, .1), (-1.12, .1)], .16, tr, (0, -.2, 1.94), r=.02); box(1.5, .06, .4, dk, (0, -.26, 1.68), r=.02); text(s, .3, mat('#f8c84a', .4, .4), (0, -.31, 1.68), (90, 0, 0), .02)
    box(.62, .06, 1.0, dk, (0, -.2, .52), r=.01); [box(.27, .05, .5, mat('#8a4a22', .5), (x * .15, -.28, .55), (0, 0, x * 16), .03) for x in (-1, 1)]; [box(.46, .05, .56, mat('#ffd88a', .3, emit=.5), (x, -.21, .75), r=.01) for x in (-.72, .72)]; [box(.05, .07, .6, tr, (x + d, -.23, .75), r=.01) for x in (-.72, .72) for d in (-.24, 0, .24)]; [box(.54, .07, .05, tr, (x, -.23, z), r=.01) for x in (-.72, .72) for z in (.46, .75, 1.04)]; box(2.3, .7, .06, WD(), (0, -.5, 1.24), (12, 0, 0), .02); [cyl(.045, 1.2, tr, (x, -.8, .6)) for x in (-1.0, 1.0)]; box(2.3, 1.0, .08, WD(), (0, -.45, -.02), r=.02)
def whip(): # 날려 버리기: 회오리와 함께 날아가는 카드
    m = mat('#d8c8a8', .8, sss=.2); [tube([(math.cos(a) * r + .05 * k, math.sin(a) * r * .8, .1 + k * .3 + a * .035) for a in [q * TAU / 16 for q in range(17)]], .1 + k * .012, m, [.2] + [1] * 6 + [.25]) for k, r in enumerate((.18, .32, .46, .62, .8, .95))]; [card(r, s, l, q, .55) for r, s, l, q in (('A', 0, (-.9, -.5, .6), (70, -20, 0)), ('K', 1, (.95, -.5, 1.05), (80, 25, 0)), ('7', 3, (-.35, -.95, 1.35), (75, 12, 0)))]
def raid(): # 마적단 습격: 말 두 필과 먼지
    [new(lambda: coat(model('horse_statue_01', (0, 0, 0), (0, 0, 0), 1.95), c), loc=l, rot=(0, 0, r)) for l, r, c in (((-.4, -.3, -.1), 60, '#7a4424'), ((.6, .5, .1), 60, '#3a2a24'))]; d = mat('#d8b888', .95, sss=.2); R = random.Random(2); [ball(R.uniform(.14, .3), d, (R.uniform(-1.05, 1.1), R.uniform(-.85, .1), R.uniform(0, .2))) for _ in range(34)]
def heart2(): pass
def badge(): from people import star; e = star((0, 0, 1.0), .95, gold()); e.rotation_euler = (0, 0, 0)
def bullet(): new(shot, loc=(-.1, 0, .0), rot=(0, 10, 0), s=4.2)
# ── 보석 ──
GEM = ['#eef6ff', '#1c5ae0', '#0fa850', '#dc1430', '#2a2a38']
def facet(c, kind, s=1.0):
    m = mat(c, .05, .55, coat=1)
    def ring_(n, r, z, off=0, sx=1, sy=1, p=1.0): return [(abs(math.cos(a)) ** p * math.copysign(1, math.cos(a)) * r * sx, abs(math.sin(a)) ** p * math.copysign(1, math.sin(a)) * r * sy, z) for a in [(k + off) * TAU / n for k in range(n)]]
    if kind == 0: R_ = [ring_(8, .56, .46), ring_(16, .82, .26, .5), ring_(16, 1.0, .06), ring_(16, 1.0, -.02), ring_(8, .5, -.52, .5), [(0, 0, -1.0)]]
    elif kind == 1: R_ = [ring_(12, .55, .42, 0, 1, .78), ring_(12, .84, .24, .5, 1, .78), ring_(24, 1.0, .05, 0, 1, .78), ring_(24, 1.0, -.03, 0, 1, .78), ring_(12, .6, -.45, .5, 1, .78), [(0, 0, -.72)]]
    elif kind == 2: o8 = lambda r, z, x=.72, y=1.0, c_=.3: [(sx * (x * r - (c_ * r if q else 0)), sy * (y * r - (0 if q else c_ * r)), z) for sx, sy, q in ((1, 1, 0), (1, 1, 1), (-1, 1, 1), (-1, 1, 0), (-1, -1, 0), (-1, -1, 1), (1, -1, 1), (1, -1, 0))]; R_ = [o8(.58, .36), o8(.8, .24), o8(1, .06), o8(1, -.02), o8(.7, -.36), o8(.3, -.6)]
    elif kind == 3: R_ = [ring_(6, .5, .44, 0, 1, 1), ring_(12, .8, .26, .5), ring_(12, .98, .05), ring_(12, .98, -.03), ring_(6, .55, -.48, .5), [(0, 0, -.85)]]
    else: R_ = [[(x * .62, y * .62, .4) for x, y in ((1, 1), (-1, 1), (-1, -1), (1, -1))], [(x * .86, y * .86, .22) for x, y in ((1, 1), (-1, 1), (-1, -1), (1, -1))], [(x, y, 0) for x, y in ((.92, .92), (-.92, .92), (-.92, -.92), (.92, -.92))], [(x * .5, y * .5, -.5) for x, y in ((1, 1), (-1, 1), (-1, -1), (1, -1))]]
    def f(B, b): vs = [b.verts.new(tuple(q * s for q in p)) for r in R_ for p in r]; B.ops.convex_hull(b, input=vs); B.ops.dissolve_limit(b, angle_limit=.02, verts=b.verts, edges=b.edges); B.ops.recalc_face_normals(b, faces=b.faces)
    return obj(bm_mesh(f), m, smooth=False)
def gem(i): return lambda: new(facet, GEM[i], i, loc=(0, 0, 1.0), rot=(58, 0, 14 if i != 2 else 24), s=1.02)
def goldbar(): g = mat('#f0b428', .16, 1); [new(lambda: prism([(-.42, 0), (.42, 0), (.32, .3), (-.32, .3)], 1.25, g, r=.04), loc=l, rot=(0, 0, r)) for l, r in (((-.46, 0, .1), 28), ((.46, -.05, .1), 28), ((0, 0, .42), 28))]; [coin((.95, -.75, .06 + k * .08), (0, 0, 0), .24) for k in range(3)]
def gmine():
    r = mat('#7a7068', .95, noise=6); R = random.Random(5); clay([ball(R.uniform(.35, .55), r, (math.cos(a) * 1.0, .45 + R.uniform(-.1, .2), .3 + math.sin(a) * 1.2)) for a in [k * math.pi / 9 for k in range(10)]] + [ball(.7, r, (x, .8, .6)) for x in (-.6, .6)] + [ball(.6, r, (0, .8, 1.3))], r, .06, 1, .4); ball(.85, mat('#120c0a', 1), (0, .5, .55), (.8, .5, 1.1)); w = WD(); [box(.17, .2, 1.4, w, (x, -.02, .65), (0, x * -4, 0), .03) for x in (-.7, .7)]; box(1.8, .24, .2, w, (0, -.04, 1.42), r=.03)
    s = steel('#6a7078'); [tube([(x, .4, .03), (x * 1.3, -1.1, .03)], .03, s) for x in (-.3, .3)]; [box(.95, .1, .05, w, (0, -.2 - k * .28, 0), r=.01) for k in range(4)]; prism([(-.42, .2), (.42, .2), (.55, .72), (-.55, .72)], .62, s, (0, -.65, 0), r=.03); [cyl(.13, .08, mat('#2a2c34', .5, 1), (x, -.98, .15), (90, 0, 0)) for x in (-.27, .27)]; [new(facet, GEM[(k * 2 + 1) % 4], (k * 2 + 1) % 4, s=.2, loc=(-.36 + (k % 4) * .24, -.75 + .2 * (k // 4), .78 + .05 * (k % 3)), rot=(k * 50, k * 70, 0)) for k in range(8)]
def galleon(): model('dutch_ship_large_01', (0, 0, -.05), (0, 0, 64), 2.35); w = mat('#2a86c8', .08, coat=1); surf(lambda u, v: Vector((math.sin(u * TAU) * v * 1.25, math.cos(u * TAU) * v * .8, .16 + .04 * math.sin(v * 14 + u * 20))), 60, 14, w, .02)
def jeweler():
    v = mat('#7a1c3a', .8, sheen=1); clay([ball(.4, v, (0, 0, 1.15), (.62, .55, .8)), ball(.62, v, (0, .05, .55), (1.05, .62, .75)), cyl(.62, .12, v, (0, .05, .08))], v, .03, 8); g = gold(); [ball(.05, g, (math.sin(a) * .47, -.02 - math.cos(a) * .4, .72 - math.cos(a) * .24)) for a in [-1.5 + 3 * k / 18 for k in range(19)]]; new(facet, GEM[2], 1, loc=(0, -.5, .38), rot=(84, 0, 0), s=.2); [new(facet, GEM[1 if x > 0 else 3], 1, loc=(x * .27, -.42, .46), rot=(84, 0, x * 20), s=.12) for x in (-1, 1)]
    lathe([(.3, 0), (.36, 0), (.36, .1), (.3, .1), (.3, 0)], g, (.98, -.4, .4), (84, 0, 20)); new(facet, GEM[0], 0, loc=(.98, -.4, .92), s=.2); [ball(.075, mat('#fdf6ee', .1, coat=1, sss=.2), (-.95 + math.cos(a) * .28, -.4 + math.sin(a) * .22, .08)) for a in [k * TAU / 13 for k in range(13)]]
# ── 초밥 ──
def rice(m, sx, sy, sz, loc=(0, 0, 0)):
    R = random.Random(9); G([ball(.07, m, (max(-1, min(1, R.gauss(0, .55))) * sx, max(-1, min(1, R.gauss(0, .55))) * sy, R.uniform(.05, 1) * sz), (1, .6, .6), (R.uniform(0, 180), R.uniform(0, 180), 0)) for _ in range(int(260 * sx))] + [box(sx * 1.9, sy * 1.9, sz, m, (0, 0, sz / 2), r=.16)], loc)
def RM(): return mat('#fffdf4', .45, coat=.3, sss=.4)
def slab(c, stripe, loc=(0, 0, 0), sx=1.02, sy=.5, z=.33, h=.1):
    m = mat(c, .22, coat=.7, sss=.3); f = lambda x, y: z + .16 * (1 - (x / sx) ** 2) + .05 - .22 * max(0, abs(x / sx) - .72) - .1 * (y / sy) ** 2; o = surf(lambda u, v: Vector((math.copysign(abs(math.sin(u * TAU)) ** .6, math.sin(u * TAU)) * sx * v, math.copysign(abs(math.cos(u * TAU)) ** .7, math.cos(u * TAU)) * sy * v, 0)), 64, 12, m, h)
    for p in o.data.vertices: p.co.z = f(p.co.x, p.co.y)
    if stripe: q = mat(stripe, .25, coat=.6, sss=.3); [tube([(x - .16, -sy * .97, f(x - .16, sy) + h * .45), (x, -sy * .3, f(x, 0) + h * .56), (x + .1, sy * .3, f(x, 0) + h * .56), (x + .14, sy * .95, f(x, sy) + h * .45)], .017, q, [.3, 1, 1, .3]) for x in [-.8 + k * .16 for k in range(11)]]
    o.location = loc; return o
def nigiri(c='#f47a3c', st='#ffd8b8', loc=(0, 0, .35), rot=(0, 0, 24), s=1.2): return new(lambda: (rice(RM(), .8, .4, .42), slab(c, st)), loc=loc, rot=rot, s=s)
def shrimp(): new(lambda: (rice(RM(), .8, .4, .42), slab('#f8b090', '#e8502a', sx=.95), [prism([(0, 0), (.16, .34), (0, .42), (-.12, .3)], .06, mat('#e0401c', .3, coat=.6), (1.0, y, .34), (0, 62, y * 90), .02) for y in (-.12, .12)]), loc=(0, 0, .35), rot=(0, 0, 24), s=1.15)
def maki():
    n, r = mat('#16241c', .5, sheen=.3, noise=30), RM()
    for l, q, c in (((-.55, .1, .5), (0, 0, 0), '#f4703a'), ((.6, .1, .5), (0, 0, 0), '#f4703a'), ((.02, -.25, 1.0), (62, 0, 6), '#e8303a')):
        new(lambda: (lathe([(.5, -.4), (.56, -.4), (.56, .4), (.5, .4)], n), cyl(.51, .74, r, bev=.04), [ball(.055, r, (math.cos(k * 2.4) * (.24 + .024 * (k % 9)), math.sin(k * 2.4) * (.24 + .024 * (k % 9)), .38), (1.3, .7, .6), (0, 0, k * 40)) for k in range(46)], [cyl(.13, .82, mat(h, .3, coat=.5, sss=.2), (math.cos(a) * .12, math.sin(a) * .12, .0), bev=.03) for a, h in ((0, c), (2.1, '#5ab83a'), (4.2, '#ffd84a'))]), loc=l, rot=q)
def tomesh(o): d = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(d)); n = obj(me); D.objects.remove(o); return n
def tempura():
    m = mat('#f0b04a', .75, coat=.15, noise=12); R = random.Random(6)
    for x, a in ((-.42, -12), (.42, 10)):
        p = [(0, 0, .0), (.06, 0, .5), (0, 0, 1.0), (-.08, 0, 1.45)]; q = [tomesh(tube(p, .2, m, [.9, 1.15, 1, .7]))] + [ball(R.uniform(.05, .11), m, (.04 * math.sin(z * 3) + math.cos(t) * .22, math.sin(t) * .22, z)) for z, t in [(R.uniform(.02, 1.4), R.uniform(0, 6.3)) for _ in range(70)]]; clay(q, m, .025, 1, .3); n = q[0]; t = [prism([(0, 0), (.17, .3), (.02, .42), (-.14, .28)], .06, mat('#e4401c', .3, coat=.7), (-.1 + d * .07, 0, 1.52), (0, d * 26, 0), .02) for d in (-1, 1)]; [setattr(o_, 'location', (o_.location.x, 0, 1.3)) for o_ in t]; G([n] + t, (x * .8, -.1 * (x > 0), .16), (-18, a, 0), .92)
    from things import bowl; lathe(smooth_pts2([(0, 0), (.8, 0), (1.05, .1), (1.2, .3), (1.12, .3), (.95, .16), (0, .14)]), mat('#2a4a7a', .2, coat=1), (0, 0, 0))
def sashimi():
    [box(.95, .5, .1, mat('#4a8a3a', .6), (0, 0, .0), r=0) for _ in range(0)]; lathe(smooth_pts2([(0, 0), (.9, 0), (1.2, .12), (1.25, .2), (1.15, .2), (.9, .1), (0, .1)]), mat('#1c1c22', .15, coat=1)); m = mat('#f4f8f0', .5, sss=.3); strands([[(R1 * .8, .55, .15), (R1 * .5 + .1, .4, .55), (R1 * .3 - .1, .3, .6), (R1 * .6, .15, .2)] for R1 in [-1 + k * .1 for k in range(21)]], '#f4f8f0', .035)
    for k, (c, s_) in enumerate((('#c81c30', '#e8606a'), ('#f47a3c', '#ffd8b8'), ('#c81c30', '#e8606a'), ('#f47a3c', '#ffd8b8'))): new(slab, c, s_, sx=.52, sy=.42, z=0, h=.14, loc=(-.66 + k * .44, -.12, .5), rot=(62, 0, 16), s=1.0)
    [leaf(mat('#3a9a3a', .4, coat=.4), (-.9 + k * .16, .3, .3), (24, 0, 40 - k * 30), .55) for k in range(2)]
def gyoza():
    m = mat('#fbeccc', .4, coat=.3, sss=.35); b = mat('#d8923a', .5, coat=.3)
    for l, r in (((-.5, .25, .25), 18), ((.5, .1, .25), 18), ((-.05, -.55, .25), 18)):
        new(lambda: (surf(lambda u, v: (lambda x, a: Vector((x * .62, -math.cos(a) * .3 * (1 - x * x) ** .5 + .1 * x * x, .0 + math.sin(a) * .52 * (1 - x * x) ** .55 - .02)))((u - .5) * 1.98, v * math.pi), 40, 16, m, .03, False), tube([(x * .64, .1 * x * x - .0 + .045 * math.sin(k * 2.2), .52 * (1 - x * x) ** .5 + .02) for k, x in enumerate([-1 + q * .1 for q in range(21)])], .055, m), ball(.5, b, (0, 0, .03), (1.1, .54, .16))), loc=l, rot=(0, 0, r), s=1.05)
    lathe(smooth_pts2([(0, 0), (.95, 0), (1.25, .14), (1.3, .22), (1.2, .22), (.95, .12), (0, .1)]), mat('#e8eef4', .15, coat=1), (0, -.1, 0))
def wasabi(): m = mat('#8ac83a', .6, sss=.3, noise=20); lathe(smooth_pts2([(0, 0), (.7, 0), (1.0, .16), (1.05, .3), (.95, .3), (.7, .14), (0, .12)]), mat('#2a2a32', .15, coat=1)); clay([ball(.55 - k * .07, m, (.12 * math.sin(k * 1.7), .1 * math.cos(k * 1.7), .3 + k * .22), (1, 1, .55)) for k in range(6)] + [tube([(0, 0, 1.45), (.06, 0, 1.68), (.2, 0, 1.76)], .1, m, [1, .6, .1])], m, .03, 2); tube([(-.62 + .0, -.35, .2), (-.9, -.5, .75)], .0001, m)
def pudding():
    m = mat('#ffd86a', .25, coat=.8, sss=.4); c = mat('#8a3a10', .06, coat=1); lathe(smooth_pts2([(0, 0), (.8, 0), (.84, .06), (.62, .95), (.55, 1.02), (0, 1.03)]), m, (0, 0, .18)); clay([cyl(.6, .1, c, (0, 0, 1.2))] + [ball(.13, c, (math.cos(a) * .62, math.sin(a) * .62, 1.12 - q), (1, 1, 1.4 + q * 3)) for a, q in ((-1.9, .18), (-1.2, .32), (-.5, .12), (-2.6, .28), (.4, .2), (1.6, .2), (2.6, .15))], c, .025, 3); f = mat('#ffffff', .5, sss=.3); [ball(.24 - k * .06, f, (0, 0, 1.33 + k * .14), (1, 1, .7)) for k in range(3)]; ball(.15, mat('#d8142a', .1, coat=1), (.02, -.02, 1.8)); tube([(.02, 0, 1.92), (.1, 0, 2.1), (.26, 0, 2.18)], .018, mat('#4a7a2a')); lathe(smooth_pts2([(0, 0), (.95, 0), (1.25, .12), (1.28, .18), (1.15, .18), (.95, .12), (0, .12)]), mat('#e8f0f8', .1, coat=1))
# ── 황소, 해골, 장미, 라임, 카지노 ──
def bull(): model('bull_head', (0, 0, .1), (0, 0, 0), 2.35)
def skull(c='#f0e6d0'):
    m = mat(c, .55, coat=.15, noise=10); d = mat('#1a1210', .95); p = [ball(.78, m, (0, .12, 1.42), (.95, 1.08, .92)), ball(.52, m, (0, -.22, 1.0), (1.05, .8, .8)), box(.72, .5, .5, m, (0, -.28, .72), r=.16)] + [ball(.2, m, (x * .52, -.4, 1.02), (1, .9, .7)) for x in (-1, 1)] + [tube([(x * .1, -.72, 1.5), (x * .34, -.72, 1.58), (x * .6, -.5, 1.45)], .1, m) for x in (-1, 1)]; o = clay(p, m, .03, 6)
    for x in (-1, 1): ball(.24, d, (x * .3, -.62, 1.26), (1.05, .62, .95), (0, x * 12, 0))
    prism([(-.13, 0), (.13, 0), (.05, .24), (-.05, .24)], .12, d, (0, -.72, .9), r=.02)
    for z, n in ((.62, 8), (.42, 8)): [box(.09, .1, .19, m, (math.sin(a) * .42, -.28 - math.cos(a) * .36, z), (0, 0, math.degrees(a)), .03) for a in [(-1.05 + 2.1 * k / (n - 1)) for k in range(n)]]
    surf(lambda u, v: Vector((math.sin((u - .5) * 3.6) * (.5 + .02 * v), .05 - math.cos((u - .5) * 3.6) * (.62), .34 - v * .28 + .12 * abs(u - .5) * 2)), 40, 6, m, .12, False); [box(.14, .3, .75, m, (x * .52, .06, .55), (-14, 0, 0), .06) for x in (-1, 1)]
def rose(c='#d01c34', loc=(0, 0, 0), s=1):
    m = mat(c, .5, sheen=.9, sss=.2)
    def f(k, n, r, h, op): return lambda u, v: (lambda a, w: Vector((math.sin(a) * w, -math.cos(a) * w, .35 + h * v - .18 * op * v ** 5 * (1 + .3 * math.sin(u * 9)))))(k * 2.4 + (u - .5) * n, (.06 + r * math.sin(min(1, v * 1.25) * math.pi / 2)) * (1 + op * .32 * v ** 4) + .012 * k)
    for k in range(22): r = .09 + .034 * k; surf(f(k, 2.6 - k * .045, r, .95 - .022 * k, min(1.0, k * .045)), 16, 10, m, .018, False)
    g = mat('#2f7a34', .5, coat=.3); ball(.3, g, (0, 0, .2), (1, 1, .5)); ball(.17, m, (0, 0, .85), (1, 1, 1.9)); [leaf(g, (math.sin(a) * .35, -math.cos(a) * .35, .22), (75, 0, math.degrees(a)), .75) for a in (.9, -1.0, 2.6, -2.6)]
def roseicon(): new(rose, loc=(0, .35, .42), rot=(30, 0, 0), s=1.05)
def lime():
    r, w, p = mat('#5ab81c', .35, coat=.5, noise=40), mat('#f0f8d0', .5, sss=.3), mat('#a8dc3a', .15, coat=.9, sss=.4); old = {q_.name for q_ in D.objects}; ball(.82, r, (0, 0, 0), (1, 1, 1.06)); D.objects[-1]; q = D.objects[-1]
    G([o for o in D.objects if o.name not in old], (.38, .55, 1.2), (0, 30, 0)); old = {q_.name for q_ in D.objects}; h = ball(.8, r, (0, 0, 0)); cut(h, lambda v: v.y > -.01); cyl(.795, .03, r, (0, -.005, 0), (90, 0, 0)); cyl(.75, .04, w, (0, -.015, 0), (90, 0, 0)); [prism([(0, .1)] + [(math.sin(a) * .66, math.cos(a) * .66) for a in (-.3, -.15, 0, .15, .3)], .05, p, (0, -.03, 0), (0, k * 45, 0), .05) for k in range(8)]; G([o for o in D.objects if o.name not in old], (-.28, -.4, .82), (-6, 0, 16)); leaf(mat('#2f8a2c', .4, coat=.5), (.62, .3, 1.95), (30, 0, 40), .8)
def roulette():
    w, g = mat('#5a2410', .25, coat=1), gold(); lathe(smooth_pts2([(0, 0), (1.0, 0), (1.2, .12), (1.2, .32), (1.08, .34), (.95, .2)]), w); lathe([(.4, .2), (.95, .24), (.95, .2), (.4, .15)], g)
    for k in range(24): a = k * TAU / 24; c = '#0f8a3c' if k == 0 else ('#c81c28', '#16161c')[k % 2]; e = prism([(-.105, .6), (.105, .6), (.125, .93), (-.125, .93)], .04, mat(c, .3, coat=.6), (0, 0, 0), (0, 0, 0), .005); G([e], (0, 0, .26), (90, 0, math.degrees(a)))
    lathe(smooth_pts2([(0, .55), (.1, .5), (.14, .4), (.4, .3), (.58, .27)]), w); cyl(.05, .4, g, (0, 0, .7)); ball(.1, g, (0, 0, .95)); [tube([(0, 0, .68), (math.cos(a) * .32, math.sin(a) * .32, .64)], .03, g) for a in [k * TAU / 4 + .4 for k in range(4)]]; ball(.07, mat('#ffffff', .1, coat=1), (.5, -.58, .34))
def rouletteicon(): new(roulette, loc=(0, 0, .75), rot=(38, 0, 0), s=1.0)
def chips(): [chip(c, (x, y, .08 + k * .12), (0, 0, k * 23), .5) for x, y, c, n in ((-.6, .15, '#c81c28', 6), (.55, .3, '#1c4ac8', 9), (.1, -.5, '#16161c', 4)) for k in range(n)]
def dicepair(): b, p = mat('#d8182c', .08, coat=1, trans=.25), mat('#ffffff', .3); die(.95, (-.4, 0, .5), (0, 0, 28), b, p); die(.95, (.5, -.35, .55), (0, 90, -18), b, p); die(.95, (.05, .1, 1.42), (90, 0, 12), b, p)
# ── 개척 ──
def bricks():
    R = random.Random(3); [box(.62, .3, .24, mat(R.choice(['#b84a28', '#c85a32', '#a83e22']), .85, noise=12), l, (0, 0, r), .03) for l, r in [((-.68 + (k % 3) * .66 + (.33 if (z % 2) else 0) - (.0), -.1 + .33 * j, .13 + z * .25), 0) for z in range(4) for j in range(2) for k in range(3 - (z % 2) - (z > 2))]]; box(.62, .3, .24, mat('#c85a32', .85, noise=12), (.7, -.6, .13), (0, 0, 32), .03)
def lumber():
    b, e = mat('#6a4424', .9, noise=10), mat('#e8c088', .7)
    for x, z in ((-.62, .33), (.06, .33), (.74, .33), (-.28, .9), (.4, .9), (.06, 1.47)): new(lambda: (cyl(.33, 1.7, b, rot=(90, 0, 0), bev=.03), [lathe([(r, 0), (r + .02, 0), (r + .02, .012), (r, .012)], mat('#a87440', .8), (0, -.852, 0), (90, 0, 0)) for r in (.08, .16, .23)], cyl(.29, .02, e, (0, -.85, 0), (90, 0, 0), bev=0)), loc=(x, 0, z), rot=(0, 0, 12))
    leaf(mat('#4aa83a', .5), (.42, -.6, 1.85), (30, 0, 30), .5)
def wheat():
    g, s = mat('#f0b83a', .5, coat=.2), mat('#d8a848', .6); R = random.Random(8)
    for k in range(13):
        a = (k - 6) / 6; x, y = a * .75, .25 * math.cos(k * 2.1); z = 1.75 - .28 * a * a; tube([(a * .12, y * .3, 0), (a * .1, y * .3, .7), (x * .7, y, z - .4), (x, y, z)], .025, s)
        for j in range(6): [ball(.085, g, (x + sd * .07 + a * .035 * j, y - .03, z - .38 + j * .1), (.62, .62, 1.15), (0, sd * 26 + a * 18, 0)) for sd in (-1, 1)]
        tube([(x + a * .2, y, z + .18), (x + a * .3, y, z + .4)], .008, s)
    tube([(math.cos(a) * .2, math.sin(a) * .16, .72) for a in [q * TAU / 12 for q in range(13)]], .06, mat('#b8481c', .8)); [tube([(0, -.16, .72), (x * .2, -.2, .55), (x * .3, -.2, .4)], .035, mat('#b8481c', .8)) for x in (-1, 1)]
def ore():
    r = mat('#7a8090', .8, .2, noise=5); R = random.Random(12)
    def rock(s, l, sd, m=r): Q = random.Random(sd); return obj(bm_mesh(lambda B, b: (B.ops.convex_hull(b, input=[b.verts.new((v_.x * s * .8, v_.y * s * .7, abs(v_.z) * s * 1.35)) for v_ in [Vector((Q.gauss(0, 1), Q.gauss(0, 1), Q.gauss(0, 1))).normalized() for _ in range(26)]]), B.ops.recalc_face_normals(b, faces=b.faces))), m, l, smooth=False)
    bevel(rock(1.0, (0, .1, 0), 5), .04); bevel(rock(.55, (-.8, -.3, 0), 9), .03); bevel(rock(.45, (.85, -.4, 0), 4), .03); [bevel(rock(.2, l, k + 20, mat('#d8e0ec', .15, 1)), .01) for k, l in enumerate(((-.3, -.5, .45), (.22, -.48, .72), (.5, -.42, .3), (0, -.3, 1.05), (-.75, -.6, .2)))]
def woolly():
    w = mat('#fbf6ea', .95, sheen=.8, sss=.2); f = mat('#4a3c38', .7); R = random.Random(2); clay([ball(R.uniform(.17, .24), w, (.15 + .72 * x, .5 * y, .95 + .45 * z)) for x, y, z in [(lambda v: (v.x, v.y, v.z))(Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized()) for _ in range(95)]] + [ball(.62, w, (.15, 0, .95), (1.1, .8, .72))], w, .028, 1, .4)
    [clay([cyl(.075, .55, f, (x, y, .28)), ball(.1, f, (x, y - .02, .05), (1, 1.2, .6))], f, .02, 2) for x in (-.3, .58) for y in (-.24, .24)]; h = clay([ball(.26, f, (-.78, -.22, 1.2), (.85, 1, 1.1)), ball(.18, f, (-.93, -.36, 1.03), (1, 1, .9))] + [ball(.13, f, (-.7 + .02 * s + s * -.0, -.22 + s * .3, 1.28), (.5, 1.3, .5), (s * 24, 0, 0)) for s in (-1, 1)], f, .02, 4); [ball(.055, mat('#ffffff', .1, coat=1), (-.93 + .06 * (s > 0), -.36 + .22 * (s > 0) - .02, 1.27)) for s in (0, 1)]; [ball(.032, mat('#0c0a0c', .1, coat=1), (-.97 + .06 * (s > 0), -.4 + .22 * (s > 0), 1.27)) for s in (0, 1)]; clay([ball(.15, w, (-.72 + .06 * k, -.2, 1.5 + .02 * k)) for k in range(3)], w, .03, 1)
def robber():
    d, sk = cloth('#33343e'), mat('#d8a070', .5, coat=.15, sss=.2); t = folds(bake(clay([ball(.55, d, (0, 0, .55), (1, .85, 1.05)), ball(.4, d, (0, 0, 1.0), (1, .8, .7))] + [ball(.22, d, (x * .55, -.05, .85), (1, 1, 1.3), (0, x * 24, 0)) for x in (-1, 1)], d, .03, 8)), .02); from people import head, cap; new(lambda: (head('tan', '#2a1a10', 1.1, 1.2, frown=1, smile=.9, open_=.4), surf(lambda u, v: Vector((math.sin(u * TAU) * .515, .06 - math.cos(u * TAU) * (.53 + .06 * math.exp(-(math.sin(u * math.pi) * 3) ** 2)), 1.24 + v * .22)), 50, 4, cloth('#16161c'), .02), lathe(smooth_pts2([(0, .62), (.3, .56), (.52, .3), (.57, .0), (.6, -.02), (.6, -.12), (.54, -.12)]), cloth('#26262e'), (0, .07, 1.62))), loc=(0, 0, .42), s=.78); [ball(.105, mat('#fbf8f2', .15, coat=1), (x * .152, -.385, 1.462), (1, .5, .8)) for x in (-1, 1)]; [ball(.05, mat('#120c0a', .1, coat=1), (x * .145, -.43, 1.462)) for x in (-1, 1)]; new(robbery_sack, loc=(.72, .1, .1), s=.55)
def robbery_sack(): m = cloth('#b8905a'); clay([ball(.72, m, (0, 0, .62), (1, .85, .9)), ball(.4, m, (0, 0, 1.2)), cyl(.18, .5, m, (0, 0, 1.55), r2=.3)], m, .035, 8); tube([(math.cos(a) * .24, math.sin(a) * .22, 1.45) for a in [k * TAU / 14 for k in range(15)]], .05, mat('#5a3a1c', .8))
# ── 부루마블식 칸 ──
def plane_():
    w, b, k = mat('#f4f8fc', .2, coat=.8), mat('#1c5ac8', .25, coat=.8), mat('#1c2838', .1, coat=1); old = {q_.name for q_ in D.objects}; lathe(smooth_pts2([(0, 1.25), (.12, 1.18), (.24, .95), (.27, .6), (.27, -.4), (.2, -.9), (.05, -1.3)]), w, rot=(0, -90, 0)); prism([(.25, 0), (-.18, 0), (-.7, 1.25), (-.45, 1.25)], .05, w, (-.1, -.05, -.05), (96, 0, 0), .02); prism([(.25, 0), (-.18, 0), (-.7, 1.25), (-.45, 1.25)], .05, w, (-.1, .05, -.05), (-96, 0, 0), .02); prism([(.1, 0), (-.25, 0), (-.5, .5), (-.3, .5)], .05, b, (-.9, 0, .12), r=.02); [prism([(.1, 0), (-.15, 0), (-.35, .45), (-.2, .45)], .04, b, (-.95, 0, .05), (r, 0, 0), .015) for r in (90, -90)]; [cyl(.1, .32, b, (.05 - .22 * (abs(y) > .5), y, -.17), (0, 90, 0)) for y in (-.45, -.82, .45, .82)]; [ball(.035, k, (.75 - q * .15, -.255, .08), (1, .4, 1)) for q in range(9)]; ball(.17, k, (-1.02 * -1, 0, .1), (.9, .9, .5)); G([o for o in D.objects if o.name not in old], (.05, 0, 1.0), (24, -16, -24), .95)
def liner():
    h, w, r, k = mat('#1c2c50', .3, coat=.7), mat('#f8f8f4', .3, coat=.6), mat('#d8301c', .3, coat=.6), mat('#22364c', .1, coat=1); old = {q_.name for q_ in D.objects}; prism([(-1.15, .5), (1.3, .56), (1.02, .08), (-1.0, .08)], .55, h, r=.12); prism([(-1.05, .18), (1.1, .18), (1.02, .06), (-1.0, .06)], .56, r, r=.02); [box(l, d, .17, w, (x, 0, z), r=.03) for l, d, x, z in ((1.9, .5, -.05, .64), (1.6, .44, -.05, .81), (1.2, .36, 0, .98))]; [ball(.035, k, (-.85 + q * .18, -.25 + .03 * j, .65 + .17 * j), (1, .4, 1)) for q in range(10 - j_ if False else 10) for j in range(2)]; [(cyl(.13, .42, r, (x, 0, 1.25), (0, -10, 0)), cyl(.135, .08, h, (x - .035, 0, 1.44), (0, -10, 0))) for x in (-.4, 0, .4)]; G([o for o in D.objects if o.name not in old], (0, 0, .25), (0, 0, 24), .98); surf(lambda u, v: Vector((math.sin(u * TAU) * v * 1.3, math.cos(u * TAU) * v * .75, .34 + .04 * math.sin(v * 16 + u * 24))), 60, 14, mat('#2a9ad8', .06, coat=1), .02)
def express():
    w, b, k = mat('#f8fafc', .15, coat=1), mat('#1c62d8', .2, coat=1), mat('#14202e', .06, coat=1)
    def f(u, v): t = v; r = min(1, (t * 3.2) ** .55); a = u * TAU; sx, sz = math.copysign(abs(math.sin(a)) ** .7, math.sin(a)), math.copysign(abs(math.cos(a)) ** .7, math.cos(a)); return Vector((sx * .5 * (.35 + .65 * r), -1.35 + t * 3.0, .5 + sz * .5 * r * (1 if sz < 0 else 1.05) - .22 * (1 - r)))
    old = {q_.name for q_ in D.objects}; surf(f, 48, 30, w, 0); [surf(lambda u, v, q=q: (lambda p: Vector((p.x * 1.012, p.y, p.z)))(f(.25 * q + (u - .5) * .1 + (0 if q > 0 else 1), .12 + v * .85)), 6, 24, b, .008, False) for q in (1, -1)]; surf(lambda u, v: (lambda p: Vector((p.x * 1.01, p.y, p.z * 1.012)))(f((u - .5) * .3 + 1, .13 + v * .13)), 14, 8, k, .008, False); [surf(lambda u, v, j=j: (lambda p: Vector((p.x * 1.02, p.y, p.z)))(f(-.17 + (u - .5) * .05 + 1, .36 + j * .13 + v * .09)), 4, 4, k, .008, False) for j in range(5)]; G([o for o in D.objects if o.name not in old], (-.05, .3, .45), (0, 0, -34), 1.02); [tube([(x, -1.1, .2), (x + 1.5, 1.2, .2)], .03, ST()) for x in ()]
def shuttle(): w, k, o = mat('#f8fafc', .25, coat=.6), mat('#22262e', .4), mat('#e87a1c', .5); old = {q_.name for q_ in D.objects}; lathe(smooth_pts2([(0, 2.1), (.12, 1.98), (.25, 1.65), (.27, 1.2), (.27, .35), (.24, .25)]), w); prism([(-.25, .3), (-.85, .3), (-.8, .5), (-.25, 1.35)], .06, w, r=.02); prism([(.25, .3), (.85, .3), (.8, .5), (.25, 1.35)], .06, w, r=.02); prism([(-.9, .28), (.9, .28), (.86, .34), (-.86, .34)], .08, k, r=.01); surf(lambda u, v: Vector((math.sin((u - .5) * 1.5) * (.24 + .02 * v), -math.cos((u - .5) * 1.5) * (.245 + .02 * v), 1.78 - v * .16)), 10, 3, k, .01, False); [lathe(smooth_pts2([(.05, .28), (.1, .2), (.15, .05)]), k, (x, -.02, 0)) for x in (-.16, .16)]; lathe(smooth_pts2([(0, 2.0), (.2, 1.75), (.26, 1.5), (.26, .2), (.2, .1)]), o, (0, .5, .1)); [lathe(smooth_pts2([(0, 1.7), (.12, 1.5), (.12, .15), (.17, .02)]), w, (x, .5, .1)) for x in (-.4, .4)]; G([q for q in D.objects if q.name not in old], (.05, 0, .38), (0, 14, 14), .95); f = mat('#ffc02c', .3, emit=3); [lathe(smooth_pts2([(0, -.5), (.08, -.2), (.1, 0), (0, .02)]), f, (x, -.02, .42), (0, 14, 0)) for x in (-.25, .1)]
def desert_isle():
    s = mat('#f4dc98', .9, noise=30); clay([ball(1.0, s, (0, 0, .1), (1.05, .75, .28))], s, .04, 2); surf(lambda u, v: Vector((math.sin(u * TAU) * v * 1.3, math.cos(u * TAU) * v * .95, .1 + .03 * math.sin(v * 16 + u * 24))), 60, 14, mat('#2ab0d8', .06, coat=1), .02); palm((.12, .1, .3), .95); from things import chest; new(chest, loc=(-.55, -.25, .3), rot=(0, 0, -20), s=.24)
def palm(loc, s=1.0):
    t, g = mat('#9a6a3a', .85), mat('#3a9a3a', .5, coat=.2); old = {q_.name for q_ in D.objects}; p = smooth_pts([(0, 0, 0), (.14, 0, .5), (.12, 0, 1.0), (-.05, 0, 1.45)], 6); tube(p, .08, t, [1.2, .9, .75]); [lathe([(.075, 0), (.1, .03), (.08, .06)], t, q) for q in p]
    trunk = {q_.name for q_ in D.objects}
    for k in range(9):
        a = k * TAU / 9; dx, dy = math.cos(a), math.sin(a); c = smooth_pts([(0, 0, 0), (dx * .38, dy * .38, .22), (dx * .78, dy * .78, .02), (dx * .98, dy * .98, -.34)], 6); tube(c, .016, g)
        for i in range(2, len(c)): [prism([(0, -.035), (.27 * (1 - i / len(c) * .55), 0), (0, .035)], .008, g, tuple(c[i]), (90 + 30, 0, math.degrees(a) + sd * 58), 0) for sd in (-1, 1)]
    G([o for o in D.objects if o.name not in trunk and o.parent is None], (-.05, 0, 1.45), s=.8); return G([o for o in D.objects if o.name not in old and o.parent is None], loc, s=s)
def fund(): g = gold(); [coin((-.62 + .62 * (j % 3), -.25 + .4 * (j // 3), .07 + k * .11), (0, 0, k * 30), .33) for j, n in enumerate((4, 7, 3, 6, 9, 5)) for k in range(n)]; coin((.3, -.85, .36), (74, 0, 16), .36)
def goldkey(): g = gold(); old = {q_.name for q_ in D.objects}; lathe([(.34, -.07), (.52, -.07), (.52, .07), (.34, .07), (.34, -.07)], g, (0, 0, 1.55), (90, 0, 0)); [ball(.13, g, (math.cos(a) * .5, 0, 1.55 + math.sin(a) * .5)) for a in [k * TAU / 6 + .5 for k in range(6)]]; cyl(.09, 1.35, g, (0, 0, .5)); [cyl(.14, .07, g, (0, 0, z)) for z in (.98, .86)]; prism([(.05, 0), (.42, 0), (.42, .16), (.3, .16), (.3, .1), (.22, .1), (.22, .26), (.42, .26), (.42, .4), (.05, .4)], .1, g, (0, 0, -.12), r=.02); ball(.16, mat('#e01c3c', .04, coat=1), (0, -.02, 1.55)); G([o for o in D.objects if o.name not in old], (.42, 0, .25), (0, -30, 0), .98)
def villa(c='#e8583a'):
    w, r, k = mat('#fff4dc', .7), mat(c, .6), mat('#6ab8e8', .08, coat=1); box(1.3, 1.1, .75, w, (0, 0, .38), r=.03); prism([(-.8, 0), (.8, 0), (0, .62)], 1.3, r, (0, 0, .74), r=.03); [box(1.02, .05, .05, r, (x * .43, -.67 + .0 * k_, .8 + .0), r=.01) for x in () for k_ in ()]; box(.22, .22, .5, mat('#b8583a', .8), (.42, .2, 1.2), r=.02); box(.3, .05, .5, mat('#7a4420', .5), (0, -.55, .27), r=.02); [(box(.28, .04, .28, k, (x, -.55, .45), r=.01), box(.34, .05, .04, w, (x, -.57, .29), r=.01)) for x in (-.42, .42)]; [ball(.16, mat('#4aa83a', .8, noise=20), (x, -.72, .12)) for x in (-.5, .5)]
def building(c='#3a78d8'):
    m, k = mat(c, .35, coat=.4), mat('#fff0b0', .2, coat=.6, emit=.25); box(1.0, .9, 1.7, m, (0, 0, .85), r=.04); box(1.1, 1.0, .1, mat('#f4f0e4', .6), (0, 0, 1.73), r=.02); box(1.12, 1.02, .16, mat('#f4f0e4', .6), (0, 0, .08), r=.02); [box(.17, .04, .2, k, (x, -.45, z), r=.01) for x in (-.33, -.11, .11, .33) for z in (.62, .92, 1.22, 1.5)]; [box(.04, .17, .2, k, (.5, y, z), r=.01) for y in (-.28, 0, .28) for z in (.62, .92, 1.22, 1.5)]; box(.3, .06, .36, mat('#22364c', .1, coat=1), (0, -.46, .3), r=.01); box(.3, .3, .2, m, (.2, .1, 1.88), r=.03)
def hotel(c='#e0a82c'):
    m, w, k = mat(c, .3, coat=.5), mat('#fff8ea', .5), mat('#fff0b0', .2, coat=.6, emit=.3); [box(s, s * .85, h, w, (0, 0, z), r=.03) for s, h, z in ((1.35, .5, .25), (1.05, .95, .95), (.75, .55, 1.65))]; [box(s, s * .87, .07, m, (0, 0, z), r=.02) for s, z in ((1.42, .5), (1.12, 1.43), (.82, 1.93))]; [box(.13, .04, .2, k, (x, -.455, z), r=.01) for x in (-.36, -.18, 0, .18, .36) for z in (.7, .98, 1.26)]; [box(.12, .04, .2, k, (x, -.33, z), r=.01) for x in (-.2, 0, .2) for z in (1.58, 1.8)]; [cyl(.05, .4, m, (x, -.68, .2)) for x in (-.3, .3)]; box(.8, .3, .07, m, (0, -.66, .43), r=.02); box(.34, .04, .34, mat('#22364c', .1, coat=1), (0, -.58, .2), r=.01); prism(starpts(5, .17, .08, 0), .05, m, (0, 0, 2.15), r=.01); cyl(.02, .2, m, (0, 0, 2.0))
# ── 세계 명소 ──
def arch(n, w, h, d, m, x0, y, z, step, dark): [prism([(-w / 2, 0), (w / 2, 0)] + [(math.cos(a) * w / 2, h - w / 2 + math.sin(a) * w / 2) for a in [k * math.pi / 8 for k in range(9)]], d, dark, (x0 + k * step, y, z), r=0) for k in range(n)]
def c_paris():
    m = mat('#b88a5a', .45, .5); f = lambda z: .82 * math.exp(-z * 1.55) + .035
    for sx in (-1, 1):
        for sy in (-1, 1): tube([(sx * f(z), sy * f(z), z) for z in [k * .13 for k in range(16)]], .055, m, [1.6, 1.0, .5, .35])
    for z, s in ((.52, 1.12), (1.02, 1.15), (1.85, 1.6)): box(f(z) * 2 * s + .08, f(z) * 2 * s + .08, .07, m, (0, 0, z), r=.01)
    for i in range(14):
        z0, z1 = .02 + i * .14, .02 + (i + 1) * .14
        if z0 < .4: continue
        for y in (-1, 1): [tube([(a * f(z0), y * f(z0), z0), (-a * f(z1), y * f(z1), z1)], .014, m, n=1) for a in (-1, 1)]; [tube([(y * f(z0), a * f(z0), z0), (y * f(z1), -a * f(z1), z1)], .014, m, n=1) for a in (-1, 1)]
    for r in (0, 90): G([tube([(math.cos(a) * .52, y, .02 + math.sin(a) * .42) for a in [k * math.pi / 12 for k in range(13)]], .03, m) for y in (-.56, .56)], rot=(0, 0, r))
    cyl(.02, .3, m, (0, 0, 2.12)); [box(.34, .34, .08, mat('#c8bca8', .9), (sx * .8, sy * .8, .02), r=.01) for sx in (-1, 1) for sy in (-1, 1)]; G([o for o in D.objects if o.parent is None and o.name not in MARK], rot=(0, 0, 22))
def c_newyork():
    m = mat('#6ab09a', .55, .2, noise=12); from people import torso
    st = mat('#c8b89a', .9); box(.95, .95, .3, st, (0, 0, .15), r=.03); box(.68, .68, .4, st, (0, 0, .5), r=.03); cyl(.3, .06, st, (0, 0, .72)); o = surf(lambda u, v: Vector((math.sin(u * TAU) * (.3 - .1 * v + .025 * math.sin(u * TAU * 9 + v * 3) * (1.2 - v)), math.cos(u * TAU) * (.26 - .1 * v + .025 * math.sin(u * TAU * 9 + v * 3) * (1.2 - v)), .74 + v * .85)), 90, 16, m, .02); ball(.2, m, (0, 0, 1.5), (1.1, .85, .7)); cyl(.06, .12, m, (0, 0, 1.66)); ball(.125, m, (0, -.01, 1.78), (.9, 1, 1.1)); ball(.14, m, (0, .03, 1.8)); [cyl(.03, .26, m, (math.sin(a) * .16, .02, 1.88 + math.cos(a) * .1), (0, math.degrees(a), 0), r2=.003, bev=0) for a in [-1.35 + k * .45 for k in range(7)]]; tube([(-.16, 0, 1.55), (-.3, -.02, 1.72), (-.34, -.02, 2.05)], .06, m); cyl(.05, .12, gold(), (-.34, -.02, 2.12), r2=.08); ball(.08, mat('#ffb01c', .3, emit=1.5), (-.34, -.02, 2.24), (1, 1, 1.4)); tube([(.18, 0, 1.52), (.3, -.08, 1.3), (.2, -.22, 1.22)], .06, m); box(.2, .06, .3, m, (.2, -.25, 1.28), (0, 14, 0), .02)
def c_seoul(): # 숭례문
    s, r, g, dk = mat('#b8ac98', .9, noise=8), mat('#a83a24', .6), mat('#3a4a4a', .7), mat('#1a1210', .9); [box(.29, .7, .2, s, (-1.0 + .3 * k + (.0 if z % 2 else .12) - (.0), 0, .1 + .2 * z), r=.025) for z in range(3) for k in range(8 - (0 if z % 2 else 1))]; arch(1, .5, .52, .74, dk, 0, 0, 0, 0, dk)
    def roof(z, w, d, h):
        surf(lambda u, v: (lambda a: Vector(((abs(math.cos(a)) ** .35 * math.copysign(1, math.cos(a)) * (w * (.55 + .45 * v))), abs(math.sin(a)) ** .35 * math.copysign(1, math.sin(a)) * (d * (.08 + .92 * v)), z + h * (1 - v) ** 1.6 + .16 * (abs(math.cos(a)) * abs(math.sin(a)) * 2) ** 2 * v ** 3 + .008 * math.sin(u * 200))))(u * TAU), 120, 10, g, .05); box(w * 1.15, .09, .1, mat('#e8e0d0', .7), (0, 0, z + h + .03), r=.03)
    box(1.75, .72, .34, r, (0, 0, .77), r=.01); [cyl(.045, .34, mat('#d8482c', .5), (x, -.37, .77)) for x in (-.85, -.42, 0, .42, .85)]; box(1.85, .8, .05, mat('#2a8a6a', .6), (0, 0, .95), r=.01); roof(.96, 1.22, .62, .26); box(1.35, .5, .26, r, (0, 0, 1.38), r=.01); [cyl(.04, .26, mat('#d8482c', .5), (x, -.27, 1.38)) for x in (-.65, -.22, .22, .65)]; box(1.42, .58, .05, mat('#2a8a6a', .6), (0, 0, 1.52), r=.01); roof(1.53, 1.02, .52, .36); G([o for o in D.objects if o.parent is None and o.name not in MARK], (0, 0, .1), rot=(0, 0, 14), s=1.02)
def c_tokyo(): # 도쿄 타워
    r, w = mat('#e8481c', .4, coat=.4), mat('#fbfaf4', .4, coat=.4); f = lambda z: .6 * math.exp(-z * 1.5) + .03
    for i in range(12):
        z0, z1 = i * .17, (i + 1) * .17; m = r if i % 4 != 2 else w
        for sx in (-1, 1):
            for sy in (-1, 1): tube([(sx * f(z0), sy * f(z0), z0), (sx * f(z1), sy * f(z1), z1)], .036, m, n=1)
        if i > 1:
            for y in (-1, 1): [tube([(a * f(z0), y * f(z0), z0), (-a * f(z1), y * f(z1), z1)], .015, m, n=1) for a in (-1, 1)]; [tube([(y * f(z0), a * f(z0), z0), (y * f(z1), -a * f(z1), z1)], .015, m, n=1) for a in (-1, 1)]
    box(.66, .66, .16, w, (0, 0, .92), r=.03); box(.68, .68, .05, mat('#22364c', .1, coat=1), (0, 0, .93), r=.01); cyl(.13, .1, w, (0, 0, 1.55)); cyl(.03, .4, r, (0, 0, 2.15), r2=.01, bev=0); box(1.0, .8, .22, mat('#d8d4cc', .7), (0, 0, .1), r=.03); G([o for o in D.objects if o.parent is None and o.name not in MARK], rot=(0, 0, 24))
def c_london(): # 빅벤
    s, g, d = mat('#d8b070', .7), gold(), mat('#4a5a5a', .5); box(.66, .66, 1.25, s, (0, 0, .62), r=.02); [box(.05, .05, 1.2, mat('#b88a4a', .7), (x, -.34, .62), r=.01) for x in (-.24, -.12, 0, .12, .24)]; [box(.05, .05, 1.2, mat('#b88a4a', .7), (.34, x, .62), r=.01) for x in (-.24, -.12, 0, .12, .24)]; [box(.74, .74, .06, s, (0, 0, z), r=.01) for z in (.05, 1.25, 1.75)]; box(.72, .72, .46, s, (0, 0, 1.5), r=.02); [G([cyl(.2, .03, mat('#fffdf4', .3, emit=.3), (0, -.365, 1.5), (90, 0, 0)), lathe([(.19, 0), (.23, 0), (.23, .04), (.19, .04)], g, (0, -.35, 1.5), (90, 0, 0)), box(.02, .02, .15, mat('#16161c'), (0, -.39, 1.56), r=0), box(.1, .02, .02, mat('#16161c'), (.04, -.39, 1.5), r=0)], rot=(0, 0, a)) for a in (0, 90)]; lathe([(.52, 0), (.36, .16), (.3, .3), (.0, .72)], d, (0, 0, 1.78), (0, 0, 45), seg=4); cyl(.015, .2, g, (0, 0, 2.5)); box(1.5, .5, .5, s, (.4, .35, .25), r=.02); [lathe([(.07, 0), (0, .2)], d, (x, .12, .5), seg=4) for x in (.5, .75, 1.0)]; G([o for o in D.objects if o.parent is None and o.name not in MARK], (-.1, 0, 0), rot=(0, 0, -28), s=.92)
def c_rome(): # 콜로세움
    s, dk = mat('#dcc094', .85, noise=10), mat('#4a3020', .95)
    for t, r, h in ((0, 1.1, 3), (1, 1.07, 3), (2, 1.04, 2)):
        z = .06 + t * .42; full = lambda a: t < 2 or math.sin(a) > -.35
        for k in range(28):
            a = k * TAU / 28
            if t == 2 and -2.9 < math.atan2(math.sin(a), math.cos(a)) < -.9: continue
            G([box(.075, .16, .4, s, (0, 0, .2), r=.015)], (math.cos(a) * r, math.sin(a) * r * .82, z), (0, 0, math.degrees(a) + 90)); a2 = a + TAU / 56; G([tube([(math.cos(q) * .075, 0, .24 + math.sin(q) * .08) for q in [j * math.pi / 6 for j in range(7)]], .035, s), box(.27, .13, .08, s, (0, 0, .37), r=.01)], (math.cos(a2) * r, math.sin(a2) * r * .82, z), (0, 0, math.degrees(a2) + 90))
    lathe([(.86, 0), (.96, 0), (.96, 1.2), (.9, 1.2), (.86, 0)], dk, scale=(1, .82, .72)); lathe([(0, .02), (1.2, .02), (1.2, .06), (0, .06)], s, scale=(1, .82, 1)); lathe([(.5, .1), (.85, .7), (.86, .72), (.5, .08)], s, scale=(1, .82, 1)); G([o for o in D.objects if o.parent is None and o.name not in MARK], (0, 0, .35), (12, 0, 0), .98)
def c_sydney(): # 오페라 하우스
    w = mat('#fffef6', .2, coat=.8); box(2.3, 1.1, .2, mat('#c8a88a', .8), (0, 0, .2), r=.04)
    def sail(x, h, w_, y=0): return surf(lambda u, v: (lambda a, t: Vector((x + t * h * .75 - .25 * math.sin(t * 1.5) * h, y + math.sin(a) * w_ * math.sin(math.pi * (1 - t) * .5) , .28 + h * math.sin(t * 1.35 + .08) * (1 - .32 * (abs(a) / 1.35) ** 2.2) * (1 if t < 1 else 1))))((u - .5) * 2.7, v), 24, 16, w, .03, False)
    for x, h, r, y in ((-.95, .8, .3, -.12), (-.45, 1.15, .38, -.12), (.12, 1.45, .42, -.12)): sail(x, h, r, y)
    for x, h, r, y in ((-.55, .75, .26, .38), (-.1, 1.0, .3, .38)): sail(x, h, r, y)
    e = sail(0, .7, .3, 0); G([e], (.95, -.12, 0), (0, 0, 180)); surf(lambda u, v: Vector((math.sin(u * TAU) * v * 1.32, math.cos(u * TAU) * v * .95, .1 + .03 * math.sin(v * 16 + u * 24))), 60, 14, mat('#2a8ad8', .06, coat=1), .02); G([o for o in D.objects if o.parent is None and o.name not in MARK], (0, 0, .2), (0, 0, 10))
def c_hawaii(): # 화산과 야자
    m = mat('#5a8a3a', .9, noise=8); lathe(smooth_pts2([(1.25, 0), (.85, .3), (.45, .95), (.3, 1.25), (.2, 1.18), (0, 1.1)]), m, (.1, .35, .1)); [tube([(.1 + math.cos(a) * .25, .35 + math.sin(a) * .25, 1.33), (.1 + math.cos(a) * .5, .35 + math.sin(a) * .5, .95), (.1 + math.cos(a + .2) * .72, .35 + math.sin(a + .2) * .72, .6)], .06, mat('#ff5a1c', .3, emit=1.5), [1, .8, .3]) for a in (-1.9, -1.1, -2.7)]; surf(lambda u, v: Vector((math.sin(u * TAU) * v * 1.32, math.cos(u * TAU) * v * .95, .1 + .03 * math.sin(v * 16 + u * 24))), 60, 14, mat('#2ab0d8', .06, coat=1), .02); clay([ball(.6, mat('#f4dc98', .9), (-.55, -.4, .1), (1, .6, .2))], mat('#f4dc98', .9), .03, 1); palm((-.7, -.35, .18), .8)
def c_cairo():
    s = mat('#e8bc6a', .9, noise=9)
    def pyr(x, y, b, n=13): [box(b * (1 - k / n), b * (1 - k / n), b * .66 / n * 1.02, s, (x, y, .06 + (k + .5) * b * .66 / n), r=.008) for k in range(n)]
    pyr(.25, .25, 1.7, 16); pyr(-.75, .1, .95, 11); lathe([(0, 0), (1.3, 0), (1.25, .07), (0, .08)], mat('#f0d08a', .95, noise=20), scale=(1, .8, 1)); clay([box(.75, .24, .2, s, (-.05, -.68, .17), r=.05), ball(.15, s, (.32, -.68, .42), (1, .9, 1.1)), prism([(-.22, 0), (.22, 0), (.12, .28), (-.12, .28)], .12, s, (.28, -.68, .3), (0, 0, 60), .02), box(.35, .08, .09, s, (.5, -.76, .12), r=.03), box(.35, .08, .09, s, (.5, -.6, .12), r=.03)], s, .02, 2); G([o for o in D.objects if o.parent is None and o.name not in MARK], (0, 0, .3), (0, 0, 18))
def c_istanbul(): # 돔과 첨탑
    w, b, g = mat('#e8dcc8', .7), mat('#5a86a8', .4, coat=.4), gold(); box(1.4, 1.1, .55, w, (0, 0, .28), r=.03); dome = lambda r, l: (lathe(smooth_pts2([(r, 0), (r * .97, r * .4), (r * .6, r * .85), (0, r * 1.05)]), b, l), cyl(.012, .14, g, (l[0], l[1], l[2] + r * 1.1)), ball(.025, g, (l[0], l[1], l[2] + r * 1.05 + .1))); cyl(.52, .22, w, (0, 0, .66)); dome(.52, (0, 0, .77)); [dome(.26, (x, y, .55)) for x in (-.5, .5) for y in (-.35, .35)]; arch(5, .16, .3, .04, mat('#3a5a78', .3), -.52, -.56, .08, .26, mat('#3a5a78', .3)); [(cyl(.075, 1.45, w, (x, y, .72)), cyl(.12, .05, w, (x, y, 1.02)), cyl(.12, .05, w, (x, y, 1.35)), cyl(.085, .42, b, (x, y, 1.66), r2=.005, bev=0), ball(.025, g, (x, y, 1.9))) for x in (-.98, .98) for y in (-.55, .55)]; G([o for o in D.objects if o.parent is None and o.name not in MARK], (0, 0, .15), (0, 0, 12))
def c_athens():
    s = mat('#f0e4cc', .7, noise=9); [box(2.2 - k * .12, 1.3 - k * .12, .09, s, (0, 0, .05 + k * .09), r=.01) for k in range(3)]
    def col(x, y): G([lathe([(.1, 0), (.095, .4), (.078, .9), (.12, .96), (.12, .98)], s, seg=24)] + [cyl(.012, .88, mat('#c8b898', .8), (math.cos(a) * .096, math.sin(a) * .096, .45), bev=0, seg=8) for a in [k * TAU / 10 for k in range(10)]], (x, y, .28))
    [col(-.88 + k * .352, -.48) for k in range(6)]; [col(.88, -.48 + j * .32) for j in range(1, 4)]; [col(-.88, -.48 + j * .32) for j in range(1, 4)]; box(2.0, 1.18, .12, s, (0, 0, 1.32), r=.01); box(2.06, 1.24, .05, s, (0, 0, 1.41), r=.01); prism([(-1.05, 0), (1.05, 0), (0, .36)], 1.22, s, (0, 0, 1.43), r=.01); prism([(-.8, .05), (.8, .05), (0, .28)], .02, mat('#b88a5a', .8), (0, -.62, 1.43), r=0); G([o for o in D.objects if o.parent is None and o.name not in MARK], (0, 0, .12), (0, 0, 20), .98)
def c_berlin(): # 브란덴부르크 문
    s, g = mat('#dcc49a', .75, noise=9), mat('#5aa88a', .5, .3); box(2.2, .75, .1, s, (0, 0, .05), r=.01); [(box(.12, .6, 1.0, s, (x, 0, .6), r=.01), [G([cyl(.075, .92, s, (0, 0, .56)), cyl(.095, .05, s, (0, 0, 1.03)), cyl(.095, .05, s, (0, 0, .13))], (x, y, 0)) for y in (-.32,)]) for x in (-.95, -.57, -.19, .19, .57, .95)]; box(2.2, .75, .22, s, (0, 0, 1.2), r=.01); box(2.28, .82, .06, s, (0, 0, 1.34), r=.01); box(1.1, .55, .24, s, (0, 0, 1.48), r=.01); box(.4, .3, .16, g, (0, .05, 1.68), r=.03); [clay([ball(.09, g, (0, 0, .2), (.8, 1.6, .9)), ball(.055, g, (0, -.15, .34), (.8, 1, 1.4)), cyl(.02, .2, g, (.03, -.1, .08)), cyl(.02, .2, g, (-.03, .1, .08))], g, .015, 2) and G([D.objects[-1]], (0, 0, 0)) for _ in ()]; [G([ball(.1, g, (0, 0, .2), (.7, 1.6, .85)), ball(.055, g, (0, -.16, .34), (.8, 1.1, 1.5)), ball(.04, g, (0, -.22, .4), (.8, 1.5, .8)), cyl(.022, .22, g, (.03, -.1, .08)), cyl(.022, .22, g, (-.03, .1, .08))], (-.24 + .16 * k, -.18, 1.6)) for k in range(4)]; tube([(0, .08, 1.76), (0, .06, 2.0)], .06, g, [1.3, .7]); ball(.05, g, (0, .05, 2.07)); tube([(.08, 0, 1.75), (.1, 0, 2.2)], .012, g); G([o for o in D.objects if o.parent is None and o.name not in MARK], (0, 0, .1), (0, 0, 16))
def c_stockholm(): # 부둣가 색색 집
    dk, sn = mat('#22364c', .1, coat=1), mat('#5a3a2c', .7)
    for k, (c, h) in enumerate((('#d8582c', 1.05), ('#e8b03a', 1.25), ('#a83a2a', .95), ('#e8d0a0', 1.2))):
        x = -.84 + k * .56; m = mat(c, .7); box(.54, .7, h, m, (x, 0, h / 2 + .15), r=.015); prism([(-.27, 0), (.27, 0), (.27, .06), (.17, .1), (.15, .28), (.07, .32), (.05, .45), (-.05, .45), (-.07, .32), (-.15, .28), (-.17, .1), (-.27, .06)], .1, m, (x, -.31, h + .14), r=.01); prism([(-.3, 0), (.3, 0), (0, .36)], .66, sn, (x, .05, h + .13), r=.01); [(box(.1, .03, .15, dk, (x + d, -.355, z), r=.005), box(.13, .035, .02, mat('#fff8ea', .6), (x + d, -.36, z - .09), r=0)) for d in (-.14, .0, .14) for z in [.5 + j * .24 for j in range(int((h - .35) / .24))]]; box(.13, .03, .22, sn, (x, -.355, .27), r=.01)
    box(2.4, 1.0, .16, mat('#a8a49c', .9, noise=9), (0, 0, .07), r=.02); surf(lambda u, v: Vector(((u - .5) * 2.4, -.5 - v * .55, .0 + .02 * math.sin(u * 40 + v * 9))), 40, 10, mat('#2a7ab8', .06, coat=1), .02, False); G([o for o in D.objects if o.parent is None and o.name not in MARK], (0, .1, .3), (0, 0, 10))
def c_madrid(): model('bull_head', (0, .05, .55), (0, 0, 0), 1.7); r = cloth('#c81c2c', .7, .8); surf(lambda u, v: Vector(((u - .5) * (2.0 - .3 * v) , -.25 - .1 * math.sin(u * 22) - .15 * v, .72 - v * .78 + .1 * math.sin(u * 3.1))), 70, 14, r, .03, False)
def c_taipei():
    m, g = mat('#5aa89a', .2, .2, coat=.8), gold(); box(1.1, 1.1, .16, mat('#b8c4c0', .6), (0, 0, .08), r=.02); lathe([(.56, 0), (.42, .5)], m, (0, 0, .14), (0, 0, 45), seg=4)
    for k in range(7): lathe([(0, 0), (.3, 0), (.44, .19), (.44, .215), (0, .215)], m, (0, 0, .64 + k * .185), (0, 0, 45), seg=4, scale=(1 - k * .03, 1 - k * .03, .86)); [cyl(.045, .02, g, (0, -.285 + k * .008, .74 + k * .185), (70, 0, 0))]
    lathe([(.22, 0), (.18, .2), (.08, .22), (.05, .45), (.012, .8)], m, (0, 0, 1.93), (0, 0, 45), seg=4); G([o for o in D.objects if o.parent is None and o.name not in MARK], (0, 0, -.12), (0, 0, 24), .92)
def c_manila(): # 지프니
    y, r, k, c = mat('#f8c02c', .25, coat=.8), mat('#d8281c', .25, coat=.8), mat('#1c2838', .08, coat=1), steel('#e0e4ea'); box(1.65, .8, .5, y, (.28, 0, .62), r=.08); box(1.6, .84, .1, r, (.3, 0, 1.22), r=.04); [box(.05, .78, .34, y, (x, 0, 1.02), r=.01) for x in (-.5, 0, .5, 1.05)]; box(1.4, .7, .3, k, (.3, 0, 1.0), r=.01); box(.62, .66, .38, y, (-.78, 0, .55), r=.1); box(.06, .5, .28, c, (-1.1, 0, .54), r=.03); [box(.03, .04, .26, k, (-1.13, -.18 + q * .09, .54), r=0) for q in range(5)]; [cyl(.09, .06, mat('#fff8d8', .1, coat=1, emit=.5), (-1.12, s * .3, .62), (0, 90, 0)) for s in (-1, 1)]; [box(1.6, .02, h, r, (.28, -.405, z), r=0) for z, h in ((.5, .08), (.75, .04))]; [(cyl(.22, .16, mat('#16161a', .8), (x, s * .36, .24), (90, 0, 0), bev=.04), cyl(.11, .18, c, (x, s * .36, .24), (90, 0, 0))) for x in (-.78, .72) for s in (-1, 1)]; [ball(.05, c, (x, 0, 1.3)) for x in (-.3, .2, .7)]; prism(starpts(5, .13, .06, 0), .05, c, (-1.0, 0, .85), r=.01); G([o for o in D.objects if o.parent is None and o.name not in MARK], (0, 0, .4), (0, 0, 28), 1.0)
def c_singapore(): # 마리나베이
    w, g, k = mat('#e8eef4', .3, coat=.5), mat('#6ac0e0', .08, .2, coat=1), mat('#4a9a4a', .8); [(prism([(-.2, 0), (.2, 0), (.13, 1.35), (-.11, 1.35)], .42, w, (x, 0, .1), r=.02), [box(.3 - .01 * j, .02, .07, g, (x, -.215, .24 + j * .125), r=0) for j in range(10)]) for x in (-.78, 0, .78)]; prism([(-1.22, .1), (-1.0, 0), (1.05, 0), (1.32, .13), (1.0, .17), (-1.1, .17)], .46, w, (0, 0, 1.46), r=.03); [ball(.07, k, (-.95 + q * .19, -.1 + .1 * (q % 2), 1.68)) for q in range(11)]; box(2.4, 1.0, .1, mat('#c8c0b0', .8), (0, 0, .05), r=.02); surf(lambda u, v: Vector(((u - .5) * 2.4, -.5 - v * .5, .02 + .02 * math.sin(u * 40 + v * 9))), 40, 10, mat('#2a8ad8', .06, coat=1), .02, False); G([o for o in D.objects if o.parent is None and o.name not in MARK], (0, 0, .15), (0, 0, 14), .95)
# ── 기타 ──
def tilez(): # 푸른 무늬 타일
    from PIL import Image, ImageDraw
    p = f'{TMP}/azul.png'; im = Image.new('RGB', (512, 512), '#f8f6ee'); d = ImageDraw.Draw(im); B, L_ = '#1c4aa8', '#5a9ae0'; d.rectangle((14, 14, 498, 498), outline=B, width=10)
    for cx, cy in ((0, 0), (512, 0), (0, 512), (512, 512)): d.ellipse((cx - 150, cy - 150, cx + 150, cy + 150), fill=L_, outline=B, width=10); d.ellipse((cx - 70, cy - 70, cx + 70, cy + 70), fill='#f0b83a', outline=B, width=8)
    for k in range(8): a = k * TAU / 8; x, y = 256 + math.cos(a) * 95, 256 + math.sin(a) * 95; d.ellipse((x - 52, y - 52, x + 52, y + 52), fill=B if k % 2 else L_, outline='#f8f6ee', width=5)
    d.ellipse((206, 206, 306, 306), fill='#f0b83a', outline=B, width=8); im.save(p); m, e = mat('#ffffff', .08, coat=1, img=p), mat('#e8dcc4', .6)
    for l, r in (((-.45, .1, 1.0), (78, 0, 14)), ((.55, -.45, .85), (72, 0, -12))): new(lambda: (box(1.25, 1.25, .16, e, r=.05), plane(1.17, 1.17, m, (0, 0, .082))), loc=l, rot=r)
def pawnicon(): new(woodpawn, '#d8302c', loc=(-.35, 0, 0), s=1.0); new(woodpawn, '#f0e0c0', loc=(.65, .4, 0), s=.8); box(1.3, .16, .62, mat('#c88a4a', .5, coat=.4, noise=16), (.35, -.55, .31), (0, 0, -8), .03)
def woodpawn(c='#c8935a'): lathe(smooth_pts2([(0, 0), (.56, 0), (.6, .06), (.58, .16), (.48, .22), (.4, .3), (.27, .6), (.21, 1.0), (.2, 1.14), (.34, 1.2), (.35, 1.26), (.2, 1.32), (.24, 1.38), (.37, 1.54), (.4, 1.7), (.34, 1.9), (.18, 2.03), (0, 2.06)]), mat(c, .28, coat=.8, noise=14))
def blocks(): # 다각 블록 조각
    for c, cells, l, r in (('#d8302c', ((0, 0), (1, 0), (1, 1), (2, 1)), (-1.0, .1, .1), 12), ('#1c5ac8', ((0, 0), (0, 1), (0, 2), (1, 0)), (.2, -.5, .1), -20), ('#f0b01c', ((0, 0), (1, 0), (2, 0), (1, 1)), (-.7, -.2, .5), -8)):
        m = mat(c, .12, coat=1, trans=.15); new(lambda: [box(.43, .43, .3, m, (x * .43, y * .43, 0), r=.05) for x, y in cells], loc=l, rot=(24, 0, r), s=1.2)
PROPS = dict(**{f'car{i}': (lambda c=c: new(lambda: wagon(c), rot=(0, 0, -24), s=1.7)) for i, c in enumerate(['#e4483b', '#2f6fe0', '#f2b01e', '#2ea66a', '#8b4fd8', '#f27a24', '#f4f2ea', '#33323c'])}, train=lambda: new(loco, rot=(0, 0, -42), s=.98), gun=gun, pistol2=pistol2, pistol3=pistol3, carbine=carbine, winchester=winchester, volcanic=volcanic, gatling=gatling, dodge=dodge, beer=beer, robbery=robbery, coach=coach, bankcoach=bankcoach, scope=scope, cask=barrel, mustang=mustang, jail=jail, dynamite=dynamite, duelguns=duel, saloon=saloon, store=store, blowaway=whip, raid=raid, badge=badge, bullet=bullet,
    gem0=gem(0), gem1=gem(1), gem2=gem(2), gem3=gem(3), gem4=gem(4), gold=goldbar, gmine=gmine, galleon=galleon, jeweler=jeweler,
    maki=maki, tempura=tempura, sashimi=sashimi, gyoza=gyoza, nigiri=nigiri, wasabi=wasabi, pudding=pudding, bull=bull, skull=skull, rose=roseicon, lime=lime, roulette=rouletteicon, chips=chips, redice=dicepair, cash=cash,
    lumber=lumber, bricks=bricks, woolly=woolly, wheat=wheat, ore=ore, robber=robber, airplane=plane_, liner=liner, express=express, shuttle=shuttle, desertisle=desert_isle, fund=fund, goldkey=goldkey, villa=villa, building=building, hotel=hotel,
    paris=c_paris, newyork=c_newyork, seoul=c_seoul, tokyo=c_tokyo, london=c_london, rome=c_rome, sydney=c_sydney, hawaii=c_hawaii, cairo=c_cairo, istanbul=c_istanbul, athens=c_athens, berlin=c_berlin, stockholm=c_stockholm, madrid=c_madrid, taipei=c_taipei, manila=c_manila, singapore=c_singapore, azulejo=tilez, woodpawns=pawnicon, blocks=blocks)
