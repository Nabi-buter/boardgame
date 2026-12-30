"""표지 일러스트 렌더링: PH=… ART_FONT=… python covers.py <출력 폴더> <가로 픽셀> <샘플> [게임 id…]"""
import sys
from kit import *
RED, BLUE, YEL, INK, IV = '#d8281c', '#1c55c8', '#f5b21c', '#10182e', '#fff6e2'
R = random.Random(4)

def yacht():
    sky('belfast_sunset_puresky', .9, 110)
    m = mat('#0a4a66', .06, trans=.15, ior=1.33); o = plane(1, 1, m); D.objects.remove(o)
    o = obj(D.meshes.new('sea'), m); oc = o.modifiers.new('o', 'OCEAN'); oc.geometry_mode = 'GENERATE'; oc.repeat_x = oc.repeat_y = 3; oc.spatial_size = 22; oc.resolution = oc.viewport_resolution = 20; oc.wave_scale = 1.5; oc.choppiness = 1.3; oc.wind_velocity = 11; oc.random_seed = 3; o.location = (0, 12, 0)
    model('dutch_ship_large_01', (.6, 17, -1.1), (0, -4, 62), 15.5)
    die(1.9, (-1.5, 2.6, .95), (22, -18, 24)); die(1.7, (1.55, 2.2, .85), (-24, 20, -32)); die(1.4, (.1, .2, .65), (30, 24, 50))
    light('SUN', (-6, -4, 7), 3.2, '#ffd9a0', 3, (0, 6, 0)); light('AREA', (5, -4, 4), 260, '#ffb070', 4, (0, 3, 0))
    cam((0, -7.5, 2.1), (0, 6, 3.9), 42, 5, (0, 2.5, .5))
def liar():
    sky(color='#120a1c', strength=.35)
    plane(16, 16, mat(tex='dark_wood', scale=.35), (0, 2, 0))
    leather = mat(tex='leather_white', scale=1.2, tint='#8a3a1a'); gold = mat('#e8a92a', .2, 1)
    cup = lathe([(0, .1), (.72, .1), (.78, 0), (.82, .05), (1.02, 2.15), (1.06, 2.2), (1.02, 2.25), (.94, 2.18), (.76, .2), (0, .2)], leather, (.72, 1.0, .82), (-8, -62, 24))
    for z in (.35, 1.95): t = lathe([(.86 + z * .085, z - .07), (.9 + z * .085, z), (.86 + z * .085, z + .07)], gold); t.parent = cup
    for (x, y, s, r) in ((-1.05, -.5, .62, (0, 0, 24)), (-.25, -1.15, .62, (90, 0, 40)), (.62, -.85, .62, (0, 90, 12)), (-1.5, .55, .62, (180, 0, 60)), (-.5, .2, .62, (0, -90, -20))): die(s, (x, y, s / 2), r)
    for i in range(46): a, d = R.uniform(0, 6.28), R.uniform(0, 1.0); coin((1.75 + math.cos(a) * d * .7, .0 + math.sin(a) * d + .2, .04 + max(0, .55 - d * .55) * R.random()), (R.uniform(-22, 22), R.uniform(-22, 22), 0), .2, gold)
    model('treasure_chest', (-1.25, 3.2, 0), (0, 0, 24), 2.9); model('Lantern_01', (1.7, 3.0, 0), (0, 0, 20), 2.5)
    light('POINT', (1.7, 2.6, 1.3), 500, '#ff9a3a', .15); light('SPOT', (-3, -4.5, 6), 5200, '#ffd09a', .5, (0, .5, .5), 60, .9); light('AREA', (4, 4, 4), 380, '#8a4aff', 3, (0, 1, .5))
    fog(.012, (0, 4, 4), 16, '#c8a0ff'); cam((0, -7.2, 3.7), (.05, 1.2, 1.75), 48, 3.2, (0, -.5, .4))
def onecard():
    sky('studio_small_09', .75, 60, '#a01210')
    cam((0, -8.5, 0), (0, 0, .35), 46); back(rays('#c41a14', '#8f0d10', 16, .9, 0, -.4), 14, 34)
    fan = [('2', 3), ('K', 2), ('Q', 1), ('J', 0), ('7', 2), ('10', 3), ('A', 1)]
    for i, (r, s) in enumerate(fan): a = (i - 3) * 17; card(r, s, (math.sin(math.radians(a)) * 2.6, 1.6 - i * .05, -2.6 + math.cos(math.radians(a)) * 2.6), (90, -a * 1.0 if False else 0, 0), 1.65).rotation_euler = Euler((math.radians(90), math.radians(a), 0))
    card('J', 0, (-.62, -1.6, -1.2), (78, -16, -10), 1.95, bend=.12, joker=True, accent='#d5281c'); card('A', 0, (.95, -1.9, -1.35), (74, 14, 12), 1.95, bend=.12)
    for i in range(11): card(R.choice(['3', '5', '9', '4', '6']), R.randrange(4), (R.uniform(-3.2, 3.2), R.uniform(2.5, 7), R.uniform(-3.5, 4)), (R.uniform(0, 360), R.uniform(0, 360), R.uniform(0, 360)), 1.1, back=i % 2 == 0)
    confetti(90, [YEL, '#ffffff', BLUE], (0, 0, 0), (3, 3, 4), .11); light('AREA', (-4, -6, 5), 520, '#fff0d8', 3); light('AREA', (4, 2, -2), 260, '#ff8a4a', 3)
def snakes():
    sky('kloofendal_48d_partly_cloudy_puresky', .9, 40, '#7fd0e8')
    cols = [mat(c, .35, coat=.4) for c in ('#f7c12f', '#e8452f', '#39a56b', '#fff2d0', '#2f77dd')]
    for y in range(9):
        for x in range(-3, 4): k = y * 7 + x + 4; box(.94, .94, .3, cols[(k * 3 + y) % 5], (x, y - 1.2, -.15), r=.07); text(str(k if y % 2 == 0 else y * 7 + 4 - x), .42, mat(INK if (k * 3 + y) % 5 != 4 else '#ffffff', .5), (x, y - 1.2, .005), (0, 0, 0), .004, 0)
    wood = mat(tex='oak_veneer_01', scale=.8, tint='#c98a45')
    for x in (-.42, .42): cyl(.095, 6.2, wood, (1.15 + x, 1.65, 2.6), (-14, 6, 0), bev=.03)
    for i in range(11): z = i * .52; cyl(.07, .95, wood, (1.15 + (z - 2.6) * .105, 1.65 + (z - 2.6) * .245, z), (0, 96, 0), bev=.02)
    sk = mat('#7a3fd0', .3, coat=.6); n, l = sk.node_tree.nodes, sk.node_tree.links; vo = n.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 7; tc = n.new('ShaderNodeTexCoord'); l.new(tc.outputs['Object'], vo.inputs[0]); rp = n.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].color = rgb('#ff8ac0'); rp.color_ramp.elements[1].color = rgb('#7a1fb8'); rp.color_ramp.elements[1].position = .55; l.new(vo.outputs[0], rp.inputs[0]); l.new(rp.outputs[0], n['Principled BSDF'].inputs['Base Color']); bp = n.new('ShaderNodeBump'); bp.inputs[0].default_value = .5; bp.inputs[1].default_value = .04; bp.invert = True; l.new(vo.outputs[0], bp.inputs['Height']); l.new(bp.outputs[0], n['Principled BSDF'].inputs['Normal'])
    pts = [(-2.6, 4.4, .25), (-1.2, 3.5, .3), (.3, 2.9, .45), (1.9, 2.4, 1.0), (2.1, 1.1, 1.5), (1.0, .7, 1.9), (.2, 1.5, 2.3), (.9, 2.7, 2.7), (1.9, 2.0, 2.95), (1.4, .6, 3.0), (.3, -.1, 2.75), (-.6, -.5, 2.35), (-.85, -.95, 2.2)]
    tube(pts, .34, sk, [.15, .6, .9, 1, 1, 1, 1, 1, 1, 1, .95, .85, .9])
    hd = (-.9, -1.15, 2.2); ball(.62, sk, hd, (1, 1.12, .8)); eye, blk = mat('#ffffff', .1, coat=1), mat('#0c0c14', .08, coat=1)
    for x in (-.3, .3): ball(.24, eye, (hd[0] + x, hd[1] - .28, hd[2] + .4)); ball(.13, blk, (hd[0] + x + .03, hd[1] - .45, hd[2] + .42)); ball(.04, eye, (hd[0] + x - .02, hd[1] - .575, hd[2] + .47))
    tube([(-1.25, -1.72, 2.16), (-.95, -1.84, 2.0), (-.6, -1.76, 2.1)], .03, blk)
    tg = mat(RED, .3, coat=.5); tube([(-.95, -1.75, 2.02), (-1.0, -2.0, 1.8), (-1.05, -2.15, 1.5)], .06, tg); tube([(-1.05, -2.15, 1.5), (-1.2, -2.2, 1.35)], .045, tg); tube([(-1.05, -2.15, 1.5), (-.92, -2.2, 1.33)], .045, tg)
    for c, x, y in ((RED, -2.1, -.2, ), (BLUE, -.1, -1.2), (YEL, 2.05, -.9)): pawn(mat(c, .2, coat=1), (x, y, 0), s=1.05)
    lf = [mat(c, .45, sss=.1) for c in ('#1d7a3c', '#2f9a48', '#145c30')]
    for i in range(80): a = R.uniform(0, 1); s = R.choice((-1, 1)); ball(.55, lf[i % 3], (s * R.uniform(3.1, 4.6), R.uniform(1, 7), R.uniform(0, 5.4)), (.38, .06, 1.25), (R.uniform(-40, 40), s * R.uniform(20, 80), R.uniform(0, 360)))
    for i in range(6): ball(1, mat('#ffffff', .9, emit=.25), (R.uniform(-5, 5), 15, 5.5 + R.uniform(0, 3)), (R.uniform(1, 2), .6, .7))
    light('SUN', (-5, -6, 9), 3.4, '#fff0cc', 4); cam((0, -8.6, 4.1), (0, 1, 2.55), 42, 6, hd)
def omok():
    sky('venice_sunset', .55, 200, '#2a1c10')
    G = 1500; im = Image.open(f'{PH}/tex/oak_veneer_01_diff.jpg').convert('RGB').resize((G, G)); im = Image.blend(im, Image.new('RGB', (G, G), '#eeb45a'), .55); d = ImageDraw.Draw(im); g = G / 14
    for i in range(15): d.line((i * g, 0, i * g, G), fill='#22140a', width=6); d.line((0, i * g, G, i * g), fill='#22140a', width=6)
    for x in (3, 7, 11):
        for y in (3, 7, 11): d.ellipse((x * g - 13, y * g - 13, x * g + 13, y * g + 13), fill='#22140a')
    im.save(TMP + '/goban.png'); top = plane(14, 14, mat(rough=.3, coat=.35, img=TMP + '/goban.png'), (0, 4, 0)); box(14.6, 14.6, 1.6, mat(tex='oak_veneer_01', scale=.25, tint='#e0a04a'), (0, 4, -.805), r=.08)
    B, W = mat('#090b12', .16, coat=1), mat('#fbf6ea', .14, coat=1, sss=.2)
    st = lambda x, y, b: ball(.47, B if b else W, (x, y, .19), (1, 1, .42))
    for k in range(5): st(-2 + k, k, True)
    for x, y in ((-1, 0), (0, 2 - 1), (1, 1), (2, 2), (-2, 2), (3, 5), (-3, 1), (1, 5)): st(x, y, False)
    for x, y in ((2, 1), (-1, 3), (-3, 3), (3, 3), (0, 5)): st(x, y, True)
    hand = B; ball(.47, B, (-2.02 + 1, -2.02 + .9, 1.15), (1, 1, .42), (24, 14, 0))
    bowl = lathe([(0, 0), (1.0, 0), (1.45, .55), (1.4, 1.1), (1.28, 1.1), (1.3, .6), (.9, .15), (0, .15)], mat(tex='walnut_veneer', scale=.6), (2.9, 8.6, 0))
    for i in range(24): a = R.uniform(0, 6.28); q = R.uniform(0, .95); ball(.42, W, (2.9 + math.cos(a) * q, 8.6 + math.sin(a) * q, .95 + R.uniform(0, .2)), (1, 1, .42), (R.uniform(-30, 30), R.uniform(-30, 30), 0))
    model('potted_plant_01', (-3.6, 10.5, 0), (0, 0, 0), 5.5)
    plane(40, 20, mat(tex='bamboo_wall', scale=.12), (0, 16, 6), (90, 0, 0))
    light('AREA', (-7, 5, 7), 1500, '#ffc887', 2.5, (0, 2, 0)); light('AREA', (6, -4, 5), 260, '#9ac0ff', 4, (0, 1, 0)); cam((.7, -5.2, 3.9), (.1, 3.0, .5), 46, 3.2, (-.5, 1.2, .2)); 
def connect4():
    sky('studio_small_09', .8, 30, '#f2a516'); cam((-3.4, -10, .9), (0, 0, 3.0), 40, 9, (0, -.3, 2.6)); back(rays('#ffc52e', '#ee9410', 13, .85, .3, -1.5), 18, 44)
    me = box(7.4, .24, 6.4, mat('#1650cc', .25, coat=.8), (0, 0, 3.4), r=0); cut = D.collections.new('c4')
    for x in range(7):
        for y in range(6): c = cyl(.4, 2, mat('#0e3a9a', .3), ((x - 3) * 1.02, 0, .72 + y * 1.04), (90, 0, 0), bev=0); cut.objects.link(c); c.hide_render = True
    b = me.modifiers.new('x', 'BOOLEAN'); b.operand_type = 'COLLECTION'; b.collection = cut; b.solver = 'EXACT'; bevel(me, .035, 3)
    rd, yl = mat('#e0261a', .2, coat=.8), mat('#ffc81e', .2, coat=.8)
    def disc(c, l, r=(90, 0, 0)): o = cyl(.47, .16, c, l, r, bev=.03); i = lathe([(.36, .08), (.36, .105), (.3, .105), (.3, .08)], c); i.parent = o; i2 = lathe([(.36, -.08), (.36, -.105), (.3, -.105), (.3, -.08)], c); i2.parent = o
    for y, row in enumerate(('RYRRYYR', '.RYRYR.', '..RYYR.', '...RY..', '....R..')):
        for x, v in enumerate(row):
            if v != '.': disc(rd if v == 'R' else yl, ((x - 3) * 1.02, 0, .72 + y * 1.04))
    for c, l, r in ((rd, (-1.9, -1.6, 7.0), (60, 20, 0)), (yl, (1.6, -.8, 7.3), (110, -30, 0)), (rd, (3.0, -2.2, 5.6), (75, 40, 0)), (yl, (-3.1, -3.0, 1.6), (50, -30, 0)), (rd, (-1.2, -4.0, .15), (24, 10, 0)), (yl, (1.3, -3.2, .3), (70, 30, 0))): disc(c, l, r)
    for x in (-3.8, 3.8): box(.34, 2.6, .3, mat('#1650cc', .25, coat=.8), (x, 0, .1)); box(.3, .5, 6.9, mat('#1650cc', .25, coat=.8), (x, 0, 3.5))
    plane(60, 60, mat('#e88a10', .5), (0, 0, -.05)); light('AREA', (-6, -8, 11), 1500, '#fff4dd', 4, (0, 0, 3)); light('AREA', (7, -3, 4), 380, '#ffdca0', 4, (0, 0, 3))
def reversi():
    sky('studio_small_09', .5, 120, '#062a1c')
    G = 1200; im = Image.new('RGB', (G, G), '#0c6a44'); d = ImageDraw.Draw(im)
    for i in range(13): d.line((i * 100, 0, i * 100, G), fill='#052a1a', width=7); d.line((0, i * 100, G, i * 100), fill='#052a1a', width=7)
    im.save(TMP + '/rev.png'); plane(12, 12, mat(rough=.85, img=TMP + '/rev.png', sheen=.4), (0, 3, 0))
    B, W = mat('#080a10', .2, coat=.8), mat('#f8f4ea', .2, coat=.8)
    def disc(l, up, r=(0, 0, 0), s=.41): o = cyl(s, .13 * s / .41, B if up else W, l, r, bev=.035 * s / .41); t = cyl(s * 1.002, .066 * s / .41, W if up else B, (0, 0, -.034 * s / .41), bev=0); t.parent = o
    pat = {(-1, 0): 1, (0, 0): 0, (1, 0): 0, (-2, 1): 1, (-1, 1): 1, (0, 1): 0, (1, 1): 1, (2, 1): 0, (-1, 2): 0, (0, 2): 1, (1, 2): 1, (0, 3): 0, (2, 3): 1, (-2, 3): 0, (1, 4): 0, (-1, 4): 1, (-3, 4): 0, (0, 5): 1, (2, 5): 0, (0, -1): 1, (2, -1): 1, (-2, -1): 0, (1, -2): 1}
    for (x, y), u in pat.items(): disc((x + .5 - 1, y + .5, .07), u)
    disc((0, .6, 2.3), 0, (118, -22, 14), 1.5)
    light('SPOT', (-4.5, -4, 7), 1700, '#ffffff', .6, (0, .6, 2), 40, .7); light('AREA', (5, 3, 3), 420, '#4affb0', 2, (0, .6, 2.5)); light('AREA', (0, 8, 6), 260, '#ffffff', 5, (0, 2, 0)); cam((0, -6.6, 4.3), (0, 1.2, 1.9), 45, 4, (0, .3, 2.4))
def yut():
    sky(color='#0e1c4a', strength=.5)
    mt = mat(tex='rough_linen', scale=.5, tint='#d9a860', bump=2); cyl(4.2, .12, mt, (0, 2.6, .0), bev=.05); plane(40, 40, mat('#2a1c18', .9, noise=8), (0, 6, -.07))
    for k in range(12): a = k * .56; lathe([(4.1 - k * .32, .06), (4.05 - k * .32, .085), (4.0 - k * .32, .06)], mat('#b8803a' if k % 2 else '#8a2a1a', .9), (0, 2.6, 0))
    import bmesh
    out, inn = mat(tex='walnut_veneer', scale=1.1, tint='#7a4a22'), mat(tex='oak_veneer_01', scale=1.1, tint='#f0cc90'); bl = mat('#1a0f0a', .7)
    def stick(loc, rot, flat=True):
        vs, fs, N = [], [], 20; e = D.objects.new('e', None); bpy.context.collection.objects.link(e)
        P = [(math.cos(k / N * math.pi) * .36, -math.sin(k / N * math.pi) * .36) for k in range(N + 1)]; Z = [(-1.75, .55), (-1.68, .85), (-1.5, 1), (1.5, 1), (1.68, .85), (1.75, .55)]
        for z, s in Z: vs += [(x * s, y * s, z) for x, y in P]
        n = N + 1
        for i in range(len(Z) - 1): fs += [(i * n + k, i * n + k + 1, (i + 1) * n + k + 1, (i + 1) * n + k) for k in range(N)]
        me = D.meshes.new('y'); me.from_pydata(vs, [], fs + [tuple(range(n)), tuple(range((len(Z) - 1) * n, len(Z) * n))]); o = obj(me, out); o.parent = e
        me2 = D.meshes.new('f'); L = [(x * .36, z) for z, x in Z]; me2.from_pydata([(-x, .004, z) for x, z in L] + [(x, .004, z) for x, z in L], [], [(i, i + 1, i + 7, i + 6) for i in range(5)]); q = obj(me2, inn); q.parent = e
        for z in (-.85, 0, .85):
            for a in (45, -45): c = box(.055, .02, .42, bl, (0, .012, z), (0, a, 0), 0); c.parent = e
        e.location = loc; e.rotation_euler = [math.radians(a) for a in rot]
    stick((-1.45, 0, 2.5), (18, 24, 176)); stick((-.35, .6, 3.2), (-14, -12, 200)); stick((.85, -.2, 2.3), (12, -38, 168)); stick((1.5, .9, 3.5), (-30, 32, 340))
    for c, x, y in ((RED, -1.5, .6), (RED, -.85, .15), (BLUE, 1.0, .35), (BLUE, 1.7, .9)): pawn(mat(c, .2, coat=1), (x, y, .06), s=.62)
    ball(5.2, mat('#ffe9b0', 1, emit=1.7, noise=1), (1.6, 40, 15)) ; 
    for x, y in ((-2.7, 3.8), (2.8, 4.4)):
        ball(.62, mat('#ff4a2a', .6, emit=2.2), (x, y, 5.0 if x < 0 else 4.4), (1, 1, 1.2)); cyl(.3, .14, mat(BLUE, .4), (x, y, 5.78 if x < 0 else 5.18)); cyl(.3, .14, mat(BLUE, .4), (x, y, 4.24 if x < 0 else 3.64)); light('POINT', (x, y - .9, 4.7), 150, '#ff7a3a', .5)
    light('AREA', (-4, -6, 7), 700, '#ffe2b8', 2.5, (0, 0, 2.5)); light('AREA', (5, 5, 6), 420, '#6a90ff', 3, (0, 0, 2)); cam((0, -7.6, 2.4), (0, 1, 2.75), 42, 5, (0, 0, 2.6))
def mafia():
    sky('moonless_golf', .25); wet = mat(tex='cobblestone_floor_08', scale=.28, tint='#3a4460'); plane(16, 40, wet, (0, 12, 0))
    br = mat(tex='red_brick_03', scale=.25, tint='#5a4a58')
    for s in (-1, 1): box(.5, 40, 16, br, (s * 4.1, 14, 7), r=0)
    for s, y, z in ((-1, 6, 5), (1, 9, 4.6), (-1, 12, 8), (1, 13, 8), (1, 5, 7.6)): box(.2, 1.3, 1.9, mat('#ffb648', .5, emit=2.2 if y != 12 else .4), (s * 3.88, y, z)); box(.24, .08, 1.9, mat('#0c0c10'), (s * 3.86, y, z)); box(.24, 1.3, .08, mat('#0c0c10'), (s * 3.86, y, z))
    ct = mat('#14161f', .75, sheen=.3); coat = lathe([(0, 0), (.95, 0), (.88, .9), (.72, 2.0), (.86, 3.1), (.78, 3.5), (.3, 3.75), (0, 3.75)], ct, (0, 3.4, .35)); coat.scale = (1, .62, 1)
    for s in (-1, 1): tube([(s * .72, 3.4, 3.65), (s * 1.05, 3.3, 2.7), (s * .82, 2.95, 1.95)], .23, ct); cyl(.2, .5, mat('#08090c'), (s * .32, 3.4, .2)); box(.85, .1, .75, ct, (s * .32, 3.05, 3.95), (24, s * 28, 0))
    ball(.44, mat('#120f12', .8), (0, 3.4, 4.35)); hat = mat('#1c1e2a', .8, sheen=.5); h = lathe([(0, .62), (.42, .66), (.5, .5), (.55, .06), (.98, .0), (1.0, .05), (.55, .12)], hat, (0, 3.35, 4.55), (6, 4, 0)); lathe([(.565, .08), (.545, .24)], mat(RED, .5), (0, 3.35, 4.55), (6, 4, 0))
    ball(.045, mat('#ff5a1a', .5, emit=30), (.38, 2.78, 4.16)); tube([(.12, 2.98, 4.2), (.36, 2.8, 4.16)], .035, mat('#ffffff'))
    model('street_lamp_01', (2.4, 6.5, 0), (0, 0, 180), 7.6); light('SPOT', (0, 13, 7.5), 13000, '#ffcf8a', .4, (0, 0, 1.2), 60, .5); light('AREA', (-3, -2, 6), 170, '#5a7aff', 3, (0, 3.4, 3)); light('AREA', (3.2, 2, 4), 120, '#ff3a2a', 1, (0, 3.4, 3))
    fog(.035, (0, 14, 8), 27, '#aab8e0', .5); cam((0, -6.2, 1.5), (0, 3.4, 3.9), 40)
def oldmaid():
    sky('studio_small_09', .85, 30, '#e0628f'); cam((0, -9, .6), (0, 0, .75), 46, 8, (0, -.6, .6)); back(rays('#ff9cc0', '#ec6a9a', 12, .85, 0, .4), 12, 32)
    sk = mat('#ffd9b8', .5, sss=.3); ball(1.12, sk, (0, 0, 1.0), (1, .92, 1.02)); W, K = mat('#ffffff', .1, coat=1), mat('#101018', .1, coat=1)
    for s in (-1, 1): ball(.27, W, (s * .4, -.88, 1.22), (.9, .6, 1.1)); ball(.15, K, (s * .4 - .07, -1.05, 1.2)); ball(.05, W, (s * .4 - .02, -1.19, 1.28)); ball(.2, mat('#ff7a8a', .6), (s * .72, -.76, .72), (1, .4, .7)); tube([(s * .2, -1.02, 1.62), (s * .42, -.96, 1.74 if s > 0 else 1.66), (s * .64, -.82, 1.62)], .045, K)
    ball(.2, mat(RED, .2, coat=1), (0, -1.13, .92)); tube([(-.45, -.93, .62), (-.1, -1.07, .4), (.3, -1.02, .44), (.52, -.85, .7)], .05, mat('#8a1020', .3))
    A, B2, G = mat('#c81a2a', .75, sheen=.8), mat('#5a2ac0', .75, sheen=.8), mat('#f0b428', .2, 1)
    for m, p in ((A, [(-.55, 0, 1.75), (-1.3, 0, 2.5), (-2.05, -.1, 2.35), (-2.3, -.2, 1.7)]), (B2, [(0, 0, 1.9), (.05, 0, 2.7), (.5, -.1, 3.15), (1.0, -.25, 2.95)]), (A, [(.55, 0, 1.75), (1.4, 0, 2.35), (2.05, -.1, 2.1), (2.25, -.2, 1.45)])): tube(p, .62, m, [1.15, .85, .5, .12]); ball(.2, G, p[-1])
    lathe([(1.1, 0), (1.2, .1), (1.2, .28), (1.06, .38)], G, (0, 0, 1.45))
    for k in range(9): a = k / 9 * math.tau; o = lathe([(0, 0), (.3, .06), (0, .95)], [A, B2, G][k % 3], (math.cos(a) * .5, math.sin(a) * .4, -.1), (0, 0, 0)); o.rotation_euler = Euler((0, math.radians(112), a)); o.scale = (1, 1.3, 1.25)
    for i in range(7): a = (i - 3) * 15; o = card(('3', '9', 'Q', 'J', 'Q', '5', '8')[i], (0, 2, 1, 0, 2, 3, 1)[i], (math.sin(math.radians(a)) * 3.2, -1.5 - i * .04, -4.75 + math.cos(math.radians(a)) * 3.2), (0, 0, 0), 1.35, joker=i == 3, back=i in (0, 6)); o.rotation_euler = Euler((math.radians(82), math.radians(a), 0))
    light('AREA', (-4, -6, 5), 480, '#fff2e0', 3, (0, 0, 1)); light('AREA', (5, 1, 3), 300, '#ffb0e0', 3, (0, 0, 1))
def indian():
    sky('studio_small_09', .85, 60, '#ee7a1a'); cam((0, -9, 1), (0, 0, .7), 45, 9, (0, -.9, .8)); back(rays('#ffa23a', '#ea6a10', 15, .85, 0, 0), 12, 32)
    sk = mat('#f2b58a', .5, sss=.3); W, K, H = mat('#ffffff', .1, coat=1), mat('#101018', .1, coat=1), mat('#2a1710', .7)
    ball(1.55, sk, (0, 0, .2), (1, .92, 1.08)); ball(1.62, H, (0, .32, .55), (1.02, .92, 1.02))
    for s in (-1, 1):
        ball(.34, sk, (s * 1.52, .1, .05), (.5, .8, 1)); ball(.4, W, (s * .52, -1.14, .22), (1, .6, 1.12)); ball(.17, K, (s * .52 * .82, -1.38, .44)); ball(.05, W, (s * .43 + .05, -1.53, .5)); tube([(s * .2, -1.4, .82), (s * .55, -1.32, .98), (s * .95, -1.08, .76)], .07, H)
        ball(.36, sk, (s * 2.05, -1.35, -1.55), (1, 1, 1)); [tube([(s * 2.05 + j * .17, -1.6, -1.4), (s * 1.9 + j * .17, -1.75, -1.02), (s * 1.75 + j * .16, -1.8, -.78)], .1, sk) for j in (-1, 0, 1)]
    ball(.24, mat('#e89a72', .5, sss=.3), (0, -1.5, -.1)); lathe([(.0, 0), (.26, 0), (.32, .05), (.26, .1), (0, .1)], mat('#7a1a1a', .4), (.05, -1.36, -.72), (80, 0, 0)).scale = (1.3, .8, 1)
    ball(.14, mat('#9adfff', .05, trans=.8, ior=1.33), (1.12, -1.05, .75), (.8, .8, 1.35)); ball(.1, mat('#9adfff', .05, trans=.8, ior=1.33), (-1.2, -.95, .45), (.8, .8, 1.35))
    lathe([(1.0, 0), (1.3, -.35), (2.3, -.8), (2.6, -2.5)], mat('#1c3f8a', .7, sheen=.5), (0, .1, -1.35))
    card('A', 0, (0, -1.62, 1.72), (76, 5, 0), 1.35)
    for i in range(9): chip((RED, BLUE, INK, '#1f8a4c')[i % 4], (R.choice((-1, 1)) * R.uniform(2.2, 2.9), R.uniform(-2, 0), R.uniform(-2.6, -1.6) if i < 5 else R.uniform(.9, 2.4)), [R.uniform(0, 180) for _ in range(3)], .4)
    light('AREA', (-4, -7, 5), 560, '#fff0dc', 3, (0, 0, .5)); light('AREA', (5, 1, 3), 330, '#ffd070', 3)
def chess():
    sky('brown_photostudio_02', .22, 40, '#07090f'); model('chess_set', (0, 0, 0), (0, 0, 90), 11, lambda n: 'board' in n)
    P = lambda n, l, s, r=(0, 0, 0): model('chess_set', l, r, s, lambda q: q.startswith(n) or n in q)
    z = .17
    P('piece_king_white', (-.72, -1.1, z), 2.5); P('piece_king_black', (1.35, 1.2, z), 2.5); P('piece_knight_black_01', (1.55, -.9, z), 1.75, (0, 0, 60)); P('piece_queen_white', (-2.3, 1.0, z), 2.25); P('piece_queen_black', (.15, 2.6, z), 2.25)
    P('piece_rook_white_01', (-3.0, 3.0, z), 1.5); P('piece_bishop_black_01', (2.9, 2.6, z), 1.9)
    for x, y, c in ((-1.9, -1.9, 'white'), (.35, -2.4, 'black'), (2.6, .2, 'black'), (-.7, .9, 'white')): P(f'piece_pawn_{c}_01', (x, y, z), 1.25)
    light('SPOT', (-5, -5, 7), 6500, '#ffe0b0', .4, (0, 0, .8), 46, .8); light('AREA', (5, 4, 3), 1300, '#4a80ff', 2, (0, 0, 1)); light('AREA', (-4, 6, 3), 300, '#ff6a3a', 2, (0, 0, 1)); fog(.02, (0, 3, 4), 16); cam((0, -7.2, 1.5), (0, .6, 1.9), 46, 2.8, (-.3, -1.1, 1.3))
def ludo():
    sky('studio_small_09', .85, 30, '#1f62d0'); cam((0, -9, 5.0), (0, .5, 1.35), 46, 7, (0, -1, .8)); back(rays('#3f8cf0', '#1c55c0', 14, .8, 0, 1), 20, 46)
    C = [RED, '#1f9a50', YEL, BLUE]; ms = [mat(c, .25, coat=.6) for c in C]; w = mat(IV, .35, coat=.4); box(9.4, 9.4, .4, mat(INK, .4, coat=.4), (0, 2.2, -.24), r=.12)
    for x in range(-4, 5):
        for y in range(-4, 5):
            m = w
            if abs(x) > 1 and abs(y) > 1: m = ms[(x > 0) + 2 * (y > 0)]
            elif x == 0 and y: m = ms[1 if y < 0 else 2]
            elif y == 0 and x: m = ms[0 if x < 0 else 3]
            box(.96, .96, .14, m, (x, y + 2.2, 0), r=.05)
    for i, (x, y, s) in enumerate(((-1.75, -1.0, 1.75), (1.8, -.9, 1.75), (-.55, 1.7, 1.55), (1.25, 3.0, 1.4))): pawn(ms[i], (x, y, .07), (0, 0, 0), s)
    for i, (x, y) in enumerate(((-3, 4.6), (-2.6, 5.4), (3, 5), (3.4, 1.4), (-3.2, 1.2))): pawn(ms[i % 4], (x, y, .07), s=1.05)
    die(1.15, (.05, -1.5, .95), (24, 32, 20)); light('AREA', (-5, -6, 9), 1100, '#fff4e0', 3); light('AREA', (6, 2, 5), 500, '#a0c8ff', 4)
def mancala():
    sky('venice_sunset', .7, 70, '#3a1c0c'); plane(30, 30, mat(tex='rough_linen', scale=.3, tint='#b0522a', bump=1.5), (0, 4, 0))
    m = mat(tex='walnut_veneer', scale=.4, tint='#a8642c'); b = box(3.9, 9.4, 1.0, m, (0, 1.6, .5), r=0); cut = D.collections.new('mc'); pits = [(x, y * 1.32 + 1.6, .82) for x in (-.9, .9) for y in (-2.5, -1.5, -.5, .5, 1.5, 2.5)]
    for p in pits: c = ball(.72, m, (p[0], p[1], 1.18), (1, .82, 1)); cut.objects.link(c); c.hide_render = True
    bo = b.modifiers.new('x', 'BOOLEAN'); bo.operand_type = 'COLLECTION'; bo.collection = cut; bo.solver = 'EXACT'; md = b.modifiers.new('b', 'BEVEL'); md.width = .05; md.segments = 3; md.angle_limit = math.radians(50); b.data.shade_flat(); b.modifiers.new('wn', 'WEIGHTED_NORMAL')
    G = [mat(c, .02, trans=.92, ior=1.5) for c in ('#2f8cff', '#ff4a3a', '#3adf8a', '#ffc02a', '#b56aff', '#ffffff')]
    for i, p in enumerate(pits):
        for k in range(R.choice((4, 5, 5))): a = k * 1.7 + i; q = .3 if k else 0; ball(.27, G[(i + k * 2) % 6], (p[0] + math.cos(a) * q, p[1] + math.sin(a) * q * .8, .72 + (q * .22) + (.3 if k == 4 else 0)))
    for x, y in ((-2.6, -2.6), (-2.2, -3.1), (2.5, -2.4), (2.9, -1.5), (-2.8, .4), (0, -3.5)): ball(.27, G[int(x * 7 + y * 3) % 6], (x, y, .27))
    light('AREA', (-5, 5, 6), 3200, '#ffd8a0', 1.5, (0, 1, .5)); light('AREA', (5, -3, 5), 300, '#ffb080', 3, (0, 1, .5)); cam((-1.5, -6.6, 5.0), (0, 1.4, 1.35), 46, 3.6, (0, -1, .8))
def domino():
    sky('studio_small_09', .8, 80, '#159ab0'); plane(60, 60, mat('#17a0b4', .3, coat=.3), (0, 0, 0)); K, P = mat('#0f1524', .22, coat=.8), mat(IV, .35)
    def tile(l, r, a, b, m=K, q=P):
        e = box(1.0, .3, 2.0, m, l, r, .08); c = box(.8, .02, .05, q, (0, -.152, 0), r=0); c.parent = e
        for v, z in ((a, .5), (b, -.5)):
            for x, y in PIPS.get(v, []): s = ball(.095, q, (x * .27, -.15, z + y * .27), (1, .2, 1)); s.parent = e
    N = 15
    for i in range(N):
        t = i / (N - 1); a = 200 - t * 330; rad = 2.1 + t * 1.6; x, y = math.cos(math.radians(a)) * rad * .85, 3.0 + math.sin(math.radians(a)) * rad * 1.15; tan = a - 90
        f = 62 - i * 11 if i < 6 else 0; rz = math.radians(tan - 0); e = Euler((0, 0, rz + math.pi / 2)); 
        import mathutils
        M = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(rz + math.pi / 2, 4, 'Z') @ Matrix.Rotation(math.radians(-f), 4, 'X') @ Matrix.Translation((0, 0, 1.0)); k = [mat(c, .22, coat=.8) for c in (INK, RED, YEL, '#ffffff')][(i % 4) if i % 2 else 0]
        tile((0, 0, 0), (0, 0, 0), 1 + i % 6, 1 + (i * 3) % 6, k, P if (i % 4) in (0, 1, 2) and i % 2 != 1 or (i % 4) == 1 else mat(INK, .3)); o = [q for q in D.objects if q.type == 'MESH' and q.parent is None][-1]; o.matrix_world = M
    tile((-.75, -1.9, 1.35), (-12, -18, 14), 6, 5); tile((1.05, -1.5, 1.0), (-6, 14, -16), 3, 4, mat(RED, .22, coat=.8))
    light('AREA', (-5, -6, 9), 1300, '#fff4e0', 3); light('AREA', (6, 3, 5), 500, '#80f0ff', 4); cam((0, -8.6, 4.6), (0, 1.0, 1.75), 46, 5, (0, -1.6, 1.2))
def blackjack():
    sky('studio_small_09', .22, 0, '#04140e'); plane(40, 40, mat(tex='velour_velvet', scale=.4, tint='#0c6a44'), (0, 5, 0)); gold = mat('#e8a92a', .22, 1); lathe([(5.0, .0), (5.0, .015), (4.9, .015), (4.9, 0)], gold, (0, 4, 0))
    card('A', 0, (-.72, .2, 1.52), (76, -9, -6), 2.05); card('J', 1, (.85, -.25, 1.5), (72, 9, 8), 2.05)
    for x, y, n, c in ((-2.3, 1.6, 9, RED), (-1.5, 2.6, 6, INK), (2.4, 1.9, 11, BLUE), (1.5, 2.9, 7, '#7a2ac0'), (-2.4, -.6, 3, '#1a1a1a'), (2.35, -.9, 4, RED)):
        for k in range(n): chip(c, (x + R.uniform(-.03, .03), y + R.uniform(-.03, .03), .06 + k * .115), (0, 0, R.uniform(0, 60)), .5)
    for l, r, c in (((-1.1, -1.9, .06), (0, 0, 10), YEL), ((-.25, -2.2, .14), (12, 0, 0), RED), ((.75, -1.9, .06), (0, 0, 30), BLUE), ((-2.2, -2, 1.0 - .4), (70, 20, 0), RED), ((2.6, .2, 3.9), (60, 30, 0), RED), ((-2.7, .3, 4.0), (110, 40, 0), BLUE), ((1.2, .8, 4.4), (40, 50, 0), YEL)): chip(c, l, r, .5)
    light('SPOT', (0, -3, 9), 2300, '#fff0cc', .5, (0, .3, .8), 48, .8); light('AREA', (-5, 5, 4), 420, '#ffb040', 2, (0, 0, 1)); light('AREA', (5, 5, 4), 420, '#40ffb0', 2, (0, 0, 1)); cam((0, -8, 3.4), (0, .6, 1.95), 46, 4, (0, -.1, 1.5))
def wordchain():
    sky('studio_small_09', .9, 40, '#ffbe1c'); cam((-1.4, -11.6, 1.5), (0, 0, .95), 45, 9, (0, -.4, .3)); back(rays('#ffd84a', '#ffb010', 14, .85, 0, 0), 12, 34)
    W = mat('#ffffff', .25, coat=.6)
    for s, x, z, c, r in (('기차', -.75, 1.75, RED, -5), ('차표', .7, -.15, BLUE, 4), ('표범', -.55, -2.05, '#1a9a58', -4)):
        m = mat(c, .25, coat=.7); e = box(2.9, .55, 1.55, m, (x, -.2, z), (0, r, 0), .26); t = text(s, 1.12, W, (0, -.29, -.02), (90, 0, 0), .07, .015); t.data.offset = -.022; t.parent = e
        q = lathe([(0, 0), (.32, 0), (0, .62)], m, (-1.05 if x < 0 else 1.05, 0, -.7), (180, 0, 0)); q.parent = e; q.scale = (1, .8, 1)
    st = mat('#d8dde6', .15, 1)
    def link(l, r): t = tube([(math.cos(a) * .3, 0, math.sin(a) * .3 + (.16 if math.sin(a) > .01 else -.16)) for a in [k / 14 * math.tau for k in range(15)]], .085, st, n=3); t.location = l; t.rotation_euler = [math.radians(v) for v in r]
    for z in (.95, -.95):
        for k in range(3): link((.0 + (k - 1) * .14, -.05 - .0, z + .42 - k * .42), (0, 14, 90 * (k % 2)))
    confetti(70, [RED, BLUE, '#ffffff', '#1a9a58'], (0, 1.5, 0), (3, 2, 4), .13); light('AREA', (-4, -7, 6), 620, '#fff6e8', 3); light('AREA', (5, 0, 1), 260, '#ffffff', 3)

if __name__ == '__main__':
    out, w, spp, *ids = sys.argv[1:]; os.makedirs(out, exist_ok=True)
    for i in ids or 'yacht liar onecard snakes omok connect4 reversi yut mafia oldmaid indian chess ludo mancala domino blackjack wordchain'.split():
        s = reset(); R.seed(4)
        _die = globals().get('_die', {}); import kit; kit._die.clear()
        try: globals()[i]()
        except Exception as e: import traceback; traceback.print_exc(); print('장면 실패', i); continue
        s.render.resolution_x = int(w); s.render.resolution_y = int(int(w) * 1.3672); s.cycles.samples = int(spp); s.cycles.volume_step_rate = 4 if hasattr(s.cycles, 'volume_step_rate') else 1
        s.render.image_settings.file_format = 'PNG'; s.render.filepath = f'{out}/{i}.png'; bpy.ops.render.render(write_still=True)
