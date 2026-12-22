"""Blender で書き出した PNG を、サイト用の小さな WebP にして img/g3d/ に置き、置き場所を js/garden3d-data.js に書く。
使い方: python3 pack.py OUTDIR...（tiger3d.json / garden3d.json がある書き出し先）"""
import sys, os, json, time
from PIL import Image
import numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DST = os.path.join(ROOT, 'img', 'g3d')
os.makedirs(DST, exist_ok=True)
items, total = {}, 0
for d in sys.argv[1:]:
    for jf in ('tiger3d.json', 'garden3d.json'):
        p = os.path.join(d, jf)
        if not os.path.exists(p):
            continue
        for name, v in json.load(open(p)).items():
            items[name] = v
            if name.endswith('-lights'):
                continue
            im = Image.open(os.path.join(d, name + '.png')).convert('RGBA')
            # 影の受け皿（地面）のかすかなもやを消す。影だけ（黒）の画素は薄い分を引いて、ふちが段にならないようにする
            px = np.asarray(im).astype(np.float32)
            dark = px[..., :3].max(axis=2) < 30
            al = px[..., 3]
            al = np.where(dark, np.clip((al - 14) * 255 / 241, 0, 255), al)
            px[..., 3] = al
            im = Image.fromarray(px.astype(np.uint8), 'RGBA')
            q = 90 if name.startswith('land') else 86
            out = os.path.join(DST, name + '.webp')
            im.save(out, 'WEBP', quality=q, method=6, alpha_quality=85)
            total += os.path.getsize(out)
ver = time.strftime('%Y%m%d%H%M')
with open(os.path.join(ROOT, 'js', 'garden3d-data.js'), 'w') as f:
    f.write('/* tools/gachan3d/pack.py が書き出したもの（手で直さない）：立体版の画像の置き場所（庭の座標 x, y, 幅, 高さ） */\n')
    f.write(f'export const G3D = {{ v: \'{ver}\', items: {json.dumps(items, separators=(",", ":"))} }};\n')
print(len(items), 'items', round(total / 1024), 'KB')
