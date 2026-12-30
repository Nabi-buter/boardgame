"""상자 로고: PH=… ART_FONT=… python titles.py <출력 폴더>. <id>.png(표지용)와 <id>_1.png(책등용 한 줄)"""
import sys
from kit import *
# id: (표지용 줄, 책등용, 윗색, 아랫색, 테두리, 바깥 테두리)
T = {
 'yacht': (['요트', '다이스'], '요트 다이스', '#ffffff', '#ffd77a', '#0b2f6b', '#f5b21c'), 'liar': (['라이어', '다이스'], '라이어 다이스', '#ffe48a', '#f08a1c', '#2a0a3a', '#d8281c'),
 'onecard': (['원카드'], '원카드', '#ffffff', '#ffd23a', '#5a0808', '#12182a'), 'snakes': (['뱀과', '사다리'], '뱀과 사다리', '#fff27a', '#ffa21c', '#0f4a2a', '#ffffff'),
 'omok': (['오목'], '오목', '#ffffff', '#e8d4b0', '#0c0a08', '#c4261a'), 'connect4': (['사목'], '사목', '#ffe04a', '#ff9a14', '#0c2f86', '#ffffff'),
 'reversi': (['리버시'], '리버시', '#ffffff', '#b8f0d0', '#04140d', '#35c884'),
 'tour': (['은하', '부동산'], '은하 부동산', '#fff6c0', '#ffb02a', '#2a1470', '#ff5aa0'), 'runs': (['숫자', '잇기'], '숫자 잇기', '#ffffff', '#ffe27a', '#0a4a5a', '#ff5a3a'),
 'mutiny': (['달빛', '해적선'], '달빛 해적선', '#fff2c0', '#f0a52a', '#0a1430', '#c4261a'), 'isle': (['새싹 섬'], '새싹 섬', '#ffffff', '#d8ff8a', '#0f5a3a', '#ffc21e'),
 'potion': (['물약', '공방'], '물약 공방', '#ffe8ff', '#ff9ad8', '#3a0f5a', '#5af0c8'), 'rail': (['철길', '잇기'], '철길 잇기', '#fff4d0', '#ffb43a', '#5a1a10', '#1a7a6a'),
 'herd': (['양 떼', '몰이'], '양 떼 몰이', '#ffffff', '#e8f4ff', '#1a5a2a', '#ffd23a'), 'vault': (['비밀', '금고'], '비밀 금고', '#ffffff', '#b8d4f0', '#141c30', '#f0b030'),
 'pearl': (['진주와', '문어'], '진주와 문어', '#ffffff', '#ffc8e0', '#0a2f70', '#ff6a9a'), 'snack': (['분식', '한 상'], '분식 한 상', '#fff27a', '#ffb01c', '#a8180c', '#ffffff'),
 'mine': (['황금', '광산'], '황금 광산', '#ffe88a', '#f0981c', '#3a1a08', '#e4483b'), 'fence': (['토끼', '울타리'], '토끼 울타리', '#ffffff', '#ffd8e4', '#7a2a4a', '#5cc84c'),
 'bell': (['땡!', '과일종'], '땡! 과일종', '#ffffff', '#ffe27a', '#0a4a3a', '#ff5a4a'), 'letter': (['공주의', '편지'], '공주의 편지', '#ffffff', '#ffc8dc', '#5a1040', '#ffc83a'),
 'paper': (['색종이', '영토'], '색종이 영토', '#ffffff', '#ffe88a', '#a82a1c', '#2f7ae8'), 'mosaic': (['유리', '정원'], '유리 정원', '#ffffff', '#a8e4ff', '#0c2a5a', '#ffc42a'),
 'shapes': (['도형', '파티'], '도형 파티', '#fff27a', '#ff9a3a', '#1c1040', '#5ad8ff'), 'spot': (['번쩍', '찾기'], '번쩍 찾기', '#ffffff', '#ffe27a', '#a81c14', '#ffffff'),
 'ice': (['펭귄', '빙판'], '펭귄 빙판', '#ffffff', '#bfeaff', '#0c3a78', '#ff9a1c'), 'quest': (['숲속', '원정대'], '숲속 원정대', '#fff2c0', '#f0b04a', '#101c3a', '#4ab06a'),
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
