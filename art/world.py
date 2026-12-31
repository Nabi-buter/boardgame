"""세계 도시의 명소, 서부 인물 여섯, 초밥과 젓가락"""
from kit import *
from people import *
import gear
from gear import prism
from gear import new, rice, RM, slab, G, MARK

def turn(z=0, r=14, s=1.0): G([o for o in D.objects if o.parent is None and o.name not in MARK], (0, 0, z), rot=(0, 0, r), s=s)
def water(c='#2a8ad8'): return surf(lambda u, v: Vector((math.sin(u * TAU) * v * 1.32, math.cos(u * TAU) * v * .95, .06 + .03 * math.sin(v * 16 + u * 24))), 60, 14, mat(c, .06, coat=1), .02)
def beijing(): # 천단 기년전
    w, r, b, g = mat('#f4efe2', .7, noise=9), mat('#b02a1c', .5), mat('#1c4a9a', .3, coat=.6), gold()
    for k in range(3):
        R = 1.25 - k * .17; cyl(R, .1, w, (0, 0, .05 + k * .1), bev=.01); [cyl(.018, .1, w, (math.cos(a) * (R - .04), math.sin(a) * (R - .04), .14 + k * .1), bev=0) for a in [q * TAU / 36 for q in range(36)]]
    for z, R, h in ((.3, .62, .4), (.92, .5, .2), (1.32, .36, .18)):
        cyl(R, h, r, (0, 0, z + h / 2), bev=.01); [cyl(.03, h, mat('#d8402c', .4), (math.cos(a) * (R + .03), math.sin(a) * (R + .03), z + h / 2), bev=0) for a in [q * TAU / 14 for q in range(14)]]; cyl(R + .05, .05, mat('#2a7a5a', .5), (0, 0, z + h), bev=.005); lathe(smooth_pts2([(R + .3, -.04), (R + .28, .02), (R * .85, .1), (R * .55, .2), (0 if z > 1.2 else R * .5, .46 if z > 1.2 else .22)]), b, (0, 0, z + h + .02)); lathe([(R + .28, -.05), (R + .32, -.05), (R + .32, 0), (R + .28, 0)], g, (0, 0, z + h + .02))
    ball(.09, g, (0, 0, 2.0)); cyl(.03, .12, g, (0, 0, 2.1), r2=.005, bev=0); turn(0, 10, .95)
def jeju(): # 돌하르방
    m = mat('#5c5a58', .95, noise=14); p = [cyl(.5, .95, m, (0, 0, .5), r2=.44, bev=.1), ball(.52, m, (0, 0, .3), (1.05, .85, .7)), ball(.42, m, (0, 0, 1.25), (1, .9, 1.1)), cyl(.52, .1, m, (0, 0, 1.6), bev=.05), ball(.4, m, (0, 0, 1.72), (1, 1, .85))]
    p += [ball(.13, m, (0, -.4, 1.22), (.8, .8, 1.5)), ball(.12, m, (-.42, 0, 1.25), (.6, 1, 1.7)), ball(.12, m, (.42, 0, 1.25), (.6, 1, 1.7)), tube([(-.5, 0, .95), (-.52, -.32, .75), (.12, -.52, .78)], .1, m), tube([(.5, 0, .85), (.52, -.32, .5), (-.12, -.54, .48)], .1, m)]; clay([gear.tomesh(o) if o.type == 'CURVE' else o for o in p], m, .025, 3, .5)
    for x in (-.17, .17): lathe([(.0, 0), (.09, 0), (.12, .03), (.09, .07), (0, .08)], m, (x, -.34, 1.33), (80, 0, 0)); ball(.075, m, (x, -.4, 1.33))
    tube([(-.12, -.41, 1.02), (0, -.44, 1.0), (.12, -.41, 1.02)], .028, m); surf(lambda u, v: Vector((math.sin(u * TAU) * v * 1.1, math.cos(u * TAU) * v * .8, .05 * (1 - v))), 50, 6, mat('#4a8a3a', .9, noise=20), .03)
    o = mat('#f58a1c', .35, coat=.5, noise=30); [ball(.17, o, l) for l in ((.75, -.45, .17), (.98, -.2, .17), (.6, -.68, .15))]; [ball(.07, mat('#3a7a2a', .5), (x, y, .34), (1.6, .8, .3)) for x, y in ((.78, -.45), (1.0, -.2))]; turn(0, -8, 1.02)
def copenhagen(): # 바위에 앉은 인어
    r, m = mat('#6a645c', .95, noise=8), mat('#5a8a74', .4, .45, noise=12); clay([ball(.62, r, (0, .1, .3), (1.2, .9, .8)), ball(.45, r, (-.5, .15, .15), (1.1, 1, .7)), ball(.4, r, (.55, .05, .12), (1.1, 1, .7))], r, .04, 2)
    q = [ball(.24, m, (.0, 0, .92), (1.05, .85, .85)), ball(.2, m, (.02, .02, 1.18), (.95, .7, 1.25)), ball(.17, m, (.02, .03, 1.38), (1.35, .75, .7)), cyl(.06, .16, m, (.03, .02, 1.52)), ball(.13, m, (.05, 0, 1.67), (.9, 1, 1.15)), ball(.12, m, (.05, .09, 1.68), (1, .9, 1)), ball(.09, m, (.05, .2, 1.6)), tube([(.2, .02, 1.42), (.32, .05, 1.2), (.34, .05, .95), (.36, 0, .82)], .05, m), tube([(-.16, .02, 1.42), (-.25, -.12, 1.2), (-.12, -.25, 1.02)], .05, m), tube([(0, -.05, .9), (-.32, -.3, .86), (-.5, -.38, .6), (-.66, -.4, .3)], .14, m, [1.2, 1.1, .8, .5]), tube([(-.66, -.4, .3), (-.8, -.42, .2), (-.98, -.4, .24)], .06, m, [1, .8, .4]), tube([(-.66, -.4, .3), (-.72, -.5, .14), (-.86, -.56, .08)], .06, m, [1, .8, .4])]
    clay([gear.tomesh(o) if o.type == 'CURVE' else o for o in q], m, .018, 4); water('#2a78a8'); turn(0, 12, 1.1)
def zurich(): # 두 탑 대성당과 알프스
    s, g, d, w = mat('#dcd0b8', .8, noise=9), mat('#4a8a7a', .4, .2), mat('#5a6470', .85, noise=7), mat('#ffffff', .5)
    for x, h, r in ((-.75, 1.5, .8), (.1, 1.9, .95), (.85, 1.35, .75)): lathe([(r, 0), (r * .7, h * .34), (r * .42, h * .62), (0, h)], d, (x, .75, 0), seg=9); lathe([(r * .4, h * .64), (r * .24, h * .78), (0, h + .02)], w, (x, .74, .02), seg=9)
    box(.95, .6, .62, s, (.15, .05, .31), r=.01); prism([(-.34, 0), (.34, 0), (0, .34)], .97, mat('#a8482c', .7), (.15, .05, .62), (0, 0, 90), .01)
    for x in (-.52, -.12): box(.3, .32, 1.25, s, (x, -.3, .62), r=.01); [box(.07, .02, .18, mat('#22303c', .2), (x + k, -.465, z), r=0) for k in (-.07, .07) for z in (.5, .85, 1.1)]; cyl(.17, .14, s, (x, -.3, 1.32), bev=0, seg=8); lathe(smooth_pts2([(.2, 0), (.18, .14), (.08, .26), (.05, .34), (0, .52)]), g, (x, -.3, 1.38), seg=8)
    water('#3a90c8'); box(2.0, 1.1, .09, mat('#7a9a5a', .9), (0, .12, .05), r=.04); turn(0, 10, 1.0)
def ottawa(): # 의사당 평화의 탑
    s, g = mat('#c8b490', .8, noise=9), mat('#4a9a80', .45, .15); box(2.1, .6, .5, s, (0, .15, .25), r=.01); prism([(-.36, 0), (.36, 0), (.2, .3), (-.2, .3)], 2.12, g, (0, .15, .5), (0, 0, 90), .01); [box(.08, .02, .2, mat('#22303c', .2), (x, -.16, .28), r=0) for x in [-.95 + k * .19 for k in range(11)] if abs(x) > .25]
    for x in (-.95, .95): box(.34, .7, .66, s, (x, .12, .33), r=.01); lathe([(.3, 0), (.1, .42), (0, .44)], g, (x, .12, .66), (0, 0, 45), seg=4)
    box(.38, .38, 1.55, s, (0, -.18, .77), r=.01); [box(.06, .02, .3, mat('#22303c', .2), (x, -.38, z), r=0) for x in (-.09, .09) for z in (.7, 1.08)]; cyl(.13, .03, mat('#fffdf4', .3, emit=.3), (0, -.375, 1.4), (90, 0, 0)); [box(.02, .02, .1, mat('#16161c'), (0, -.4, 1.44), r=0), box(.07, .02, .02, mat('#16161c'), (.03, -.4, 1.4), r=0)]; lathe([(.3, 0), (.12, .4), (0, .62)], g, (0, -.18, 1.55), (0, 0, 45), seg=4); cyl(.01, .3, steel(), (0, -.18, 2.25)); prism([(0, 0), (.26, 0), (.26, .15), (0, .15)], .015, mat('#d8202c', .6), (.01, -.18, 2.24), r=0)
    box(2.4, 1.2, .06, mat('#5a9a48', .9, noise=20), (0, 0, .0), r=.03); turn(0, 16, .86)
def buenosaires(): # 오벨리스크
    s = mat('#f2ece0', .7, noise=9); box(1.7, 1.1, .1, mat('#6aa84a', .9, noise=20), (0, 0, .05), r=.04); box(.62, .62, .14, s, (0, 0, .17), r=.02); lathe([(.32, 0), (.22, 1.75), (0, 1.98)], s, (0, 0, .2), (0, 0, 45), seg=4); box(.12, .02, .2, mat('#5a4a3a', .7), (0, -.235, .36), r=0); [box(.05, .02, .07, mat('#22303c', .2), (x, -.163, 1.93), r=0) for x in (-.05, .05)]
    for x, y in ((-.62, -.3), (.62, -.3), (-.6, .32), (.62, .32)): cyl(.03, .3, WD(), (x, y, .24)); [ball(.15, mat('#a878e0', .9, noise=30), (x + dx, y, .48 + dz)) for dx, dz in ((0, .08), (.1, 0), (-.1, 0))]
    turn(0, 18, 1.02)
def saopaulo(): # X자 탑 사장교
    c, y = mat('#d8d4cc', .6), mat('#f0c02c', .4, coat=.4); water('#3a88a8'); [tube([(-x * .55, 0, .06), (x * .02, 0, 1.0), (x * .42, 0, 2.05)], .07, c) for x in (-1, 1)]; box(.62, .14, .09, c, (0, 0, 1.45), r=.02)
    for s_ in (-1, 1):
        box(2.4, .3, .07, c, (0, s_ * .28, .5 + s_ * .12), (0, 0, s_ * 7), r=.01); [tube([(-s_ * .4 + 0, 0, 1.98 - k * .1), (x, s_ * .28 + x * .12 * s_, .55 + s_ * .12)], .011, y, n=1) for k, x in enumerate([-1.1 + q * .2 for q in range(12)])]
    for x, h in ((-.9, .9), (-.6, 1.15), (.75, 1.0), (1.02, .75)): box(.24, .22, h, mat('#a8b8c8', .4), (x, .72, h / 2), r=.01); [box(.2, .02, .04, mat('#2a3a4a', .2), (x, .6, .15 + j * .13), r=0) for j in range(int(h / .13) - 1)]
    turn(0, -8, 1.0)
def busan(): # 광안대교
    w, c = mat('#f4f6fa', .4, coat=.4), mat('#dfe6ee', .3, .3); water('#1c78c8')
    for x in (-.62, .62):
        for y in (-.13, .13): box(.08, .07, 1.6, w, (x, y, .84), r=.015)
        [box(.07, .3, .07, w, (x, 0, z), r=.01) for z in (.62, 1.1, 1.58)]; box(.34, .5, .16, mat('#b8b4ac', .8), (x, 0, .1), r=.03)
    for z in (.5, .66): box(2.6, .3, .045, w, (0, 0, z), r=.008)
    for y in (-.14, .14):
        [tube([(-1.3 + k * .13, y, .52), (-1.3 + (k + 1) * .13, y, .65) if k % 2 == 0 else (-1.3 + (k + 1) * .13, y, .65)], .01, c, n=1) for k in range(20)]; f = lambda x: .72 + .92 * (abs(x) / .62) ** 2 if abs(x) <= .62 else 1.64 - (abs(x) - .62) / .68 * .95; tube([(x, y, f(x)) for x in [-1.3 + k * .1 for k in range(27)]], .02, mat('#ffd23a', .3, emit=.4), n=2); [cyl(.007, max(.02, f(x) - .68), c, (x, y, (f(x) + .68) / 2), bev=0, seg=8) for x in [-1.2 + k * .1 for k in range(25)]]
    [box(.1, .06, .05, mat(h, .3, coat=1), (x, -.06, .72), r=.015) for x, h in ((-.9, '#e4483b'), (-.2, '#2f6fe0'), (.35, '#f2b01e'), (.95, '#ffffff'))]; turn(0, 10, 1.0)
def lisbon(): # 노란 언덕 전차
    y, w, k, c = mat('#f8c01c', .2, coat=1), mat('#fffaf0', .3, coat=.6), mat('#22303c', .06, coat=1), steel(); box(1.75, .8, .46, y, (0, 0, .58), r=.07); box(1.75, .8, .06, w, (0, 0, .84), r=.02); box(1.7, .76, .42, y, (0, 0, 1.06), r=.05); [box(.24, .02, .32, k, (-.66 + q * .33, -.39, 1.07), r=0) for q in range(5)]; [box(.02, .2, .32, k, (-.86, -.24 + q * .24, 1.07), r=0) for q in range(3)]; box(1.86, .86, .08, w, (0, 0, 1.31), r=.04); box(1.2, .5, .12, w, (0, 0, 1.4), r=.04); cyl(.1, .05, mat('#fff8d8', .1, emit=1), (-.89, 0, .66), (0, 90, 0)); box(.05, .3, .13, k, (-.9, 0, 1.24), r=.01)
    [(cyl(.16, .08, mat('#2a2a30', .5, .6), (x, s_ * .32, .2), (90, 0, 0)), cyl(.08, .1, c, (x, s_ * .32, .2), (90, 0, 0))) for x in (-.4, .4) for s_ in (-1, 1)]; box(1.3, .6, .16, mat('#2a2a30', .6), (0, 0, .3), r=.02); tube([(.1, 0, 1.45), (.3, 0, 1.75), (.62, 0, 1.98)], .02, c); tube([(-1.3, 0, 2.0), (0, 0, 1.98), (1.3, 0, 2.0)], .01, mat('#22222a', .5)); [box(2.5, .04, .04, c, (0, y_, .03), r=.005) for y_ in (-.32, .32)]; box(2.5, 1.0, .03, mat('#a8a098', .95, noise=14), (0, 0, 0), r=.01); turn(0, 24, 1.0)
def nigiri_squid(): gear.nigiri('#fdfcf6', '#e8e4dc'); new(lambda: box(1.0, .34, .02, mat('#1c2c20', .5), (0, 0, 0), r=0), loc=(0, 0, -5))
def nigiri_egg(): new(lambda: (rice(RM(), .8, .4, .42), box(1.85, .9, .24, mat('#ffcf3a', .4, coat=.4, sss=.4, noise=14), (0, 0, .53), r=.07), lathe([(.49, -.12), (.52, -.12), (.52, .12), (.49, .12)], mat('#16241c', .5, noise=30), (0, 0, .33), (0, 90, 0), scale=(.76, 1, 1))), loc=(0, 0, .35), rot=(0, 0, 24), s=1.15)
def chopsticks():
    w, b, r = mat('#7a2a1c', .25, coat=1, noise=12), mat('#1c1412', .2, coat=1), mat('#e8b03a', .2, 1)
    for x, a in ((-.12, -9), (.12, 9)): G([cyl(.035, 2.4, w, (0, 0, 1.2), r2=.075, bev=0, seg=24), cyl(.077, .5, b, (0, 0, 2.15), r2=.08, bev=.01, seg=24), cyl(.08, .04, r, (0, 0, 1.9), bev=0), cyl(.036, .3, b, (0, 0, .15), r2=.045, bev=0)], (x * 3.0, 0, .05), (0, a * -1 - 24, 0), .86)
    clay([ball(.22, mat('#d8e0e8'), (-.9, 0, .1), (1.6, 1, .6)), ball(.16, mat('#d8e0e8'), (-.55, 0, .14), (1.2, 1, .7))], mat('#3a78a8', .15, coat=1), .02, 3)
def P_dealer(): western('#f4ead8', '#1c3a6a', '#c8a84a'); head('fair', '#3a5a3a', .95, 1.0, fem=True, brow='#201410', smile=.8, open_=.45); hair('half', '#241612'); brimhat('#1c1c24', '#c81c2c', .42, .3, .24, round_=True, tilt=7)
def P_bandit(): western('#4a6a8a', '#3a2418', None, '#6a4a2c', big=1.02); head('tan', '#3a2a1a', 1.0, 1.1, brow='#2a1a12', smile=.2, frown=.7, open_=.4); hair('short', '#3a2418'); bandana('#2a4a8a', True); cowboy('#2c2a30', '#c8a060', tilt=-6)
def P_scout(): western('#a8885a', None, '#3a7a5a', '#7a5430', fem=True); head('fair', '#4a7a3a', fem=True, brow='#8a4a20', smile=.7); hair('braid', '#a8541c'); brimhat('#6a7a4a', '#3a2a1c', .42, .36, .3, round_=True); [tube([(x * .16, -.62, .2), (x * .16, -.98, .2)], .1, mat('#8a5a2c', .4, coat=.6)) for x in (-1, 1)]; [cyl(.125, .05, gold(), (x * .16, -.99, .2), (90, 0, 0)) for x in (-1, 1)]
def P_lucky(): western('#e8e4d8', '#2a7a4a', '#f0c84a'); head('fair', '#3a8a5a', .98, 1.0, brow='#c86a20', smile=1.4, open_=.55); hair('curly', '#d8641c'); beard('#d8641c', .2, .7); cowboy('#3a6a3a', '#f0c84a', tilt=8); [ball(.055, mat('#4ac85a', .3, coat=.8), (.3 + dx, -.47, 2.02 + dz), (1, .4, 1)) for dx, dz in ((.05, .05), (-.05, .05), (.05, -.05), (-.05, -.05))]
def P_junk(): western('#c8703a', None, None, '#5a6a4a', big=1.08); head('brown', '#2a1a10', 1.08, 1.2, old=True, brow='#8a8078', smile=1.0); beard('#a89e92', .34, 1.0); hair('short', '#8a8078'); brimhat('#7a5a3a', '#4a6a5a', .42, .4, .26, round_=True, tilt=-7); tube([(-.45, -.3, .6), (-.1, -.52, .3), (.4, -.4, .1)], .04, leather('#4a2c1a'))
def P_doctor(): western('#f4f2ea', '#4a4a56', None, '#2c3a4a', big=1.02); head('pale', '#4a6a8a', .95, 1.1, old=True, brow='#c8c0b4', smile=.8); hair('side', '#d0c8bc'); beard('#d0c8bc', full=False); [lathe([(.14, 0), (.165, 0), (.165, .02), (.14, .02)], gold(), (x * .19, -.56, 1.42), (90, 0, 0)) for x in (-1, 1)]; tube([(-.05, -.57, 1.43), (0, -.6, 1.45), (.05, -.57, 1.43)], .012, gold()); brimhat('#26262e', '#7a1c2a', .4, .3, .24, round_=True)
WORLD = dict(beijing=beijing, jeju=jeju, copenhagen=copenhagen, zurich=zurich, ottawa=ottawa, buenosaires=buenosaires, saopaulo=saopaulo, busan=busan, lisbon=lisbon, nigiri1=nigiri_egg, nigiri3=nigiri_squid, chopsticks=chopsticks, **{'p_' + k: globals()['P_' + k] for k in ('dealer', 'bandit', 'scout', 'lucky', 'junk', 'doctor')})
