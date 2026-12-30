"""게임에서 쓰는 카드 55장을 그림 한 장으로 묶는다(10×6칸): python cards.py <출력 폴더> [plain]. plain이면 원카드용 설명 띠를 뺀다"""
import sys
from kit import *
W, H = 256, 358; at = Image.new('RGB', (W * 10, H * 6), '#fffaf0'); f = ImageFont.truetype(FONT, 58)
NOTE = {'A': '공격 +3', '2': '공격 +2', '7': '무늬 바꾸기', 'J': '건너뛰기', 'Q': '방향 바꾸기', 'K': '한 번 더'}
for i in range(55):
    j = i in (52, 53); r = '' if i >= 52 else ('A', *map(str, range(2, 11)), 'J', 'Q', 'K')[i % 13]; s = 0 if i >= 52 else (0, 1, 2, 3)[i // 13]
    im = Image.open(card_img(r or f'x{i}', s, back=i == 54, joker=j, accent='#d5281c' if i == 53 else '#4a5268')).convert('RGB')
    if i == 52: im = Image.merge('RGB', [im.convert('L')] * 3)
    lab = '공격 +5' if i == 52 else '공격 +7' if i == 53 else NOTE.get(r)
    if lab and 'plain' not in sys.argv: im.paste(im.resize((500, 610), Image.LANCZOS), (0, 0)); d = ImageDraw.Draw(im); d.rectangle((0, 610, 500, 700), fill='#d5281c' if '공격' in lab else '#1c4fb4'); d.text((250, 656), lab, font=f, fill='#ffffff', anchor='mm')
    at.paste(im.resize((W, H), Image.LANCZOS), (i % 10 * W, i // 10 * H))
at.save(sys.argv[1] + ('/cards_plain.webp' if 'plain' in sys.argv else '/cards.webp'), quality=86, method=6)
