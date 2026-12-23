"""まわりに漂う物（オーラ・きらきら。2026-12-23〜）。python3 aura.py で全部を書き出す
  img/gachan-art/a-つぶ.webp    … ただようつぶ1つ（画面で動かす）
  img/gachan-art/w-名前.webp    … つぶを並べた、動かない絵（小さながちゃん・「動きを減らす」設定の時）
  img/gachan-art/w-名前-b.webp  … 体のうしろの光（ある物だけ）
  img/gachan-art/w-名前-t.webp  … お店のカード用（がちゃんといっしょの小さな絵）
  js/aura-data.js              … つぶの場所と動き（よこ・たて・大きさは、がちゃんの絵の %）
つぶの場所は顔にかからないように、体のまわりに置く。動きは css/style.css の .au-動き"""
import json
import math
import os
import sys
import numpy as np
import cv2
from PIL import Image
from soft import P, path, ell, star, heart, petal, line_of, mix
from wear_clothes import body, note, SRC, RED, PINK, YEL, BLUE, GRN, PUR, GOLD, GLINE

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); DST = os.path.join(ROOT, 'img', 'gachan-art')
CROP = (161, 62, 947, 940); W, H = 430, 480
SEVEN = ['#f4a09c', '#f8bf8f', '#fbe192', '#a9d9a3', '#a4cdf5', '#b7b6f0', '#e9b2de']


def twinkle(c, white=.9):
    def f(A):
        A.glow(64, 64, 62, mix(c, '#ffffff', .3), .55); A.fill(star(64, 64, 50, .26, 4), c=c, lw=2, wob=0); A.flat(star(64, 64, 26, .3, 4), c='#ffffff', op=white, wob=0)
    return f


def bubble(A):
    A.flat(ell(64, 64, 46), c='#e2f3ff', op=.42, wob=0); A.flat(ell(74, 80, 26, 18, -40), c='#fbd3ea', op=.5, soft=7); A.flat(ell(46, 78, 18, 12, 50), c='#d3f5e0', op=.55, soft=6); A.contour(ell(64, 64, 46), '#8db4dc', 1.7); A.shine(46, 44, 14, 8); A.shine(82, 86, 5, 3)


def firefly(A): A.glow(64, 64, 64, '#fff2a0', .8); A.glow(64, 64, 30, '#fffbe0', 1); A.flat(ell(64, 64, 9), c='#fffdf0', soft=2, wob=0)
def heart_(c): return lambda A: (A.fill(heart(64, 66, 44), c=c, lw=2.4), A.shine(44, 48, 10, 6))
def note_(c, k): return lambda A: note(A, 46 if k == 1 else 30, 92, 21 if k == 1 else 19, c, k, 2.4)
def petal_(c): return lambda A: (A.fill(petal(22, 82, 88, 66, -28, .14), c=c, lw=2.2), A.line([(34, 78), (76, 58)], c=line_of(c), w=1.6, op=.5))
def star_(c): return lambda A: (A.glow(64, 64, 62, '#fff6c8', .45), A.fill(star(64, 66, 44), c=c, lw=2.4), A.shine(50, 52, 7, 4))


SPR = {'kira': twinkle('#ffe59a'), 'kira2': twinkle('#fff8e6'), 'kira3': twinkle('#cfe2ff'), 'bubble': bubble, 'firefly': firefly, 'heart': heart_('#f8a0b6'), 'heart2': heart_('#fbc6d3'),
       'note': note_('#8fa8e6', 1), 'note2': note_('#f4a099', 2), 'note3': note_('#8cc494', 1), 'petal': petal_('#fbc4d3'), 'petal2': petal_('#fde0e6'), 'star': star_('#ffe08a'),
       **{f'dot{i}': twinkle(c, .5) for i, c in enumerate(SEVEN)}}
# 体のまわりの場所（%）：左右のはし、耳の外、足もとの左右、頭の上
RING = [(5, 34, 12), (94, 30, 13), (1, 56, 10), (98, 52, 9), (10, 14, 11), (88, 9, 12), (12, 83, 11), (93, 84, 9), (31, 2, 9), (68, 1, 10), (4, 72, 8), (80, 62, 8)]


def ring(names, move, n=10, k=1.0, t=3.2):
    return [[names[i % len(names)], x, y, round(s * k, 1), move, round(-(i * .61 % 1) * t, 2), round(t * (1 + .12 * (i % 3)), 2)] for i, (x, y, s) in enumerate(RING[:n])]


# 名前: (つぶ [絵, よこ, たて, 大きさ, 動き, ずらす秒, 1回の秒], うしろの光)
AURA = {
    'a-kira': (ring(['kira', 'kira2', 'kira'], 'twinkle', 10, 1.05, 2.4), None),
    'a-bubble': (ring(['bubble'], 'rise', 9, 1.15, 5), None),
    'a-note': (ring(['note', 'note2', 'note3'], 'rise', 9, 1.2, 4.4), None),
    'a-heart': (ring(['heart', 'heart2'], 'rise', 9, .95, 4.2), None),
    'a-petal': (ring(['petal', 'petal2'], 'fall', 10, .85, 5), None),
    'a-firefly': (ring(['firefly'], 'wander', 11, 1.25, 5), ('#fff3b0', '#e9f5b8', .5)),
    'a-star': (ring(['star', 'kira3', 'kira2'], 'twinkle', 11, 1.05, 3), ('#97a2f0', '#c9b0f5', .95)),
    'a-staff': ([['kira', 8, 36, 7, 'twinkle', -.4, 2.6], ['kira2', 93, 44, 8, 'twinkle', -1.4, 2.8], ['kira', 88, 12, 8, 'twinkle', -2, 3], ['note', 6, 14, 12, 'rise', -1, 4.4], ['note2', 90, 28, 12, 'rise', -3, 4.8]], ('#ffe9b0', '#fff3d0', .5)),
    'a-gold': (ring(['kira', 'kira2'], 'twinkle', 12, 1.1, 2.6), ('#ffd35c', '#ffe9a6', 1.0)),
    'a-rainbow': (ring([f'dot{i}' for i in range(7)], 'twinkle', 12, 1.0, 2.8), ('seven', None, 1.0)),
}


def sprite(n):
    A = P(128, 128, seed=sum(map(ord, n)), k=1.5, ss=2); SPR[n](A); return A.image()


def glow(c0, c1, op):
    """体の形に合わせた、やわらかい光。足もとは切れて見えないように消す"""
    b = body(0).astype('f4'); near = cv2.GaussianBlur(cv2.dilate(b, np.ones((37, 37))), (0, 0), 14); far = cv2.GaussianBlur(cv2.dilate(b, np.ones((81, 81))), (0, 0), 26)
    yy, xx = np.mgrid[0:1024, 0:1024].astype('f4')
    if c0 == 'seven':
        a = (np.degrees(np.arctan2(yy - 540, xx - 520)) + 90) % 360 / 360 * 7; i = a.astype(int) % 7; f = (a % 1)[..., None]; cs = np.array([[int(c[k:k + 2], 16) / 255 for k in (1, 3, 5)] for c in SEVEN], 'f4'); cs = np.clip(1 - (1 - cs) * 1.25, 0, 1)
        col = cs[i] * (1 - f) + cs[(i + 1) % 7] * f; col2 = col
    else: col = np.broadcast_to(mix(c0, c0, 0), (1024, 1024, 3)); col2 = np.broadcast_to(mix(c1, c1, 0), (1024, 1024, 3))
    # ほのおのような、ゆるいゆらぎ
    a = np.arctan2(yy - 560, xx - 512); w = .82 + .18 * np.sin(a * 11 + np.hypot(xx - 512, yy - 560) * .03)
    al = np.clip(far * .85 * w + near * .26, 0, 1) * op
    edge = np.minimum.reduce([(xx - CROP[0]) / 40, (CROP[2] - xx) / 40, (yy - CROP[1]) / 34, (CROP[3] - yy) / 46]); al *= np.clip(edge, 0, 1) ** .8
    m = np.clip(near, 0, 1)[..., None]; rgb = col2 * (1 - m) + col * m
    return Image.fromarray((np.dstack([rgb, al]) * 255).astype('u1'), 'RGBA')


def staff(front):
    """体のまわりを、らせんにまわる五線譜。front=体の前を通る所"""
    A = P(1024, 1024, seed=4, k=1.75, ss=1.5)
    def pt(t, o): a = 2 * math.pi * t; return (536 + (330 + 10 * math.sin(a)) * math.cos(a), 716 + 74 * math.sin(a) - 46 * math.cos(a) + o * (1 + .18 * math.sin(a)))
    ts = np.linspace(.0, .5, 40) if front else np.linspace(.5, 1, 40)
    A.flat(np.array([pt(t, -30) for t in ts] + [pt(t, 30) for t in ts[::-1]]), c='#fff6d6', op=.72 if front else .5, soft=2, wob=0)
    for o in (-24, -12, 0, 12, 24): A.line([pt(t, o) for t in ts], c='#d2a24a', w=1.9 if front else 1.5, taper=0, op=.95 if front else .7, wob=0)
    for t, o, k, c in (((.07, 8, 1, '#8fa8e6'), (.17, 14, 2, '#f4a099'), (.31, 6, 1, '#8cc494'), (.42, 14, 1, '#b7a6ee')) if front else ((.62, 8, 1, '#8fa8e6'), (.9, 8, 1, '#f4a099'))): x, y = pt(t, o); note(A, x, y, 14, c, k, 2)
    return A.image()


def out(im, name): p = os.path.join(DST, name + '.webp'); im.save(p, 'WEBP', quality=88, method=6, alpha_quality=88); return os.path.getsize(p) // 1024


def fig(im): return im.crop(CROP).convert('RGBa').resize((W, H), Image.LANCZOS).convert('RGBA')


def main():
    sp = {n: sprite(n) for n in SPR}; kb = sum(out(im.resize((96, 96), Image.LANCZOS), 'a-' + n) for n, im in sp.items()); face = fig(Image.open(SRC).convert('RGBA'))
    data = {}
    for n, (ps, g) in AURA.items():
        st = Image.new('RGBA', (W, H), (0, 0, 0, 0)); bk = None
        if g: bk = fig(glow(*g))
        if n == 'a-staff': bk = Image.alpha_composite(bk, fig(staff(False))); st.alpha_composite(fig(staff(True)))
        if bk: out(bk, f'w-{n}-b')
        front = st.copy() if n == 'a-staff' else None
        for s, x, y, w, *_ in ps:
            q = round(w / 100 * W); im = sp[s].resize((q, q), Image.LANCZOS); X, Y = min(max(round(x / 100 * W - q / 2), 0), W - q), min(max(round(y / 100 * H - q / 2), 0), H - q); lay = Image.new('RGBA', (W, H), (0, 0, 0, 0)); lay.paste(im, (X, Y)); st.alpha_composite(lay)
        if front: out(front, f'w-{n}-f')
        k = out(st, 'w-' + n); t = bk.copy() if bk else Image.new('RGBA', (W, H), (0, 0, 0, 0)); t.alpha_composite(face); t.alpha_composite(st); out(t.resize((215, 240), Image.LANCZOS), f'w-{n}-t')
        data[n] = {'back': bool(bk), 'front': bool(front), 'parts': ps}; print(n, k, 'KB')
    with open(os.path.join(ROOT, 'js', 'aura-data.js'), 'w') as f:
        f.write('/* tools/garden-art/aura.py が書き出したもの（手で直さない）：まわりに漂う物。parts=[絵, よこ%, たて%, 大きさ%, 動き, ずらす秒, 1回の秒] */\nexport const AURA = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print('つぶ', len(sp), kb, 'KB')


if __name__ == '__main__': main()
