"""렌더링한 그림에 로고를 얹어 표지를 완성한다: python compose.py <그림 폴더> <로고 폴더> <출력 폴더>"""
import sys, os
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageChops
A, T, O = sys.argv[1:4]; os.makedirs(O, exist_ok=True)
BOTTOM = {'connect4'}
TINT = {'nope': ('#062a34', None), 'line': ('#120a44', None), 'pirate': ('#0a1024', None), 'mancala': ('#0a2c14', None), 'star': ('#3a0828', None), 'trek': ('#082c44', None), 'slap': ('#6a1c04', None), 'sea': ('#041c38', None), 'seq': ('#061a4a', None), 'gostop': ('#3a0406', None), 'blackjack': ('#04200f', None), 'holdem': ('#060c2c', None), 'indian': ('#300826', None), 'seotda': ('#061824', None), 'hula': ('#6a2004', None), 'domino': ('#06202a', None), 'chess': ('#0a1024', None), 'janggi': ('#04200f', None), 'baduk': ('#2a1204', None), 'yut': ('#0a1c50', None), 'thief': ('#24040e', None), 'yacht': ('#16306e', '#ff9a4a'), 'omok': ('#140a04', None), 'tour': ('#0c2a5a', None), 'west': ('#5a1c08', None), 'vault': ('#0a1020', None), 'mine': ('#10062a', None), 'quest': ('#060a20', None), 'coup': ('#14061a', None), 'ruins': ('#060c0a', None), 'kaiju': ('#4a0c14', None), 'ranks': ('#240a34', None), 'lobo': ('#5a1408', None), 'clue': ('#080c20', None), 'dig': ('#100a06', None), 'bugs': ('#1c2a08', None)}
WIDE = {'nope': .84, 'line': .78, 'pirate': .68, 'mancala': .7, 'star': .8, 'trek': .84, 'slap': .8, 'sea': .84, 'seq': .84, 'gostop': .68, 'blackjack': .7, 'holdem': .54, 'indian': .9, 'seotda': .54, 'hula': .54, 'domino': .7, 'chess': .6, 'janggi': .6, 'baduk': .6, 'yut': .78, 'flick': .78, 'thief': .86, 'omok': .66, 'connect4': .62, 'yacht': .74, 'snakes': .8, 'liar': .84, 'runs': .54, 'gems': .54, 'rail': .5, 'herd': .6, 'vault': .54, 'snack': .6, 'mine': .62, 'tour': .76, 'west': .76, 'pearl': .64, 'fence': .76, 'isle': .8, 'bell': .62, 'letter': .56, 'paper': .72, 'mosaic': .46, 'shapes': .56, 'spot': .6, 'ice': .56, 'quest': .78, 'castle': .5, 'kaiju': .66, 'coup': .54, 'ruins': .42, 'realm': .54, 'climb': .5, 'ranks': .46, 'colors': .56, 'lobo': .46, 'bugs': .66, 'clue': .54, 'dig': .54}
def ramp(w, h, a, b):  # 위 a → 아래 b 투명도
    g = Image.new('L', (1, h)); g.putdata([round(max(0, min(255, a + (b - a) * y / h))) for y in range(h)]); return g.resize((w, h))
for f in sorted(os.listdir(A)):
    k = f[:-4]
    if not os.path.exists(f'{T}/{k}.png'): print('로고 없음', k); continue
    im = Image.open(f'{A}/{f}').convert('RGB'); W, H = im.size; im = ImageEnhance.Color(im).enhance(1.12); im = ImageEnhance.Contrast(im).enhance(1.05)
    bottom = k in BOTTOM; top, warm = TINT.get(k, ('#0c1020', None)); zone = int(H * .46)
    g = Image.new('L', (W, H)); g.paste(ramp(W, zone, 175 if k in TINT else 120, 0), (0, 0)) if not bottom else g.paste(ramp(W, zone, 0, 205), (0, H - zone))
    im.paste(Image.new('RGB', (W, H), top), (0, 0), g)
    if warm: m = Image.new('L', (W, H)); m.paste(ramp(W, int(H * .3), 0, 110), (0, int(H * .3))); m.paste(ramp(W, int(H * .2), 110, 0), (0, int(H * .6))); im = Image.composite(ImageChops.multiply(im, Image.new('RGB', (W, H), warm)).point(lambda v: min(255, int(v * 1.25))), im, m)
    b = Image.new('L', (W, H)); b.paste(ramp(W, int(H * .16), 0, 170), (0, H - int(H * .16))); im.paste(Image.new('RGB', (W, H), '#070a14'), (0, 0), b)  # 아이콘 자리
    t = Image.open(f'{T}/{k}.png'); w = int(W * WIDE.get(k, .88)); t = t.resize((w, round(t.height * w / t.width)), Image.LANCZOS)
    y = int(H * .05) if not bottom else H - int(H * .115) - t.height; x = (W - w) // 2
    sh = Image.new('L', (W, H)); sh.paste(t.split()[3], (x, y + 12)); sh = sh.filter(ImageFilter.GaussianBlur(13)).point(lambda v: int(v * .75)); im.paste(Image.new('RGB', (W, H), '#04060c'), (0, 0), sh); im.paste(t, (x, y), t)
    im.save(f'{O}/{k}.webp', quality=84, method=6)
    o = Image.open(f'{T}/{k}_1.png'); o.save(f'{O}/{k}_logo.webp', quality=82, method=6)
