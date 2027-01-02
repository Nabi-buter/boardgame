"""표지 일러스트 렌더링: PH=… ART_FONT=… python covers.py <출력 폴더> <가로 픽셀> <샘플> [게임 id…]"""
import sys
from kit import *
from things import put, prism, starpts, M as gl, GO, WD, PC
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

def tile(n, c, loc, rot, s=1):
    e = box(1.0 * s, .26 * s, 1.36 * s, mat('#fffaec', .16, coat=1, sss=.2), loc, rot, .1 * s); t = text(str(n), .78 * s, mat(c, .25, coat=.6), (0, -.135 * s, .16 * s), (90, 0, 0), .012, .004); t.parent = e; d = cyl(.09 * s, .03, mat(c, .3), (0, -.13 * s, -.42 * s), (90, 0, 0)); d.parent = e; return e
def tour():
    sky('kloofendal_48d_partly_cloudy_puresky', .95, 30, '#5ab8f0'); cam((0, -11, 2.2), (0, 0, 1.15), 45); back(rays('#8ad8fa', '#3a9ae0', 12, 1.0, 0, -.4), 26, 60)
    ball(3.0, mat('#1f7ac8', .12, coat=1, noise=1.4), (0, .8, -2.15)); g = mat('#5ab04a', .85, noise=4); t = mat('#e0c078', .9, noise=4)
    for a, b, r in ((-60, 34, .9), (-22, 58, 1.0), (24, 48, 1.05), (62, 30, .85), (-38, 8, .75), (34, 10, .85), (0, 24, .8), (0, 86, 1.1)): q = Vector((math.sin(math.radians(a)) * math.cos(math.radians(b)), -math.cos(math.radians(a)) * math.cos(math.radians(b)), math.sin(math.radians(b)))); [ball(r * R.uniform(.45, .8), g if a else t, Vector((0, .8, -2.15)) + (q + Vector((R.uniform(-.14, .14), R.uniform(-.1, .1), R.uniform(-.14, .14)))).normalized() * (3.0 - r * .42), 1) for _ in range(5)]
    for n, a, z, k in (('paris', -31, .3, 1.35), ('newyork', 33, .3, 1.25), ('seoul', 0, .6, 1.25), ('sydney', 58, .3, .95), ('cairo', -58, .3, 1.0)): r = math.radians(a); put(n, (math.sin(r) * 2.85, .2, -2.15 + math.cos(r) * 2.85), (0, a, 0), k * .82)
    put('airplane', (-1.35, -2.3, 1.0), (0, 14, 0), .82); put('liner', (1.55, -2.9, -1.5), (0, 0, 0), .72); put('hotel', (-1.75, -2.7, -1.75), (0, 0, 16), .55); put('villa', (-.65, -3.0, -1.75), (0, 0, 0), .5); put('goldkey', (.35, -3.3, -1.4), (0, 24, 0), .42)
    for i in range(12): coin((R.uniform(-2.6, 2.6), R.uniform(-3, 1), R.uniform(-1.6, 2.2)), (R.uniform(0, 360), R.uniform(0, 360), 0), .15)
    light('AREA', (-5, -6, 6), 900, '#fff0d8', 3, (0, 0, 0)); light('AREA', (5, 2, 4), 400, '#ffffff', 3, (0, 0, 0))
def runs():
    sky('studio_small_09', .8, 60, '#12a0a8'); cam((0, -10.5, 1.4), (0, 0, .9), 46); back(rays('#1cb4b8', '#0b8a98', 13, .85, 0, -.6), 13, 34)
    C = ['#d8281c', '#1c55c8', '#1a1e2c', '#f08a10']
    for i in range(5): a = (i - 2) * 11; tile([5, 6, 7, 8, 9][i], C[0], (math.sin(math.radians(a)) * 5.0, -1.2 - abs(i - 2) * .1, -5.1 + math.cos(math.radians(a)) * 4.5), (-8, a, 0), 1.02)
    for i, c in enumerate((1, 2, 3)): tile(11, C[c], (-1.25 + i * 1.25, .5, .95 + (i == 1) * .22), (-6, (i - 1) * 9, 0), 1.0)
    e = tile('', C[0], (2.2, -1.6, .55), (-10, 22, 14), .8); q = put('star', (0, -.16, -.5), (0, 0, 0), .34); q.parent = e
    for i in range(12): tile(R.randrange(1, 14), R.choice(C), (R.choice((-1, 1)) * R.uniform(1.6, 3.6), R.uniform(1.5, 5), R.uniform(-2, 4)), [R.uniform(-40, 40) for _ in range(3)], .7)
    light('AREA', (-4, -6, 6), 600, '#fff4e0', 3); light('AREA', (5, 1, 0), 300, '#8affe8', 3)
def west():
    sky(color='#f0a050', strength=.6); cam((0, -10, 1.9), (0, 0, 1.55), 45); back(rays('#ffc860', '#e8702c', 11, 1.0, 0, -.8), 24, 70); ball(1.7, mat('#fff0b0', .8, emit=1.6), (1.6, 22, 3.4)); rk = mat('#a8482a', .95, noise=3); plane(40, 30, mat('#c8864a', .95, noise=3), (0, 14, -1.3))
    for x, y, w, h in ((-7, 20, 4, 6.5), (6.6, 21, 4.6, 5.2), (-2.6, 23, 2.4, 4.6)): [cyl(w * .5 * k, h * q, rk, (x, y, z * h - 1.4), r2=w * .5 * k * .86, bev=.12, seg=11) for k, q, z in ((1, .5, .25), (.86, .4, .6), (.72, .25, .86))]
    put('saloon', (-2.5, 4.4, -1.5), (0, 0, 24), 1.9); put('store', (2.7, 4.6, -1.5), (0, 0, -24), 1.8)
    put('p_outlaw', (-1.72, .25, -1.15), (0, 0, 20), 1.12); put('p_quick', (1.75, .25, -1.15), (0, 0, -20), 1.1); put('p_sheriff', (0, -.55, -1.25), (0, 0, 0), 1.45)
    w = mat(tex='dark_wood', scale=.6, tint='#b87a48'); [box(7, .62, .22, w, (0, -3.2 + k * .64, -1.55), r=.04) for k in range(4)]
    put('gun', (-1.5, -2.5, -1.62), (0, 14, 0), .8); put('badge', (.75, -2.5, -1.42), (-24, 0, -8), .55); put('beer', (2.15, -1.7, -1.42), (0, 0, -10), .62); [cyl(.06, .28, GO(), (R.uniform(-.4, .5), R.uniform(-2.9, -2.4), -1.38), (90, 0, R.uniform(0, 180))) for _ in range(5)]
    light('AREA', (-4, -6, 5), 620, '#ffd8a0', 2, (0, 0, 0)); light('AREA', (3.5, 4, 5), 900, '#ff9a4a', 3, (0, 0, .5)); light('AREA', (5, -4, 2), 160, '#a0b8ff', 3)
def hexa(x, y, c, h=.35, r=.97): return cyl(r, h, mat(c, .75, noise=7), (x, y, h / 2), (0, 0, 30), bev=.07, seg=6)
def paint_tint(o, c):
    if o.type in ('MESH', 'CURVE') and o.data.materials and o.data.materials[0]:
        q = o.data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value
        if q[0] > .9 and q[1] < .05 and q[2] > .9: o.data.materials[0] = mat(c, .35, coat=.4)
def isle():
    import meshes; sky('kloofendal_48d_partly_cloudy_puresky', .95, 30, '#8adcf0'); cam((0, -11, 6.4), (0, .9, 1.55), 46); plane(60, 60, mat('#1ea4c8', .06, coat=1, noise=2), (0, 0, 0)); ball(4.6, mat('#f8e0a0', .9, noise=9), (0, .4, -.12), (1.02, 1, .06))
    L = ['#4f9a48', '#c87a4a', '#8acc54', '#e0b83a', '#98a4b4']; H = [(q, r) for r in range(-2, 3) for q in range(-2, 3) if abs(q + r) <= 2]; K = [4, 0, 3, 2, 1, 0, 4, 3, 1, 2, 0, 4, 2, 3, 0, 3, 1, 2, 4]
    def at(fn, loc, rot, k):
        old = {o.name for o in D.objects}; fn(); e = D.objects.new('e', None); bpy.context.collection.objects.link(e)
        for o in [x for x in D.objects if x.name not in old and x != e]:
            if o.parent is None: o.parent = e
        e.location = loc; e.rotation_euler = (0, 0, math.radians(rot)); e.scale = (k,) * 3
    for i, (q, r) in enumerate(H): x, y = 1.8 * (q + r / 2), .5 - 1.56 * r; hexa(x, y, L[K[i]], .4, 1.0); at(meshes.OUT[f'land{K[i]}'][0], (x, y, .4), 0, 1.0)
    for x, y, c, k, n in ((-.9, -.55, '#d8301c', 1.3, 'city'), (.9, -2.05, '#1c55c8', 1.35, 'hut'), (1.8, .5, '#f0ece0', 1.3, 'hut')): old = {o.name for o in D.objects}; at(meshes.OUT[n][0], (x, y, .4), -10, k); [paint_tint(o, c) for o in D.objects if o.name not in old]
    put('robber', (.05, -3.2, .1), (0, 0, 0), .62); put('wheat', (-2.2, -3.0, .05), (0, 0, 10), .62); put('bricks', (2.3, -3.1, .05), (0, 0, -14), .55)
    for x, y, z in ((-3.6, 13, 3.2), (3.4, 14, 4.2)): [ball(1, mat('#ffffff', .9, emit=.2), (x + k * .9, y, z + (k == 1) * .3), (1, .6, .65)) for k in range(3)]
    light('SUN', (-5, -5, 8), 3.6, '#fff0cc', 4)
def gems():
    sky('studio_small_09', .35, 40, '#0c3a30'); cam((0, -10, 2.0), (0, 0, 1.45), 45); plane(20, 14, mat(tex='dark_wood', scale=.4), (0, 0, -1.05)); c = mat('#0f4a3c', .9, sheen=.5); plane(30, 16, c, (0, 5.4, 3), (90, 0, 0)); [cyl(.5, 9, c, (x * 1.0, 5.2, 3), bev=.1) for x in range(-5, 6)]
    put('p_merchant', (0, .5, -.45), (0, 0, 0), 1.5); cl = mat('#3a1450', .9, sheen=.8, noise=20); cyl(3.4, .1, cl, (0, -1.9, -1.0), bev=.04)
    G = lambda i, x, y, z, k, r=0: put(f'gem{i}', (x, y, z), (0, 0, r), k); G(3, 0, -2.2, -1.0, .6, 8); G(1, -1.15, -1.9, -1.0, .55, -14); G(2, 1.15, -1.9, -1.0, .55, 10); G(0, -2.05, -1.2, -1.0, .5, 20); G(4, 2.05, -1.2, -1.0, .5, -16)
    [put(f'gem{R.randrange(5)}', (R.uniform(-2.6, 2.6), R.uniform(-3.3, -2.4), -.98), (0, 0, R.uniform(0, 360)), R.uniform(.16, .26)) for _ in range(16)]; [coin((R.uniform(-2.7, 2.7), R.uniform(-3.2, .2), -.93 + R.uniform(0, .05)), (R.uniform(-10, 10), 0, 0), .17) for _ in range(34)]
    model('brass_goblets', (2.5, .5, -1.05), (0, 0, 10), 1.1); model('Lantern_01', (-2.45, .6, -1.05), (0, 0, 20), 1.9)
    light('SPOT', (-3, -6, 7), 6800, '#ffe8c0', .5, (0, -.6, 0), 60, .8); light('POINT', (-2.45, .3, .1), 120, '#ffb04a', .2); light('AREA', (5, -2, 5), 480, '#c8e0ff', 2); light('AREA', (0, -8, 0), 200, '#ffffff', 5, (0, 0, -.5))
def rail():
    sky('kloofendal_48d_partly_cloudy_puresky', .85, 60, '#ffd9a0'); cam((0, -10.5, 3.0), (0, .4, 1.85), 45); back(rays('#fff0c8', '#ffd890', 12, 2.6, .4, .4), 34, 80)
    for x, y, z, r, c in ((-4, 14, -3, 6, '#3a9a8a'), (4.5, 16, -3, 6.6, '#2f8a7a'), (0, 20, -2, 7, '#5ab8a0'), (0, 3, -9.2, 9.0, '#7ac04a')): ball(r, mat(c, .9, noise=1.5), (x, y, z), (1.2, 1, 1))
    P = [Vector((-.35, -4.5, -.02)), Vector((-.3, -1.5, -.04)), Vector((.25, 1.2, -.12)), Vector((1.7, 3.6, -.5)), Vector((3.6, 5.2, -1.1))]; q = smooth_pts([tuple(p) for p in P], 9); st = mat('#c8d0dc', .2, 1)
    for i in range(len(q) - 1):
        d = (q[i + 1] - q[i]).normalized(); a = math.degrees(math.atan2(d.y, d.x)); box(.17, 1.7, .1, WD(), q[i] + Vector((0, 0, .02)), (0, 0, a), .03)
    for s in (-1, 1): tube([tuple(p + Vector((s * .52, 0, .13)) + Vector(((0, 0, 0)))) for p in P], .055, st)
    put('train', (-.32, -1.7, .14), (0, 0, 33), 1.24)
    for i, c in enumerate(('#1c55c8', '#f5b21c')): e = box(1.35, 2.1, 1.25, gl(c, .2, 1), (.02 + i * 1.25, 1.15 + i * 2.1, .85 - i * .22), (0, 0, -16 - i * 22), .12); w = box(1.38, 1.5, .4, mat('#cdeeff', .1, coat=1), (0, 0, .2), r=.03); w.parent = e; t = box(1.5, 2.25, .14, gl('#262c3c'), (0, 0, .68), r=.05); t.parent = e
    for i in range(9): ball(.26 + i * .1, mat('#ffffff', .9, sss=.3, emit=.2), (-.3 + i * .3 + R.uniform(-.1, .1), -2.0 + i * .45, 2.7 + i * .2))
    for i in range(18): x = R.choice((-1, 1)) * R.uniform(1.6, 4.4); y = R.uniform(-1, 7); put('tree', (x, y, -.25 - (x * x) * .05), s=R.uniform(.5, .85))
    put('hut', (-2.2, .6, -.3), (0, 0, 16), .75); light('SUN', (-6, -5, 7), 3.6, '#ffe2b0', 4)
def herd():
    sky(color='#d8442a', strength=.9); cam((0, -10, 2.2), (0, 0, 1.35), 45); back(rays('#ff8a3a', '#c8281c', 13, 1.0, 0, -.9), 16, 44); plane(30, 20, mat('#d89a54', .95, noise=3), (0, 2, -1.2))
    put('bull', (-2.0, 2.4, -.85), (0, 0, 16), 1.05); put('bull', (2.0, 2.4, -.85), (0, 0, -16), 1.05); put('bull', (0, .3, -1.15), (0, 0, 0), 1.75)
    for i, (n, x, r) in enumerate(((7, -1.9, -14), (22, -.95, -7), (55, 0, 0), (88, .95, 7), (99, 1.9, 14))): e = box(1.0, .05, 1.4, mat('#fffaf0', .4, coat=.4), (x, -2.5 + abs(i - 2) * .12, -.55 - abs(i - 2) * .07), (-12, r, 0), .05); t = text(str(n), .62, mat(('#3a8ad0', '#e8702c', '#c8281c', '#e8702c', '#e8702c')[i], .3), (0, -.04, .08), (90, 0, 0), .01, .003); t.parent = e; f = box(.86, .02, 1.26, mat(('#cfe8fa', '#ffdcb0', '#ffb8a0', '#ffdcb0', '#ffdcb0')[i], .5), (0, -.022, 0), r=.03); f.parent = e
    [ball(R.uniform(.2, .6), mat('#f0c890', .95, trans=.2, sss=.3), (R.choice((-1, 1)) * R.uniform(1.6, 3.2), R.uniform(.5, 4), -1.1 + R.uniform(0, .5))) for _ in range(16)]
    light('AREA', (-4, -7, 4), 1500, '#fff0d0', 2, (0, 0, .8)); light('AREA', (4, 3, 5), 700, '#ffb06a', 3, (0, 0, .8)); light('AREA', (4, -5, 0), 180, '#ffffff', 3)
def vault():
    sky(color='#16203c', strength=.55); cam((-.3, -10.5, 1.7), (0, 0, 1.35), 45); st, dk = mat('#8a98b0', .28, .85), mat('#3a465e', .35, .8); plane(24, 18, mat('#2a3450', .25, coat=.6), (0, 0, -1.15)); plane(30, 18, mat('#28324e', .7, noise=2), (0, 5.2, 3), (90, 0, 0))
    y = 2.6; cyl(2.35, .7, st, (0, y, 1.1), (90, 0, 0), bev=.1); lathe([(1.75, -.1), (2.1, -.1), (2.1, .1), (1.75, .1), (1.75, -.1)], dk, (0, y - .38, 1.1), (90, 0, 0)); [ball(.12, GO(), (math.cos(a) * 2.22, y - .36, 1.1 + math.sin(a) * 2.22)) for a in [k * math.tau / 16 for k in range(16)]]
    lathe([(.75, -.09), (.93, -.09), (.93, .09), (.75, .09), (.75, -.09)], GO(), (0, y - .8, 1.1), (90, 0, 0)); [cyl(.075, 1.75, GO(), (0, y - .8, 1.1), (0, k * 60, 0)) for k in range(3)]; cyl(.27, .3, GO(), (0, y - .8, 1.1), (90, 0, 0))
    N, W = mat('#16244e', .16, coat=1), mat('#fffaec', .16, coat=1, sss=.2)
    for i, (n, b) in enumerate((('2', 1), ('?', 0), ('7', 0), ('?', 1), ('11', 0))): a = (i - 2) * .97; e = box(.94, .36, 1.42, N if b else W, (a, -1.5 + abs(i - 2) * .22, -.4), (0, 0, (i - 2) * -7), .09); t = text(n, .82, mat('#ffffff' if b else '#16244e', .2, emit=.1), (0, -.185, .02), (90, 0, 0), .012, .004); t.parent = e
    put('goldbar', (-2.4, .6, -1.15), (0, 0, 16), .75); put('lock', (2.3, .2, -1.15), (0, 0, -16), .85); [coin((R.uniform(-2.8, 2.8), R.uniform(-.8, 1.4), -1.1 + R.uniform(0, .06)), (R.uniform(-12, 12), 0, 0), .19) for _ in range(34)]
    light('SPOT', (-3.5, -6, 7), 7000, '#ffe0a8', .6, (0, 1, .3), 55, .8); light('AREA', (5, 0, 4), 420, '#5a9aff', 3)
def pearl():
    sky(color='#3a1424', strength=.5); cam((0, -10, 1.9), (0, 0, 1.45), 45); plane(20, 14, mat(tex='dark_wood', scale=.45), (0, 0, -1.1)); c = mat('#4a1428', .95, sheen=.6); plane(30, 16, c, (0, 5.4, 3), (90, 0, 0)); [cyl(.5, 9, c, (x * 1.0, 5.2, 3), bev=.1) for x in range(-5, 6)]
    put('skull', (0, .2, -1.1), (0, 0, -8), 1.65)
    for x, y, z, k, r in ((-1.75, -.7, -.9, .95, 20), (1.8, -.6, -.9, .95, -20), (-2.35, .9, -.4, .85, 30), (2.35, 1.0, -.4, .85, -30), (-1.2, 1.5, 1.5, .8, 10), (1.25, 1.5, 1.5, .8, -10), (0, 1.7, 2.0, .8, 0)): put('rose', (x, y, z), (-12, 0, r), k)
    lf = mat('#2a6a34', .5, coat=.3); [prism([(0, 0), (.22, .4), (0, .95), (-.22, .4)], .04, lf, (math.cos(a) * 2.2, 1.4, .3 + math.sin(a) * 1.9), (0, 90 - math.degrees(a), 0), .02) for a in [k * math.pi / 9 for k in range(10)]]
    for x, y, r, k in ((-1.05, -2.5, 10, 0), (1.1, -2.6, -8, 1)): cyl(.92, .12, mat('#f4e4d0' if k else '#2a1e2c', .5), (x, y, -1.0), bev=.03); lathe([(.84, 0), (.9, 0), (.9, .02), (.84, .02), (.84, 0)], mat('#c8203a' if k else '#e8b83a', .3), (x, y, -.935)); q = put('rose' if k else 'skull', (x, y, -.9), (-50, 0, r), .46)
    [ball(.1, mat('#c81c34', .5, sss=.2), (R.uniform(-2.8, 2.8), R.uniform(-3.2, -1), -1.06), (1, .7, .2), (0, 0, R.uniform(0, 180))) for _ in range(22)]; [(cyl(.17, h, mat('#f4e8d0', .5, sss=.4), (x, y, -1.1 + h / 2)), ball(.09, mat('#ffd080', emit=9), (x, y, -.98 + h), (.7, .7, 1.6)), light('POINT', (x, y - .3, -.8 + h), 60, '#ffa04a', .1)) for x, y, h in ((-2.7, -.2, .8), (2.75, -.3, 1.0))]
    light('SPOT', (-3, -6, 7), 5200, '#ffe8d0', .5, (0, 0, .2), 55, .8); light('AREA', (5, 1, 5), 420, '#ff7a9a', 3)
def snack():
    sky('studio_small_09', .8, 40, '#d8302a'); cam((0, -9.4, 6.4), (0, .75, .55), 45); plane(26, 26, mat('#c8925a', .5, coat=.3, noise=4), (0, 0, -.12)); [box(1.7, 1.2, .1, mat('#3a3e48', .3, .5), (x * 1.74, .55, -.05), r=.04) for x in range(-4, 5)]
    pl = lambda x, y, r, c='#ffffff': lathe([(0, .02), (r * .6, .02), (r, .16), (r * 1.02, .2), (r * .96, .2), (r * .6, .08), (0, .08)], gl(c, .15, 1), (x, y, 0))
    P = [('nigiri', 0, -.95, 1.3, 1.12, '#f4f0e8'), ('maki', -2.05, .75, 1.1, .86, '#2a5ac0'), ('sashimi', 2.05, .7, 1.1, .86, '#ffc42e'), ('gyoza', -1.1, 2.65, 1.0, .78, '#e8543a'), ('tempura', 1.2, 2.7, 1.0, .82, '#3aa86a'), ('pudding', -2.05, -1.75, .85, .66, '#ff9ab8'), ('wasabi', 2.1, -1.8, .8, .56, '#f4f0e8')]
    for n, x, y, r, k, c in P: pl(x, y, r, c); put(n, (x, y, .1), (0, 0, 0), k)
    [cyl(.05, 3.2, mat('#2a1a14', .3, coat=.6), (.1 + k * .16, -2.75, .06), (90, 0, 78), r2=.03) for k in range(2)]
    light('AREA', (-4, -5, 8), 950, '#fff0d8', 3); light('AREA', (5, 3, 6), 420, '#ffd0a0', 3)
def mine():
    sky(color='#2a1450', strength=.5); cam((0, -10, 2.4), (0, 0, 1.35), 45); plane(30, 20, mat('#14683c', .9, sheen=.4, noise=30), (0, 0, -1.1)); plane(40, 20, mat('#1a0c3a', .9), (0, 9, 4), (90, 0, 0)); N_ = ['#ff4a8a', '#3ac8ff', '#ffd23a', '#8a5aff', '#ff7a3a']
    for i, (x, h, w) in enumerate(((-4.2, 3.4, 1.5), (-2.5, 4.3, 1.3), (-.9, 3.4, 1.4), (.9, 4.6, 1.4), (2.5, 3.6, 1.3), (4.1, 4.2, 1.5))):
        box(w, 1, h, mat('#2c1c54', .5), (x, 7.4, h / 2 - 1.1), r=.05); e = mat(N_[i % 5], emit=5); [box(.07, .06, h, e, (x + k * w / 2, 6.86, h / 2 - 1.1), r=.02) for k in (-1, 1)]; box(w + .07, .06, .07, e, (x, 6.86, h - 1.1), r=.02); [ball(.045, mat('#ffe8a0', emit=7), (x - w * .32 + (k % 4) * w * .21, 6.84, -.6 + (k // 4) * .42)) for k in range(4 * int(h / .5))]
    put('roulette', (0, 1.5, -.9), (0, 0, 0), 1.75)
    red, w = mat('#d8182c', .08, coat=1, trans=.25), mat('#ffffff', .3); die(1.05, (-.62, -1.4, -.55), (0, 0, 28), red, w); die(1.05, (.72, -1.75, -.55), (90, 0, -24), red, w)
    for x, y, c, n in ((-2.05, -.6, '#c81c28', 9), (-2.6, -1.4, '#1c4ac8', 5), (2.1, -.5, '#1a1a22', 10), (2.65, -1.3, '#14944a', 6), (-1.5, .3, '#e8a81c', 6)): [chip(c, (x + R.uniform(-.03, .03), y + R.uniform(-.03, .03), -1.04 + k * .12), (0, 0, k * 23), .44) for k in range(n)]
    put('cash', (-1.6, -2.4, -1.1), (0, 0, 14), .62); put('cash', (2.0, -2.4, -1.1), (0, 0, -20), .6)
    light('SPOT', (-3, -6, 8), 6800, '#ffeac8', .5, (0, 0, -.4), 58, .8); light('AREA', (5, 2, 4), 500, '#ff6ac8', 3, (0, 0, 0)); light('AREA', (-5, 3, 4), 420, '#5ab0ff', 3, (0, 0, 0))
def fence():
    sky('studio_small_09', .75, 30, '#1f6a7a'); cam((0, -9.6, 5.4), (0, .5, 1.0), 45); back(rays('#3a9aa8', '#17566a', 13, .9, 0, -.3), 20, 50); wd = [mat(tex='dark_wood', scale=.5, tint=t) for t in ('#e8a468', '#d89458')]; box(9.6, 12.6, .5, mat(tex='dark_wood', scale=.5, tint='#8a4a28'), (0, 3.2, -.95), r=.1)
    for x in range(-4, 5):
        for y in range(-2, 9): box(.86, .86, .3, wd[(x + y) % 2], (x * 1.0, y * 1.0, -.72), r=.05)
    for x, y, r in ((-1.5, .5, 90), (.5, 1.5, 0), (1.5, -.5, 90), (-.5, 3.5, 0), (2.5, 2.5, 0), (-2.5, 2.5, 0), (.5, 5.5, 90), (-1.5, 5.5, 0)): box(1.9, .14, .95, mat(tex='dark_wood', scale=.6, tint='#ffd8a0'), (x, y, -.25), (0, 0, r), .04)
    import gear; [gear.new(gear.woodpawn, c, loc=(x, y, -.57), s=k) for c, x, y, k in (('#d8301c', -.98, -1.05, .82), ('#f4ead8', 1.0, 1.0, .82), ('#1c55c8', -2.0, 4.0, .8), ('#2a9a4a', 2.0, 5.0, .8))]
    light('AREA', (-5, -5, 7), 1100, '#fff0d8', 2); light('AREA', (5, 4, 6), 520, '#ffd0a0', 3)
def bell():
    sky('studio_small_09', .8, 40, '#1a9a78'); cam((0, -9.6, 4.6), (0, .5, 1.95), 44); back(rays('#2ac494', '#0f7a62', 14, .9, 0, -.3), 16, 46); plane(26, 14, mat('#ffd23a', .4, coat=.4), (0, 0, 0)); put('bell', (0, .1, .02), (0, 0, 0), 1.42)
    for n, x, y, s, r in (('strawberry', -1.95, -.2, .95, 14), ('banana', 1.95, .2, 1.0, -10), ('plum', 2.1, -1.55, .72, 0), ('lime', -1.0, -2.0, .62, 12), ('strawberry', .95, -2.1, .62, -16), ('plum', -2.5, 1.9, .8, 0), ('lime', 2.7, 2.2, .8, -14), ('strawberry', -1.2, 2.4, .8, 0), ('banana', .7, 2.6, .8, 20)): put(n, (x, y, 0), (0, 0, r), s)
    light('AREA', (-4, -5, 7), 760, '#fff0d8', 3); light('AREA', (5, 1, 5), 300, '#c8ffe8', 3)
def letter():
    sky(color='#6a2a4a', strength=.55); cam((0, -10.4, 2.2), (0, 0, 1.75), 45); plane(24, 14, mat('#8a2a4a', .8, noise=3), (0, 0, -1.0)); plane(30, 18, mat('#4a1a3c', .9, noise=2), (0, 5, 3), (90, 0, 0))
    for s in (-1, 1): cyl(.34, 8, mat('#f4e0d0', .35, coat=.5), (s * 2.55, 3.4, 2.4)); [ball(.95, mat('#b82448', .8, sheen=.6), (s * (2.6 + k * .28), 2.6, 5.4 - k * 1.35), (.7, .4, 1.1)) for k in range(4)]
    put('p_prince', (-1.75, 1.0, -.9), (0, 0, 20), 1.12); put('p_countess', (1.8, 1.0, -.9), (0, 0, -20), 1.1); put('p_princess', (0, -.2, -1.05), (0, 0, 0), 1.45)
    put('letter', (0, -2.6, -1.2), (-24, 0, -6), .95); [put('rose', (x, -2.2, -1.0), (0, 0, -x * 8), .55) for x in (-1.75, 1.75)]; [put('rose', (x, -1.6, -1.0), (0, 0, -x * 8), .5) for x in (-2.5, 2.5)]
    f = [mat(c, .5) for c in ('#ff9ac0', '#ffd0e0', '#ffe08a')]; [ball(.06, f[i % 3], (R.uniform(-3, 3), R.uniform(-2.6, 1.5), R.uniform(-.9, 4.6)), (1, .3, .7), (R.uniform(0, 90), R.uniform(0, 90), 0)) for i in range(60)]
    light('SPOT', (-3, -6, 7), 5400, '#ffe8c8', .6, (0, .2, .6), 55, .8); light('AREA', (5, 0, 5), 460, '#ff9ad8', 3)
def paper():
    sky('studio_small_09', .6, 40, '#e8ecf4'); cam((0, -7.6, 8.2), (0, .9, .4), 47); plane(40, 40, mat('#aab4c8', .7), (0, 0, -.42)); C = ['#e0281c', '#1c5ae0', '#ffc010', '#1c9a40']; g = mat('#e8ecf4', .5); [box(.7, .7, .3, g, ((x - .5) * .78, (y - .3) * .78, -.24), r=.03) for x in range(-5, 7) for y in range(-6, 13)]
    M_ = [mat(c, .12, coat=1, trans=.25, ior=1.3, sss=.1, emit=.12) for c in C]
    P = [(0, -5, -4, 'XX./.XX/..X'), (1, 0, -3, 'XXX/X../X..'), (2, -4, 0, '.X./XXX/.X.'), (3, 2, 1, 'XX/XX/X.'), (0, -2, -1, 'XXXX'), (1, -1, 2, 'XX./.X./.XX'), (2, 3, -1, 'X/X'), (3, -4, 4, 'XXX/.X.'), (0, 2, 5, 'X./XX/X.'), (2, -1, 6, 'XXXX/X...'), (1, -4, 7, 'XXX/XX.')]
    def blk(m, l, x, y, w, h, e=None): o = box(.77, .77, .34, m, (x, y, 0), r=.07); q = lathe([(.17, 0), (.24, 0), (.24, .05), (.17, .05), (.17, 0)], m, (x, y, .16), seg=28); return (o, q)
    for c, x, y, t in P:
        for j, l in enumerate(t.split('/')): [blk(M_[c], l, (x + i) * .78 + .39, (y + len(t.split('/')) - 1 - j) * .78 + .16, 0, 0) for i, q in enumerate(l) if q == 'X']
    e = D.objects.new('fly', None); bpy.context.collection.objects.link(e)
    for i, j in ((0, 0), (1, 0), (1, 1), (2, 1), (1, 2)):
        for o in blk(M_[2], '', i * .78, j * .78, 0, 0): o.parent = e
    e.location = (-1.3, -1.9, 1.5); e.rotation_euler = (math.radians(24), math.radians(-14), math.radians(18)); e.scale = (.92,) * 3
    light('SUN', (-5, -4, 8), 2.4, '#fff4e4', 3)
def mosaic():
    sky('kloofendal_48d_partly_cloudy_puresky', .45, 40, '#3a8ac8'); cam((0, -10.8, 2.8), (0, 0, 2.1), 45); plane(26, 14, mat('#d8b890', .5, coat=.3, noise=2), (0, 0, -.9)); T_ = [('#2458c0', '#f4f8ff', 0), ('#f4b41c', '#a8481c', 1), ('#d8302a', '#ffd8c0', 2), ('#26262e', '#8ad8e8', 3), ('#5ac4d8', '#ffffff', 4)]; gz = [(mat(a, .12, coat=1), mat(b, .15, coat=1)) for a, b, _ in T_]
    def til(k, loc, rot=(0, 0, 0), s=1, up=False):
        a, b = gz[k]; e = D.objects.new('t', None); bpy.context.collection.objects.link(e); q = [box(.7, .7, .2, a, r=.05)]
        if k == 0: q += [prism([(0, .3), (.09, .09), (.3, 0), (.09, -.09), (0, -.3), (-.09, -.09), (-.3, 0), (-.09, .09)], .03, b, (0, 0, .1), (-90, 0, 0), .005)] + [ball(.05, b, (x * .24, y * .24, .1), (1, 1, .3)) for x in (-1, 1) for y in (-1, 1)]
        elif k == 1: q += [prism([(-.3, -.3), (.3, -.3), (0, 0)], .03, b, (0, 0, .1), (-90, 0, 0), .005), prism([(-.3, .3), (.3, .3), (0, 0)], .03, b, (0, 0, .1), (-90, 0, 0), .005)]
        elif k == 2: q += [lathe([(.18, 0), (.27, 0), (.27, .03), (.18, .03), (.18, 0)], b, (0, 0, .09)), ball(.08, b, (0, 0, .1), (1, 1, .3))]
        elif k == 3: q += [prism([(0, .32), (.32, 0), (0, -.32), (-.32, 0)], .03, b, (0, 0, .1), (-90, 0, 0), .005)]
        else: q += [prism(starpts(8, .31, .16, 0), .03, b, (0, 0, .1), (-90, 0, 0), .005)]
        for o in q: o.parent = e
        e.location = loc; e.rotation_euler = [math.radians(a) for a in rot]; e.scale = (s,) * 3
    box(4.5, .3, 4.5, mat('#f0e4d0', .5), (0, 1.75, 1.35), r=.08); [til((c - r) % 5, ((c - 2) * .82, 1.55, 1.35 + (2 - r) * .82), (90, 0, 0), 1.1) for r in range(5) for c in range(5)]
    wh = mat('#f0dfc0', .6, noise=3); plane(40, 20, mat('#2f7ab8', .8, noise=2), (0, 5, 4), (90, 0, 0)); [(cyl(.36, 6.5, wh, (s * 2.75, 1.9, 2)), box(1.0, 1.0, .25, wh, (s * 2.75, 1.9, -.75)), cyl(.52, .3, wh, (s * 2.75, 1.9, 5.0))) for s in (-1, 1)]
    for x, y, rz, s in ((-1.75, -1.1, 20, 1), (1.7, -1.3, -12, 1.0), (0, -2.0, 8, .95)): lathe([(0, 0), (.8, 0), (1.05, .1), (1.02, .14), (.78, .05), (0, .05)], mat('#c8683a', .4, coat=.4), (x, y, -.89), scale=s); [til((k * 2 + int(x * 3)) % 5, (x + (k % 2 - .5) * .72, y + (k // 2 - .5) * .7, -.7), (0, 0, rz + k * 9), .8) for k in range(4)]
    [til(i % 5, (R.uniform(-2.8, 2.8), R.uniform(-3.2, .6), -.8 + i * .003), (0, 0, R.uniform(0, 90)), .66) for i in range(9)]; light('SUN', (-5, -6, 7), 2.3, '#ffe8c0', 3)
def shapes():
    sky(color='#2a1a5a', strength=.7); cam((0, -7.2, 7.8), (0, .75, .4), 45); plane(40, 40, mat('#5a3ac0', .7, noise=2), (0, 0, -.3)); T = ['#e8322a', '#ff8a1c', '#ffd21c', '#35b04a', '#2f7ae8', '#9a4ae0']; ink = mat('#1c1a30', .22, coat=.8)
    def tile(k, c, loc, rot=(0, 0, 0), s=1):
        g = D.objects.new('t', None); bpy.context.collection.objects.link(g); m = mat(T[c], .2, coat=.8, emit=.12); q = [box(1.3, 1.3, .42, ink, (0, 0, 0), r=.1)]
        if k == 0: q.append(cyl(.42, .1, m, (0, 0, .24), bev=.04))
        elif k == 1: q.append(box(.74, .74, .1, m, (0, 0, .24), r=.04))
        else: pts = {2: [(-.46, -.36), (.46, -.36), (0, .46)], 3: starpts(5, .52, .24, 0), 5: [((.36 + .15 * math.cos(6 * a)) * math.cos(a), (.36 + .15 * math.cos(6 * a)) * math.sin(a)) for a in [i * math.tau / 60 for i in range(60)]], 4: [(16 * math.sin(t) ** 3 * .027, (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) * .027) for t in [i * math.tau / 40 for i in range(40)]]}[k]; q.append(prism(pts, .1, m, (0, 0, .24), (-90, 0, 0), .025))
        for o in q: o.parent = g
        g.location = loc; g.rotation_euler = [math.radians(a) for a in rot]; g.scale = (s,) * 3
    for i in range(5): tile(3, (i + 0) % 6, ((i - 2) * 1.36, -.9, 0))
    for j, k in ((1, 0), (2, 1), (3, 5), (-1, 2)): tile(k, 2, (0, -.9 + j * 1.36, 0))
    tile(4, 1, (-1.36, 1.82, 0)); tile(4, 0, (1.36, .46, 0)) if 0 else None; tile(1, 4, (1.36, 1.82, 0)); tile(1, 5, (2.72, 1.82, 0)); tile(4, 0, (-1.7, -2.5, .75), (28, 12, 18), .95); tile(5, 3, (1.75, -2.4, .85), (24, -16, -20), .95)
    light('AREA', (-4, -5, 8), 1500, '#fff0e0', 3); light('AREA', (5, 4, 7), 1100, '#c0b0ff', 3)
def spot():
    sky('studio_small_09', .8, 40, '#ffc21c'); cam((0, -9, 0), (0, 0, .35), 46); back(rays('#ffd84a', '#ff9a1c', 16, .95, 0, -.4), 14, 34); w = mat('#fffdf6', .35, coat=.5); n1, n2 = ('cat', 'strawberry', 'rocket', 'star', 'crab', 'heart'), ('octopus', 'star', 'carrot', 'penguin', 'crown', 'banana')
    for x, z, y, t, ns in ((-.85, .6, .5, -10, n1), (.95, -1.35, -.9, 12, n2)):
        e = D.objects.new('c', None); bpy.context.collection.objects.link(e); o = cyl(1.75, .12, w, (0, 0, 0), (90, 0, 0), bev=.04); o.parent = e; o = lathe([(1.72, -.08), (1.8, -.08), (1.8, .08), (1.72, .08), (1.72, -.08)], mat('#e4322a', .25, coat=.8), (0, 0, 0), (90, 0, 0)); o.parent = e
        for k, n in enumerate(ns): a = k * math.tau / 5; r = 0 if k == 5 else 1.08; q = put(n, (math.cos(a) * r, -.35, math.sin(a) * r - .38), (0, (k * 47) % 50 - 25, 0), .42 if n not in ('star',) else .46); q.parent = e
        e.location = (x, y, z); e.rotation_euler = (0, math.radians(t), 0)
    prism([(-.35, 1.2), (.4, .3), (.05, .2), (.4, -.8), (-.45, .1), (-.05, .2)], .3, mat('#ffffff', .2, coat=1, emit=.5), (1.75, -.4, 1.35), (0, 14, 0), .05); light('AREA', (-3, -6, 5), 620, '#fff4e0', 3); light('AREA', (4, -4, -2), 160, '#ffd0a0', 3)
def ice():
    sky('kloofendal_48d_partly_cloudy_puresky', .9, 60, '#8ad4f8'); cam((0, -10.6, 5.0), (0, .5, 1.1), 45); plane(80, 80, mat('#0f6ab0', .05, coat=1, noise=2), (0, 0, -.75)); I = [mat(c, .12, coat=1, sss=.4) for c in ('#e8f8ff', '#d4f0ff', '#f4fcff')]
    for r in range(-3, 7):
        for c in range(-4, 5):
            if (r * 7 + c * 5) % 9 in (0, 4) and not (r, c) in ((-1, -1), (-1, 1), (0, 0)): continue
            o = cyl(.88, .55, I[(r + c) % 3], (c * 1.62 + (r % 2) * .81, r * 1.4, -.45 + R.uniform(-.04, .04)), (0, 0, 30), seg=6, bev=.07)
    put('penguin', (-.95, -1.4, -.18), (0, 0, 10), 1.18); put('penguin', (1.55, -.1, -.18), (0, 0, -16), 1.02); put('penguin', (-1.7, 1.4, -.18), (0, 0, 14), .85); put('fishy', (.95, -2.75, -.3), (0, 0, -8), .62); put('fishy', (.4, 1.6, .5), (0, -34, 6), .6); put('fishy', (2.5, 2.9, -.2), (0, 0, 0), .55)
    for x, y, h in ((-6, 17, 5), (5.5, 19, 6.5), (0, 24, 5)): o = cyl(3.4, h, I[0], (x, y, h * .3 - 1), r2=.5, seg=6, bev=.1)
    light('SUN', (-5, -6, 8), 3.4, '#fff0d8', 4)
def quest():
    sky(color='#1c2a58', strength=.5); cam((0, -10.2, 2.3), (0, 0, 1.6), 45); st = mat('#5a6078', .85, noise=3); plane(30, 18, mat('#3a4058', .9, noise=2), (0, 5.4, 3), (90, 0, 0)); plane(24, 14, st, (0, 0, -1.3))
    for x in (-3.0, 0, 3.0): box(1.15, .2, 4.6, mat('#a8c8ff', .4, emit=1.1), (x, 5.2, 2.6), r=.4); [box(.09, .3, 4.6, st, (x + k * .38, 5.1, 2.6)) for k in (-1, 0, 1)]; [box(1.2, .3, .09, st, (x, 5.1, z)) for z in (1.2, 2.4, 3.6)]
    for s, c in ((-1, '#a81c2c'), (1, '#1c3a8a')): o = box(1.1, .05, 3.0, mat(c, .85, sheen=.5), (s * 1.5, 4.7, 2.9), r=.02); ball(.3, GO(), (s * 1.5, 4.66, 3.2), (1, .2, 1))
    put('p_merlin', (0, .75, -1.05), (0, 0, 0), 1.35); put('p_knight', (-1.55, -.1, -1.2), (0, 0, 16), 1.18); put('p_assassin', (1.6, -.1, -1.2), (0, 0, -16), 1.18); put('p_minion', (2.75, 1.7, -1.0), (0, 0, -26), 1.05); put('p_king', (-2.75, 1.7, -1.0), (0, 0, 26), 1.05)
    cyl(3.6, .3, mat(tex='dark_wood', scale=.5, tint='#b87a48'), (0, -1.9, -1.4), bev=.06); lathe([(3.3, 0), (3.4, 0), (3.4, .03), (3.3, .03), (3.3, 0)], GO(), (0, -1.9, -1.25)); model('ornate_medieval_dagger', (1.25, -3.2, -1.2), (90, 0, 60), 1.3); model('brass_goblets', (-1.35, -2.9, -1.25), (0, 0, 0), .95)
    [cyl(.42, .07, m_, (x, -3.5 + abs(x) * .3, -1.2), bev=.02) for x, m_ in ((-.35, mat('#f0ead8', .4, coat=.5)), (.42, mat('#1c1a22', .3, coat=.6)))]
    [(cyl(.12, .6, mat('#f4e8d0', .5, sss=.4), (x, y, -.95)), ball(.07, mat('#ffd080', emit=9), (x, y, -.55), (.7, .7, 1.6)), light('POINT', (x, y - .3, -.4), 60, '#ffa04a', .1)) for x, y in ((0, -1.9), (-2.4, -2.0), (2.4, -2.0))]
    light('AREA', (-4, -6, 6), 760, '#ffe8c8', 2, (0, 0, .3)); light('AREA', (3, 5, 6), 800, '#7aa8ff', 3, (0, 0, .5))
def at(fn, loc, rot=0, k=1.0, tint=None):
    old = {o.name for o in D.objects}; fn(); bpy.context.view_layer.update(); e = D.objects.new('e', None); bpy.context.collection.objects.link(e)
    for o in [x for x in D.objects if x.name not in old and x != e]:
        if o.parent is None: o.parent = e
        if tint: paint_tint(o, tint)
    e.location = loc; e.rotation_euler = [math.radians(a) for a in rot] if isinstance(rot, tuple) else (0, 0, math.radians(rot)); e.scale = (k,) * 3; return e
def castle():
    import tiles, meshes; sky('kloofendal_48d_partly_cloudy_puresky', .95, 60, '#8ad0f4'); cam((0, -10.4, 4.3), (0, .4, 1.75), 45); plane(160, 90, mat('#2f5a1c', .95, noise=.6), (0, 40, -.35)); at(meshes.OUT['keep'][0], (0, 7.6, 0), 12, 2.3); [ball(1, mat('#3a6a28', .95, noise=2), (x, y, -.5), (w, 2.4, h)) for x, y, w, h in ((-6, 13, 5, 2.4), (5.5, 14, 6, 2.0), (0, 17, 9, 2.8))]
    for x, y, i, r in ((-2, 2, 13, 180), (0, 2, 16, 0), (2, 2, 13, 270), (-2, 0, 12, 270), (0, 0, 19, 0), (2, 0, 9, 0), (-2, -2, 1, 0), (0, -2, 22, 180), (2, -2, 21, 180), (-2, 4, 4, 180), (0, 4, 4, 180), (2, 4, 4, 180)): at(lambda: tiles.tile(i), (x, y, .004 * (x + 2) + .0013 * (y + 2)), -r, 1.0)
    box(8.3, 8.3, .3, mat('#5a9a34', .9), (0, 1, -.2), r=.06)
    M = meshes.OUT['meeple'][0]
    for x, y, c, k, r in ((-.02, -1.05, '#d8281c', .62, 0), (1.25, -2.15, '#1c5ad8', .56, -14), (-1.3, -2.35, '#f0b01c', .56, 16)): at(M, (x, y, .02), r, k, c)
    light('SUN', (-6, -5, 9), 3.0, '#fff0d0', 4)
def kaiju():
    import more; sky(color='#e8603a', strength=.55); cam((0, -10.4, 1.7), (0, 0, 1.5), 45); back(rays('#ffb83a', '#e8482a', 14, 1.05, 0, -.6), 16, 44); plane(40, 26, mat('#4a4658', .8, noise=3), (0, 6, -1.55)); Q = random.Random(9)
    for i in range(20): x = -5.6 + (i % 10) * 1.25; y = 4.4 + (i // 10) * 2.2; more_h = Q.uniform(1.6, 3.6); at(lambda: more.bld(1.0, .9, more_h, Q.choice(['#5a6a9a', '#7a5a8a', '#4a5a7a', '#8a6a7a']), n=4), (x, y, -1.55), Q.uniform(-8, 8))
    put('k_lizard', (-1.3, -.1, -1.5), (0, 0, 20), 1.82); put('k_ape', (1.45, .35, -1.5), (0, 0, -18), 1.72); put('k_squid', (-2.7, 2.7, -.9), (0, 0, 16), 1.35); put('k_robot', (2.9, 2.9, -1.0), (0, 0, -14), 1.45); put('k_bunny', (.1, 1.9, -.6), (0, 0, 0), 1.3)
    put('k_tank', (-1.0, -3.0, -1.5), (0, 0, 12), .52); put('k_tank', (1.5, -2.8, -1.5), (0, 0, 164), .5); put('k_jet', (2.35, -1.2, 2.05), (0, 0, 20), .55); put('k_jet', (-2.35, -1, 2.3), (0, 0, -30), .5); [ball(Q.uniform(.12, .3), mat('#e8c8b0', .95, sss=.3), (Q.uniform(-3, 3), Q.uniform(-1.6, .6), Q.uniform(-1.6, -1.3))) for _ in range(46)]
    light('AREA', (-4, -6, 5), 700, '#ffe0b0', 2, (0, 0, .4)); light('AREA', (4, 3, 5), 900, '#ff7a3a', 3, (0, 0, .8)); light('AREA', (5, -4, 1), 200, '#8ab0ff', 3)
def coup():
    sky(color='#3a1c4a', strength=.5); cam((0, -10.2, 1.9), (0, 0, 1.5), 45); plane(30, 18, mat('#5a1c3a', .85, noise=2), (0, 5, 3), (90, 0, 0)); [(cyl(.3, 9, mat('#d8c090', .5, coat=.4), (x, 4.2, 3), bev=.02), cyl(.42, .3, GO(), (x, 4.2, -1.0))) for x in (-3.1, 3.1)]
    for s in (-1, 1): surf_ = [cyl(.16, 6, mat('#a81c34', .8, sheen=.8), (s * (1.75 + k * .2), 3.9 - (k % 2) * .12, 2.6), bev=.02) for k in range(7)]
    put('p_duke', (0, .5, -1.0), (0, 0, 0), 1.35); put('p_lady', (1.65, -.05, -1.2), (0, 0, -16), 1.18); put('p_hitman', (-1.65, -.05, -1.2), (0, 0, 16), 1.18); put('p_captain', (-2.7, 1.8, -.9), (0, 0, 24), 1.02); put('p_envoy', (2.7, 1.8, -.9), (0, 0, -24), 1.02)
    cyl(3.7, .3, mat(tex='dark_wood', scale=.5, tint='#a8683a'), (0, -2.0, -1.45), bev=.06); m = mat('#7a1c34', .8, sheen=.6); cyl(3.2, .02, m, (0, -2.0, -1.29), bev=0); [coin((R.uniform(-1.1, 1.1), R.uniform(-3.4, -2.3), -1.24 + .05 * (k % 4)), (R.uniform(-9, 9), R.uniform(-9, 9), 0), .2) for k in range(30)]
    from people import clay, surf; w = mat('#fff6e8', .3, coat=.8); g = GO(); q = surf(lambda u, v: Vector((math.sin((u - .5) * 2.7) * .62, -math.cos((u - .5) * 2.7) * .3, .3 * math.cos((v - .5) * 3.1) * (1 if v < .5 else .8) * (1.15 - abs(u - .5) * .3) * (1 if v < .5 else -1) * (1 - math.exp(-((abs(u - .5) - .25) / .1) ** 2) * .3))), 40, 12, w, .04, False); q.location = (0, -3.1, -.85); q.rotation_euler = (-.35, 0, .1); [ball(.13, mat('#1c0c14', .8), (x, -3.4, -.8), (1.35, .4, .75)) for x in (-.23, .23)]; ball(.07, mat('#d81c34', .05, coat=1), (0, -3.42, -.62))
    light('AREA', (-4, -6, 6), 720, '#ffe4c0', 2, (0, 0, .3)); light('AREA', (3, 3.4, 6), 500, '#c07aff', 3, (0, 0, .5)); light('POINT', (0, -3.0, .4), 60, '#ffb060', .2)
def ruins():
    sky(color='#1c3a3a', strength=.45); cam((0, -11.6, 2.4), (0, 0, 2.05), 45); st = mat('#7a7058', .9, noise=4); dk = mat('#4a4636', .95, noise=4); plane(30, 24, mat('#5a5240', .95, noise=3), (0, 4, -1.5)); Q = random.Random(2); plane(30, 18, mat('#141c1c', .95), (0, 9, 3), (90, 0, 0))
    for s in (-1, 1):
        for k in range(9): box(1.5, 1.6, .7, (st, dk)[k % 2], (s * (2.85 + Q.uniform(-.08, .08)), 1.2 + Q.uniform(-.1, .1), -1.2 + k * .72), (0, 0, Q.uniform(-3, 3)), .07)
    for k in range(5): box(1.55, 1.6, .7, (st, dk)[k % 2], (-3 + k * 1.5, 1.2, 4.6), r=.07)
    [box(5.2 - k * .5, .9, .3, st, (0, 5.6 + k * .7, -1.35 + k * .3), r=.04) for k in range(5)]; put('r_mask', (0, 5.6, .0), (0, 0, 0), 1.75); light('POINT', (0, 4.2, 1.9), 420, '#ffcf6a', .4); ball(1.9, mat('#ffe08a', emit=1.6), (0, 9, 1.8), (1, .2, 1))
    put('r_idol', (-1.55, -.9, -1.45), (0, 0, 16), .95); put('r_snake', (1.6, -.7, -1.45), (0, 0, -14), 1.12); put('r_mummy', (2.0, 2.4, -1.0), (0, 0, -18), 1.2); put('r_spider', (-1.9, .3, 1.9), (0, 0, 0), .55); tube([(-1.9, .55, 2.6), (-1.9, .55, 5)], .012, mat('#e8e8e8')); put('r_cup', (-.15, -2.1, -1.45), (0, 0, 0), .72)
    for i in range(64): x, y = Q.gauss(0, 1.15), Q.uniform(-3.5, -.9); put(f'gem{i % 5}', (x, y, -1.5 + max(0, .3 - abs(x) * .2) * Q.random()), (Q.uniform(-60, 60), Q.uniform(-60, 60), Q.uniform(0, 360)), Q.uniform(.14, .22)) if i < 40 else coin((x, y, -1.44), (Q.uniform(-20, 20), Q.uniform(-20, 20), 0), .16)
    for s in (-1, 1): cyl(.07, .9, mat('#5a3418', .8), (s * 2.0, .2, .9), (0, s * 14, 0)); [ball(.16 - k * .04, mat(c, emit=e), (s * 2.1, .15, 1.45 + k * .13), (.8, .8, 1.5)) for k, (c, e) in enumerate((('#ff5a10', 4), ('#ffa02a', 6), ('#ffe08a', 8)))]; light('POINT', (s * 1.9, -.4, 1.6), 150, '#ff9a4a', .2)
    light('AREA', (-3, -7, 5), 420, '#ffe8c0', 3, (0, 0, -.3))
def realm():
    import tiles, meshes; sky('kloofendal_48d_partly_cloudy_puresky', .95, 60, '#8ad0f4'); cam((0, -9.6, 6.4), (0, .7, .75), 45); plane(80, 80, mat('#3a9ad0', .15, coat=1, noise=1), (0, 20, -.4)); G_ = [[1, 1, 0, 0], [2, 1, 0, 3], [2, 2, 3, 3], [5, 4, 3, 1]]; box(8.3, 8.3, .35, mat('#a8703a', .8), (0, 1, -.22), r=.08)
    for j, row in enumerate(G_):
        for i, k in enumerate(row):
            if (i, j) in ((1, 1), (2, 1), (1, 2), (2, 2)) and 0: continue
            at(lambda: tiles.land(k), (-3 + i * 2, 4 - j * 2, .003 * i + .001 * j), 0, 1.0)
    cyl(1.4, .12, mat('#c8b48a', .9, noise=6), (0, .9, .03)); at(meshes.OUT['keep'][0], (0, .9, .06), 12, 1.15); put('p_king', (-1.45, -2.3, .02), (0, 0, 14), .78); put('p_queen', (1.5, -2.3, .02), (0, 0, -14), .76); put('crown', (0, -2.7, .0), (0, 0, 8), .55)
    light('SUN', (-6, -5, 9), 3.0, '#fff0d0', 4)
def climb():
    import meshes; sky('kloofendal_48d_partly_cloudy_puresky', 1.0, 40, '#4aa8ee'); cam((0, -11.8, 1.9), (0, 0, 2.25), 45); from people import surf; r, w = mat('#3a4a6a', .9, noise=3), mat('#e8f0fa', .6); back(rays('#8ad4fa', '#3a94e4', 12, 1.0, 0, .2), 34, 90)
    def mt(x, y, h, b, z=-2.4):
        def f(u, v): a = u * TAU_; q = 1 + .24 * math.sin(a * 5 + x) * v ** .6 + .11 * math.sin(a * 12 + y) * v + .05 * math.sin(a * 23) * v; t = h * (1 - v ** .8) + .12 * math.sin(v * 26 + a * 3) * v * (1 - v); return Vector((x + math.sin(a) * b * v * q, y - math.cos(a) * b * v * q, z + t))
        surf(f, 90, 40, r, 0, True, 0)
        def g(u, v): p = f(u, v * (.42 + .1 * math.sin(u * TAU_ * 7) + .05 * math.sin(u * TAU_ * 17))); return Vector((x + (p.x - x) * 1.035, y + (p.y - y) * 1.035, p.z + .05))
        surf(g, 90, 20, w, 0, True, 1)
    TAU_ = math.tau; mt(0, 4, 5.9, 3.6); mt(-3.9, 7, 5.0, 3.2); mt(4.1, 8, 5.2, 3.3); plane(60, 30, mat('#f4faff', .6), (0, 6, -2.35)); at(meshes.OUT['flag'][0], (0, 3.75, 3.35), 0, .75, '#e4281c')
    at(meshes.OUT['tent'][0], (-1.75, -1.2, -2.1), 18, .95, '#f07a1c'); at(meshes.OUT['tent'][0], (1.95, -.9, -2.1), -24, .8, '#1c6ae0'); [ball(random.Random(k).uniform(.3, .7), w, (-3.4 + k * .52, -1.4 + math.sin(k * 2) * .5, -2.5), (1.4, 1, .6)) for k in range(14)]
    die(.86, (-.55, -2.6, -1.5), (12, 18, 24)); die(.8, (.6, -2.8, -1.55), (-8, 30, -30), mat('#e4281c', .2, coat=1), mat('#ffffff', .3)); die(.62, (.1, -2.2, -.55), (30, 20, 50)); [cyl(.03, 1.0, mat('#8a5a30', .7), (x, y, -1.75), (0, t, 0)) for x, y, t in ((-.7, -1.0, 8), (.8, -1.0, -8))]
    light('SUN', (-8, -4, 5), 2.6, '#fff0d8', 3)

def ranks():
    sky(color='#4a2a6a', strength=.55); cam((0, -10.2, 1.9), (0, 0, 1.5), 45); back(rays('#8a3a9a', '#4a1a5a', 13, 1.0, 0, -.9), 16, 44); g = GO(); r = mat('#b81c34', .8, sheen=.8)
    for k in range(4): box(3.0 + k * 1.5, 1.5, .5, mat('#e8d8c0' if k % 2 else '#f8ecd8', .4, coat=.4), (0, 2.2 - k * 1.05, -.05 - k * .5), r=.04)
    [box(1.5, 1.52, .03, r, (0, 2.2 - k * 1.05, .22 - k * .5), r=.01) for k in range(4)]; box(1.9, .3, 3.1, mat('#8a1c30', .7, sheen=.7), (0, 2.9, 1.6), r=.2); [cyl(.12, 3.3, g, (s * 1.0, 2.8, 1.6)) for s in (-1, 1)]; [ball(.2, g, (s * 1.0, 2.8, 3.3)) for s in (-1, 1)]
    put('p_king', (0, 1.4, .35), (0, 0, 0), 1.3); put('d_bishop', (-1.62, .4, -.4), (0, 0, 14), 1.08); put('p_countess', (1.62, .4, -.4), (0, 0, -14), 1.08); put('d_jester', (0, -1.7, -1.35), (0, 0, 0), 1.12); put('d_serf', (-1.75, -1.6, -1.7), (0, 0, 18), .95); put('d_miner', (1.75, -1.6, -1.7), (0, 0, -18), .95)
    [coin((R.uniform(-2.6, 2.6), R.uniform(-3.2, -2.5), -1.5 + R.uniform(0, .1)), (R.uniform(-20, 20), R.uniform(-20, 20), 0), .16) for _ in range(26)]
    light('AREA', (-4, -6, 6), 900, '#ffe8c8', 2, (0, 0, .5)); light('AREA', (4, 3, 5), 700, '#d88aff', 3, (0, 0, 1)); light('AREA', (3, -7, 0), 160, '#ffffff', 3)
UC = ['#e0281c', '#f8b80c', '#1f9a3c', '#1c5ad8']
def ucard(c, t, loc, rot, w=1.3):
    e = D.objects.new('uc', None); bpy.context.collection.objects.link(e); h = w * 1.45; m = mat(c, .25, coat=.6); q = [box(w, .05, h, mat('#ffffff', .3, coat=.5), r=.024), box(w * .88, .054, h * .92, m, r=.02)]; o = cyl(.5, .058, mat('#ffffff', .3, coat=.4), (0, 0, 0), (90, 0, 0), bev=.004); o.scale = (w * .8, w * .8, 1); q.append(o)
    q.append(text(t, w * .62, m, (0, -.034, 0), (90, 0, 0), .012, .003)); [q.append(text(t, w * .2, mat('#ffffff', .3), (s * w * .32, -.032, s * -h * .36), (90, 0, 0), .008, .002)) for s in (-1, 1)]
    for o in q: o.parent = e
    e.location = loc; e.rotation_euler = [math.radians(a) for a in rot]; return e
def colors():
    sky('studio_small_09', .55, 30); cam((0, -10.4, 1.6), (0, 0, 1.6), 45)
    for k in range(4): prism([(0, 0), (30 * math.sin(math.radians(45 + 90 * k - 45)), 30 * math.cos(math.radians(45 + 90 * k - 45))), (42 * math.sin(math.radians(45 + 90 * k)), 42 * math.cos(math.radians(45 + 90 * k))), (30 * math.sin(math.radians(90 + 90 * k)), 30 * math.cos(math.radians(90 + 90 * k)))], .1, mat(UC[k], .7), (0, 7, .3), (0, 12, 0), .001)
    P_ = [(0, '7', -2.0, .3, -24), (1, '2', -1.0, .12, -11), (2, '9', 0, 0, 0), (3, '5', 1.0, .12, 11), (0, '4', 2.0, .3, 24)]
    [ucard(UC[c], t, (x * .98, -.4 + i * -.09, .25 - abs(i - 2) ** 2 * .13), (-6, r, 0), 1.5) for i, (c, t, x, y, r) in enumerate(P_)]
    [ucard(UC[c], t, l, r, .8) for c, t, l, r in ((1, '8', (-2.35, .9, 2.5), (20, -30, 34)), (3, '3', (2.4, .9, 2.35), (14, 34, -30)), (2, '6', (-1.95, -2.6, -1.35), (30, 24, 20)), (0, '1', (1.9, -2.6, -1.3), (24, -26, -24)))]
    m = mat('#ffffff', .25, coat=.8); b = mat('#1c1c28', .3, coat=.6); w = ball(.8, m, (0, -2.3, -1.05), (1.28, .28, .82)); prism([(-.2, 0), (.24, .1), (-.42, -.62)], .3, m, (-.35, -2.3, -1.55), r=.05); text('하나!', .56, mat('#e0281c', .3, coat=.8), (0, -2.56, -1.06), (90, 0, 0), .025, .006)
    light('AREA', (-4, -7, 6), 900, '#fff4e4', 2, (0, 0, .4)); light('AREA', (5, -4, 1), 260, '#ffffff', 3)
def lobo():
    sky(color='#2a1a10', strength=.6); cam((0, -10.2, 1.8), (0, 0, 1.45), 45); back(rays('#ffb02c', '#e8481c', 15, 1.1, 0, -.6), 14, 40); plane(30, 14, mat('#7a1c10', .5, coat=.4), (0, 0, -1.4)); k = mat('#1c1e28', .16, coat=1); g = GO()
    ball(1.72, k, (0, .2, .35)); cyl(.46, .4, steel_('#5a606c'), (.72, .1, 1.98), (0, 24, 0), bev=.05); P_ = [(.8, .1, 2.15), (1.1, .1, 2.75), (1.75, 0, 2.7), (2.05, -.1, 2.1)]; tube(P_, .075, mat('#e8d0a0', .9, noise=50)); [cone_f((2.05, -.12, 2.06), a) for a in range(0, 360, 30)]; ball(.2, mat('#fff0a0', emit=14), (2.05, -.12, 2.06)); [ball(R.uniform(.03, .07), mat('#ffd04a', emit=9), (2.05 + R.uniform(-.7, .7), -.2 + R.uniform(-.3, .3), 2.1 + R.uniform(-.6, .7))) for _ in range(34)]
    text('77', 1.7, mat('#ffd42a', .2, coat=1), (-.05, -1.42, .3), (84, 0, 0), .16, .04)
    for i, (t, c, x, r) in enumerate((('11', '#d8281c', -2.05, -16), ('76', '#8a2ad0', -1.05, -7), ('-10', '#1c8a4a', 0, 0), ('33', '#e8801c', 1.05, 7), ('0', '#1c5ad8', 2.05, 16))): lcard(t, c, (x * .82, -2.7 + abs(i - 2) * .1, -.8 - abs(i - 2) * .08), (-12, r, 0), .84)
    light('AREA', (-4, -7, 5), 800, '#ffe8c0', 2, (0, 0, .4)); light('POINT', (2.05, -.9, 2.2), 120, '#ffb040', .15); light('AREA', (4, -5, 0), 160, '#ff9a6a', 3)
def steel_(c): return mat(c, .28, 1)
def cone_f(l, a): return cyl(.05, .5, mat('#ffb02c', emit=8), (l[0] + math.sin(math.radians(a)) * .32, l[1], l[2] + math.cos(math.radians(a)) * .32), (0, a, 0), r2=.004, bev=0)
def lcard(t, c, loc, rot, w):
    e = D.objects.new('lc', None); bpy.context.collection.objects.link(e); q = [box(w, .05, w * 1.42, mat('#fff8e8', .35, coat=.4), r=.024), box(w * .88, .054, w * 1.3, mat(c, .35, coat=.4), r=.02), text(t, w * (.66 if len(t) < 3 else .48), mat('#ffffff', .3), (0, -.034, .02), (90, 0, 0), .014, .004)]
    for o in q: o.parent = e
    e.location = loc; e.rotation_euler = [math.radians(a) for a in rot]; return e
def bugs():
    sky(color='#2a3a1a', strength=.6); cam((0, -10.2, 1.9), (0, 0, 1.45), 45); back(rays('#d8e04a', '#6aa02c', 13, 1.0, 0, -.9), 16, 44); cyl(4.6, .3, mat(tex='dark_wood', scale=.6, tint='#b8743c'), (0, .6, -1.3), bev=.06)
    put('b_roach', (0, -.9, -1.05), (8, 0, 0), 1.45); g = GO(); prism([(-.5, 0), (.5, 0), (.58, .3), (.32, .16), (0, .46), (-.32, .16), (-.58, .3)], .12, g, (0, -1.0, 1.42), r=.03); [ball(.06, mat(c, .05, coat=1), (x, -1.1, 1.52)) for x, c in ((-.3, '#d8142a'), (0, '#1c54d8'), (.3, '#12a04a'))]
    for n, l, r, s in (('b_bat', (-1.85, 1.2, .9), (0, -12, 14), .95), ('b_fly', (1.9, 1.0, 1.0), (0, 14, -14), .85), ('b_toad', (-1.95, -1.1, -1.12), (0, 0, 22), .82), ('b_rat', (1.95, -1.1, -1.12), (0, 0, -20), .82), ('b_scorp', (2.3, 1.6, -1.12), (0, 0, -24), .8), ('b_stink', (-2.45, 1.8, -1.1), (0, -8, 20), .8)): put(n, l, r, s)
    for x, a, y in ((-.95, 18, -3.1), (.95, -18, -3.1)): box(.86, .04, 1.2, mat('#fff8e4', .4, coat=.3), (x, y, -.75), (-22, a, 0), .02); box(.76, .044, 1.1, mat('#7a2a8a', .4, coat=.3), (x, y, -.75), (-22, a, 0), .02); text('?', .8, mat('#ffe04a', .3, coat=.6), (x, y - .05, -.72), (68, a, 0), .02, .005)
    light('AREA', (-4, -7, 5), 1100, '#fff4d8', 2, (0, 0, .4)); light('AREA', (4, 3, 5), 600, '#e0ff8a', 3, (0, 0, .6)); light('AREA', (4, -5, 0), 200, '#ffffff', 3)
def clue():
    sky(color='#141c3a', strength=.55); cam((0, -10.2, 1.9), (0, 0, 1.5), 45); plane(30, 18, mat('#1c2444', .9, noise=2), (0, 9, 3), (90, 0, 0)); ball(1.15, mat('#fff4d0', .8, emit=1.8, noise=4), (1.9, 8.6, 3.7)); d = mat('#2a2438', .85); y = mat('#ffc84a', emit=3.2)
    box(5.4, .6, 3.0, d, (-.5, 6.6, 1.2), r=.03); box(1.5, .7, 4.4, d, (-2.4, 6.5, 1.9), r=.03); [prism([(-w, 0), (w, 0), (0, h)], .8, mat('#1a1626', .8), (x, 6.5, z), r=.02) for x, z, w, h in ((-2.4, 4.0, 1.0, 1.5), (.9, 2.6, 1.3, 1.0), (-.8, 2.6, .8, .8))]; [box(.3, .1, .5, y, (x, 6.2, z), r=.01) for x, z in ((-2.65, 3.2), (-2.15, 3.2), (-2.4, 2.1), (-1.2, 2.0), (-.5, 2.0), (.3, 2.0), (1.0, 2.0), (1.6, 1.1), (-.9, 1.0))]
    put('c_heiress', (-1.72, .6, -1.1), (0, 0, 16), 1.1); put('c_colonel', (1.72, .6, -1.1), (0, 0, -16), 1.1); put('c_prof', (-2.65, 2.1, -.7), (0, 0, 22), .98); put('c_butler', (2.65, 2.1, -.7), (0, 0, -22), .98); put('c_actress', (0, -.1, -1.15), (0, 0, 0), 1.36)
    box(8, 2.4, .2, mat(tex='dark_wood', scale=.5, tint='#a8683a'), (0, -2.4, -1.45), r=.05); put('w_candle', (-1.75, -2.2, -1.35), (0, 0, 0), .78); put('w_knife', (1.55, -2.7, -1.2), (62, 34, 0), .7); put('pistol2', (.75, -2.5, -1.5), (0, 0, 14), .6)
    g = GO(); o = lathe([(.5, -.05), (.6, -.05), (.6, .05), (.5, .05), (.5, -.05)], g, (-.4, -2.9, -.78), (64, 0, 0)); cyl(.51, .04, mat('#d8f0ff', .02, coat=1, trans=.85), (-.4, -2.9, -.78), (64, 0, 0)); tube([(-.03, -3.1, -1.05), (.3, -3.3, -1.32)], .07, mat('#3a1c10', .3, coat=1))
    light('AREA', (-4, -6, 5), 700, '#ffe0b0', 2, (0, 0, .3)); light('AREA', (4, 3.5, 6), 700, '#8ab0ff', 3, (0, 0, .5)); light('POINT', (-1.75, -2.9, .6), 60, '#ffa040', .15)
def dig():
    sky(color='#2a1c14', strength=.4); cam((0, -10.4, 1.8), (0, 0, 1.45), 45); Q = random.Random(4); rk = [mat(c, .92, noise=5) for c in ('#5a4438', '#6e5444', '#4a382e', '#7a6250')]; plane(30, 24, mat('#6a5040', .95, noise=3), (0, 4, -1.4)); plane(30, 18, mat('#1c1410', .95), (0, 9, 3), (90, 0, 0))
    for a in range(-4, 185, 7):
        for r, yy in ((3.35, .5), (3.7, 2.4), (3.4, 4.2)): s = Q.uniform(.45, .8); q = math.radians(a); o = ball(s, Q.choice(rk), (math.cos(q) * r * .86, yy + Q.uniform(-.4, .4), .5 + math.sin(q) * r * 1.02), (1, 1, 1), (Q.uniform(0, 90),) * 3); e = o.modifiers.new('d', 'DECIMATE'); e.ratio = .07; o.data.polygons.foreach_set('use_smooth', [False] * len(o.data.polygons))
    w = mat(tex='dark_wood', scale=.6, tint='#c08850'); [(cyl(.17, 4.2, w, (x, y, .5)), ) for x in (-2.35, 2.35) for y in (1.2, 4.0)]; [box(5.3, .34, .34, w, (0, y, 2.62), r=.04) for y in (1.2, 4.0)]
    [box(.09, 9, .09, steel_('#a8b0bc'), (x, 0, -1.28), (0, 0, 0), .02) for x in (.9, 1.75)]; [box(1.5, .2, .08, w, (1.32, -4 + k * .7, -1.36), r=.02) for k in range(12)]
    put('s_cart', (1.35, .4, -1.24), (0, 0, 66), 1.0); put('d_miner', (-.55, -.6, -1.2), (0, 0, 8), 1.42); 
    put('p_hitman', (-1.95, 1.0, -.75), (0, 0, 22), 1.16)
    put('s_lamp', (1.95, -2.3, -1.35), (0, 0, 0), .72); put('s_pick', (-1.85, -2.2, -1.5), (0, -8, 0), .8); gg = GO()
    for _ in range(46): s = Q.uniform(.07, .19); o = ball(s, gg, (Q.uniform(-1.3, 1.2), Q.uniform(-3.4, -2.5), -1.3 + Q.uniform(0, .22)), (1.2, 1, .85), (Q.uniform(0, 90),) * 3); e = o.modifiers.new('d', 'DECIMATE'); e.ratio = .08; o.data.polygons.foreach_set('use_smooth', [False] * len(o.data.polygons))
    light('AREA', (-3, -7, 5), 1150, '#ffe0b0', 2, (0, 0, .2)); light('POINT', (1.9, -3.0, .3), 110, '#ffa040', .2); light('POINT', (.4, 3.0, 1.6), 420, '#ffb050', .4)

def chess():
    sky('brown_photostudio_02', .5, 40, '#141a28'); cam((0, -10.2, 1.7), (0, 0, 1.3), 46); back(rays('#3a5088', '#1a2444', 14, .7, 0, -.5), 14, 36); G = 1600; im = Image.new('RGB', (G, G)); a = Image.open(f'{PH}/tex/oak_veneer_01_diff.jpg').convert('RGB').resize((200, 200)); a = Image.blend(a, Image.new('RGB', (200, 200), '#f2d8a4'), .6); b = Image.blend(Image.open(f'{PH}/tex/dark_wood_diff.jpg').convert('RGB').resize((200, 200)), Image.new('RGB', (200, 200), '#5a2c18'), .55)
    for i in range(64): im.paste((a, b)[(i % 8 + i // 8) % 2], (i % 8 * 200, i // 8 * 200))
    im.save(TMP + '/chess.png'); plane(13.6, 13.6, mat(rough=.22, coat=.6, img=TMP + '/chess.png'), (.85, 3.2, -1.55))
    P = lambda k, x, y, r, s: model('chess_set', (x, y, -1.55), (0, 0, r), s, pick=lambda n: n.startswith(k))
    P('piece_king_white', -.95, -1.1, 0, 3.7); P('piece_queen_black', 1.15, .5, 0, 3.7); P('piece_knight_white_01', -2.45, .4, 24, 2.7); P('piece_knight_black_01', 2.55, -.6, 160, 2.5); P('piece_bishop_black_01', -.1, 3.0, 0, 3.4); P('piece_rook_black_01', 3.4, 3.2, 0, 2.5); P('piece_rook_white_01', -3.3, 3.4, 0, 2.5)
    [P('piece_pawn_white_01', x, y, 0, 1.95) for x, y in ((.35, -2.5), (-2.3, -2.5))]; e = P('piece_pawn_black_01', 0, 0, 0, 1.95); e.location = (1.85, -2.7, -1.12); e.rotation_euler = (math.radians(6), math.radians(82), .5)
    light('AREA', (-4.5, -5, 6), 900, '#ffe6bc', 2, (0, 0, .4)); light('AREA', (5, 3, 4), 1000, '#4a7aff', 2.5, (0, 0, .6)); light('AREA', (0, 7, 3), 500, '#ff9a4a', 4, (0, 2, .5))
def janggi_tile(c, r, h, col, loc, rot):
    f = ImageFont.truetype(f"{os.environ['ART_HANJA']}/{ord(c):x}.ttf", 620); im = Image.open(f'{PH}/tex/oak_veneer_01_diff.jpg').convert('RGB').resize((1000, 1000)); im = Image.blend(im, Image.new('RGB', im.size, '#ffeac0'), .66); d = ImageDraw.Draw(im); q = [(500 + 425 * math.cos((k + .5) * math.tau / 8), 500 + 425 * math.sin((k + .5) * math.tau / 8)) for k in range(8)]; d.line(q + q[:2], fill=col, width=26, joint='curve'); d.text((503, 505), c, font=f, fill='#5a3a1a', anchor='mm'); d.text((500, 500), c, font=f, fill=col, anchor='mm'); p = f'{TMP}/jg{ord(c):x}.png'; im.save(p)
    e = cyl(r, h, mat(tex='oak_veneer_01', scale=.5, tint='#ffd898'), loc, rot, r * .94, .05, 8); e.data.transform(Matrix.Rotation(math.radians(22.5), 4, 'Z')); t = plane(r * 1.98, r * 1.98, mat(rough=.3, coat=.5, img=p), (0, 0, h / 2 + .004)); t.parent = e
    import bmesh; b = bmesh.new(); b.loops.layers.uv.verify(); uv = b.loops.layers.uv.verify(); v = [b.verts.new((math.cos((k + .5) * math.tau / 8) * r * .93, math.sin((k + .5) * math.tau / 8) * r * .93, 0)) for k in range(8)]; fc = b.faces.new(v)
    for l in fc.loops: l[uv].uv = (l.vert.co.x / r / 1.86 + .5, l.vert.co.y / r / 1.86 + .5)
    b.to_mesh(t.data); b.free(); t.data.materials.clear(); t.data.materials.append(mat(rough=.3, coat=.5, img=p)); return e
def janggi():
    sky('studio_small_09', .55, 60, '#0c3a28'); cam((0, -10.2, 3.0), (0, 0, 1.2), 46); back(rays('#1c7a52', '#0a4430', 13, .8, 0, -.6), 13, 34); G = 1600; im = Image.open(f'{PH}/tex/oak_veneer_01_diff.jpg').convert('RGB').resize((G, G)); im = Image.blend(im, Image.new('RGB', (G, G), '#e8a448'), .5); d = ImageDraw.Draw(im); g = 200
    for k in range(9): d.line((k * g, 0, k * g, G), fill='#2a1606', width=9); d.line((0, k * g, G, k * g), fill='#2a1606', width=9)
    d.line((600, 800, 1000, 1200), fill='#2a1606', width=9); d.line((1000, 800, 600, 1200), fill='#2a1606', width=9); im.save(TMP + '/jgb.png'); plane(13, 13, mat(rough=.35, coat=.3, img=TMP + '/jgb.png'), (0, 2.6, -1.6)); g_, r_ = '#0a5a32', '#b81410'
    janggi_tile('楚', 1.5, .62, g_, (-1.25, -1.0, .15), (56, -12, 16)); janggi_tile('漢', 1.5, .62, r_, (1.35, .6, 1.25), (62, 14, -16))
    for c, col, x, y, a in (('車', g_, -2.7, 1.8, 10), ('馬', r_, 2.9, 2.2, -14), ('包', g_, .2, 2.9, 4), ('象', r_, 2.75, -1.6, -20), ('卒', g_, -.1, -2.5, 8), ('兵', r_, 1.3, -2.6, -10), ('士', g_, -2.9, -1.9, 20)): janggi_tile(c, .72 if c in '卒兵士' else .88, .4, col, (x, y, -1.38), (0, 0, a))
    light('AREA', (-4, -6, 6), 900, '#fff0d0', 2.2, (0, 0, .4)); light('AREA', (5, 1, 4), 420, '#ffb070', 3, (0, 0, .4))
def baduk():
    sky('kloofendal_48d_partly_cloudy_puresky', .55, 30, '#3a2410'); cam((0, -9.6, 4.2), (0, 0, .75), 46); back(rays('#c8842c', '#7a4212', 12, .8, 0, -.4), 13, 34); G = 1600; im = Image.open(f'{PH}/tex/oak_veneer_01_diff.jpg').convert('RGB').resize((G, G)); im = Image.blend(im, Image.new('RGB', (G, G), '#f2bc62'), .55); d = ImageDraw.Draw(im); g = G / 10
    for k in range(1, 10): d.line((k * g, g, k * g, 9 * g), fill='#22140a', width=8); d.line((g, k * g, 9 * g, k * g), fill='#22140a', width=8)
    for x in (3, 7): [d.ellipse((x * g - 14, y * g - 14, x * g + 14, y * g + 14), fill='#22140a') for y in (3, 7)]
    im.save(TMP + '/go9.png'); plane(9.4, 9.4, mat(rough=.3, coat=.35, img=TMP + '/go9.png'), (0, 1.9, -1.2)); box(9.44, 9.44, 1.5, mat(tex='oak_veneer_01', scale=.25, tint='#e0a04a'), (0, 1.9, -1.955), r=.06); B, W = mat('#090b12', .16, coat=1), mat('#fbf6ea', .14, coat=1, sss=.2); st = lambda x, y, b, z=-1.0: ball(.44, B if b else W, (x * .94, 1.9 + y * .94, z), (1, 1, .42))
    for x, y, b in ((0, -1, 1), (1, -1, 1), (0, 0, 0), (1, 0, 0), (-1, 0, 1), (-1, 1, 1), (2, 0, 1), (2, -2, 0), (0, 2, 1), (1, 2, 0), (-2, 2, 0), (3, 2, 1), (-3, 0, 0), (-2, -2, 0), (0, -3, 0), (3, -1, 0), (-3, 3, 1), (2, 3, 1)): st(x, y, b)
    bw = mat(tex='dark_wood', scale=.5, tint='#a85a30')
    for sx, m in ((-1, B), (1, W)):
        c = (sx * 2.05, -1.5, -1.2); lathe([(0, 0), (.62, 0), (.95, .28), (1.08, .7), (1.0, 1.02), (.9, 1.02), (.94, .7), (.8, .3), (0, .2)], bw, c); Q = random.Random(7)
        for k in range(46): a, r = Q.uniform(0, math.tau), .74 * math.sqrt(Q.random()); ball(.27, m, (c[0] + math.cos(a) * r, c[1] + math.sin(a) * r, c[2] + .72 + (.8 - r) * .55 * Q.uniform(.5, 1)), (1, 1, .42), (Q.uniform(-20, 20), Q.uniform(-20, 20), 0))
    ball(1.15, B, (-.62, -.6, 1.15), (1, 1, .4), (4, 24, 0)); ball(1.15, W, (.85, .3, 2.0), (1, 1, .4), (0, -26, 0)); light('AREA', (-4, -6, 6), 850, '#fff0d8', 2, (0, 0, .4)); light('AREA', (5, 2, 4), 500, '#ff9a4a', 3, (0, 0, .4))
def yutstick(loc, rot, flat_mark=False, s=1):
    e = D.objects.new('e', None); bpy.context.collection.objects.link(e); n = 22; w, h = .3 * s, 3.1 * s; bark = mat(tex='dark_wood', scale=.6, tint='#a8602c'); bel = mat(tex='oak_veneer_01', scale=.4, tint='#ffdca0'); vs, fs = [], []; K = 24
    for j in range(K + 1):
        t = j / K * 2 - 1; q = 1 - .32 * abs(t) ** 5
        for i in range(n + 1): a = math.pi * i / n; vs.append((math.cos(a) * w * q, math.sin(a) * w * q, t * h / 2))
    N_ = n + 1
    for j in range(K):
        for i in range(n): fs.append((j * N_ + i, j * N_ + i + 1, (j + 1) * N_ + i + 1, (j + 1) * N_ + i))
    fs += [tuple(range(N_))[::-1], tuple(K * N_ + i for i in range(N_))]; me = D.meshes.new('y'); me.from_pydata(vs, [], fs); obj(me, bark).parent = e
    vs = [(sx * w * (1 - .32 * abs(j / K * 2 - 1) ** 5), 0, (j / K * 2 - 1) * h / 2) for j in range(K + 1) for sx in (-1, 1)]; me = D.meshes.new('f'); me.from_pydata(vs, [], [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(K)]); obj(me, bel).parent = e; dk = mat('#2a1206', .6)
    for z in (-.62, 0, .62):
        for a in (45, -45): b = box(.05 * s, .05 * s, .44 * s, dk, (0, w * .985, z * s), (0, a, 0), 0); b.parent = e
    if flat_mark: r_ = mat('#d01c14', .4); a = box(.07 * s, .02, .7 * s, r_, (0, -.012, 0), r=0); a.parent = e; b = prism([(-.17 * s, .3 * s), (.17 * s, .3 * s), (0, .62 * s)], .02, r_, (0, -.012, 0), r=0); b.parent = e
    e.location = loc; e.rotation_euler = [math.radians(a) for a in rot]; return e
def yut():
    sky('studio_small_09', .75, 60, '#1c3a8a'); cam((0, -10.4, 2.2), (0, 0, 1.2), 46); back(rays('#2c62c4', '#173a8c', 14, .85, 0, -.2), 13, 34); ball(2.7, mat('#fff0b8', .8, emit=1.1, noise=2), (0, 9, 2.6), (1, .2, 1)); G = 1500; im = Image.new('RGB', (G, G), '#f6ecd2'); d = ImageDraw.Draw(im); d.rectangle((24, 24, G - 24, G - 24), outline='#b8201c', width=22); a, z = 190, G - 190; S5 = (z - a) / 5; pt = [(a + S5 * i, y) for i in range(6) for y in (a, z)] + [(x, a + S5 * i) for i in range(6) for x in (a, z)] + [(a + (z - a) * i / 6, a + (z - a) * i / 6) for i in range(1, 6)] + [(a + (z - a) * i / 6, z - (z - a) * i / 6) for i in range(1, 6)]
    for l in ((a, a, z, a), (z, a, z, z), (z, z, a, z), (a, z, a, a), (a, a, z, z), (a, z, z, a)): d.line(l, fill='#3a2c1c', width=10)
    for x, y in pt: big = (x in (a, z) and y in (a, z)) or abs(x - G / 2) + abs(y - G / 2) < 2; r = 66 if big else 42; d.ellipse((x - r, y - r, x + r, y + r), fill='#fffaf0', outline='#1c4a9a' if big else '#3a2c1c', width=12)
    im.save(TMP + '/yutb.png'); plane(8.2, 8.2, mat(rough=.75, img=TMP + '/yutb.png'), (0, 1.6, -1.5), (0, 0, 0)); box(60, 40, .1, mat('#b8803c', .8, noise=5), (0, 8, -1.6), r=0)
    yutstick((-1.5, -.9, 1.35), (8, -28, 12), True, .98); yutstick((-.35, .1, 1.75), (0, -7, 200), False, .98); yutstick((.75, -.7, 1.3), (-8, 15, -14), False, .98); yutstick((1.85, .1, 1.7), (4, 34, 160), False, .98)
    for c, x, y, r in (('#d8281c', -1.95, -1.6, 28), ('#1c55c8', 1.75, -1.7, -30), ('#f0b01e', -.1, -2.3, 6), ('#d8281c', -2.6, -.6, 30), ('#2ea66a', 2.7, .5, -40)):
        e = model('chess_set', (x, y, -1.5), (0, 0, r), 1.55, pick=lambda n: n.startswith('piece_knight_white_01')); mm = mat(c, .25, coat=.8)
        for o in e.children_recursive:
            if o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(mm)
    confetti(60, ['#ffd23a', '#ff5a3a', '#ffffff', '#4ac88a'], (0, 1.5, 1.6), (3.2, 2, 2.4), .11); light('AREA', (-4, -6, 6), 900, '#fff0d8', 2.4, (0, 0, .4)); light('AREA', (5, 1, 4), 420, '#8ab0ff', 3, (0, 0, .6))
def flick():
    sky('studio_small_09', .7, 60, '#f07a1c'); cam((0, -10, 3.6), (0, 0, .9), 46); back(rays('#ffb02c', '#f06a14', 16, 1.0, 0, -.3), 13, 34); G = 1600; im = Image.open(f'{PH}/tex/oak_veneer_01_diff.jpg').convert('RGB').resize((G, G)); im = Image.blend(im, Image.new('RGB', (G, G), '#f2bc62'), .55); d = ImageDraw.Draw(im)
    for k in range(9): d.line((60 + k * 185, 60, 60 + k * 185, G - 60), fill='#22140a', width=8); d.line((60, 60 + k * 185, G - 60, 60 + k * 185), fill='#22140a', width=8)
    im.save(TMP + '/flick.png'); bd = box(6.6, 6.6, 1.0, mat(tex='oak_veneer_01', scale=.25, tint='#e0a04a'), (-.9, 2.0, -1.72), (0, 0, 24), r=.05); t = plane(6.54, 6.54, mat(rough=.3, coat=.35, img=TMP + '/flick.png'), (0, 0, .503)); t.parent = bd
    B, W = mat('#090b12', .14, coat=1), mat('#fbf6ea', .14, coat=1, sss=.2); ball(1.12, B, (-.75, -1.35, .05), (1, 1, .44), (34, -16, 0)); ball(1.0, W, (1.35, -.9, 1.35), (1, 1, .44), (48, 38, 20)); ball(.72, W, (2.5, .4, 2.5), (1, 1, .44), (70, 50, 0)); ball(.62, W, (2.65, -1.9, -.6), (1, 1, .44), (20, 64, 0))
    b = prism(starpts(11, 1.25, .62, 0), .1, mat('#fff27a', .5, emit=1.0), (.42, -.75, .95), (0, 12, 0), r=.02); prism(starpts(11, .8, .4, 0), .1, mat('#ffffff', .5, emit=1.6), (.42, -.86, .95), (0, 12, 0), r=.02)
    for x, y, m in ((-2.6, 2.4, W), (-1.2, 3.4, B), (-.2, 2.0, W), (.6, 3.6, B), (-2.2, .9, B)): ball(.4, m, (x, y, -1.05), (1, 1, .44))
    light('AREA', (-4, -6, 6), 850, '#fff4e0', 2, (0, 0, .4)); light('AREA', (5, 1, 3), 420, '#ffe0a0', 3, (0, 0, .6))
def thief():
    sky('studio_small_09', .5, 60, '#2c0a18'); cam((0, -9.6, 1.0), (0, 0, .75), 46); back(rays('#8a1c34', '#4a0c20', 14, .85, 0, -.5), 13, 34); put('d_jester', (0, 1.0, -.75), (0, 0, 0), 1.75)
    for i in range(7): a = (i - 3) * 15; card(['7', 'Q', '3', 'A', '9', 'K', '5'][i], i % 4, (math.sin(math.radians(a)) * 3.0, -1.5 - i * .05 - (i == 3) * .45, -4.0 + (i == 3) * .28 + math.cos(math.radians(a)) * 3.0), (90, a, 0), 1.55, joker=i == 3, back=i != 3).rotation_euler = Euler((math.radians(86), math.radians(a), 0))
    for i in range(9): card(R.choice(['3', '5', '9', '4', '6']), R.randrange(4), (R.choice((-1, 1)) * R.uniform(1.9, 3.6), R.uniform(2, 6), R.uniform(-1.5, 4.2)), (R.uniform(0, 360), R.uniform(0, 360), R.uniform(0, 360)), 1.1, back=i % 2 == 0)
    light('AREA', (-4, -6, 5), 800, '#ffe8c8', 2, (0, 0, .6)); light('AREA', (4.5, 2.5, 4), 800, '#c84aff', 2.5, (0, 0, .8)); light('AREA', (0, -6, -2), 160, '#ffb070', 3, (0, 0, 0))

# ── 2027년에 더한 표지 열 장 ──
def pcard(path, loc, rot, h=2.0, asp=.7, back_='#b81c18', th=.025):
    """그림 파일을 앞면에 붙인 카드"""
    w = h * asp; e = D.objects.new('e', None); bpy.context.collection.objects.link(e); b = box(w, h, th, mat('#fffaf0', .5), r=min(.06, th * .45)); p = plane(w * .985, h * .985, mat(rough=.38, coat=.25, img=path), (0, 0, th / 2 + .003)); q = plane(w * .985, h * .985, mat(back_, .4), (0, 0, -th / 2 - .003), (180, 0, 0))
    for o in (b, p, q): o.parent = e
    e.location = loc; e.rotation_euler = [math.radians(v) for v in rot]; return e
def pic(name, w, h, fn):
    im = Image.new('RGB', (w, h), '#fffaf0'); fn(ImageDraw.Draw(im), im); im.save(f'{TMP}/{name}.png'); return f'{TMP}/{name}.png'
F_ = lambda s: __import__('PIL.ImageFont', fromlist=['x']).truetype(os.environ['ART_FONT'], s)
def grad(im, a, b):
    from PIL import ImageOps; im.paste(ImageOps.colorize(Image.linear_gradient('L').resize(im.size), a, b))
def nope():
    sky('studio_small_09', .7, 60, '#123a4a'); cam((0, -10, 2.6), (0, 0, .9), 46); back(rays('#1f8a8a', '#0f4a5c', 16, .95, 0, -.3), 13, 34)
    def f(n):
        t = (n - 3) / 32; c = '#%02x%02x%02x' % tuple(int(v * 255) for v in __import__('colorsys').hsv_to_rgb(.36 - .36 * t, .78, .9)); c2 = '#%02x%02x%02x' % tuple(int(v * 255) for v in __import__('colorsys').hsv_to_rgb(.36 - .36 * t, .9, .55))
        def g(d, im): grad(im, c, c2); d = ImageDraw.Draw(im); d.rounded_rectangle((14, 14, 406, 586), 30, outline='#fffaf0', width=12); d.ellipse((50, 140, 370, 460), fill='#fffaf0'); d.text((210, 300), str(n), font=F_(210), fill=c2, anchor='mm'); d.text((62, 66), str(n), font=F_(66), fill='#fffaf0', anchor='mm'); d.text((358, 534), str(n), font=F_(66), fill='#fffaf0', anchor='mm')
        return pic(f'nope{n}', 420, 600, g)
    for n, x, y, z, r in ((12, -1.75, .6, 1.0, -17), (35, 0, -.5, 1.05, 3), (26, 1.75, .7, 1.05, 18)): pcard(f(n), (x, y, z), (84, r, 0), 2.75)
    box(60, 40, .1, mat('#0c3a46', .9, sheen=.6), (0, 8, -1.55), r=0); q = mat('#d8201c', .12, coat=1, trans=.25, ior=1.3)
    for i in range(15): a = i * 2.4; rr = .35 + (i % 5) * .5; lathe([(0, 0), (.36, 0), (.42, .04), (.42, .09), (.36, .13), (0, .13)], q, (math.sin(a) * rr * 1.5, -2.6 - math.cos(a) * rr * .6, -1.48 + (i % 3) * .1), (R.uniform(-9, 9), R.uniform(-9, 9), 0))
    for x, y, z, a, b in ((-2.7, -1.2, .2, 60, 20), (2.75, -1.3, .15, 50, -30), (-.95, -2.0, -.35, 70, 10), (1.15, -2.0, -.3, 66, -20), (2.5, 1, 2.9, 40, 50), (-2.6, 1, 2.8, 60, -40)): lathe([(0, 0), (.36, 0), (.42, .04), (.42, .09), (.36, .13), (0, .13)], q, (x, y, z), (a, b, 0))
    light('AREA', (-4, -6, 6), 850, '#fff4e0', 2, (0, 0, .6)); light('AREA', (5, 1, 4), 500, '#7af0ff', 3, (0, 0, .8))
def line():
    sky('studio_small_09', .8, 60, '#3a2a8a'); cam((0, -10, 3.2), (0, 0, .8), 46); back(rays('#5a4ad8', '#2c2290', 16, .95, 0, -.3), 13, 34); box(60, 40, .1, mat('#2c2278', .9, sheen=.6), (0, 8, -1.55), r=0)
    def tile(n, c): return pic(f'line{n}', 400, 400, lambda d, im: (d.rounded_rectangle((18, 18, 382, 382), 60, outline=c, width=14), d.text((200, 196), str(n), font=F_(230 if n < 10 else 200), fill=c, anchor='mm')))
    P = [(-1.9, -.6, -1.0), (-.75, -.9, -.72), (.5, -.9, -.45), (1.65, -.5, -.02), (1.75, .1, .95), (.75, .6, 1.5), (-.5, 1.0, 1.9)]
    for i, (n, (x, y, z)) in enumerate(zip((3, 7, 11, 16, 22, 27, 30), P)):
        c = ['#1c8ad8', '#1ca8a0', '#2aa84a', '#e0a01c', '#ee7a1c', '#e0481c', '#c81c5a'][i]; s = 1.15 - i * .03; e = pcard(tile(n, c), (x, y, z + .1), (72, -8 + i * 3, 8 - i * 3), s, 1, c, .24)
    tube([(x, y + .22, z + .1) for x, y, z in P], .06, mat('#ffd23a', .3, emit=1.2)); w = mat('#f2b01e', .35, coat=.6); g = G_([cyl(.16, 2.2, w, (0, 0, .35), seg=6, bev=.01), cyl(.16, .4, mat('#f4d2a0', .7), (0, 0, -.05), (180, 0, 0), r2=.05, seg=12), cyl(.05, .12, mat('#1c1c28', .5), (0, 0, -.44), (180, 0, 0), r2=.005, seg=12), cyl(.165, .16, mat('#c8d0dc', .25, 1), (0, 0, 2.5)), cyl(.16, .26, mat('#f08aa0', .6), (0, 0, 2.66))]); g.location = (-.35, -.3, .25); g.rotation_euler = (math.radians(-10), math.radians(-40), 0); g.scale = (.85,) * 3
    a = prism(starpts(5, .55, .26), .2, mat('#ffe04a', .25, coat=.8, emit=.35), (1.5, -2.9, -1.2), (70, 0, 12), r=.06); prism(starpts(5, .34, .16), .14, mat('#ffe04a', .25, coat=.8, emit=.35), (2.0, .5, 2.4), (80, 10, -20), r=.04)
    light('AREA', (-4, -6, 6), 850, '#fff4e0', 2, (0, 0, .6)); light('AREA', (5, 1, 4), 500, '#c88aff', 3, (0, 0, .8))
def G_(o):
    e = D.objects.new('e', None); bpy.context.collection.objects.link(e)
    for x in o: x.parent = e
    return e
def pirate():
    sky('studio_small_09', .55, 60, '#14283c'); cam((0, -9.8, 1.2), (0, 0, .7), 46); back(rays('#c8501c', '#3a1430', 14, .95, 0, -.9), 13, 34); ball(1.9, mat('#ffe0a0', .8, emit=1.5), (0, 9, 1.0), (1, .2, 1))
    surf_ = __import__('people').surf; surf_(lambda u, v: Vector((-9 + 18 * u, -4 + 14 * v, -1.35 + .1 * math.sin(u * 46 + v * 9) + .08 * math.sin(v * 50 + u * 12))), 120, 60, mat('#0f3a5a', .12, coat=1), .01, False)
    put('x_flag', (-2.55, 1.7, -.6), (0, 0, 0), 1.75); put('p_pking', (0, .1, -1.05), (0, 0, 0), 1.5); put('p_siren', (1.7, -.1, -1.25), (0, 0, -18), 1.2); put('p_pirate', (-1.65, -.3, -1.3), (0, 0, 18), 1.2); put('x_chest', (1.15, -2.0, -1.5), (0, 0, -14), .72); put('parrot', (2.5, 1.4, .7), (0, 0, -24), .7)
    for i in range(26): coin((R.uniform(-1.9, 1.9), R.uniform(-2.9, -1.5), R.uniform(-1.35, -1.15)), (R.uniform(0, 50), R.uniform(0, 50), 0), .16)
    light('AREA', (-4, -6, 5), 750, '#ffdcae', 2, (0, 0, .6)); light('AREA', (4.5, 2.5, 4), 900, '#ff6a2a', 2.5, (0, 0, .8)); light('AREA', (-4.5, 2, 3), 500, '#4a9aff', 2.5, (0, 0, .8))
def mancala():
    sky('studio_small_09', .7, 60, '#2a5a3a'); cam((0, -8.6, 7.4), (0, .45, .1), 46); back(rays('#4aa85a', '#1f6a3a', 16, .9, 0, .5), 15, 40); box(60, 40, .1, mat('#1c5a34', .9, sheen=.6), (0, 8, -1.3), r=0)
    w = mat(tex='oak_veneer_01', scale=.35, tint='#d8924a'); b = box(6.5, 2.5, .62, w, (0, 0, 0), (0, 0, 0), r=.3); C = []
    for k in range(6):
        for s in (-1, 1): C.append((-1.95 + k * .78, s * .57, .33, .5))
    C += [(-2.72, 0, .33, .9), (2.72, 0, .33, .9)]
    for x, y, r, l in C: c = ball(r, w, (x, y, .36), (1, l / .5 if abs(x) > 2.5 else 1, .95)); c.hide_render = True; c.display_type = 'BOUNDS'; m = b.modifiers.new('b', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = c; m.solver = 'EXACT'
    b.rotation_euler = (0, 0, math.radians(38)); par = b
    for o in [o for o in D.objects if o.hide_render]: o.parent = b
    K = ['#d81c3a', '#1c6ae0', '#1ca84a', '#f0b01c', '#8a2ad0', '#18b8c8']; mk = lambda c: mat(c, .05, coat=1, trans=.55, ior=1.45)
    ms = [mk(c) for c in K]; rot = lambda x, y: (x * math.cos(.663) - y * math.sin(.663), x * math.sin(.663) + y * math.cos(.663))
    for i, (x, y, r, l) in enumerate(C):
        for j in range(R.choice((3, 4, 5)) if abs(x) < 2.5 else 10): a = j * 2.4; q = .15 if abs(x) < 2.5 else .2; u, v = rot(x + math.cos(a) * q * (.3 + j * .16 if abs(x) > 2.5 else 1), y + math.sin(a) * (q if abs(x) < 2.5 else .1 * j)); ball(.115, ms[(i + j) % 6], (u, v, .1 + (j % 2) * .1 + (.04 if j > 4 else 0)), (1.15, 1, .8), (R.uniform(0, 60), R.uniform(0, 60), 0))
    for j in range(9): t = j / 8; u, v = rot(-1.95 + .78 * 5 * t, -.75); ball(.19, ms[j % 6], (u - .2, v - .8, 1.1 + 1.9 * math.sin(t * 2.5) + .2), (1.15, 1, .85), (j * 40, j * 30, 0))
    light('AREA', (-4, -5, 7), 900, '#fff0d8', 2, (0, 0, .2)); light('AREA', (5, 3, 4), 700, '#fff8a0', 2.5, (0, 0, .4))
def star():
    sky('studio_small_09', .75, 60, '#8a1c5a'); cam((0, -8.6, 7.0), (0, .35, .1), 46); back(rays('#e0488a', '#9a1c62', 16, .95, 0, .5), 15, 40); box(60, 40, .1, mat('#7a1850', .9, sheen=.6), (0, 8, -1.3), r=0)
    from importlib import util as U; K = ['#e02c1c', '#f2b01e', '#1ca84a', '#1c62d8', '#8a2ad0', '#f4f0e8']; wd = mat(tex='oak_veneer_01', scale=.3, tint='#f0c07a'); s3 = math.sqrt(3) / 2; sz = .43
    pts = []
    for x in range(-8, 9):
        for y in range(-8, 9):
            z = -x - y
            if min(x, y, z) >= -4 or max(x, y, z) <= 4: pts.append((x, y, z))
    prism(starpts(6, 9.15 * s3 * sz, 9.15 * s3 * sz / 1.732, 0), .3, wd, (0, 0, -.3), (-90, 0, 0), r=.06)
    T = [(4, 4, -8), (-4, 8, -4), (-8, 4, 4), (-4, -4, 8), (4, -8, 4), (8, -4, -4)]; ms = [mat(c, .06, coat=1, sss=.1) for c in K]; h = mat('#8a5a2a', .7); skip = {(4, 2, -6), (-3, 6, -3)}
    for x, y, z in pts:
        px, py = (x - y) / 2 * sz, (-z) * s3 * sz; a = next((i for i, t in enumerate(T) if max(abs(t[0] - x), abs(t[1] - y), abs(t[2] - z)) <= 3 and max(abs(x), abs(y), abs(z)) > 4), None); cyl(.12, .02, h, (px, py, -.145 + .15 - .155), bev=0)
        if a is not None and (x, y, z) not in skip: ball(.185, ms[a], (px, py, .1))
    for i, (x, y, z) in enumerate(((-.86, -.74, .1), (.215, -.37, .1), (1.07, .37, .1))): ball(.185, ms[(3, 1, 5)[i]], (x, y, z))
    for k in range(7): t = k / 6; ball(.08 + .025 * k if k < 6 else .34, mat('#ff8a7a', .3, emit=.5) if k < 6 else ms[0], (-1.6 + 1.9 * t, -1.9 + 1.1 * t, .3 + 2.0 * math.sin(t * 2.2)))
    light('AREA', (-4, -5, 7), 900, '#fff0e8', 2, (0, 0, .2)); light('AREA', (5, 3, 4), 600, '#ffb0e0', 2.5, (0, 0, .4))
LANDC = [('#ffd88a', '#d8862c'), ('#8ae0f4', '#1c6ab8'), ('#eaf4ff', '#7aa0d0'), ('#a8e07a', '#1f7a3a'), ('#ff9a5a', '#8a1c14')]
def land(k, num=''):
    def g(d, im):
        grad(im, *LANDC[k]); d = ImageDraw.Draw(im); W, H = im.size
        if k == 0: d.ellipse((250, 90, 360, 200), fill='#fff6d0'); d.polygon([(0, 480), (150, 250), (300, 480)], fill='#c8782a'); d.polygon([(150, 250), (300, 480), (190, 480)], fill='#8a4a18'); d.polygon([(210, 490), (320, 330), (430, 490)], fill='#d88a34'); d.polygon([(320, 330), (430, 490), (350, 490)], fill='#9a5620'); d.pieslice((-120, 440, 320, 760), 180, 360, fill='#f0b85a'); d.pieslice((120, 460, 560, 800), 180, 360, fill='#e0a044')
        if k == 1: [d.pieslice((-60 + i * 110 - j * 50, 330 + j * 80, 90 + i * 110 - j * 50, 420 + j * 80), 180, 360, fill=('#d8f6ff', '#5ab8e8', '#2c86cc')[j]) for j in range(3) for i in range(5)]; d.rectangle((0, 530, W, H), fill='#1c5aa0'); d.polygon([(130, 330), (290, 330), (260, 390), (160, 390)], fill='#6a3818'); d.polygon([(205, 160), (205, 320), (300, 320)], fill='#fffaf0'); d.polygon([(195, 190), (195, 320), (130, 320)], fill='#f0e0c0')
        if k == 2: [(d.polygon([(x - w, 520), (x, y), (x + w, 520)], fill='#6a88b8'), d.polygon([(x, y), (x + w, 520), (x + w * .2, 520)], fill='#48669a'), d.polygon([(x - w * .36, y + (520 - y) * .36), (x, y), (x + w * .36, y + (520 - y) * .36), (x + w * .14, y + (520 - y) * .28), (x, y + (520 - y) * .42), (x - w * .14, y + (520 - y) * .28)], fill='#ffffff')) for x, y, w in ((110, 250, 150), (320, 220, 170), (210, 170, 190))]; d.pieslice((-200, 470, 620, 900), 180, 360, fill='#ffffff')
        if k == 3: [d.pieslice((-80 + i * 90, 300 + (i % 2) * 50, 120 + i * 90, 560), 180, 360, fill=('#2f9a4a', '#1f7a3a')[i % 2]) for i in range(5)]; d.rectangle((140, 330, 280, 500), fill='#b8a878'); [d.rectangle((120 + j * 22, 300 - j * 50, 300 - j * 22, 350 - j * 50), fill=('#c8b888', '#a89868')[j % 2]) for j in range(4)]; d.rectangle((190, 410, 230, 500), fill='#2a2418'); d.rectangle((0, 490, W, H), fill='#175a2c')
        if k == 4: d.polygon([(20, 520), (160, 230), (260, 230), (400, 520)], fill='#3a1c1c'); d.polygon([(160, 230), (260, 230), (235, 300), (210, 270), (190, 320)], fill='#ffb01c'); d.polygon([(200, 300), (230, 290), (250, 420), (220, 520), (190, 520), (215, 410)], fill='#ff5a14'); [d.ellipse((210 - r + dx, 150 - r - dy, 210 + r + dx, 150 + r - dy), fill='#5a3a3a') for r, dx, dy in ((40, 0, -20), (52, 30, 20), (44, -30, 30))]; d.rectangle((0, 500, W, H), fill='#2a1212')
        d.rounded_rectangle((12, 12, W - 12, H - 12), 30, outline='#fffaf0', width=12)
        if num: d.ellipse((28, 28, 128, 128), fill='#fffaf0'); d.text((78, 76), str(num), font=F_(74 if len(str(num)) < 2 else 62), fill='#1c2440', anchor='mm')
    return pic(f'land{k}{num}', 420, 600, g)
def trek():
    from gear import new
    sky('studio_small_09', .65, 60, '#2a4a6a'); cam((0, -10, 2.4), (0, 0, .9), 46); back(rays('#3ab0c8', '#1c5a8a', 16, .95, 0, -.4), 13, 34); box(60, 40, .1, mat('#d8a45a', .95, sheen=.3, noise=14), (0, 8, -1.6), r=0)
    for i, (k, n) in enumerate(((2, 4), (3, 6), (0, 10), (1, 8), (4, 9))): a = (i - 2) * 17; pcard(land(k, n), (math.sin(math.radians(a)) * 3.3, .5 - (2 - abs(i - 2)) * .22, -1.75 + math.cos(math.radians(a)) * 3.3), (86, a, 0), 2.45)
    put('x_compass', (-1.3, -2.5, -1.45), (0, 0, 10), 1.0); new(__import__('more').tent, loc=(1.5, -2.3, -1.55), rot=(0, 0, -14), s=.85); put('x_map', (.1, -3.0, -1.5), (-8, 0, 2), .62)
    for m in D.materials: # 천막 색
        b = m.node_tree and m.node_tree.nodes.get('Principled BSDF')
        if b and b.inputs['Base Color'].default_value[0] > .95 and b.inputs['Base Color'].default_value[1] < .02 and b.inputs['Base Color'].default_value[2] > .95: b.inputs['Base Color'].default_value = rgb('#e8641c')
    light('AREA', (-4, -6, 6), 850, '#fff0d8', 2, (0, 0, .6)); light('AREA', (5, 1, 4), 600, '#ffb05a', 3, (0, 0, .8))
def slap():
    sky('studio_small_09', .85, 60, '#f07a1c'); cam((0, -10, 2.2), (0, 0, .9), 46); back(rays('#ffd23a', '#ff8a1c', 18, 1.05, 0, -.2), 13, 34)
    b = prism(starpts(13, 2.25, 1.35, 0), .12, mat('#ffffff', .5, emit=1.2), (0, .9, .75), (0, 8, 0), r=.03); prism(starpts(13, 2.55, 1.6, 0), .12, mat('#e0281c', .5, emit=.3), (0, 1.1, .75), (0, 8, 0), r=.03); put('x_hand', (.1, -.4, -.75), (-6, -7, 0), 1.35)
    for k, x, y, z, r, s in (('cat', -1.95, .1, .95, 18, .82), ('rabbit', 1.95, .1, 1.1, -18, .8), ('gimbap', -1.75, -1.0, -1.15, 20, .85), ('gyoza', 1.75, -1.0, -1.1, -16, .9), ('cheese', -.05, -1.7, -1.55, 10, .8)): put(k, (x, y, z), (0, 0, r), s)
    confetti(46, ['#e0281c', '#1c62d8', '#2ea66a', '#ffffff', '#8a2ad0'], (0, .6, 1.2), (3.4, .8, 2.6), .07)
    light('AREA', (-4, -6, 6), 850, '#fff8e8', 2, (0, 0, .6)); light('AREA', (5, 1, 4), 500, '#ffe0a0', 3, (0, 0, .8))
def sea():
    import sea as Z; from gear import new; sky('studio_small_09', .6, 60, '#2a5a8a'); cam((0, -10, 2.6), (0, 0, .75), 46); back(rays('#ffb45a', '#2a6aa8', 14, .95, 0, -.6), 14, 38); ball(1.5, mat('#fff0c0', .8, emit=1.5), (1.4, 9.5, 1.7), (1, .2, 1))
    surf_ = __import__('people').surf; surf_(lambda u, v: Vector((-10 + 20 * u, -5 + 17 * v, -1.2 + .13 * math.sin(u * 40 + v * 14) + .1 * math.sin(v * 46 + u * 10) + .05 * math.sin(u * 90 - v * 40))), 180, 120, mat('#0f5a92', .1, coat=1), .01, False)
    new(lambda: Z.warship(3.6), loc=(.2, -.3, -1.3), rot=(0, -3, -142), s=1.72); new(lambda: Z.fleet(4), loc=(-2.3, 2.6, -1.25), rot=(0, 0, -120), s=1.2); new(lambda: Z.fleet(3), loc=(2.0, -2.2, -1.5), rot=(0, -6, 196), s=.95)
    w = mat('#f4fbff', .7, sss=.1, emit=.12)
    for x, y, h in ((-1.95, .7, 2.0), (2.35, 1.3, 1.7)):
        for i in range(26): t = R.random(); a = R.uniform(0, 6.3); ball(R.uniform(.07, .17) * (1.25 - t * .6), w, (x + math.cos(a) * (.1 + .3 * t * t), y + math.sin(a) * (.1 + .3 * t), -1.15 + t * h))
        for i in range(20): a = i * .314; ball(R.uniform(.08, .15), w, (x + math.cos(a) * .55, y + math.sin(a) * .5, -1.08))
    for i in range(16): t = i / 15; ball(.1 + .03 * (i % 3), w, (-1.9 + t * 3.0, -1.75 - t * .5 + .12 * (i % 2), -1.2))
    light('AREA', (-4, -6, 6), 850, '#fff0d8', 2, (0, 0, .2)); light('AREA', (5, 4, 4), 1100, '#ffb06a', 3, (0, 0, .2))
def seq():
    sky('studio_small_09', .75, 60, '#123a7a'); cam((0, -9.6, 4.6), (0, .1, .35), 46); back(rays('#2c6ad8', '#163a8a', 16, .95, 0, .1), 14, 38); box(60, 40, .1, mat('#12408a', .9, sheen=.6), (0, 8, -1.45), r=0)
    for i in range(7):
        for j in range(5): card(str(2 + (i * 3 + j * 4) % 9) if (i + j) % 4 else 'QKA'[(i + j) % 3], (i + 2 * j) % 4, ((i - 3) * 1.02, -1.9 + j * 1.42, -1.38), (0, 0, 0), 1.0)
    for k in range(5): chip('#e0281c', ((k - 2) * 1.02, -1.9 + k * 1.42 * .75 + .2, -1.3), (R.uniform(-3, 3), R.uniform(-3, 3), 0), .4)
    for x, y in ((-2, 2.3), (2.9, -1.8), (-3, .9), (1.02, 3.7)): chip('#1ca84a', (x, y, -1.3), (0, 0, 0), .4)
    for i, (r_, s_) in enumerate((('J', 1), ('A', 0), ('J', 3))): card(r_, s_, ((i - 1) * 1.25, -1.0 - (i == 1) * .25, 1.15 + (i == 1) * .22), (74, (i - 1) * 15, 0), 1.5)
    tube([(-2.5, -2.3, -1.1), (2.5, 2.1, -1.1)], .05, mat('#ffe04a', .3, emit=2.2)); [chip('#e0281c' if k % 2 else '#1c62e0', (-2.3 + .1 * (k % 2), -2.7, -1.35 + k * .1), (0, 0, k * 20), .42) for k in range(6)]; [chip('#1ca84a', (2.35, -2.8 - .05 * (k % 2), -1.35 + k * .1), (0, 0, k * 20), .42) for k in range(5)]
    light('AREA', (-4, -6, 7), 900, '#fff4e4', 2, (0, 0, .2)); light('AREA', (5, 2, 4), 500, '#8ac0ff', 3, (0, 0, .4))
def gostop():
    sky('studio_small_09', .8, 60, '#7a0c10'); cam((0, -9.8, 2.6), (0, 0, .85), 46); back(rays('#e8402c', '#a0141c', 18, 1.0, 0, -.3), 13, 34); A = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../client/assets/tex/hwatu.webp')); hw = lambda c: pic(f'hw{c}', 400, 616, lambda d, im: im.paste(A.crop((c // 4 * 200, c % 4 * 308, c // 4 * 200 + 200, c % 4 * 308 + 308)).resize((400, 616), Image.LANCZOS)))
    box(60, 40, .1, mat('#1f6a3c', .95, sheen=.8, noise=40), (0, 8, -1.6), r=0)
    for i, c in enumerate((44, 0, 28, 8, 40)): a = (i - 2) * 16; pcard(hw(c), (math.sin(math.radians(a)) * 3.1, .4 - (2 - abs(i - 2)) * .2, -1.5 + math.cos(math.radians(a)) * 3.1), (86, a, 0), 2.5, .65, th=.06)
    for i, c in enumerate((4, 12, 29, 1, 5, 9, 21, 33, 37, 41, 47, 16, 24, 32)): pcard(hw(c), (-3.0 + (i % 7) * 1.0 + R.uniform(-.1, .1), -3.0 + (i // 7) * 1.15, -1.5 + .03 * (i % 3)), (0, 0, R.uniform(-28, 28)), 1.25, .65, th=.05)
    light('AREA', (-4, -6, 6), 900, '#fff4e0', 2, (0, 0, .6)); light('AREA', (5, 1, 4), 500, '#ffd080', 3, (0, 0, .8))

# ── 카드 게임방 표지 여섯 장 ──
def hanjang(c, loc, rot, h=2.5):
    A = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../client/assets/tex/hwatu.webp')); q = A.crop((c // 4 * 200, c % 4 * 308, c // 4 * 200 + 200, c % 4 * 308 + 308)).resize((400, 616), Image.LANCZOS); return pcard(pic(f'hw{c}', 400, 616, lambda d, im: im.paste(q)), loc, rot, h, .65, th=.06)
def stack(c, x, y, n, z=-1.5, r=.42): [chip(c, (x + R.uniform(-.03, .03), y + R.uniform(-.03, .03), z + .06 + k * .11), (0, 0, R.uniform(0, 60)), r) for k in range(n)]
def blackjack():
    sky('studio_small_09', .7, 60, '#0c4a30'); cam((0, -10, 3.0), (0, 0, .85), 46); back(rays('#1f8a54', '#0c4a30', 16, .9, 0, -.3), 13, 34); box(60, 40, .1, mat('#12633c', .95, sheen=.7, noise=40), (0, 8, -1.56), r=0)
    card('A', 0, (-.85, -.9, .95), (80, -13, 0), 2.1); card('K', 1, (.95, -1.25, 1.05), (80, 12, 0), 2.1)
    for i in range(6): card('5', 0, (2.4 - i * .05, 2.2 - i * .1, -1.3 + i * .05), (0, 0, 18 + i * 3), 1.5, back=True)
    for c, x, y, n in (('#1c1c28', -2.3, -1.6, 7), ('#1f9a4a', -1.5, -2.6, 5), ('#d8281c', 1.5, -2.7, 6), ('#1c5ad8', 2.35, -1.9, 9), ('#d8281c', -2.75, -.3, 4), ('#1f9a4a', 2.9, -.6, 5)): stack(c, x, y, n)
    for c, x, y, z, a, b in (('#f0b01c', -2.3, .2, 2.7, 60, 30), ('#d8281c', 2.5, .4, 2.5, 50, -40), ('#1c5ad8', .1, -3.1, -.75, 64, 14)): chip(c, (x, y, z), (a, b, 0), .46)
    light('AREA', (-4, -6, 6), 900, '#fff4e0', 2, (0, 0, .6)); light('AREA', (5, 1, 4), 500, '#8affc0', 3, (0, 0, .8))
def holdem():
    sky('studio_small_09', .65, 60, '#101a3c'); cam((0, -10, 3.4), (0, 0, .7), 46); back(rays('#2c4ab0', '#101a44', 16, .95, 0, -.3), 13, 34); box(60, 40, .1, mat('#16307a', .95, sheen=.7, noise=40), (0, 8, -1.56), r=0)
    for i, (a, b) in enumerate((('10', 1), ('J', 1), ('Q', 1), ('K', 1), ('A', 1))): t = (i - 2) * 15; card(a, b, (math.sin(math.radians(t)) * 3.3, .4 - i * .09, -1.95 + math.cos(math.radians(t)) * 3.2), (84, t, 0), 1.75)
    for c, x, y, n in (('#d8281c', -1.9, -2.0, 6), ('#1c1c28', -1.0, -2.7, 9), ('#f0b01c', 0, -2.2, 5), ('#1f9a4a', .95, -2.75, 7), ('#fbf6ea', 1.85, -2.1, 10), ('#1c5ad8', -2.75, -1.2, 9), ('#d8281c', 2.7, -1.3, 7)): stack(c, x, y, n)
    for c, x, y, z, a, b in (('#d8281c', -2.7, .6, 2.3, 60, 30), ('#1f9a4a', 2.8, .5, 2.2, 50, -40)): chip(c, (x, y, z), (a, b, 0), .46)
    light('AREA', (-4, -6, 6), 950, '#fff4e0', 2, (0, 0, .6)); light('AREA', (5, 1, 4), 520, '#a0b4ff', 3, (0, 0, .8))
def indian():
    sky('studio_small_09', .8, 60, '#6a1c5a'); cam((0, -9.8, 1.9), (0, 0, 1.05), 46); back(rays('#d8408a', '#6a1454', 16, .95, 0, -.3), 13, 34); box(60, 40, .1, mat('#4a1048', .95, sheen=.7), (0, 8, -1.56), r=0)
    for n, x, y, s in (('p_gambler', -1.55, .6, 1.5), ('p_lady', 1.55, .4, 1.5)): put(n, (x, y, -1.3), (0, 0, 0), s)
    def num(n, c): return pic(f'ind{n}', 420, 600, lambda d, im: (d.rounded_rectangle((16, 16, 404, 584), 34, outline=c, width=14), d.text((210, 296), str(n), font=F_(270 if n < 10 else 220), fill=c, anchor='mm'), d.text((66, 74), str(n), font=F_(76), fill=c, anchor='mm'), d.text((354, 526), str(n), font=F_(76), fill=c, anchor='mm')))
    pcard(num(10, '#c81c3a'), (-1.6, -.55, 1.95), (80, -7, 0), 1.45, back_='#6a1454'); pcard(num(3, '#1c62b8'), (1.6, -.75, 1.95), (80, 7, 0), 1.45, back_='#6a1454')
    for c, x, y, n in (('#d8281c', -.45, -2.6, 5), ('#1c5ad8', .5, -2.5, 7), ('#f0b01c', -1.5, -2.9, 3), ('#1f9a4a', 1.5, -2.9, 4)): stack(c, x, y, n)
    light('AREA', (-4, -6, 5), 950, '#fff0e0', 2, (0, 0, .6)); light('AREA', (5, 1, 4), 520, '#ff9ae0', 3, (0, 0, .8))
def seotda():
    sky('studio_small_09', .75, 60, '#14283c'); cam((0, -9.8, 2.7), (0, 0, .85), 46); back(rays('#1c6a8a', '#0c2c44', 18, 1.0, 0, -.3), 13, 34); box(60, 40, .1, mat('#8a1a20', .95, sheen=.8, noise=40), (0, 8, -1.6), r=0)
    hanjang(8, (-.98, -.7, .95), (82, -9, 0), 3.0); hanjang(28, (1.0, -1.0, 1.0), (82, 9, 0), 3.0)
    for i, c in enumerate((0, 4, 12, 16, 20, 24, 32, 36)): hanjang(c, (-3.1 + (i % 4) * 2.05 + R.uniform(-.1, .1), -1.3 + (i // 4) * 2.3, -1.5 + .03 * (i % 3)), (0, 0, R.uniform(-28, 28)), 1.5)
    for i in range(16): coin((R.uniform(-2.9, 2.9), R.uniform(-3.3, -2.3), -1.48 + R.uniform(0, .2)), (R.uniform(-12, 12), R.uniform(-12, 12), 0), .3)
    for x, y, z in ((-2.7, -.6, 1.9), (2.75, -.5, 2.2), (-2.6, -1.6, .3), (2.6, -1.8, .2)): coin((x, y, z), (R.uniform(50, 80), R.uniform(-50, 50), 0), .34)
    light('AREA', (-4, -6, 6), 900, '#fff4e0', 2, (0, 0, .6)); light('AREA', (5, 1, 4), 500, '#80d8ff', 3, (0, 0, .8))
def hula():
    sky('studio_small_09', .9, 60, '#f0a02c'); cam((0, -10, 2.6), (0, 0, .85), 46); back(rays('#ffb43a', '#f0701c', 16, 1.0, 0, -.3), 13, 34); box(60, 40, .1, mat('#1f8a7a', .95, sheen=.7, noise=40), (0, 8, -1.56), r=0)
    for i, s_ in enumerate((0, 1, 2, 3)): t = (i - 1.5) * 17; card('7', s_, (math.sin(math.radians(t)) * 3.1, .2 - i * .1, -1.75 + math.cos(math.radians(t)) * 3.1), (84, t, 0), 1.9)
    F = ('#ff5a8a', '#ffd23a', '#ff7a2c', '#fff6f0', '#e8407a')
    for i in range(17):
        a = -2.9 + i * .363; x, z = a, -.95 + .07 * a * a; c = mat(F[i % 5], .55, sss=.25)
        for k in range(5): t = k * 72; ball(.17, c, (x + math.sin(math.radians(t)) * .17, -2.5 + abs(a) * .2, z + math.cos(math.radians(t)) * .17), (1, .45, 1))
        ball(.09, mat('#ffe04a', .5), (x, -2.6 + abs(a) * .2, z))
    for i, r_ in enumerate(('4', '5', '6')): card(r_, 1, (-2.2 + i * .5, 2.4 - i * .1, -1.45 + i * .03), (0, 0, 8), 1.4)
    light('AREA', (-4, -6, 6), 900, '#fff4e0', 2, (0, 0, .6)); light('AREA', (5, 1, 4), 500, '#ffd0a0', 3, (0, 0, .8))
def domino():
    sky('studio_small_09', .7, 60, '#16323c'); cam((0, -10, 3.4), (0, 0, .7), 46); back(rays('#2c8a94', '#103c4a', 16, .95, 0, -.3), 13, 34); box(60, 40, .1, mat(tex='oak_veneer_01', scale=.2, tint='#a8703a'), (0, 8, -1.56), r=0)
    G = {0: [], 1: [(0, 0)], 2: [(-1, 1), (1, -1)], 3: [(-1, 1), (0, 0), (1, -1)], 4: [(-1, 1), (1, 1), (-1, -1), (1, -1)], 5: [(-1, 1), (1, 1), (0, 0), (-1, -1), (1, -1)], 6: [(-1, 1), (1, 1), (-1, 0), (1, 0), (-1, -1), (1, -1)]}; iv, bk = mat('#fff8e8', .2, coat=1, sss=.2), mat('#14161e', .2, coat=1)
    def tile(a, b, loc, rot, s=1):
        o = [box(1, 2, .3, iv, r=.1), box(.86, .035, .02, bk, (0, 0, .15), r=.005), ball(.07, mat('#e2a736', .24, 1), (0, 0, .15), (1, 1, .4))]
        for n, y0 in ((a, .5), (b, -.5)): o += [ball(.095, bk, (x * .27, y0 + y * .27, .145), (1, 1, .28)) for x, y in G[n]]
        g = G_(o); g.location = loc; g.rotation_euler = [math.radians(v) for v in rot]; g.scale = (s,) * 3; return g
    tile(6, 6, (0, -1.1, 1.0), (80, 0, 0), 1.35); tile(5, 3, (-1.75, -.5, .85), (80, -14, 8), 1.25); tile(4, 1, (1.75, -.5, .85), (80, 14, -8), 1.25)
    for i in range(9): a = -1.25 + i * .31; tile((i * 3) % 7, (i * 5) % 7, (math.sin(a) * 3.3, 4.2 - math.cos(a) * 1.4, -.5), (90 - 14 - i * 1.2, 0, math.degrees(-a) * .6), .98)
    for a, b, x, y, r_ in ((3, 2, -2.3, -2.7, 80), (2, 2, -.95, -2.85, 4), (2, 6, .35, -2.75, 94), (6, 1, 2.2, -2.75, 86)): tile(a, b, (x, y, -1.34), (0, 0, r_), .86)
    light('AREA', (-4, -6, 6), 900, '#fff4e0', 2, (0, 0, .6)); light('AREA', (5, 1, 4), 500, '#9af0ff', 3, (0, 0, .8))

if __name__ == '__main__':
    out, w, spp, *ids = sys.argv[1:]; os.makedirs(out, exist_ok=True)
    for i in ids or 'yacht liar onecard snakes omok connect4 reversi tour runs west isle gems rail herd vault pearl snack mine fence bell letter paper mosaic shapes spot ice quest castle kaiju coup ruins realm climb ranks colors lobo bugs clue dig chess janggi baduk yut flick thief nope line pirate mancala star trek slap sea seq gostop blackjack holdem indian seotda hula domino'.split():
        s = reset(); R.seed(4)
        _die = globals().get('_die', {}); import kit; kit._die.clear()
        try: globals()[i]()
        except Exception as e: import traceback; traceback.print_exc(); print('장면 실패', i); continue
        s.render.resolution_x = int(w); s.render.resolution_y = int(int(w) * 1.3672); s.cycles.samples = int(spp); s.cycles.volume_step_rate = 4 if hasattr(s.cycles, 'volume_step_rate') else 1
        s.render.image_settings.file_format = 'PNG'; s.render.filepath = f'{out}/{i}.png'; bpy.ops.render.render(write_still=True)
