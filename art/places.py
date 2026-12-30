"""위에서 내려다본 그림: 저택의 방 아홉 개(r0~r8)와 금광의 굴 카드(g0~g15, gs 출발, gx 돌, gg 금). 사용법: places.py 출력폴더 픽셀 샘플 이름…"""
import sys, os, random, traceback
from kit import *
from people import clay, surf, cloth, leather, steel, gold, folds, smooth_pts2, cut, TAU
from things import prism
import tiles as T
def wood(t='#b8824a', s=.8): return mat(tex='dark_wood', scale=s, tint=t)
def rug(x, y, w, h, a, b, c='#f0d890'):
    box(w, h, .03, mat(a, .95, noise=40), (x, y, .015), r=.012); box(w * .86, h * .82, .034, mat(c, .95), (x, y, .017), r=.01); box(w * .8, h * .74, .038, mat(b, .95, noise=40), (x, y, .019), r=.01); cyl(min(w, h) * .2, .044, mat(c, .95), (x, y, .022), bev=0); cyl(min(w, h) * .14, .048, mat(a, .95), (x, y, .024), bev=0)
def chair(x, y, a, c='#a8283a'):
    q = math.radians(a); w = wood('#8a5a34'); f = lambda u, v: (x + u * math.cos(q) - v * math.sin(q), y + u * math.sin(q) + v * math.cos(q)); box(.2, .2, .06, cloth(c), (*f(0, 0), .22), (0, 0, a), .03); box(.22, .05, .4, w, (*f(0, .11), .3), (0, 0, a), .02); [box(.03, .03, .2, w, (*f(u, v), .1), (0, 0, a), .005) for u in (-.08, .08) for v in (-.08, .08)]
def sofa(x, y, a, c, w=.8):
    q = math.radians(a); m = cloth(c); f = lambda u, v: (x + u * math.cos(q) - v * math.sin(q), y + u * math.sin(q) + v * math.cos(q)); box(w, .36, .2, m, (*f(0, 0), .12), (0, 0, a), .06); box(w, .13, .42, m, (*f(0, .17), .22), (0, 0, a), .06); [box(.13, .38, .32, m, (*f(s * (w / 2 - .02), 0), .16), (0, 0, a), .06) for s in (-1, 1)]; n = max(1, round(w / .36)); [box(w / n * .84, .26, .1, mat(c, .8, sheen=1), (*f((k - (n - 1) / 2) * w / n * .86, -.03), .25), (0, 0, a), .045) for k in range(n)]
def plant(x, y, s=1, c='#2f8a3a', pot='#b8562c', n=13):
    lathe([(0, 0), (.1 * s, 0), (.14 * s, .2 * s), (.16 * s, .2 * s), (.16 * s, .24 * s), (0, .22 * s)], mat(pot, .6), (x, y, 0)); R = random.Random(int(x * 97 + y * 31)); m = mat(c, .45, coat=.3)
    for k in range(n): a = k * 2.4 + R.uniform(-.2, .2); L = s * R.uniform(.24, .4); surf(lambda u, v: Vector((x + math.cos(a) * L * u - math.sin(a) * (v - .5) * .16 * s * math.sin(u * math.pi) ** .7, y + math.sin(a) * L * u + math.cos(a) * (v - .5) * .16 * s * math.sin(u * math.pi) ** .7, (.24 + .3 * math.sin(u * 2.2) - abs(v - .5) * .08 * -1 + (k % 3) * .04) * s)), 12, 4, m, .008, False)
def books(x, y, w, a=0):
    q = math.radians(a); f = lambda u, v: (x + u * math.cos(q) - v * math.sin(q), y + u * math.sin(q) + v * math.cos(q)); W = wood('#7a4a28'); box(w, .3, .5, W, (*f(0, .04), .25), (0, 0, a), .015); u = -w / 2 + .05; R = random.Random(int(x * 50 + y * 77))
    while u < w / 2 - .05: t = R.uniform(.035, .065); h = R.uniform(.08, .16); box(t * .92, .2, h, mat(R.choice(['#a8281c', '#1c4a8a', '#2a7a3a', '#d8a02c', '#6a2a7a', '#e8dcc0', '#2a2430']), .6), (*f(u + t / 2, -.02), .5 + h / 2), (0, 0, a), .006); u += t
def parquet(a, b, n=8, d=0):
    for i in range(n):
        for j in range(n): x, y = (i - n / 2 + .5) * 2.1 / n, (j - n / 2 + .5) * 2.1 / n; box(2.1 / n * .985, 2.1 / n * .985, .02, wood(a if (i + j) % 2 else b, .5), (x, y, -.01), (0, 0, 90 if (i + j) % 2 else 0), .002)
def checks(a, b, n=9): [box(2.1 / n * .985, 2.1 / n * .985, .02, mat((a, b)[(i + j) % 2], .25, coat=.6), ((i - n / 2 + .5) * 2.1 / n, (j - n / 2 + .5) * 2.1 / n, -.01), r=.004) for i in range(n) for j in range(n)]
def planks(t, n=9): [box(2.1 / n * .985, 2.1, .02, wood(t, .6), ((i - n / 2 + .5) * 2.1 / n, 0, -.01), r=.003) for i in range(n)]
def walls(c):
    m = mat(c, .8); w = wood('#6a4028'); [box(2.04, .07, .5, m, (0, y, .2), r=.01) for y in (-.985, .985)]; [box(.07, 2.04, .5, m, (x, 0, .2), r=.01) for x in (-.985, .985)]; [box(2.06, .09, .04, w, (0, y, .46), r=.01) for y in (-.985, .985)]; [box(.09, 2.06, .04, w, (x, 0, .46), r=.01) for x in (-.985, .985)]
def room(k):
    if k == 0: # 주방
        checks('#f4f0e6', '#7aa8b8'); walls('#f0d8a0'); st = steel(); [box(w, d, .4, wood('#e0a868'), (x, y, .2), r=.02) for x, y, w, d in ((-.2, .74, 1.4, .36), (.74, .3, .36, 1.1))]; [box(w, d, .05, mat('#fbf6ee', .2, coat=1), (x, y, .42), r=.015) for x, y, w, d in ((-.2, .74, 1.44, .4), (.74, .3, .4, 1.14))]; box(.44, .4, .47, mat('#2a2c34', .3, coat=.6), (-.55, .74, .22), r=.03)
        [(lathe([(.075, 0), (.09, .01), (.075, .02)], mat('#e8481c', .4, emit=1.5), (-.55 + x, .74 + y, .46)), cyl(.05, .02, mat('#16181c'), (-.55 + x, .74 + y, .47))) for x in (-.11, .11) for y in (-.1, .1)]; lathe(smooth_pts2([(0, 0), (.1, 0), (.11, .14), (.1, .14), (.09, .02), (0, .02)]), mat('#d8402c', .2, coat=1), (-.66, .84, .48)); cyl(.09, .012, mat('#f0a83a', .3, coat=1), (-.66, .84, .58)); box(.3, .24, .02, st, (.05, .74, .45), r=.05); box(.24, .18, .022, mat('#5a6874', .2, 1), (.05, .74, .452), r=.05); tube([(.05, .88, .45), (.05, .88, .6), (.05, .76, .62)], .018, st)
        box(.8, .5, .36, wood('#c88a4c'), (-.25, -.3, .18), r=.03); box(.3, .2, .03, wood('#f0c888'), (-.4, -.28, .38), r=.02); [ball(.05, mat('#d8281c', .15, coat=1), (x, y, .42)) for x, y in ((-.46, -.3), (-.36, -.25), (-.38, -.35))]; [ball(.07, mat(c, .5), (x, y, .42), (1, 1, .9)) for x, y, c in ((-.02, -.2, '#7ac03a'), (.02, -.36, '#f0b83a'))]; [chair(x, -.72, 180, '#e8a83a') for x in (-.5, 0)]; lathe(smooth_pts2([(0, 0), (.13, .02), (.18, .1), (.17, .1), (.1, .03), (0, .03)]), mat('#4a8ad0', .2, coat=1), (.74, .5, .45)); box(.36, .36, .7, mat('#e8ecf0', .25, coat=1), (.74, -.62, .35), r=.04)
    if k == 1: # 무도회장
        parquet('#e8b87a', '#b87a42', 9); walls('#e8d8ec'); k_ = mat('#141318', .12, coat=1); prism([(-.5, -.3), (.42, -.3), (.42, .1), (.2, .3), (.06, .56), (-.2, .7), (-.44, .6), (-.5, .3)], .16, k_, (-.38, .28, .3), (-90, 0, 0), .02); box(.86, .16, .06, k_, (-.42, -.1, .32), r=.02); box(.76, .1, .02, mat('#fbf8f0', .2), (-.42, -.12, .36), r=.004); [box(.018, .06, .02, k_, (-.77 + i * .054, -.1, .375), r=.003) for i in range(14) if i % 7 not in (2, 6)]; box(.34, .16, .16, cloth('#a81c3a'), (-.42, -.36, .1), r=.03)
        cyl(.5, .012, mat('#f4e4b8', .3, coat=.6), (.42, -.35, .006), bev=0); cyl(.42, .016, mat('#a8344a', .3, coat=.6), (.42, -.35, .008), bev=0); prism([(math.sin(i * math.pi / 8) * (.4 if i % 2 == 0 else .16), math.cos(i * math.pi / 8) * (.4 if i % 2 == 0 else .16)) for i in range(16)], .02, mat('#f4e4b8', .3, coat=.6), (.42, -.35, .01), (-90, 0, 0), .002); [plant(x, y, .75) for x, y in ((.78, .78), (-.78, -.78))]; [chair(x, .8, 0, '#6a3a9a') for x in (.2, .46)]; [chair(.82, y, -90, '#6a3a9a') for y in (.12, .38)]
    if k == 2: # 온실
        checks('#d8c8a8', '#b8a888', 7); walls('#c8e8d0'); [plant(x, y, s, c, p) for x, y, s, c, p in ((-.68, .66, 1.25, '#2a8a3a', '#b8562c'), (0, .74, .95, '#5aa83a', '#d88a4a'), (.68, .66, 1.3, '#1f7a4a', '#a84a2a'), (-.74, .0, 1.0, '#6ab83a', '#c86a3a'), (-.68, -.7, 1.2, '#2f9a4a', '#b8562c'), (.74, -.7, 1.1, '#3a9a3a', '#d88a4a'))]
        lathe(smooth_pts2([(0, .06), (.3, .06), (.34, .2), (.4, .2), (.4, 0), (.3, 0)]), mat('#e8e0d0', .6), (.14, -.12, 0)); cyl(.32, .03, mat('#3ab0e8', .05, coat=1), (.14, -.12, .15), bev=0); lathe(smooth_pts2([(.07, 0), (.06, .3), (.18, .36), (.17, .38), (0, .34)]), mat('#e8e0d0', .6), (.14, -.12, .1)); [ball(.03, mat('#e8f8ff', .05, coat=1), (.14 + math.cos(a) * .22, -.12 + math.sin(a) * .22, .22)) for a in [i * TAU / 8 for i in range(8)]]; R = random.Random(2)
        [(ball(.045, mat(R.choice(['#f0508a', '#ffd23a', '#ffffff', '#e8402c']), .6), (x + R.uniform(-.24, .24), y + R.uniform(-.24, .24), .62))) for x, y in ((-.68, .66), (.68, .66), (-.68, -.7), (0, .74), (.74, -.7)) for _ in range(5)]; box(.5, .2, .2, wood('#d8a060'), (.0, -.78, .12), r=.03)
    if k == 3: # 식당
        planks('#a8703c'); walls('#7a2a34'); rug(0, 0, 1.72, 1.24, '#7a1c2c', '#a83040'); box(1.24, .54, .07, wood('#8a5230'), (0, 0, .4), r=.05); box(1.0, .2, .012, cloth('#fbf4e4'), (0, 0, .442), r=.004); [chair(x, y, a) for x in (-.42, 0, .42) for y, a in ((.44, 0), (-.44, 180))]; chair(-.78, 0, 90); chair(.78, 0, -90); w = mat('#ffffff', .12, coat=1)
        [(lathe(smooth_pts2([(0, 0), (.05, 0), (.085, .015), (.08, .02), (0, .008)]), w, (x, y, .44)), ball(.035, mat('#d8804a', .5), (x, y, .46), (1, 1, .5))) for x in (-.42, 0, .42) for y in (-.18, .18)]; [(cyl(.02, .2, w, (x, 0, .54)), ball(.025, mat('#ffb02c', emit=5), (x, 0, .66), (1, 1, 1.6)), cyl(.045, .02, gold(), (x, 0, .45))) for x in (-.26, .26)]; clay([ball(.055, mat(c, .6), (math.cos(a) * .06, math.sin(a) * .06, .5)) for a, c in ((0, '#e8406a'), (2, '#ffffff'), (4, '#f0a83a'))], mat('#e8406a', .6), .01, 1); box(1.0, .24, .4, wood('#6a3c20'), (0, .83, .2), r=.02)
    if k == 4: # 현관
        checks('#f8f4ea', '#2a2c38', 8); walls('#d8c8a0'); rug(0, -.2, .52, 1.5, '#a81c2a', '#c83040'); w = wood('#a86a3a')
        for i in range(8): box(1.0, .105, .05 + i * .055, w, (0, .24 + i * .092, (.05 + i * .055) / 2), r=.008); box(.6, .108, .01, cloth('#b8202e'), (0, .24 + i * .092, .056 + i * .055), r=.004)
        for s in (-1, 1): box(.05, .84, .05, wood('#6a3c20'), (s * .52, .56, .5), (24, 0, 0), .015); cyl(.055, .34, wood('#6a3c20'), (s * .52, .16, .17)); ball(.075, gold(), (s * .52, .16, .38)); plant(s * .78, -.76, .85); box(.28, .16, .4, wood('#8a5230'), (s * .82, .1, .2), (0, 0, 90), .02)
        lathe(smooth_pts2([(0, 0), (.05, 0), (.08, .1), (.05, .2), (.06, .24), (0, .24)]), mat('#2a5ac0', .1, coat=1), (-.82, .1, .4)); cyl(.09, .03, gold(), (.82, .1, .42))
    if k == 5: # 당구실
        planks('#8a5a34'); walls('#2f5a44'); rug(0, 0, 1.76, 1.4, '#2a3a6a', '#34508a'); w = wood('#7a4424'); box(1.34, .8, .36, w, (0, 0, .2), r=.05); box(1.18, .64, .02, mat('#1c8a4a', .95, sheen=.6, noise=60), (0, 0, .385), r=.01); [cyl(.055, .024, mat('#0a0a0c'), (x, y, .39), bev=0) for x in (-.58, 0, .58) for y in (-.31, .31)]; [box(a, b, .05, w, (x, y, .4), r=.015) for x, y, a, b in ((-.29, .355, .44, .07), (.29, .355, .44, .07), (-.29, -.355, .44, .07), (.29, -.355, .44, .07), (-.63, 0, .07, .48), (.63, 0, .07, .48))]
        cs = ['#f0c01c', '#1c4ac8', '#d8281c', '#6a2a9a', '#f0781c', '#1c8a4a', '#8a1c1c', '#141418', '#f0c01c', '#1c4ac8']; n = 0
        for r in range(4):
            for q in range(r + 1): ball(.036, mat(cs[n], .06, coat=1), (.2 + r * .064, (q - r / 2) * .074, .43)); n += 1
        ball(.036, mat('#ffffff', .06, coat=1), (-.22, .02, .43)); tube([(-.92, .12, .5), (-.28, .03, .44)], .014, wood('#e8c080'), [1.5, .7]); [tube([(-.6 + i * .1, .92, .06), (-.6 + i * .1, .86, .5)], .016, wood('#e0b070'), [1.6, .7]) for i in range(5)]; box(.6, .1, .06, w, (-.4, .88, .3), r=.01); [sofa(.6, -.78, 180, '#8a3a24', .62)]
    if k == 6: # 거실
        planks('#c08850'); walls('#4a6a9a'); rug(0, -.05, 1.24, 1.0, '#2a5a8a', '#d8e4ec', '#e8b84a'); sofa(-.7, 0, 90, '#c86a2c', 1.0); sofa(.7, -.05, -90, '#c86a2c', .52); box(.46, .56, .05, wood('#8a5230'), (0, -.05, .24), r=.03); [box(.04, .04, .22, wood('#6a3c20'), (x, y, .11), r=.005) for x in (-.18, .18) for y in (-.28, .18)]
        st = mat('#a89c90', .9, noise=10); box(.96, .24, .46, st, (0, .83, .23), r=.02); box(1.06, .3, .05, wood('#6a3c20'), (0, .82, .48), r=.015); box(.5, .3, .03, mat('#2a2624', .9), (0, .62, .015), r=.01); [ball(.07, mat(c, .4, emit=5), (x, .66, .08), (1, .8, 1.4)) for x, c in ((-.1, '#ff7a1c'), (0, '#ffc02c'), (.1, '#ff5a14'))]; [cyl(.035, .34, wood('#7a4a28'), (0, .64 + y, .04), (0, 90, a)) for y, a in ((0, 8), (.03, -10))]; lathe(smooth_pts2([(0, 0), (.05, 0), (.05, .02), (.012, .05), (.012, .12), (.07, .18), (.065, .24), (.055, .24), (0, .16)]), mat('#c8e8ff', .05, coat=1, trans=.6), (-.1, -.12, .265)); box(.16, .22, .03, mat('#a8281c', .5), (.08, .04, .28), (0, 0, 14), .008); plant(-.76, .74, .9); plant(.76, -.76, .9)
    if k == 7: # 응접실
        parquet('#d8a468', '#c08848', 7); walls('#d8a8b8'); cyl(.62, .03, mat('#b8446a', .95, noise=40), (0, 0, .015)); cyl(.54, .036, mat('#f8e8d8', .95), (0, 0, .018)); cyl(.48, .042, mat('#d87a98', .95, noise=40), (0, 0, .021)); cyl(.27, .04, wood('#a8683a'), (0, 0, .34)); cyl(.05, .32, wood('#7a4424'), (0, 0, .16)); w = mat('#ffffff', .1, coat=1); ball(.075, w, (0, .02, .42), (1, 1, .9)); tube([(.06, .02, .42), (.12, .02, .44), (.15, .02, .48)], .016, w); [(lathe(smooth_pts2([(0, 0), (.055, .005), (.06, .012), (0, .01)]), w, (x, y, .36)), cyl(.03, .04, w, (x, y, .39)), cyl(.025, .004, mat('#a8501c', .1, coat=1), (x, y, .411), bev=0)) for x, y in ((.14, -.12), (-.15, -.08))]
        sofa(0, .72, 0, '#4a8a7a', .96); [sofa(s * .72, -.12, s * -90, '#4a8a7a', .46) for s in (-1, 1)]; sofa(0, -.74, 180, '#e0b84a', .5); plant(-.78, .78, .85); plant(.78, .78, .85); box(.24, .24, .4, wood('#8a5230'), (.78, -.78, .2), r=.02); lathe(smooth_pts2([(.12, 0), (.07, .16), (0, .16)]), mat('#fff0c8', .6, emit=1.2), (.78, -.78, .54)); cyl(.02, .16, gold(), (.78, -.78, .46))
    if k == 8: # 서재
        planks('#7a4a2a'); walls('#5a3a2a'); rug(0, -.12, 1.2, .94, '#1c4a3a', '#2a6a50'); books(-.3, .8, 1.2); books(.8, .28, 1.2, -90); books(-.8, -.05, 1.1, 90); box(.84, .44, .07, wood('#8a4a28'), (0, -.1, .38), r=.02); [box(.2, .4, .34, wood('#6a3820'), (s * .28, -.1, .18), r=.015) for s in (-1, 1)]; box(.5, .28, .01, mat('#1c5a3a', .7), (0, -.1, .42), r=.004); [box(.14, .19, .014, mat('#fffaf0', .8), (s * .073, -.12, .43), (0, s * -5, 0), .003) for s in (-1, 1)]; chair(0, -.48, 180, '#2a5a3a')
        cyl(.05, .03, gold(), (.32, -.02, .43)); tube([(.32, -.02, .43), (.32, -.02, .56)], .012, gold()); prism([(-.13, 0), (.13, 0), (.1, .07), (-.1, .07)], .1, mat('#1c8a4a', .1, coat=1, emit=.6), (.32, -.02, .56), r=.02); ball(.11, mat('#3a8ac8', .2, coat=1, noise=6), (-.32, -.02, .52)); lathe([(.12, -.01), (.135, 0), (.12, .01)], gold(), (-.32, -.02, .52), (0, 24, 0)); cyl(.05, .03, gold(), (-.32, -.02, .43)); sofa(.0, -.82, 180, '#7a2c1c', .5)
# ── 굴 카드: 가로 2, 세로 3 ──
W, H = 1.0, 1.5
ENDS = [(0, H + .1), (W + .1, 0), (0, -H - .1), (-W - .1, 0)]
def seg(m, o):
    e = [ENDS[d] for d in range(4) if m >> d & 1]
    if not o: return [((x * .52, y * .52), (x, y)) for x, y in e]
    if len(e) == 2 and m not in (5, 10):
        (ax, ay), (bx, by) = e; P = [((1 - t) ** 2 * ax + t * t * bx + 2 * t * (1 - t) * 0, (1 - t) ** 2 * ay + t * t * by) for t in [i / 8 for i in range(9)]]; return list(zip(P, P[1:]))
    return [((0, 0), p) for p in e]
def dist(x, y, S):
    b = 9
    for (ax, ay), (bx, by) in S: dx, dy = bx - ax, by - ay; t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); b = min(b, math.hypot(x - ax - t * dx, y - ay - t * dy))
    return b
def dug(k):
    R = random.Random(int(k) * 7 + 1 if k.isdigit() else {'gs': 5, 'gx': 9, 'gg': 13}[k])
    M = [(15, 1), (11, 1), (7, 1), (5, 1), (10, 1), (6, 1), (12, 1), (15, 0), (11, 0), (7, 0), (5, 0), (10, 0), (6, 0), (12, 0), (4, 0), (8, 0)]
    if k == 'gx': m, o = 6, 1
    elif k in ('gs', 'gg'): m, o = 15, 1
    else: m, o = M[int(k)]
    S = seg(m, o); fl = mat('#d8a868', .95, noise=9); plane(3, 4, fl); wd = .3; rk = [mat(c, .9, noise=6) for c in ('#6a5648', '#7a6452', '#5a483e', '#86705c')]
    # 굴 바깥은 바위로 채운다
    n = 0; pts = []
    for _ in range(5200):
        x, y = R.uniform(-W - .1, W + .1), R.uniform(-H - .1, H + .1); d = dist(x, y, S); r = R.uniform(.1, .22)
        if d < wd + r * .72 or any(math.hypot(x - a, y - b) < (r + c) * .72 for a, b, c in pts): continue
        pts.append((x, y, r)); q = ball(r * 1.12, R.choice(rk), (x, y, .1 + min(.22, (d - wd) * .5)), (1.15, 1.0, .9), (R.uniform(0, 90), R.uniform(0, 90), R.uniform(0, 90))); e = q.modifiers.new('d', 'DECIMATE'); e.ratio = .07; q.data.polygons.foreach_set('use_smooth', [False] * len(q.data.polygons))
    N = 56; dk = mat('#4a3a30', .95); g = [[(-W - .1 + (2 * W + .2) * i / N, -H - .1 + (2 * H + .2) * j / 84) for i in range(N + 1)] for j in range(85)]
    surf(lambda u, v: (lambda x, y: Vector((x, y, -.03 + .16 * min(1, max(0, (dist(x, y, S) - wd) / .08)))))(-W - .1 + (2 * W + .2) * u, -H - .1 + (2 * H + .2) * v), 56, 84, dk, .001, False)
    for _ in range(46):
        x, y = R.uniform(-W, W), R.uniform(-H, H)
        if dist(x, y, S) < wd * .85: s = R.uniform(.012, .035); ball(s, R.choice(rk), (x, y, s * .4), (1, 1, .7))
    w = wood('#c89058', .6) # 굴 입구의 나무 버팀목
    for d in range(4):
        if not m >> d & 1: continue
        x, y = [(0, H - .16), (W - .16, 0), (0, -H + .16), (-W + .16, 0)][d]; v = d % 2 == 0; box(.84 if v else .1, .1 if v else .84, .09, w, (x, y, .46), r=.02); [cyl(.055, .46, w, (x + (s * .35 if v else 0), y + (0 if v else s * .35), .23)) for s in (-1, 1)]
    if not o: # 무너져 막힌 곳
        for _ in range(15): s = R.uniform(.08, .17); q = ball(s, R.choice(rk), (R.uniform(-.3, .3), R.uniform(-.3, .3), .14), (1.1, 1, .9), (R.uniform(0, 90),) * 3); e = q.modifiers.new('d', 'DECIMATE'); e.ratio = .07; q.data.polygons.foreach_set('use_smooth', [False] * len(q.data.polygons))
        [box(.72, .11, .06, wood('#e0a868', .6), (0, 0, .44 + i * .05), (0, 0, a), .015) for i, a in enumerate((42, -42))]
    if k == 'gs':
        [tube([(s * .15, -.5, .12), (s * .15, .5, .5)], .035, w) for s in (-1, 1)]; [cyl(.024, .34, w, (0, -.42 + i * .14, .15 + i * .053), (0, 90, 0)) for i in range(7)]; cyl(.05, .03, gold(), (.55, .55, .5))
    if k == 'gx':
        for _ in range(16): s = R.uniform(.09, .19); q = ball(s, mat(R.choice(['#8a94a4', '#a0aaba', '#727c8c']), .7, noise=5), (R.uniform(0, .5), R.uniform(-.66, -.1), .12), (1.1, 1, .9), (R.uniform(0, 90),) * 3); e = q.modifiers.new('d', 'DECIMATE'); e.ratio = .07; q.data.polygons.foreach_set('use_smooth', [False] * len(q.data.polygons))
    if k == 'gg':
        G_ = gold()
        for _ in range(48): a, r = R.uniform(0, TAU), .42 * math.sqrt(R.random()); s = R.uniform(.07, .16); q = ball(s, G_, (math.cos(a) * r, math.sin(a) * r, .1 + (.42 - r) * .55), (1.2, 1, .85), (R.uniform(0, 90),) * 3); e = q.modifiers.new('d', 'DECIMATE'); e.ratio = .09; q.data.polygons.foreach_set('use_smooth', [False] * len(q.data.polygons))
if __name__ == '__main__':
    out, px, spp, *ids = sys.argv[1:]; os.makedirs(out, exist_ok=True)
    for k in ids or [f'r{i}' for i in range(9)] + [f'g{i}' for i in range(16)] + ['gs', 'gx', 'gg']:
        s = reset(); sky('studio_small_09', .5, 40); g = k[0] == 'g'
        try: dug(k[1:] if k[1:].isdigit() else k) if g else room(int(k[1:]))
        except Exception: traceback.print_exc(); print('실패', k); continue
        light('SUN', (-3.5, 3.5, 7), 3.0, '#fff2d8', 3); c = cam((0, -.001, 20), (0, 0, 0), 50); c.data.type = 'ORTHO'; c.data.sensor_fit = 'VERTICAL'; c.data.ortho_scale = 3 if g else 2.06; s.render.resolution_x = int(px) if not g else round(int(px) * 2 / 3); s.render.resolution_y = int(px); s.cycles.samples = int(spp)
        s.render.image_settings.file_format = 'PNG'; s.render.filepath = f'{out}/{k}.png'; bpy.ops.render.render(write_still=True)
