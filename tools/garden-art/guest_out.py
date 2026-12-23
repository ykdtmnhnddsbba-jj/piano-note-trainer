"""お客さんの絵の大きさを js/guest-art-data.js に書く（guests.py と tools/guest-art/prep.py が使う）"""
import json
import os
import time

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DST = os.path.join(ROOT, 'img', 'guest')
DATA = os.path.join(ROOT, 'js', 'guest-art-data.js')


def write(sizes):
    old = {}
    if os.path.exists(DATA):
        s = open(DATA).read(); s = s[s.index('GUEST_ART'):]; old = json.loads(s[s.index('{'):s.index('}') + 1])
    old.update({k: list(v) for k, v in sizes.items()})
    with open(DATA, 'w') as f:
        f.write('/* 道具が書く（手で直さない）：お客さんの絵の大きさ [よこ, たて]。ここにある子だけが、庭と図鑑に出る */\n')
        f.write('export const GUEST_ART = ' + json.dumps(old, separators=(',', ':')) + ';\n')
        f.write(f"export const GUEST_V = '{time.strftime('%Y%m%d%H%M')}';\n")
    for k, v in sizes.items(): print(k, v, os.path.getsize(os.path.join(DST, k + '.webp')) // 1024, 'KB')
