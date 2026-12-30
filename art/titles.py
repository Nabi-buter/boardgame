"""상자 로고: PH=… ART_FONT=… python titles.py <출력 폴더>. <id>.png(표지용)와 <id>_1.png(책등용 한 줄)"""
import sys
from kit import *
# id: (표지용 줄, 책등용, 윗색, 아랫색, 테두리, 바깥 테두리)
T = {
 'yacht': (['요트', '다이스'], '요트 다이스', '#ffffff', '#ffd77a', '#0b2f6b', '#f5b21c'), 'liar': (['라이어', '다이스'], '라이어 다이스', '#ffe48a', '#f08a1c', '#2a0a3a', '#d8281c'),
 'onecard': (['원카드'], '원카드', '#ffffff', '#ffd23a', '#5a0808', '#12182a'), 'snakes': (['뱀과', '사다리'], '뱀과 사다리', '#fff27a', '#ffa21c', '#0f4a2a', '#ffffff'),
 'omok': (['오목'], '오목', '#ffffff', '#e8d4b0', '#0c0a08', '#c4261a'), 'connect4': (['사목'], '사목', '#ffe04a', '#ff9a14', '#0c2f86', '#ffffff'),
 'reversi': (['리버시'], '리버시', '#ffffff', '#b8f0d0', '#04140d', '#35c884'), 'yut': (['윷놀이'], '윷놀이', '#fff2c8', '#ffb43a', '#8a1414', '#10182e'),
 'mafia': (['마피아'], '마피아', '#ff5a48', '#b00f12', '#0a0a10', '#d8c8a8'), 'oldmaid': (['도둑잡기'], '도둑잡기', '#ffffff', '#ffd23a', '#5a1a8a', '#ffffff'),
 'indian': (['인디언', '포커'], '인디언 포커', '#ffffff', '#ffe08a', '#7a1a0c', '#12182a'), 'chess': (['체스'], '체스', '#ffffff', '#c8b88a', '#0c1020', '#c89a3a'),
 'ludo': (['루도'], '루도', '#fff27a', '#ff9a1c', '#a3140f', '#ffffff'), 'mancala': (['만칼라'], '만칼라', '#fff0b8', '#f0a03a', '#4a1c08', '#2aa89a'),
 'domino': (['도미노'], '도미노', '#ffffff', '#ffe04a', '#0c1424', '#e0261a'), 'blackjack': (['블랙잭'], '블랙잭', '#fff0a8', '#d89a1c', '#0a0c10', '#c4261a'),
 'wordchain': (['끝말잇기'], '끝말잇기', '#ffffff', '#ffe9a0', '#c41a14', '#10182e'),
}
def face(a, b, h):
    m = mat(a, .25, coat=.8); n, l = m.node_tree.nodes, m.node_tree.links; c = n.new('ShaderNodeTexCoord'); s = n.new('ShaderNodeSeparateXYZ'); r = n.new('ShaderNodeMapRange'); x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'
    r.inputs[1].default_value = -h * .32; r.inputs[2].default_value = h * .28; x.inputs[6].default_value = rgb(b); x.inputs[7].default_value = rgb(a); l.new(c.outputs['Object'], s.inputs[0]); l.new(s.outputs[1], r.inputs[0]); l.new(r.outputs[0], x.inputs[0]); l.new(x.outputs[2], n['Principled BSDF'].inputs['Base Color']); return m
def outline(path, c, px):
    """렌더링한 글자 둘레에 두 겹 테두리와 아래로 떨어지는 두께를 그린다"""
    from PIL import ImageFilter, ImageChops
    im = Image.open(path).convert('RGBA'); a, b, d = round(px * .055), round(px * .035), round(px * .05); p = a + b + d + 4
    big = Image.new('RGBA', (im.width + 2 * p, im.height + 2 * p)); big.paste(im, (p, p)); al = big.split()[3]
    def grow(m, r):  # 둥글게 넓히기
        o = Image.new('L', m.size)
        for k in range(24): o = ImageChops.lighter(o, ImageChops.offset(m, round(r * math.cos(k * math.tau / 24)), round(r * math.sin(k * math.tau / 24))))
        return o
    def drop(m, n):
        o = m
        for k in range(1, n + 1): o = ImageChops.lighter(o, ImageChops.offset(m, 0, k))
        return o
    solid = lambda h, k=1: Image.new('RGBA', big.size, tuple(int(int(h[i:i + 2], 16) * k) for i in (1, 3, 5)) + (255,))
    g1 = grow(al, a); g1d = drop(g1, d); g2 = drop(grow(g1, b), d); out = Image.new('RGBA', big.size)
    out.paste(solid(c[3]), (0, 0), g2); out.paste(solid(c[2], .6), (0, 0), g1d); out.paste(solid(c[2]), (0, 0), g1); out.alpha_composite(big); out.save(path)
def make(lines, c, path, W, two):
    s = reset(); sky('studio_small_09', .75, 30); s.render.film_transparent = True; s.view_settings.exposure = .1
    z = 0; obs = []
    for i, t in enumerate(lines):
        size = 1.0 if len(lines) == 1 else (.82 if i == 0 and len(lines[0]) < len(lines[1]) else 1.0)
        o = text(t, size, face(c[0], c[1], size), (0, 0, z), (90, 0, 0), .05, .012); o.data.offset = -.017; o.data.space_character = 1.1; o.data.resolution_u = 8; obs.append(o)
        z -= 1.04
    bpy.context.view_layer.update(); P = [o.matrix_world @ Vector(b) for o in obs for b in o.bound_box]; x0, x1 = min(p.x for p in P), max(p.x for p in P); z0, z1 = min(p.z for p in P), max(p.z for p in P)
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2; w, h = (x1 - x0) + .02, (z1 - z0) + .02
    co = cam((cx, -20, cz), (cx, 0, cz), 50); co.data.type = 'ORTHO'; co.data.sensor_fit = 'HORIZONTAL'; co.data.ortho_scale = w
    light('AREA', (-3, -5, 5), 330, '#ffffff', 2, (cx, 0, cz)); s.render.resolution_x = W; s.render.resolution_y = round(W * h / w); s.cycles.samples = 16
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.filepath = path; bpy.ops.render.render(write_still=True); outline(path, c, W / w)
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
for k, (ls, one, *c) in T.items():
    if len(sys.argv) > 2 and k not in sys.argv[2:]: continue
    make(ls, c, f'{out}/{k}.png', 760, True); make([one], c, f'{out}/{k}_1.png', 560, False)
