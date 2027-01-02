"""판 위에 놓는 3D 말을 가볍게 줄여 한 파일로 내보낸다. #ff00ff 재질은 플레이어 색으로 칠한다."""
import sys, json, base64
import numpy as np
from kit import *
from gear import *
from people import *
T = '#ff00ff'
def pine(x, y, h, c='#2f7a3a'):
    t, g = mat('#6a4424', .9), mat(c, .85); cyl(.05 * h * 2, .3 * h, t, (x, y, .12 * h), bev=0, seg=8); R = random.Random(int(x * 99 + y * 31))
    for k in range(4):
        r, z = (.34 - k * .075) * h, (.22 + k * .2) * h; n = 11; surf(lambda u, v: Vector((x + math.sin(u * TAU) * r * v * (1 + .16 * math.cos(u * TAU * n) * v), y + math.cos(u * TAU) * r * v * (1 + .16 * math.cos(u * TAU * n) * v), z + .3 * h * (1 - v) - .05 * h * v * v + .02 * math.cos(u * TAU * n) * v)), 33, 3, g, 0, True, 0)
def oak(x, y, h, c='#4a9a3a'): t, g = mat('#7a5230', .9), mat(c, .9); R = random.Random(int(x * 77 + y * 13)); cyl(.045, .4 * h, t, (x, y, .2 * h), r2=.03, bev=0, seg=8); clay([ball(R.uniform(.15, .2) * h, g, (x + R.uniform(-.13, .13) * h, y + R.uniform(-.13, .13) * h, (.55 + R.uniform(-.1, .2)) * h)) for _ in range(9)], g, .035, 1)
def forest(): [(pine if k % 3 else oak)(x, y, h, c) for k, (x, y, h, c) in enumerate(((-.5, -.3, .6, '#4a9a3a'), (-.1, -.62, .72, '#2a7038'), (.35, -.45, .66, '#35803c'), (.62, -.08, .55, '#5aa840'), (-.68, .12, .6, '#2f7a3a'), (0, -.22, .58, '#2a7038'), (-.36, .02, .5, '#4a9a3a'), (.36, -.06, .5, '#2f7a3a')))]
def quarry():
    m = mat('#b0603a', .95); clay([ball(.34, m, (-.3, -.5, .04), (1.3, .9, .8)), ball(.3, m, (.32, -.52, .0), (1.2, .9, .7)), ball(.2, m, (-.68, -.1, 0), (1, 1, .7))], m, .05, 2); new(bricks, loc=(.3, -.12, .0), s=.3); new(bricks, loc=(-.42, -.02, .0), rot=(0, 0, 24), s=.24)
def pasture(): [new(woolly, loc=l, rot=(0, 0, r), s=s) for l, r, s in (((-.4, -.42, 0), 20, .26), ((.36, -.5, 0), 160, .24), ((.1, -.12, 0), -10, .22))]; w = mat('#c89a64', .8); [cyl(.02, .2, w, (-.72 + k * .24, -.76 + abs(k - 3) * .06 , .1), bev=0, seg=6) for k in range(1, 6)]; [tube([(-.72 + k * .24, -.76 + abs(k - 3) * .06, z) for k in range(1, 6)], .012, w, n=1) for z in (.09, .16)]
def field():
    g = mat('#e8b030', .8); s = mat('#c88a28', .9)
    for i in range(-4, 5):
        for j in range(-6, 1):
            x, y = i * .17, j * .125 + .02 * (i % 2)
            if abs(x) + abs(y) * .55 > .82 or (abs(x) < .3 and y > -.1): continue
            ball(.055, g, (x, y, .27 + .02 * math.sin(i * 3 + j)), (.6, .6, 1.7)); cyl(.012, .24, s, (x, y, .11), bev=0, seg=5)
def mountains():
    r, w = mat('#8088948'[:7], .9), mat('#ffffff', .6); Q = random.Random(4)
    for x, y, h, b in ((-.3, -.38, .8, .42), (.32, -.45, .68, .4), (.0, -.62, .55, .34), (-.64, -.12, .42, .26), (.62, -.08, .4, .26)):
        f = lambda u, v, up=1.0: (lambda q: Vector((x + math.sin(u * TAU) * b * v * q, y + math.cos(u * TAU) * b * v * q, h * (1 - v ** .85))))(1 + .22 * math.sin(u * 5 * TAU + x * 9) * v ** .5 + .08 * math.sin(u * 11 * TAU)); surf(f, 22, 6, r, 0, True, 0); surf(lambda u, v: (lambda p: Vector((x + (p.x - x) * 1.06, y + (p.y - y) * 1.06, p.z + .012)))(f(u, v * (.42 + .09 * math.sin(u * TAU * 6)))), 22, 3, w, 0, True, 0)
def desert():
    s, g = mat('#ecd08a', .95), mat('#4a9a4a', .7); clay([ball(.4, s, (-.35, -.4, -.02), (1.3, .8, .4)), ball(.35, s, (.4, -.5, -.04), (1.2, .8, .4))], s, .05, 2)
    for x, y, h in ((.2, -.35, .5), (-.5, -.15, .36)): tube([(x, y, 0), (x, y, h)], .06, g); tube([(x, y, h * .4), (x + .15, y, h * .42), (x + .16, y, h * .8)], .042, g); tube([(x, y, h * .55), (x - .13, y, h * .57), (x - .14, y, h * .85)], .038, g)
def town(big):
    w, r, k, d = mat('#fff0d4', .7), mat(T, .5), mat('#4a6a88', .2), mat('#7a4a28', .6)
    box(.38, .34, .24, w, (0, 0, .12), r=.01, seg=1); prism([(-.25, 0), (.25, 0), (0, .2)], .4, r, (0, 0, .23), r=.012); box(.07, .07, .16, mat('#a85a3a', .8), (.1, .06, .4), r=0); box(.09, .02, .15, d, (0, -.17, .08), r=0); [box(.07, .02, .08, k, (x, -.17, .15), r=0) for x in (-.12, .12)]
    if big: box(.26, .28, .52, w, (.31, 0, .26), r=.01, seg=1); box(.3, .32, .03, w, (.31, 0, .5), r=0); lathe([(.21, 0), (.0, .26)], r, (.31, 0, .52), (0, 0, 45), seg=4); [box(.06, .02, .09, k, (.31 + x, -.14, z), r=0) for x in (-.06, .06) for z in (.18, .36)]; cyl(.008, .16, d, (.31, 0, .83), bev=0, seg=6); prism([(0, 0), (.13, -.03), (0, -.07)], .01, r, (.315, 0, .91), r=0)
def tint(fn):
    def f():
        fn()
        for m in D.materials:
            if m.use_nodes and 'Principled BSDF' in m.node_tree.nodes:
                c = m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value
                if tuple(round(x, 3) for x in c[:3]) == tuple(round(x, 3) for x in rgb('#123456')[:3]): c[0], c[1], c[2] = 1, 0, 1
    return f
def knightfig(): P_knight()
def skullfig(): skull()
def rosefig(): new(rose, s=1.0)
def meeple():
    from things import prism
    p = [(0, 2.0), (.2, 1.95), (.33, 1.8), (.34, 1.62), (.26, 1.44), (.62, 1.26), (.94, 1.06), (.96, .88), (.82, .78), (.46, .8), (.4, .76), (.62, .3), (.72, .06), (.66, 0), (.22, 0), (.14, .06), (0, .34)]; q = smooth_pts([(x, 0, z) for x, z in p], 3); L_ = [(v.x, v.z) for v in q]; prism(L_ + [(-x, z) for x, z in L_[::-1][1:-1]], .5, mat('#ff00ff', .35), r=.07)
def tentfig():
    from more import tent; tent()
def flagfig(): cyl(.05, 1.7, mat('#e8dcc0', .5), (0, 0, .85), seg=12); ball(.09, gold(), (0, 0, 1.74)); surf(lambda u, v: Vector((.04 + u * 1.0, .1 * math.sin(u * 6) * u, 1.62 - v * .62 * (1 - u * .12))), 14, 5, mat('#ff00ff', .5), .03, False); cyl(.3, .08, mat('#8a8478', .8), (0, 0, .04), seg=20)
def keepfig():
    from tiles import keep; keep()
def chessman(k):
    e = model('chess_set', pick=lambda n: n.startswith(k)); mm = mat('#ff00ff', .3); hs = dict(pawn=.054, rook=.061, knight=.075, bishop=.086, queen=.091, king=.095); e.scale = (1, 1, 1); bpy.context.view_layer.update()
    ms = [o for o in D.objects if o.type == 'MESH']; h = max((o.matrix_world @ Vector(c)).z for o in ms for c in o.bound_box); e.scale = (hs[k.split('_')[1]] * 13.8 / h,) * 3
    for o in ms: o.data.materials.clear(); o.data.materials.append(mm)
OUT = dict(cm1=(lambda: chessman('piece_pawn_white_01'), 700), cm2=(lambda: chessman('piece_knight_white_01'), 1300), cm3=(lambda: chessman('piece_bishop_white_01'), 1100), cm4=(lambda: chessman('piece_rook_white_01'), 1200), cm5=(lambda: chessman('piece_queen_white'), 1300), cm6=(lambda: chessman('piece_king_white'), 1500),
    meeple=(meeple, 900), tent=(tentfig, 700), flag=(flagfig, 700), keep=(keepfig, 1900), robber=(robber, 6000), villa=(lambda: villa('#ff00ff'), 1500), building=(lambda: building('#ff00ff'), 2500), hotel=(lambda: hotel('#ff00ff'), 3500), woodpawn=(lambda: woodpawn('#ff00ff'), 1600), wagon=(wagon, 420),
    land0=(forest, 4500), land1=(quarry, 3500), land2=(pasture, 6000), land3=(field, 5000), land4=(mountains, 2500), land5=(desert, 2500), hut=(lambda: town(False), 900), city=(lambda: town(True), 1500),
    gem0=(lambda: facet(GEM[0], 0), 400), gem1=(lambda: facet(GEM[1], 1), 400), gem2=(lambda: facet(GEM[2], 2), 400), gem3=(lambda: facet(GEM[3], 3), 400), gem4=(lambda: facet(GEM[4], 4), 400), gold=(goldbar, 1800), **{f'ship{k}': (lambda k=k: __import__('sea').fleet(k), (2600, 2600, 2000, 900, 1400)[k]) for k in range(5)})
def hx(c): return '#' + ''.join('%02x' % max(0, min(255, round(255 * (12.92 * x if x <= .0031308 else 1.055 * x ** (1 / 2.4) - .055)))) for x in c[:3])
def pack(fn, budget):
    reset(); fn(); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); parts = {}; tris = 0; items = []
    for o in list(D.objects):
        if o.type not in ('MESH', 'CURVE') or o.name not in bpy.context.scene.objects: continue
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.calc_loop_triangles(); items.append((o, me)); tris += len(me.loop_triangles)
    for o, me in items:
        n = len(me.loop_triangles); q = min(1, budget / tris * (1.6 if n < 200 else 1))
        ob = D.objects.new('t', me); bpy.context.collection.objects.link(ob)
        if q < .95 and n > 40: md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = q
        bpy.context.view_layer.update(); e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); M = np.array(o.matrix_world); N = np.linalg.inv(M[:3, :3]).T
        v = np.array([x.co for x in e.vertices]).reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]; cn = np.array([x.vector for x in e.corner_normals]).reshape(-1, 3) @ N.T; cn /= np.maximum(1e-9, np.linalg.norm(cn, axis=1))[:, None]
        m = o.data.materials[0] if o.data.materials else None; b = m.node_tree.nodes['Principled BSDF'].inputs; key = (hx(b['Base Color'].default_value), round(b['Roughness'].default_value, 1), round(b['Metallic'].default_value, 1), 1 if b['Emission Strength'].default_value > .1 else 0); P = parts.setdefault(key, ([], {}, []))
        flip = np.linalg.det(M[:3, :3]) < 0
        for t in e.loop_triangles:
            L_ = t.loops if not flip else (t.loops[0], t.loops[2], t.loops[1])
            for l in L_:
                a = v[e.loops[l].vertex_index]; nn = np.round(cn[l] * 40).astype(int); k = (round(a[0], 3), round(a[1], 3), round(a[2], 3), *nn); i = P[1].get(k)
                if i is None: i = P[1][k] = len(P[0]); P[0].append((a[0], a[2], -a[1], cn[l][0], cn[l][2], -cn[l][1]))
                P[2].append(i)
    out = []; tot = 0
    for (c, r, mt, em), (vs, _, ix) in parts.items():
        a = np.array(vs, 'f4'); pos = np.round(a[:, :3] * 8000).clip(-32767, 32767).astype('<i2'); nr = np.round(a[:, 3:] * 127).astype('i1'); tot += len(ix) // 3
        out.append(dict(c=c, r=r, m=mt, e=em, p=base64.b64encode(pos.tobytes()).decode(), n=base64.b64encode(nr.tobytes()).decode(), i=base64.b64encode(np.array(ix, '<u2').tobytes()).decode())); assert len(vs) < 65536
    return out, tot
if __name__ == '__main__':
    res = {}
    for k, (fn, b) in OUT.items():
        if len(sys.argv) > 2 and k not in sys.argv[2:]: continue
        res[k], t = pack(fn, b); print('MESH', k, t, sum(len(x['p']) + len(x['n']) + len(x['i']) for x in res[k]) // 1024, 'KB', [x['c'] for x in res[k]])
    json.dump(res, open(sys.argv[1], 'w'), separators=(',', ':'))
