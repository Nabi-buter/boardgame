"""상자 로고: PH=… ART_FONT=… python titles.py <출력 폴더>. <id>.png(표지용)와 <id>_1.png(책등용 한 줄)"""
import sys
from kit import *
# id: (표지용 줄, 책등용, 윗색, 아랫색, 테두리, 바깥 테두리)
T = { 'chess': (['체스'], '체스', '#ffffff', '#f0d8a0', '#0c1020', '#c89a3a'), 'janggi': (['장기'], '장기', '#fff6d8', '#ffc85a', '#06281a', '#d8281c'), 'baduk': (['바둑'], '바둑', '#ffffff', '#ffe2a0', '#2a1406', '#ffffff'),
 'yut': (['윷놀이'], '윷놀이', '#fff27a', '#ffa21c', '#7a100c', '#ffffff'), 'flick': (['알까기'], '알까기', '#ffffff', '#fff0a0', '#8a1c0c', '#12182a'), 'thief': (['도둑잡기'], '도둑잡기', '#ffffff', '#ffc8a0', '#2a0410', '#ffc83a'),

 'yacht': (['요트', '다이스'], '요트 다이스', '#ffffff', '#ffd77a', '#0b2f6b', '#f5b21c'), 'liar': (['라이어', '다이스'], '라이어 다이스', '#ffe48a', '#f08a1c', '#2a0a3a', '#d8281c'),
 'onecard': (['원카드'], '원카드', '#ffffff', '#ffd23a', '#5a0808', '#12182a'), 'snakes': (['뱀과', '사다리'], '뱀과 사다리', '#fff27a', '#ffa21c', '#0f4a2a', '#ffffff'),
 'omok': (['오목'], '오목', '#ffffff', '#e8d4b0', '#0c0a08', '#c4261a'), 'connect4': (['사목'], '사목', '#ffe04a', '#ff9a14', '#0c2f86', '#ffffff'),
 'reversi': (['리버시'], '리버시', '#ffffff', '#b8f0d0', '#04140d', '#35c884'),
 'tour': (['세계', '한 바퀴'], '세계 한 바퀴', '#ffffff', '#fff0a0', '#12407a', '#ff5a3a'), 'runs': (['숫자', '잇기'], '숫자 잇기', '#ffffff', '#ffe27a', '#0a4a5a', '#ff5a3a'),
 'west': (['황야의', '결투'], '황야의 결투', '#fff2c8', '#ffb03a', '#3a1408', '#c4261a'), 'isle': (['개척자의', '섬'], '개척자의 섬', '#ffffff', '#ffe27a', '#7a2a10', '#ffb01e'),
 'gems': (['보석', '상인'], '보석 상인', '#fff6d8', '#f0c04a', '#0c2a22', '#c89a3a'), 'rail': (['철길', '잇기'], '철길 잇기', '#fff4d0', '#ffb43a', '#5a1a10', '#1a7a6a'),
 'herd': (['황소', '줄 세우기'], '황소 줄 세우기', '#ffffff', '#ffe27a', '#4a0c08', '#ffb01e'), 'vault': (['비밀', '금고'], '비밀 금고', '#ffffff', '#b8d4f0', '#141c30', '#f0b030'),
 'pearl': (['장미와', '해골'], '장미와 해골', '#fff4e4', '#f0c8a0', '#2a0a14', '#c81c34'), 'snack': (['회전', '초밥'], '회전 초밥', '#ffffff', '#ffe8c0', '#7a100c', '#1a1a22'),
 'mine': (['카지노', '거리'], '카지노 거리', '#fff6a0', '#ffb01c', '#4a0a3a', '#3ac8ff'), 'fence': (['벽과', '미로'], '벽과 미로', '#ffffff', '#ffd8a0', '#4a2410', '#e8a03a'),
 'bell': (['땡!', '과일종'], '땡! 과일종', '#ffffff', '#ffe27a', '#0a4a3a', '#ff5a4a'), 'letter': (['공주의', '편지'], '공주의 편지', '#ffffff', '#ffc8dc', '#5a1040', '#ffc83a'),
 'paper': (['블록', '영토'], '블록 영토', '#ffffff', '#ffe27a', '#1a2a6a', '#e0281c'), 'mosaic': (['궁전의', '타일'], '궁전의 타일', '#ffffff', '#ffe8b8', '#16336a', '#e89a2a'),
 'shapes': (['도형', '파티'], '도형 파티', '#fff27a', '#ff9a3a', '#1c1040', '#5ad8ff'), 'spot': (['번쩍', '찾기'], '번쩍 찾기', '#ffffff', '#ffe27a', '#a81c14', '#ffffff'),
 'ice': (['펭귄', '빙판'], '펭귄 빙판', '#ffffff', '#bfeaff', '#0c3a78', '#ff9a1c'), 'quest': (['원탁의', '원정'], '원탁의 원정', '#fff2c0', '#f0b04a', '#101c3a', '#a81c2c'),
 'castle': (['성벽과', '길'], '성벽과 길', '#ffffff', '#ffe8a0', '#1a4a1c', '#c8482c'), 'kaiju': (['괴수', '대격돌'], '괴수 대격돌', '#fff27a', '#ff9a1c', '#3a0c1c', '#e4281c'),
 'ranks': (['왕과', '농노'], '왕과 농노', '#fff2b0', '#f0a81c', '#3a1450', '#b81c34'), 'colors': (['마지막', '한 장'], '마지막 한 장', '#ffffff', '#ffe04a', '#1c1c30', '#e0281c'), 'lobo': (['폭탄', '77'], '폭탄 77', '#fff4a0', '#ff9a1c', '#4a0c08', '#1c1e28'),
 'bugs': (['바퀴벌레', '떠넘기기'], '바퀴벌레 떠넘기기', '#fffbd0', '#ffd22a', '#2a3a0c', '#8a2a1c'), 'clue': (['저택의', '비밀'], '저택의 비밀', '#fff4d8', '#e8b84a', '#141a38', '#a81c2c'), 'dig': (['금광의', '배신자'], '금광의 배신자', '#fff2a8', '#f0a01c', '#2a180c', '#8a3a14'),
 'coup': (['가면', '궁정'], '가면 궁정', '#fff4d0', '#e8b84a', '#2a0a24', '#a81c34'), 'ruins': (['황금', '유적'], '황금 유적', '#fff2a0', '#f0a01c', '#1c2414', '#1a7a5a'),
 'realm': (['작은', '왕국'], '작은 왕국', '#ffffff', '#ffe27a', '#1c3a7a', '#e8a01c'), 'climb': (['정상을', '향해'], '정상을 향해', '#ffffff', '#d0ecff', '#123a72', '#e4281c'),
 'nope': (['사양', '할게요'], '사양할게요', '#ffffff', '#c8fff0', '#06303c', '#e0281c'), 'line': (['숫자', '한 줄'], '숫자 한 줄', '#ffffff', '#ffe04a', '#1c1460', '#ff5a8a'), 'pirate': (['해적왕'], '해적왕', '#fff2b0', '#f0a01c', '#1c0a14', '#b81c1c'), 'mancala': (['만칼라'], '만칼라', '#ffffff', '#ffe27a', '#0c3a1c', '#d8641c'), 'star': (['별', '건너기'], '별 건너기', '#ffffff', '#ffd0ec', '#4a0c34', '#ffc83a'),
 'trek': (['다섯', '탐험대'], '다섯 탐험대', '#ffffff', '#ffe08a', '#0c2c4a', '#e0701c'), 'slap': (['김밥 고양이', '만두'], '김밥 고양이 만두', '#ffffff', '#fff0a0', '#a81c0c', '#12182a'), 'sea': (['바다 위의', '결투'], '바다 위의 결투', '#ffffff', '#b8e4ff', '#08243c', '#e0481c'), 'seq': (['다섯 줄', '카드'], '다섯 줄 카드', '#ffffff', '#ffe27a', '#0a1c50', '#e0281c'), 'gostop': (['고스톱'], '고스톱', '#ffffff', '#ffe27a', '#4a0408', '#12182a'), 'blackjack': (['블랙잭'], '블랙잭', '#ffffff', '#ffe27a', '#06301c', '#c81c1c'), 'holdem': (['홀덤'], '홀덤', '#ffffff', '#ffd23a', '#0a1440', '#c81c2c'), 'indian': (['인디언 포커'], '인디언 포커', '#ffffff', '#ffd0ec', '#3c0830', '#1c62b8'), 'seotda': (['섯다'], '섯다', '#ffffff', '#ffe27a', '#08202e', '#c81c1c'), 'hula': (['훌라'], '훌라', '#ffffff', '#fff0a0', '#a83408', '#1c7a6a'), 'domino': (['도미노'], '도미노', '#ffffff', '#ffe0a0', '#082a34', '#c8641c'),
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
