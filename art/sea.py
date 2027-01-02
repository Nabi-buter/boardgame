"""해적왕·바다 위의 결투·탐험대에 나오는 물건과 사람"""
from people import *
from gear import prism, starpts
from gear import new as _new
def flag(c, mark=None): _new(lambda: flag_(c, mark), s=.9, loc=(0, 0, 0))
def flag_(c, mark=None):
    cyl(.055, 2.3, WD(), (-.72, 0, 0)); ball(.1, gold(), (-.72, 0, 2.34)); m = mat(c, .8, sheen=.4, noise=40)
    surf(lambda u, v: Vector((-.68 + u * 1.55, -.05 + .13 * math.sin(u * 7.5) * (.3 + u), 2.18 - v * 1.12 - .1 * u + .03 * math.sin(u * 9 + v * 3))), 40, 18, m, .035, close=False)
    if mark: mark()
def jolly():
    b = mat('#f4ecd8', .5)
    def f():
        y = -.24; ball(.25, b, (.02, y, 1.68), (1, .32, .95)); box(.26, .12, .17, b, (.02, y - .01, 1.45), (0, 0, 0), .05); [ball(.072, mat('#120c0c', .8), (.02 + s * .1, y - .07, 1.66), (1, .5, 1.1)) for s in (-1, 1)]; ball(.035, mat('#120c0c', .8), (.02, y - .09, 1.55), (.8, .5, 1.3)); [box(.018, .02, .1, mat('#120c0c', .8), (.02 + k * .065, y - .075, 1.43), (0, 0, 0), .004) for k in (-1, 0, 1)]
        for s in (-1, 1):
            tube([(.02 - .42, y + .02, 1.5 + s * .2 + .02), (.02 + .42, y + .02, 1.5 - s * .2 + .02)], .035, b); [ball(.055, b, (.02 + e * .43, y + .02, 1.52 - e * s * .2 + d * .04)) for e in (-1, 1) for d in (-1, 1)]
    flag('#16161c', f)
def white(): flag('#f8f4ea')
def tmap():
    p = mat('#e2c084', .85, noise=14); surf(lambda u, v: Vector((-1.05 + 2.1 * u, -.25 - .1 * math.cos(u * TAU), .12 + 1.5 * v + .03 * math.sin(u * 17) * (abs(v - .5) * 2) ** 6)), 44, 14, p, .035, close=False)
    for s in (-1, 1): lathe([(0, 0), (.1, .01), (.11, .4), (.11, 1.2), (.1, 1.6), (0, 1.61)], p, (s * 1.08, -.28, .07))
    r = mat('#c81c14', .6); k = mat('#5a3418', .7); [tube([(.5 - .17, -.27, 1.05 + s * .17), (.5 + .17, -.24, 1.05 - s * .17)], .042, r) for s in (-1, 1)]
    for i in range(8): t = i / 7.6; x = -.72 + t * 1.02; ball(.035, r, (x, -.36 + .03 * abs(x), .42 + .42 * t + .12 * math.sin(t * 7)), (1.5, .5, .8))
    [prism([(-.16, 0), (0, .28), (.16, 0)], .04, k, (x, -.37, z), (90, 0, 0)) for x, z in ((-.35, 1.15), (-.14, 1.08), (-.52, 1.06))]; tube([(-.75, -.35, .7), (-.55, -.38, .78), (-.35, -.4, .7), (-.15, -.41, .78)], .018, mat('#2a6a9a', .6))
def tricorn(c, trim, mark=True):
    surf(lambda u, v: Vector((math.sin(u * TAU) * (.48 + .36 * v), .05 - math.cos(u * TAU) * (.48 + .3 * v), 1.7 + v * (.06 + .46 * abs(math.sin(u * TAU * 1.5)) ** 1.3))), 72, 8, cloth(c), .045); ball(.48, cloth(c), (0, .05, 1.72), (1, 1, .68))
    tube([(math.sin(a) * .85, .05 - math.cos(a) * .79, 1.77 + .46 * abs(math.sin(a * 1.5)) ** 1.3) for a in [k * TAU / 60 for k in range(61)]], .03, mat(trim, .35, .6))
    if mark: b = mat('#f4ecd8', .5); ball(.13, b, (0, -.52, 1.98), (1, .5, .95)); box(.13, .08, .1, b, (0, -.54, 1.86), (0, 0, 0), .03); [ball(.036, mat('#120c0c', .8), (s * .05, -.58, 1.98)) for s in (-1, 1)]; [tube([(-.24, -.47, 1.9 + s * .09), (.24, -.47, 1.9 - s * .09)], .022, b) for s in (-1, 1)]
def patch(s=1): k = mat('#16161c', .6); ball(.15, k, (s * .2, -.4, 1.33), (1, .42, .9)); tube([(s * .33, -.34, 1.42), (s * .1, -.47, 1.56), (-s * .25, -.42, 1.7)], .022, k)
def P_pirate(): western('#f4ead6', '#8a2a1c', None, None, big=1.05); head('tan', '#4a3018', 1.06, 1.1, brow='#2a1a10', frown=.55, smile=.7); beard('#2a1a10', .1, .75); hair('wavy', '#2a1a10'); bandana_(); patch(1); [lathe([(.07, -.02), (.09, 0), (.07, .02), (.05, 0), (.07, -.02)], gold(), (s * .52, .05, .99), (90, 0, 90)) for s in (-1,)]
def bandana_(): h = ball(.66, cloth('#c81c1c'), (0, .07, 1.45), (.94, 1.0, .98)); cut(h, lambda v: v.z > .2 - v.y * .18); [ball(.035, mat('#ffffff', .8), Vector((0, .06, 1.44)) + Vector((math.sin(a) * math.sin(e) * .625, -math.cos(a) * math.sin(e) * .655, math.cos(e) * .645)), (1, 1, 1)) for a, e in ((-.9, .8), (-.45, 1.1), (0, .75), (.45, 1.1), (.9, .8), (1.3, 1.15), (-1.3, 1.15))]; ball(.11, cloth('#c81c1c'), (.58, .25, 1.5)); tube([(.6, .25, 1.46), (.78, .2, 1.24), (.82, .18, 1.0)], .07, cloth('#c81c1c'), [.8, 1.1, .5])
def P_pcap(): western('#f4ead6', None, None, '#2a5a6a', big=1.08); buttons('#f0b83a'); head('fair', '#2a6a4a', fem=True, brow='#6a2410', smile=.85, open_=.48, lips='#b83440'); hair('wavy', '#9a3a14'); tricorn('#3a2018', '#f0b83a', False); tube([(.5, .1, 2.0), (.85, .2, 2.35), (1.0, .35, 2.1)], .1, mat('#f4f0e4', .8, sheen=.5), [.5, 1.2, .3])
def P_siren():
    torso(skin('pale'), True); [ball(.235, mat('#c46ad0', .3, coat=.7), (s * .22, -.27, .36), (1, .55, .9)) for s in (-1, 1)]; [tube([(s * .22 + k * .05, -.4, .2), (s * .22 + k * .085, -.41, .42)], .014, mat('#f0b0f0', .3)) for s in (-1, 1) for k in (-1, 0, 1)]
    necklace('#ffffff', 17, .035, '#3ad0c0'); head('pale', '#1c8a9a', fem=True, brow='#1c5a5a', smile=.5, open_=.5, lips='#e0507a'); hair('long', '#1c9a92'); lathe([(.5, 0), (.53, .03), (.5, .06), (.47, .03), (.5, 0)], gold(), (0, .06, 1.72)); [ball(r, mat(c, .25, coat=.8), (math.sin(a) * .5, .06 - math.cos(a) * .52, 1.77)) for a, r, c in ((0, .1, '#ffd0e0'), (-.45, .065, '#ffffff'), (.45, .065, '#ffffff'), (-.85, .06, '#ffd0e0'), (.85, .06, '#ffd0e0'))]
def P_pking(): western('#1c1c24', None, None, '#7a1020', big=1.16); fur(.5, .6); buttons('#f0b83a'); head('brown', '#8a2a10', 1.15, 1.2, brow='#16100c', frown=.95, smile=.1, open_=.4); beard('#16100c', .62, 1.0); hair('long', '#16100c'); tricorn('#1a1218', '#f0b83a'); [lathe([(.05, -.025), (.075, 0), (.05, .025), (.03, 0), (.05, -.025)], gold(), (x, -.5, z)) for x, z in ((-.12, .5), (.12, .46))]
def hull(L_, w, h, m, n=40):
    """뱃머리가 +x로 뾰족한 선체"""
    def W_(t): return w * (min(1, (1 - t) * 2.6) ** .7 if t > .6 else 1 - .25 * (1 - min(1, t * 4)) ** 2)
    def f(B, b):
        R_ = []
        for i in range(n + 1):
            t = i / n; x = (t - .5) * L_; y = max(.004, W_(t) / 2); s = .18 * h * max(0, (t - .55) / .45) ** 2; R_.append([b.verts.new(q) for q in ((x - (.1 * L_ * 0 if t < .9 else .06 * L_ * (t - .9) * 10 * .6), -y * .62, 0), (x, -y, h + s), (x, y, h + s), (x - (0 if t < .9 else .06 * L_ * (t - .9) * 10 * .6), y * .62, 0))])
        for i in range(n):
            for j in range(4): b.faces.new((R_[i][j], R_[i + 1][j], R_[i + 1][(j + 1) % 4], R_[i][(j + 1) % 4]))
        b.faces.new(R_[0]); b.faces.new(R_[-1]); B.ops.recalc_face_normals(b, faces=b.faces)
    o = obj(bm_mesh(f), m, smooth=False); bevel(o, .012, 2); return o
def turret(x, z, s=1, back=False, guns=3):
    m = mat('#8f9cab', .5, .4); d = -1 if back else 1; cyl(.15 * s, .05, m, (x, 0, z)); prism([(-.17 * s * d, -.13 * s), (.12 * s * d, -.13 * s), (.19 * s * d, -.07 * s), (.19 * s * d, .07 * s), (.12 * s * d, .13 * s), (-.17 * s * d, .13 * s)], .11 * s, m, (x, 0, z + .1 * s), (0, 0, 0), .015)
    for k in range(guns): cyl(.016 * s, .34 * s, mat('#5a6674', .4, .6), (x + d * .15 * s, (k - (guns - 1) / 2) * .07 * s, z + .12 * s), (0, d * 84, 0), bev=.004)
def warship(L_=2.6):
    g_ = mat('#7f8d9c', .5, .35); d = mat('#a8845a', .7, noise=20); r = mat('#9a2a24', .5)
    o = hull(L_, .5, .3, g_); o.location.z = .1; hull(L_ * .97, .44, .14, r); q = hull(L_ * .96, .44, .03, d); q.location.z = .385
    k = L_ / 2.6; turret(.78 * k, .41); turret(.48 * k, .41); cyl(.2, .09, g_, (.48 * k, 0, .38)).scale; turret(-.82 * k, .41, 1, True)
    box(.62 * k, .28, .16, g_, (.02, 0, .48), r=.03); box(.3, .24, .2, g_, (.14, 0, .65), r=.03); box(.2, .2, .15, g_, (.16, 0, .82), r=.02); box(.03, .2, .05, mat('#1c2a3a', .1, coat=1), (.265, 0, .84), r=.008); cyl(.02, .5, g_, (.1, 0, .88)); [cyl(.01, w, g_, (.1, -w / 2, z), (-90, 0, 0), bev=.002) for w, z in ((.34, 1.2), (.22, 1.3))]; box(.03, .22, .09, mat('#5a6674', .5), (.13, 0, 1.08), r=.01)
    for x in (-.16, -.38): cyl(.075, .34, g_, (x * k, 0, .5), (0, -7, 0)); cyl(.078, .05, mat('#22262c', .6), (x * k - .04, 0, .83), (0, -7, 0))
    [(box(.1, .05, .05, g_, (x, s * .17, .44), r=.01), cyl(.008, .14, g_, (x, s * .18, .46), (0, 60 * (1 if x > 0 else -1), 0), bev=.001)) for x in (-.5, -.28, -.05, .24) for s in (-1, 1)]; tube([(1.28 * k, 0, .45), (.1, 0, 1.36), (-1.25 * k, 0, .42)], .005, mat('#3a4450', .5))
def ship_(): _new(warship, rot=(0, 0, 22), loc=(0, 0, .55), s=1.0); surf(lambda u, v: Vector((math.sin(u * TAU) * v * 1.35, -math.cos(u * TAU) * v * .8, .6 + .05 * math.sin(v * 13 + u * 12))), 60, 14, mat('#1f7ac0', .15, coat=1), .02)
def compass():
    o = gold(); lathe([(0, 0), (.8, 0), (.92, .08), (.92, .24), (.84, .28), (.8, .22), (0, .22)], o, (0, 0, 1.0), (62, 0, 0)); _new(lambda: (cyl(.79, .02, mat('#fff6e0', .5), (0, 0, .225)), [_new(lambda c=c: obj(bm_mesh(lambda B, b: [b.faces.new([b.verts.new(q) for q in t]) for t in (((-.13, 0, 0), (0, .6, 0), (0, 0, .09)), ((.13, 0, 0), (0, 0, .09), (0, .6, 0)))]), mat(c, .35, coat=.6), smooth=False), loc=(0, 0, .27), rot=(0, 0, z)) for c, z in (('#d8201c', -24), ('#23324a', 156))], cyl(.07, .1, o, (0, 0, .26)), [box(.03, .12 if k % 4 else .2, .02, mat('#3a2a1c', .6), (math.sin(k * TAU / 16) * .68, math.cos(k * TAU / 16) * .68, .245), (0, 0, -k * 22.5), .004) for k in range(16)]), loc=(0, 0, 1.0), rot=(62, 0, 0)); lathe([(.14, -.03), (.18, 0), (.14, .03), (.1, 0), (.14, -.03)], o, (0, -.0, 1.98), (90, 0, 0))
def hand():
    """테이블을 치는 손바닥"""
    s = mat('#f0b894', .5, sss=.2, coat=.1); P_ = [ball(.5, s, (0, 0, .9), (.95, .3, 1.0))]
    for x, l, a in ((-.34, .62, -14), (-.12, .78, -4), (.12, .74, 5), (.34, .58, 15)): t = math.radians(a); P_.append(tube([(x, 0, 1.15), (x + math.sin(t) * l * .55, -.03, 1.15 + math.cos(t) * l * .6), (x + math.sin(t) * l * 1.05, 0, 1.15 + math.cos(t) * l * 1.08)], .125, s, [1, .95, .85])); P_.append(ball(.112, s, (x + math.sin(t) * l * 1.05, 0, 1.15 + math.cos(t) * l * 1.08)))
    P_.append(tube([(-.3, -.03, .7), (-.68, -.08, .98), (-.86, -.06, 1.28)], .14, s, [1.2, 1, .85])); P_.append(ball(.122, s, (-.86, -.06, 1.28))); P_.append(cyl(.27, .5, s, (0, 0, .12))); clay(P_, s, .025, 6); lathe([(.36, 0), (.38, .05), (.38, .34), (.33, .36), (.33, .0)], cloth('#2f6fe0'), (0, 0, 0))
    for a in (-60, -25, 25, 60): t = math.radians(a); tube([(math.sin(t) * 1.15, .1, 1.2 + math.cos(t) * .95), (math.sin(t) * 1.45, .1, 1.2 + math.cos(t) * 1.22)], .05, mat('#ffcf2e', .4, emit=.6))
SEA = dict(x_flag=jolly, x_white=white, x_map=tmap, x_ship=ship_, x_compass=compass, x_hand=hand, p_pirate=P_pirate, p_pcap=P_pcap, p_siren=P_siren, p_pking=P_pking)

# ── 바다 위의 결투: 한 칸이 1, 뱃머리는 +x ──
def plane_s(x, y, z, r=0): # 갑판 위 함재기
    m = mat('#4a6a8a', .4, coat=.4); _new(lambda: (prism([(-.17, -.02), (.17, -.015), (.19, 0), (.17, .015), (-.17, .02)], .045, m, (0, 0, .05), (0, 0, 0), .008), prism([(.06, 0), (-.06, .17), (-.11, .17), (-.05, 0), (-.11, -.17), (-.06, -.17)], .018, m, (0, 0, .05), (0, 0, 0), .003), prism([(-.12, 0), (-.18, .07), (-.2, .07), (-.19, 0), (-.2, -.07), (-.18, -.07)], .016, m, (0, 0, .07), (0, 0, 0), .003)), loc=(x, y, z), rot=(0, 0, r))
def carrier():
    g_, d, w = mat('#7f8d9c', .5, .3), mat('#4c5660', .75, noise=20), mat('#f4f0e0', .6); hull(4.6, .5, .34, g_).location.z = .08; hull(4.5, .46, .12, mat('#9a2a24', .5))
    prism([(-2.25, -.36), (1.9, -.36), (2.25, -.2), (2.25, .2), (1.0, .36), (.2, .44), (-1.5, .44), (-2.25, .32)], .07, d, (0, 0, .46), (0, 0, 0), .01); [box(.26, .03, .012, w, (-1.95 + k * .46, .03, .502), r=.002) for k in range(9)]; [box(4.1, .02, .012, w, (-.1, s, .502), r=.002) for s in (-.2, .25)]
    box(.55, .16, .2, g_, (.35, -.27, .6), r=.02); box(.32, .14, .16, g_, (.42, -.27, .78), r=.02); box(.02, .13, .05, mat('#14202c', .1, coat=1), (.585, -.27, .8), r=.004); cyl(.018, .36, g_, (.36, -.27, .84)); box(.03, .2, .08, mat('#5a6674', .5), (.38, -.27, 1.08), r=.01); cyl(.055, .18, mat('#2a3038', .6), (.14, -.27, .66), (0, -10, 0))
    for x, y, r in ((1.55, .02, 0), (1.05, .18, 0), (-.95, -.2, 35), (-1.35, -.2, 35), (-1.75, -.2, 35), (-.55, .28, -20)): plane_s(x, y, .5, r)
def sub():
    m, k = mat('#3a4652', .35, .3, coat=.3), mat('#1c242c', .5); b = ball(.5, m, (0, 0, .25), (2.7, .46, .46)); cut(b, lambda v: True); box(1.9, .2, .05, k, (-.05, 0, .46), r=.02)
    prism([(-.24, -.07), (.2, -.09), (.3, 0), (.2, .09), (-.24, .07)], .32, m, (.28, 0, .62), (0, 0, 0), .02); [box(.16, .44, .03, m, (.32, 0, .68), r=.01)]; cyl(.016, .34, mat('#8a96a4', .3, .8), (.26, 0, .76)); cyl(.012, .26, mat('#8a96a4', .3, .8), (.16, 0, .76)); [box(.26, .03, .34, m, (-1.18, 0, .36), r=.01), box(.24, .62, .03, m, (-1.16, 0, .26), r=.01)]
def fleet(k): [carrier, lambda: warship(3.6), cruiser, sub, lambda: small()][k]()
def cruiser():
    g_ = mat('#8a98a6', .5, .3); hull(2.7, .46, .28, g_).location.z = .08; hull(2.62, .42, .12, mat('#9a2a24', .5)); hull(2.6, .4, .03, mat('#a8845a', .7, noise=20)).location.z = .345; turret(.72, .37, .85, guns=2); turret(-.85, .37, .85, True, 2); box(.62, .26, .16, g_, (.08, 0, .44), r=.03); box(.26, .22, .22, g_, (.22, 0, .62), r=.03); box(.02, .19, .05, mat('#14202c', .1, coat=1), (.355, 0, .67), r=.005); cyl(.014, .42, g_, (.18, 0, .72)); box(.03, .22, .1, mat('#5a6674', .5), (.18, 0, 1.0), r=.01); [(cyl(.07, .3, g_, (x, 0, .46), (0, -8, 0)), cyl(.073, .05, mat('#22262c', .6), (x - .04, 0, .74), (0, -8, 0))) for x in (-.14, -.42)]
def small():
    g_ = mat('#93a1ae', .5, .3); hull(1.82, .36, .24, g_).location.z = .08; hull(1.76, .33, .12, mat('#9a2a24', .5)); hull(1.75, .31, .03, mat('#6a7682', .7)).location.z = .3; turret(.46, .32, .7, guns=1); box(.42, .22, .14, g_, (.06, 0, .38), r=.02); box(.2, .18, .16, g_, (.14, 0, .52), r=.02); box(.02, .15, .045, mat('#14202c', .1, coat=1), (.245, 0, .55), r=.004); cyl(.012, .34, g_, (.1, 0, .58)); cyl(.055, .24, g_, (-.18, 0, .36), (0, -8, 0)); cyl(.058, .04, mat('#22262c', .6), (-.21, 0, .58), (0, -8, 0)); [cyl(.03, .3, mat('#5a6674', .4), (-.5, y, .36), (0, 90, 0)) for y in (-.05, .05)]
