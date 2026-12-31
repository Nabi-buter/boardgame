"""규칙서에 넣을 판 사진: 찍어 둔 화면(PNG)의 둘레를 자르고 줄인다. python3 art/guide.py 폴더"""
import glob, os, sys
from PIL import Image
OUT = os.path.join(os.path.dirname(__file__), '../client/guide/')
for p in glob.glob(sys.argv[1] + '/*.png'):
    a = Image.open(p).convert('RGB'); w, h = a.size
    a.crop((round(w * .1), round(h * .06), round(w * .9), round(h * .96))).resize((720, 608), Image.LANCZOS).save(OUT + os.path.basename(p)[:-4] + '.webp', quality=68, method=6)
