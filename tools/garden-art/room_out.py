"""家の中の絵を img/room に書き出し、js/room-data.js（大きさ）を直す。庭の out.py と同じ役目"""
import os
import json
import time
from concurrent.futures import ProcessPoolExecutor
from soft import crop_save

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DST = os.path.join(ROOT, 'img', 'room')
DATA = os.path.join(ROOT, 'js', 'room-data.js')


def _one(a):
    name, fn, arg = a
    im = fn(arg).image(); p = os.path.join(DST, name + '.webp')
    if name.startswith(('wall-', 'floor-', 'shell-')):      # 部屋そのものは切らない
        im.save(p, 'WEBP', quality=84, method=6, alpha_quality=90); return name, im.size
    return name, crop_save(im, p, 760)


def save(jobs):
    """jobs = [(名前, 描く関数, 引数)]"""
    os.makedirs(DST, exist_ok=True); size = {}
    if os.path.exists(DATA):
        s = open(DATA).read(); s = s[s.index('RSIZE'):]; size = json.loads(s[s.index('{'):s.index('}') + 1])
    with ProcessPoolExecutor(4) as ex:
        for n, wh in ex.map(_one, jobs):
            if not n.startswith(('wall-', 'floor-', 'shell-')): size[n] = list(wh)
            print(n, wh, os.path.getsize(os.path.join(DST, n + '.webp')) // 1024, 'KB')
    with open(DATA, 'w') as f:
        f.write('/* tools/garden-art/room.py と room_shell.py が書く（手で直さない）：家の中の物の絵の大きさ [よこ, たて]（部屋のはばが1200のとき） */\n')
        f.write('export const RSIZE = ' + json.dumps(size, separators=(',', ':')) + ';\n')
        f.write('/* 家の中の絵の版。絵を書き出すたびに変わる（?v= に付ける） */\n')
        f.write(f"export const ROOM_V = '{time.strftime('%Y%m%d%H%M')}';\n")
