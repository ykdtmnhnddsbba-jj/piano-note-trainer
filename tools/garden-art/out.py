"""描いた絵を img/garden に書き出し、js/garden-data.js（大きさ）を直す"""
import os
import json
import time
from concurrent.futures import ProcessPoolExecutor
from soft import crop_save

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DST = os.path.join(ROOT, 'img', 'garden')
DATA = os.path.join(ROOT, 'js', 'garden-data.js')


def _one(a):
    fn, arg, name, max_side, center = a
    return name, crop_save((fn(arg) if arg is not None else fn()).image(), os.path.join(DST, name + '.webp'), max_side, center=center)


def save(jobs, max_side=640, center=None):
    """jobs = [(名前, 描く関数, 引数)]"""
    os.makedirs(DST, exist_ok=True)
    s = open(DATA).read(); s = s[s.index('GSIZE'):]; size = json.loads(s[s.index('{'):s.index('}') + 1])
    with ProcessPoolExecutor(4) as ex:
        for n, wh in ex.map(_one, [(fn, arg, n, 1200 if 'fence' in n or n == 'hedge' else max_side, center) for n, fn, arg in jobs]):
            size[n] = list(wh); print(n, wh, os.path.getsize(os.path.join(DST, n + '.webp')) // 1024, 'KB')
    with open(DATA, 'w') as f:
        f.write('/* tools/garden-art/ が書く（手で直さない）：庭の物の絵の大きさ [よこ, たて]（庭のはばが1200のとき）。\n'
                ' * home-1〜5 はおうちの段階。5枚とも、絵のよこのまん中＝土台のまん中、絵の下のはし＝地面 */\n')
        f.write('export const GSIZE = ' + json.dumps(size, separators=(',', ':')) + ';\n')
        f.write('/* 庭の絵の版。絵を書き出すたびに変わる（端末に残った古い絵を使わないように ?v= に付ける） */\n')
        f.write(f"export const GART_V = '{time.strftime('%Y%m%d%H%M')}';\n")
