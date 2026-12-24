"""Gemini で作った主役のお友だちの絵を、サイト用に切りぬいて img/guest/ に置く（大きさは js/guest-art-data.js）
使い方: python3 tools/guest-art/prep.py kuma=/path/くま.png kitsune=/path/きつね.png …
- 透明な PNG はそのまま。背景が白・市松もよう・うすい色で塗られていたら、ふちからつながった背景だけを消す（--bg）
- 絵がある子から、庭と図鑑に出る（js/guests-ui.js の POOL）"""
import os
import sys
from collections import deque
import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'garden-art')))
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'gachan-art')))
import guest_out
from prep import clean      # がちゃんの絵と同じ、ふちのごみ取り

IDS = {'raion', 'momoneko', 'kawauso', 'ooinu', 'murakitsune', 'koara',
       'kuma', 'kitsune', 'usagi', 'neko', 'harinezumi', 'penguin'}      # 2行目は前の主役
SIDE = 380


def cut(im, tol=26):
    """ふちからたどれる、背景の色（ふちに多い色 2 つまで。市松もようのため）に近い所を透明にする"""
    a = np.asarray(im.convert('RGB')).astype(int); h, w, _ = a.shape
    edge = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]) // 8
    v, n = np.unique(edge, axis=0, return_counts=True); cs = v[np.argsort(-n)[:2]] * 8 + 4
    near = np.min([np.abs(a - c).max(2) for c in cs], 0) < tol
    out = np.zeros((h, w), bool); q = deque([(y, x) for y in range(h) for x in (0, w - 1) if near[y, x]] + [(y, x) for x in range(w) for y in (0, h - 1) if near[y, x]])
    for p in q: out[p] = True
    while q:
        y, x = q.popleft()
        for yy, xx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= yy < h and 0 <= xx < w and near[yy, xx] and not out[yy, xx]: out[yy, xx] = True; q.append((yy, xx))
    al = Image.fromarray((~out * 255).astype('u1')).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.8))
    r = im.convert('RGB').convert('RGBA'); r.putalpha(al)
    return r


def main(args):
    bg = '--bg' in args; sizes = {}
    os.makedirs(guest_out.DST, exist_ok=True)
    for x in args:
        if '=' not in x: continue
        k, f = x.split('=', 1); assert k in IDS, k
        im = Image.open(f); solid = im.convert('RGBA').getchannel('A').getextrema()[0] > 0
        if solid and not bg: sys.exit(f'{f}: 背景が透明ではありません。--bg を付けると、背景を消します')
        im = clean(cut(im) if solid else im); im = im.crop(im.getbbox())
        im = im.convert('RGBa'); im.thumbnail((SIDE, SIDE), Image.LANCZOS); im = im.convert('RGBA')
        im.save(os.path.join(guest_out.DST, k + '.webp'), 'WEBP', quality=90, method=6, alpha_quality=95); sizes[k] = im.size
    guest_out.write(sizes)


if __name__ == '__main__': main(sys.argv[1:])
