"""Poly Haven(CC0)에서 표지와 방에 쓸 재질·모델·하늘을 받는다: python fetch.py <저장 폴더>"""
import json, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
OUT = sys.argv[1]
B = 'https://dl.polyhaven.org/file/ph-assets/'
MODELS = 'chess_set dutch_ship_large_01 treasure_chest Lantern_01 street_lamp_01 potted_plant_01 potted_plant_02 potted_plant_04 book_encyclopedia_set_01 mantel_clock_01 wooden_stool_01 brass_candleholders ceramic_vase_01 horse_statue_01 modern_ceiling_lamp_01 Camera_01 boombox pachira_aquatica_01'.split()
TEX = 'blue_painted_planks painted_plaster_wall wood_floor wood_table_001 oak_veneer_01 leather_white velour_velvet herringbone_parquet dark_wood walnut_veneer cobblestone_floor_08 red_brick_03 bamboo_wall rough_linen plywood wood_table'.split()
HDR = 'belfast_sunset_puresky moonless_golf studio_small_09 brown_photostudio_02 kloofendal_48d_partly_cloudy_puresky dikhololo_night venice_sunset'.split()
def get(url, path):
    if os.path.exists(path): return True
    os.makedirs(os.path.dirname(path), exist_ok=True)
    for _ in range(3):
        try:
            data = urllib.request.urlopen(B + url, timeout=40).read()
            open(path, 'wb').write(data); return True
        except Exception as e: err = e
    print('실패', url, err); return False
def model(m):
    d = f'{OUT}/models/{m}'
    if not get(f'Models/gltf/1k/{m}/{m}_1k.gltf', f'{d}/{m}.gltf'): return
    j = json.load(open(f'{d}/{m}.gltf'))
    for x in j['buffers']:
        if not any(os.path.exists(f"{d}/{x['uri']}") for _ in [0]):
            for r in ('1k', '4k', '8k', '2k', '16k'):
                try: open(f"{d}/{x['uri']}", 'wb').write(urllib.request.urlopen(f"{B}Models/gltf/{r}/{m}/{x['uri']}", timeout=60).read()); break
                except Exception: pass
            else: print('bin 없음', m)
    for x in j.get('images', []): get(f"Models/jpg/1k/{m}/{os.path.basename(x['uri'])}", f"{d}/{x['uri']}")
with ThreadPoolExecutor(12) as ex:
    list(ex.map(model, MODELS))
    list(ex.map(lambda a: get(f'Textures/jpg/1k/{a[0]}/{a[0]}_{a[1]}_1k.jpg', f'{OUT}/tex/{a[0]}_{a[1]}.jpg'), [(t, k) for t in TEX for k in ('diff', 'nor_gl', 'rough')]))
    list(ex.map(lambda h: get(f'HDRIs/hdr/1k/{h}_1k.hdr', f'{OUT}/hdr/{h}.hdr'), HDR))
