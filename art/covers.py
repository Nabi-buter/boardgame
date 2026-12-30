"""표지 일러스트 렌더링: PH=… ART_FONT=… python covers.py <출력 폴더> <가로 픽셀> <샘플> [게임 id…]"""
import sys
from kit import *
from things import put, prism, M as gl, GO, WD, PC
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
    sky(color='#1a0f4a', strength=.5); cam((0, -11, 1.5), (0, 0, 1.35), 46); nb = plane(1, 1, mat('#000000')); D.objects.remove(nb)
    back(rays('#2a1870', '#1a0f50', 9, .55, 1.2, 1.4), 26, 60); w = mat('#ffffff', emit=3); [ball(R.uniform(.015, .05), w, (R.uniform(-7, 7), R.uniform(6, 14), R.uniform(-5, 10))) for _ in range(130)]
    import things; things.THINGS['ground'] = things.planet('#7a3fd8', '#ff8ac8'); put('ground', (0, 1.2, -15.0), (0, 0, 40), 7.2)
    for x, y, z, c, s, r in ((-1.75, -.9, -1.28, '#ff5a8a', .72, 14), (-.55, -1.3, -.98, '#ffc42e', .95, 4), (.75, -1.25, -1.0, '#3a9af0', .82, -5), (1.85, -.8, -1.32, '#9a5af0', .66, -14)):
        e = D.objects.new('dm', None); bpy.context.collection.objects.link(e); h = put('hut', (0, .1, .1), (0, 0, 10), .42); d = ball(.62, mat('#ffffff', .02, trans=1, ior=1.05), (0, 0, .12), (1, 1, 1.05)); b = cyl(.68, .2, gl(c, .2, 1), (0, 0, .05), bev=.05)
        for o in (h, d, b): o.parent = e
        e.location = (x, y, z); e.scale = (s,) * 3; e.rotation_euler = (0, math.radians(-r), 0)
    put('rocket', (1.0, -1.4, .55), (0, 30, 0), 1.0); put('planet3', (-1.75, 2.5, .75), (0, 0, 0), .95); put('planet5', (2.6, 4, 2.6), (0, 0, 0), .42); put('planet2', (-2.9, 5, 3.9), (0, 0, 0), .6)
    for i in range(16): coin((R.uniform(-2.4, 2.4), R.uniform(-3, 1), R.uniform(-.2, 2.3)), (R.uniform(0, 360), R.uniform(0, 360), 0), .17)
    light('AREA', (-5, -6, 6), 900, '#fff0d8', 3, (0, 0, 0)); light('AREA', (5, 2, 1), 700, '#ff6ac8', 3, (0, 0, 0)); light('AREA', (0, -6, -4), 200, '#6a8aff', 4, (0, 0, 0))
def runs():
    sky('studio_small_09', .8, 60, '#12a0a8'); cam((0, -10.5, 1.4), (0, 0, .9), 46); back(rays('#1cb4b8', '#0b8a98', 13, .85, 0, -.6), 13, 34)
    C = ['#d8281c', '#1c55c8', '#1a1e2c', '#f08a10']
    for i in range(5): a = (i - 2) * 11; tile([5, 6, 7, 8, 9][i], C[0], (math.sin(math.radians(a)) * 5.0, -1.2 - abs(i - 2) * .1, -5.1 + math.cos(math.radians(a)) * 4.5), (-8, a, 0), 1.02)
    for i, c in enumerate((1, 2, 3)): tile(11, C[c], (-1.25 + i * 1.25, .5, .95 + (i == 1) * .22), (-6, (i - 1) * 9, 0), 1.0)
    e = tile('', C[0], (2.2, -1.6, .55), (-10, 22, 14), .8); q = put('star', (0, -.16, -.5), (0, 0, 0), .34); q.parent = e
    for i in range(12): tile(R.randrange(1, 14), R.choice(C), (R.choice((-1, 1)) * R.uniform(1.6, 3.6), R.uniform(1.5, 5), R.uniform(-2, 4)), [R.uniform(-40, 40) for _ in range(3)], .7)
    light('AREA', (-4, -6, 6), 600, '#fff4e0', 3); light('AREA', (5, 1, 0), 300, '#8affe8', 3)
def mutiny():
    sky(color='#0e1a48', strength=.6); cam((0, -10, 1.7), (0, 0, 1.55), 45); m = mat('#0a2a5a', .08, coat=1); ball(1.9, mat('#ffeeb8', .8, emit=1.3), (.9, 14, 3.1)); o = obj(D.meshes.new('sea'), m); oc = o.modifiers.new('o', 'OCEAN'); oc.geometry_mode = 'GENERATE'; oc.repeat_x = oc.repeat_y = 3; oc.spatial_size = 18; oc.resolution = oc.viewport_resolution = 16; oc.wave_scale = .8; oc.choppiness = 1.2; oc.wind_velocity = 8; o.location = (0, 12, -1.5)
    model('dutch_ship_large_01', (-1.4, 11, -1.7), (0, 3, 55), 7.2); w = mat('#ffffff', emit=3); [ball(R.uniform(.015, .035), w, (R.uniform(-7, 7), 15, R.uniform(1, 9))) for _ in range(70)]
    deck = mat(tex='dark_wood', scale=.5, tint='#a8683a'); [box(.62, 7, .2, deck, (-3 + i * .64, 1, -1.35), r=.03) for i in range(10)]
    put('rebel', (-1.45, -.3, -1.25), (0, 0, 14), .98); put('ghost', (1.5, .1, -1.2), (0, 0, -14), 1.02); q = put('rebel', (0, -1.2, -1.2), (0, 0, 0), 1.12); h = put('captain', (0, -1.25, .05), (4, 0, 0), .98)
    for s in (-1, 1): put('sword', (s * 1.15, -2.0, -1.25), (0, s * 12 - (0 if s > 0 else 70), 0), .95)
    put('chest', (-2.3, 1.4, -1.25), (0, 0, 20), .9); put('cannon', (2.5, 1.6, -1.25), (0, 0, -20), .85)
    light('AREA', (-4, -6, 5), 620, '#ffc88a', 2, (0, 0, 0)); light('AREA', (4, 4, 5), 700, '#6a9aff', 3, (0, 0, .5)); light('POINT', (0, -3, .2), 60, '#ff8a3a', .4)
def hexa(x, y, c, h=.35, r=.97): return cyl(r, h, mat(c, .75, noise=7), (x, y, h / 2), (0, 0, 30), bev=.07, seg=6)
def isle():
    sky('kloofendal_48d_partly_cloudy_puresky', .9, 30, '#8adcf0'); cam((0, -11, 7.0), (0, .8, 1.75), 44); sea = plane(60, 60, mat('#1ea4c8', .06, coat=1, noise=2), (0, 0, 0)); ball(4.3, mat('#f8e0a0', .9, noise=9), (0, 0, -.12), (1.02, 1, .06))
    K = [('#2f9a4a', 'tree'), ('#d8743a', 'clay'), ('#58b8e8', 'dew'), ('#e8c23a', 'sprout'), ('#9aa4b4', 'rock')]; H = [(q, r) for r in range(-2, 3) for q in range(-2, 3) if abs(q + r) <= 2]
    for i, (q, r) in enumerate(H):
        x, y = 1.74 * (q + r / 2) * .92, -1.5 * r * .92; c, t = K[(i * 7 + 3) % 5]; hexa(x, y, c, .4, .9)
        if (q, r) in ((0, 1), (-1, 1), (0, 0)): continue
        for k in range(3 if t in ('tree', 'sprout') else 1): a = k * 2.1 + i; put(t, (x + math.cos(a) * .38 * (t in ('tree', 'sprout')), y + math.sin(a) * .38 * (t in ('tree', 'sprout')), .38), (0, 0, R.uniform(-25, 25)), .42 if t in ('tree', 'sprout') else .55)
    put('hut', (-.95, -1.55, .4), (0, 0, 14), .72); put('hut', (.75, -.55, .4), (0, 0, -16), .62); put('mole', (.75, -2.15, .1), (0, 0, -8), .78)
    for i in range(5): box(.42, .15, .1, mat('#a86a34', .7), (-.6 + i * .27, -1.5 + i * .16, .45), (0, 0, 70), .03)
    for x, y, z in ((-3.6, 9, 3.2), (3.4, 10, 4.2)): [ball(1, mat('#ffffff', .9, emit=.2), (x + k * .9, y, z + (k == 1) * .3), (1, .6, .65)) for k in range(3)]
    light('SUN', (-5, -5, 8), 3.6, '#fff0cc', 4)
def potion():
    sky(color='#2a1048', strength=.6); cam((0, -10, 1.9), (0, 0, 1.45), 45); plane(20, 14, mat(tex='dark_wood', scale=.4), (0, 0, -1)); plane(30, 16, mat('#4a1f78', .9, noise=2), (0, 5, 3), (90, 0, 0))
    k = lathe([(0, -.95), (.9, -.9), (1.5, -.2), (1.42, .45), (1.25, .62), (1.42, .78), (1.36, .86), (1.15, .66), (1.3, .4), (0, .4)], mat('#2a2c3c', .3, .7, coat=.5), (0, .3, 0)); cyl(1.27, .1, mat('#4af0a0', .1, coat=1, emit=.9), (0, .3, .52)); G = mat('#7affc0', .1, coat=1, emit=.7)
    for i in range(16): ball(R.uniform(.06, .2), G, (R.uniform(-.9, .9), R.uniform(-.4, .9), .6 + R.uniform(0, 1.5) ** 1.3))
    for i, (x, y, s) in enumerate(((-1.75, -1.2, .82), (1.75, -1.2, .82), (-2.3, 1.2, .8), (2.3, 1.2, .8), (0, -2.0, .82))): put(f'potion{i}', (x, y, -1), (0, 0, 0), s)
    for n, x, y, s in (('mushroom', -.88, -2.1, .5), ('flower', .95, -2.2, .48), ('herb', 2.4, -1.7, .5), ('moondust', -2.45, -1.9, .5)): put(n, (x, y, -1), (0, 0, x * 8), s)
    for x in (-2.2, 2.2): box(1.7, .9, .12, WD(), (x, 3.6, 2.0)); [put(f'potion{(i + (x > 0) * 2) % 5}', (x - .5 + i * .52, 3.5, 2.05), s=.3) for i in range(3)]
    light('AREA', (-4, -6, 6), 560, '#ffd8b0', 2); light('POINT', (0, .3, 1.6), 130, '#5affb0', .5); light('AREA', (5, 2, 4), 380, '#c86aff', 3)
def rail():
    sky('kloofendal_48d_partly_cloudy_puresky', .85, 60, '#ffd9a0'); cam((0, -10.5, 3.0), (0, .4, 1.85), 45); back(rays('#fff0c8', '#ffd890', 12, 2.6, .4, .4), 34, 80)
    for x, y, z, r, c in ((-4, 14, -3, 6, '#3a9a8a'), (4.5, 16, -3, 6.6, '#2f8a7a'), (0, 20, -2, 7, '#5ab8a0'), (0, 3, -9.2, 9.0, '#7ac04a')): ball(r, mat(c, .9, noise=1.5), (x, y, z), (1.2, 1, 1))
    P = [Vector((-.35, -4.5, -.02)), Vector((-.3, -1.5, -.04)), Vector((.25, 1.2, -.12)), Vector((1.7, 3.6, -.5)), Vector((3.6, 5.2, -1.1))]; q = smooth_pts([tuple(p) for p in P], 9); st = mat('#c8d0dc', .2, 1)
    for i in range(len(q) - 1):
        d = (q[i + 1] - q[i]).normalized(); a = math.degrees(math.atan2(d.y, d.x)); box(.17, 1.7, .1, WD(), q[i] + Vector((0, 0, .02)), (0, 0, a), .03)
    for s in (-1, 1): tube([tuple(p + Vector((s * .52, 0, .13)) + Vector(((0, 0, 0)))) for p in P], .055, st)
    put('train', (-.32, -1.7, .14), (0, 0, 3), 1.28)
    for i, c in enumerate(('#1c55c8', '#f5b21c')): e = box(1.35, 2.1, 1.25, gl(c, .2, 1), (.02 + i * 1.25, 1.15 + i * 2.1, .85 - i * .22), (0, 0, -16 - i * 22), .12); w = box(1.38, 1.5, .4, mat('#cdeeff', .1, coat=1), (0, 0, .2), r=.03); w.parent = e; t = box(1.5, 2.25, .14, gl('#262c3c'), (0, 0, .68), r=.05); t.parent = e
    for i in range(9): ball(.26 + i * .1, mat('#ffffff', .9, sss=.3, emit=.2), (-.3 + i * .3 + R.uniform(-.1, .1), -2.0 + i * .45, 2.7 + i * .2))
    for i in range(18): x = R.choice((-1, 1)) * R.uniform(1.6, 4.4); y = R.uniform(-1, 7); put('tree', (x, y, -.25 - (x * x) * .05), s=R.uniform(.5, .85))
    put('hut', (-2.2, .6, -.3), (0, 0, 16), .75); light('SUN', (-6, -5, 7), 3.6, '#ffe2b0', 4)
def herd():
    sky('kloofendal_48d_partly_cloudy_puresky', .95, 20, '#7cc8f8'); cam((0, -10, 3.6), (0, 0, 1.3), 45); ball(12, mat('#6cc044', .95, noise=3), (0, 3, -12.7)); ball(9, mat('#4aa03c', .95, noise=2), (6, 16, -8)); ball(9, mat('#58b044', .95, noise=2), (-7, 18, -8))
    for x, y, s, r in ((-1.75, .9, .85, 12), (1.75, 1.0, .85, -14), (.05, 1.9, .82, 4), (-.95, -.9, 1.02, 8), (2.75, 3.2, .72, -8), (-2.9, 3.3, .72, 10), (-1.2, 4, .7, 0), (1.3, 4.2, .7, 0)): put('sheep', (x, y, -.95 - (x * x + max(0, y - 1) ** 2) * .035), (R.uniform(-8, 2), 0, r), s)
    import things; old = things.THINGS['sheep']; things.THINGS['bl'] = lambda: things.sheep('#3a3444', '#ffd8b0'); put('bl', (1.0, -1.3, -.98), (-6, 0, -10), 1.08)
    for i, (n, x, z, r) in enumerate(((6, -2.0, 2.5, -16), (55, 2.0, 2.4, 14))): pass
    for x in range(-4, 5): put('fence', (x * 1.3, 5.6, -1.4 - abs(x) * .08), s=.62)
    for x, y, z in ((-3, 12, 4.4), (3.6, 13, 5.4), (.5, 15, 3.6)): [ball(1, mat('#ffffff', .9, emit=.25), (x + k * .9, y, z + (k == 1) * .35), (1, .6, .7)) for k in range(3)]
    f = [mat(c, .5) for c in ('#ffffff', '#ffd23a', '#ff8ab8')]; [ball(.055, f[i % 3], (R.uniform(-2.6, 2.6), R.uniform(-3.4, -1.6), -.72 + R.uniform(-.1, .02))) for i in range(40)]
    light('SUN', (-5, -6, 8), 3.3, '#fff0d0', 4)
def vault():
    sky(color='#16203c', strength=.55); cam((-.3, -10.5, 1.7), (0, 0, 1.35), 45); st, dk = mat('#8a98b0', .28, .85), mat('#3a465e', .35, .8); plane(24, 18, mat('#2a3450', .25, coat=.6), (0, 0, -1.15)); plane(30, 18, mat('#28324e', .7, noise=2), (0, 5.2, 3), (90, 0, 0))
    y = 2.6; cyl(2.35, .7, st, (0, y, 1.1), (90, 0, 0), bev=.1); lathe([(1.75, -.1), (2.1, -.1), (2.1, .1), (1.75, .1), (1.75, -.1)], dk, (0, y - .38, 1.1), (90, 0, 0)); [ball(.12, GO(), (math.cos(a) * 2.22, y - .36, 1.1 + math.sin(a) * 2.22)) for a in [k * math.tau / 16 for k in range(16)]]
    lathe([(.75, -.09), (.93, -.09), (.93, .09), (.75, .09), (.75, -.09)], GO(), (0, y - .8, 1.1), (90, 0, 0)); [cyl(.075, 1.75, GO(), (0, y - .8, 1.1), (0, k * 60, 0)) for k in range(3)]; cyl(.27, .3, GO(), (0, y - .8, 1.1), (90, 0, 0))
    N, W = mat('#16244e', .16, coat=1), mat('#fffaec', .16, coat=1, sss=.2)
    for i, (n, b) in enumerate((('2', 1), ('?', 0), ('7', 0), ('?', 1), ('11', 0))): a = (i - 2) * .97; e = box(.94, .36, 1.42, N if b else W, (a, -1.5 + abs(i - 2) * .22, -.4), (0, 0, (i - 2) * -7), .09); t = text(n, .82, mat('#ffffff' if b else '#16244e', .2, emit=.1), (0, -.185, .02), (90, 0, 0), .012, .004); t.parent = e
    put('goldbar', (-2.4, .6, -1.15), (0, 0, 16), .75); put('lock', (2.3, .2, -1.15), (0, 0, -16), .85); [coin((R.uniform(-2.8, 2.8), R.uniform(-.8, 1.4), -1.1 + R.uniform(0, .06)), (R.uniform(-12, 12), 0, 0), .19) for _ in range(34)]
    light('SPOT', (-3.5, -6, 7), 7000, '#ffe0a8', .6, (0, 1, .3), 55, .8); light('AREA', (5, 0, 4), 420, '#5a9aff', 3)
def pearl():
    sky(color='#0f5ac0', strength=.75); cam((0, -10, 1.8), (0, 0, 1.4), 45); back(rays('#2f9af0', '#1058c8', 10, .9, -.6, 4.5), 16, 44); plane(30, 14, mat('#f0dca8', .9, noise=4), (0, 1, -1.05)); put('octopus', (0, .5, -.75), (0, 0, 0), 1.72)
    put('pearl', (-1.65, -1.6, -1.05), (0, 0, 16), .9); put('pearl', (1.7, -1.5, -1.05), (0, 0, -16), .9); put('shell', (0, -2.2, -1.25), (-14, 0, 0), .85); put('shell', (2.7, .8, -1.2), (-8, 0, -20), .9); put('shell', (-2.8, .9, -1.2), (-8, 0, 20), .9)
    p = mat('#fff6f2', .08, coat=1, sss=.3); [ball(R.uniform(.1, .2), p, (R.uniform(-2.7, 2.7), R.uniform(-2.8, -.8), -.92)) for _ in range(16)]
    for x, c, h in ((-3.0, '#ff6a8a', 2.6), (3.1, '#ffb03a', 2.9), (-2.3, '#3ad8a8', 1.9), (2.5, '#8a6aff', 2.0)): [tube([(x, 3, -1), (x + s * .3, 3, .2), (x + s * .55, 3, h * .5 + abs(s) * -.3 + .4)], .17, mat(c, .5, sss=.2), [1.2, 1, .6]) for s in (-1, 0, 1)]
    b = mat('#e0f6ff', .02, trans=.9, ior=1.1, coat=1); [ball(R.uniform(.06, .2), b, (R.uniform(-2.6, 2.6), R.uniform(-2, 2), R.uniform(.6, 4.6))) for _ in range(26)]
    light('AREA', (-3, -6, 6), 640, '#fff4e0', 3); light('AREA', (0, 4, 8), 900, '#a0e0ff', 4, (0, 0, 0)); light('AREA', (5, -2, 0), 200, '#ff8ad0', 3)
def snack():
    sky('studio_small_09', .8, 40, '#e8301c'); cam((0, -9.4, 6.4), (0, .75, .55), 45); plane(26, 26, mat('#ffc42e', .4, coat=.4), (0, 0, 0)); [box(1.0, 26, .02, mat('#ffffff', .4, coat=.4), (x * 2.0, 0, .005), r=0) for x in range(-6, 7)]
    pl = lambda x, y, r, c='#ffffff': lathe([(0, .02), (r * .6, .02), (r, .16), (r * 1.02, .2), (r * .96, .2), (r * .6, .08), (0, .08)], gl(c, .15, 1), (x, y, 0))
    put('tteok', (0, -1.0, 0), (0, 0, 0), 1.38); pl(-2.05, .55, 1.05); put('gimbap', (-2.05, .65, .12), (-14, 0, 14), .78); pl(2.05, .5, 1.05, '#4ad0c0'); put('fry', (2.05, .6, .12), (-22, 0, -10), .92); pl(-1.05, 2.5, 1.0, '#ff8ab0'); put('mandu', (-1.05, 2.4, .12), (0, 0, 8), .78); pl(1.25, 2.55, 1.0); put('sundae', (1.25, 2.6, .12), (-14, 0, -8), .76)
    put('sikhye', (-1.85, -1.85, 0), (0, 0, 0), .78); put('cheese', (1.95, -1.75, 0), (0, 0, -16), .6); [cyl(.05, 3.0, WD(), (2.65 + k * .2, -.6, .08), (84, 0, 16), r2=.035) for k in range(2)]
    [ball(R.uniform(.14, .3), mat('#ffffff', .9, sss=.4, emit=.25, trans=.3), (R.uniform(-.8, .8), -.5 + R.uniform(0, .8), 2.2 + i * .16)) for i in range(5)]
    light('AREA', (-4, -5, 8), 900, '#fff0d8', 3); light('AREA', (5, 3, 6), 420, '#ffd0a0', 3)
def mine():
    sky(color='#4a2a18', strength=.6); cam((0, -10, 2.3), (0, 0, 1.25), 45); rk = [mat(c, .85, noise=3) for c in ('#5a3a26', '#6a4630', '#482c1c')]; plane(24, 16, mat('#6a4428', .9, noise=2), (0, 0, -1.05))
    for i in range(46):
        a = math.radians(R.uniform(-8, 188)); r = R.uniform(3.3, 4.6); o = obj(bm_mesh(lambda B, b: B.ops.create_icosphere(b, subdivisions=1, radius=1.1)), rk[i % 3], (math.cos(a) * r, R.uniform(.5, 6), .6 + math.sin(a) * r * 1.08), [R.uniform(0, 360) for _ in range(3)], 1, False); bevel(o, .08)
    [box(.34, .34, 5.6, WD(), (s * 2.35, 2.2, 1.3)) for s in (-1, 1)]; box(5.4, .4, .4, WD(), (0, 2.2, 3.35)); ball(3, mat('#ffb84a', .8, emit=.35), (0, 11, 1.5))
    for x, y, z, r in ((-.75, 1.2, -1.05, 4), (.8, 1.25, -1.05, -5), (0, 1.35, .05, 0), (-2.0, 1.5, -1.05, 12)): put('goldbar', (x, y, z), (0, 0, r), 1.0)
    put('pickaxe', (1.65, -.7, -1.0), (0, 0, -20), 1.25); red, blu = mat('#d8281c', .2, coat=.8), mat('#1c55c8', .2, coat=.8); w = mat('#fffaf0', .3)
    die(1.15, (-1.25, -1.25, -.45), (8, 0, 28)); die(1.05, (.2, -1.75, -.5), (90, 0, -24), red, w); die(.95, (1.35, -2.0, -.55), (0, 90, 18), blu, w); model('Lantern_01', (-2.35, -.3, -1.05), (0, 0, 20), 1.9)
    [ball(.1 * R.uniform(.5, 1.6), GO(), (R.uniform(-2.6, 2.6), R.uniform(-2.8, .6), -.98)) for _ in range(50)]
    light('POINT', (-2.35, -.6, .1), 170, '#ffa03a', .2); light('AREA', (-3, -6, 6), 560, '#ffe0a8', 2); light('AREA', (0, 7, 5), 700, '#ffb04a', 3, (0, 0, .5)); light('AREA', (5, -2, 3), 160, '#7aa0ff', 3)
def fence():
    sky('kloofendal_48d_partly_cloudy_puresky', .95, 30, '#a8e4f8'); cam((0, -10.2, 4.0), (0, .6, 1.2), 45)
    for x in range(-5, 6):
        for y in range(-4, 12): box(.97, .97, .5, mat(('#7cc850', '#94d862')[(x + y) % 2], .9, noise=4), (x, y, -.75), r=.07)
    put('rabbit', (-1.25, -1.5, -.5), (0, 0, 10), .98); import things; things.THINGS['rb'] = lambda: things.rabbit('#c88a5a'); put('rb', (1.45, -.4, -.5), (0, 0, -14), .98); things.THINGS['rg'] = lambda: things.rabbit('#b8b4c8'); put('rg', (-2.5, 2.4, -.5), (0, 0, 14), .85)
    for x, y, r, s in ((.1, .9, 0, .85), (2.6, 1.5, 0, .85), (-1.4, 1.5, 90, .85), (1.2, 3, 0, .8), (-1.0, 4.4, 0, .8), (3.0, 4.4, 90, .8)): put('fence', (x, y, -.5), (0, 0, r), s)
    for x in range(-4, 5): [put('carrot', (x * .85 + (k % 2) * .4, 6.6 + k * .9, -.85), s=.75) for k in range(2)]
    put('carrot', (.1, -2.6, -.5), (0, 0, 0), .8)
    for x, z in ((-3, 5.2), (3.2, 6.0)): [ball(1, mat('#ffffff', .9, emit=.25), (x + k * .9, 16, z + (k == 1) * .35), (1, .6, .7)) for k in range(3)]
    light('SUN', (-5, -6, 8), 3.4, '#fff0d0', 4)

if __name__ == '__main__':
    out, w, spp, *ids = sys.argv[1:]; os.makedirs(out, exist_ok=True)
    for i in ids or 'yacht liar onecard snakes omok connect4 reversi tour runs mutiny isle potion rail herd vault pearl snack mine fence'.split():
        s = reset(); R.seed(4)
        _die = globals().get('_die', {}); import kit; kit._die.clear()
        try: globals()[i]()
        except Exception as e: import traceback; traceback.print_exc(); print('장면 실패', i); continue
        s.render.resolution_x = int(w); s.render.resolution_y = int(int(w) * 1.3672); s.cycles.samples = int(spp); s.cycles.volume_step_rate = 4 if hasattr(s.cycles, 'volume_step_rate') else 1
        s.render.image_settings.file_format = 'PNG'; s.render.filepath = f'{out}/{i}.png'; bpy.ops.render.render(write_still=True)
