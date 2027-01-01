"""お正月のおみくじの舞台の絵（雪の神社の庭・初日の出と富士山・雲・みくじ筒・おみくじの紙3種）。画材は soft.py、部品は items.py / party.py
python3 omikuji.py [名前…] → img/omikuji/ と js/omikuji-data.js（絵の版）
境内は よこ1200×たて960。空はすける（空の色は画面の側）。うしろの4人が立つ所は下から 420〜400、前は 200〜160 あたり（party.py の舞台と同じ並び）"""
import math
import os
import sys
import time
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from soft import P, path, ell, box, poly, cloudy, star, mix
from items import RED, PINK, blossom, kadomatsu
from party import SEVEN
from room import paw
from stage import GOLD, ROOT

DST = os.path.join(ROOT, 'img', 'omikuji')
SHU = '#e2705f'   # 鳥居の朱
WOOD = '#d9a877'


def sugi(A, x, y, h):
    """雪をかぶった杉の木"""
    c = '#5b8a86'; w = h * .33; A.fill(box(x - h * .04, y - h * .12, x + h * .04, y, 2), c='#7a6a72', lw=2)
    for i, (t, k) in enumerate(((.08, 1), (.3, .82), (.5, .64), (.68, .44))):
        b = y - h * t; ww = w * k; hh = h * (.4 if i < 3 else .32)
        m = A.fill(path([(x, b - hh, 1), (x + ww * .5, b - hh * .42), (x + ww, b, 1), (x + ww * .5, b + 5), (x, b - 2), (x - ww * .5, b + 5), (x - ww, b, 1), (x - ww * .5, b - hh * .42)]), c=mix(c, '#cfe6ee', .08 * i), lw=2.2, ang=-75)
        A.flat(path([(x, b - hh), (x + ww * .42, b - hh * .5), (x + ww * .1, b - hh * .42), (x - ww * .3, b - hh * .34), (x - ww * .56, b - hh * .4)]), c='#f4f8ff', op=.94, soft=1.5, clip=m)


def lantern(A, x, y, s):
    """石どうろう。雪をかぶって、あかりがともる"""
    c = '#c3cade'; b = lambda x0, y0, x1, y1, r=3: box(x + x0 * s, y + y0 * s, x + x1 * s, y + y1 * s, r * s)
    A.ground(x, y, 46 * s, 8 * s)
    A.fill(b(-36, -20, 36, 0, 5), c=c, lw=2.6); A.fill(b(-13, -92, 13, -18), c=c, lw=2.4, ang=85); A.fill(b(-32, -108, 32, -90, 4), c=c, lw=2.4)
    A.glow(x, y - 132 * s, 74 * s, '#ffdf94', .75); A.fill(b(-23, -152, 23, -108), c=c, lw=2.4); A.fill(b(-13, -145, 13, -114, 4), c='#fff0b8', lw=2, lit=.3)
    A.fill(path([(x - 48 * s, y - 150 * s, 1), (x - 20 * s, y - 180 * s), (x, y - 190 * s), (x + 20 * s, y - 180 * s), (x + 48 * s, y - 150 * s, 1)]), c=c, lw=2.6)
    A.fill(path([(x - 44 * s, y - 158 * s), (x - 20 * s, y - 190 * s), (x, y - 204 * s), (x + 20 * s, y - 190 * s), (x + 44 * s, y - 158 * s), (x + 18 * s, y - 164 * s), (x, y - 158 * s), (x - 20 * s, y - 165 * s)]), c='#ffffff', lw=2.2)


def paste(A, B, x, y, w):
    """ほかの道具の絵（P）を、よこのまん中 x・下のはし y・はば w で置く"""
    from PIL import Image
    im = B.image(); im = im.crop(im.getchannel('A').getbbox()); s = w * A.ss / im.width; im = im.convert('RGBa').resize((int(w * A.ss), int(im.height * s)), Image.LANCZOS)
    q = np.asarray(im, 'f4') / 255; x0, y0 = int(x * A.ss - im.width / 2), int(y * A.ss - im.height); h, ww = q.shape[:2]
    a = q[..., 3:]; c = A.c[y0:y0 + h, x0:x0 + ww]; c *= 1 - a; c += q[..., :3]; A.a[y0:y0 + h, x0:x0 + ww] = A.a[y0:y0 + h, x0:x0 + ww] * (1 - a[..., 0]) + a[..., 0]


def shrine():
    A = P(1200, 960, 601, k=1.3, ss=1.5)
    # とおくの雪の林
    A.fill(path([(-60, 420), (150, 330), (420, 372), (640, 340), (900, 368), (1080, 322), (1270, 410), (1270, 980, 1), (-60, 980, 1)]), c='#c3cfee', lw=2.6, ang=-20, sh='#a6b4df', hi='#e4ebfb')
    for x, y, h in ((70, 452, 300), (186, 446, 200), (1134, 452, 306), (1016, 446, 206), (318, 440, 124), (884, 440, 128)): sugi(A, x, y, h)
    A.fill(path([(-60, 440), (240, 418), (560, 428), (900, 416), (1270, 436), (1270, 980, 1), (-60, 980, 1)]), c='#eef3fd', lw=2.6, ang=-10, sh='#c3d0ee')
    # 鳥居
    for x in (292, 908):
        A.ground(x, 520, 66, 12); s = 1 if x < 600 else -1
        A.fill(path([(x - 24 + 7 * s, 160, 1), (x + 24 + 7 * s, 160, 1), (x + 29 - 5 * s, 520, 1), (x - 29 - 5 * s, 520, 1)]), c=SHU, lw=3, ang=85)
        A.fill(box(x - 36 - 5 * s, 482, x + 36 - 5 * s, 522, 6), c='#59628c', lw=2.8)
    A.fill(box(236, 206, 964, 246, 4), c=SHU, lw=3, ang=0)
    A.fill(box(566, 144, 634, 208, 3), c=SHU, lw=2.6, ang=85)
    A.fill(path([(176, 96, 1), (400, 118), (600, 122), (800, 118), (1024, 96, 1), (1006, 150, 1), (800, 160), (600, 163), (400, 160), (194, 150, 1)]), c=SHU, lw=3, ang=0)
    A.fill(path([(160, 66, 1), (400, 94), (600, 98), (800, 94), (1040, 66, 1), (1026, 104, 1), (800, 126), (600, 129), (400, 126), (174, 104, 1)]), c='#59628c', lw=3, ang=0)
    A.fill(path([(156, 68), (190, 46), (400, 74), (600, 78), (800, 74), (1010, 46), (1044, 68), (1000, 80), (800, 102), (700, 96), (600, 108), (480, 98), (390, 104), (200, 82)]), c='#ffffff', lw=2.4, ang=0)
    A.fill(box(560, 138, 640, 232, 5), c='#fff3d4', lw=2.8); A.contour(box(568, 146, 632, 224, 4), GOLD, 2); paw(A, 600, 196, 2.1, SHU)
    # しめなわ
    for i in range(24):
        t = i / 23; x = 330 + 540 * t; y = 262 + 40 * 4 * t * (1 - t); A.fill(ell(x, y, 17, 12 + 9 * math.sin(math.pi * t), 28), c='#ecd08f', lw=2.1, wob=.4)
    for t in (.16, .38, .62, .84):
        x = 330 + 540 * t; y = 278 + 40 * 4 * t * (1 - t)
        A.fill(poly([(x - 10, y), (x + 12, y), (x + 4, y + 26), (x + 18, y + 26), (x + 8, y + 52), (x + 20, y + 52), (x - 4, y + 84), (x - 2, y + 58), (x - 14, y + 58), (x - 6, y + 32), (x - 18, y + 32)], 1), c='#ffffff', lw=2)
    # 石だたみの参道
    m = A.fill(path([(476, 440, 1), (724, 440, 1), (1010, 980, 1), (190, 980, 1)]), c='#d3d9e8', lw=3, ang=0)
    ys = [440, 474, 516, 568, 632, 712, 810, 930]
    for j, y in enumerate(ys):
        k = (y - 440) / 540; a, b = 476 - 286 * k, 724 + 286 * k; A.line([(a, y), (b, y)], c='#93a0c2', w=2.2, op=.7, taper=.1, clip=m)
        if j + 1 < len(ys):
            k1 = (ys[j + 1] - 440) / 540; a1, b1 = 476 - 286 * k1, 724 + 286 * k1
            for t in ((.25, .5, .75) if j % 2 else (.12, .38, .62, .88)): A.line([(a + (b - a) * t, y), (a1 + (b1 - a1) * t, ys[j + 1])], c='#93a0c2', w=2, op=.6, taper=.1, clip=m)
    g = np.random.default_rng(5)
    for _ in range(26): t = g.random(); y = 450 + 500 * t; s = 1 if g.random() > .5 else -1; A.fill(ell(600 + s * (128 + 286 * (y - 440) / 540), y, 22 + 34 * t, 8 + 11 * t), c='#f7faff', line=False, wob=.5)
    # どうろう・門松
    lantern(A, 392, 508, .74); lantern(A, 808, 508, .74)
    paste(A, kadomatsu(), 118, 678, 214); paste(A, kadomatsu(), 1082, 678, 214)
    for x, y, r in ((40, 700, 70), (190, 706, 60), (1010, 708, 62), (1160, 700, 72)): A.fill(path([(x - r, y + 8), (x - r * .4, y - 16), (x + r * .3, y - 14), (x + r, y + 8), (x, y + 18)]), c='#ffffff', lw=2.3)
    return A.image()


def hinode():
    """初日の出：富士山と、朝の雲。お日さまの光は画面の側"""
    A = P(1200, 640, 611, k=1.3, ss=1.5)
    A.glow(600, 190, 300, '#fff0b0', .95); A.fill(ell(600, 188, 104), c='#ff9a72', lw=3, lit=.6, line='#e8765a'); A.flat(ell(568, 150, 44, 30, -30), c='#ffd9b0', op=.6, soft=9)
    f = A.fill(path([(40, 660, 1), (250, 520), (420, 372), (520, 250), (560, 226, 1), (584, 236), (606, 226), (640, 230, 1), (682, 250), (780, 372), (950, 520), (1160, 660, 1)]), c='#7f97dc', lw=3.2, ang=-60)
    A.fill(path([(520, 250), (560, 226, 1), (584, 236), (606, 226), (640, 230, 1), (682, 250), (764, 352), (728, 344), (706, 392), (668, 352), (632, 420), (594, 360), (556, 412), (524, 354), (486, 384), (470, 340), (432, 358)]), c='#ffffff', lw=2.6, ang=-60, clip=f)
    for cx, cy, rx, ry, s, c in ((150, 520, 190, 62, 3, '#ffe3da'), (1050, 526, 200, 64, 4, '#ffe3da'), (400, 566, 230, 56, 5, '#fff3ec'), (820, 570, 240, 56, 6, '#fff3ec'), (600, 604, 260, 50, 7, '#ffffff'), (60, 600, 170, 56, 8, '#ffffff'), (1140, 604, 170, 56, 9, '#ffffff')):
        A.fill(cloudy(cx, cy, rx, ry, 11, .16, s, .5), c=c, lw=2.4, sh='#f3b9c0', ang=0)
    for x, y, s in ((300, 200, 1.0), (366, 160, .7), (900, 180, .86)):   # とおくの鶴のような鳥
        A.line([(x - 40 * s, y - 14 * s), (x - 16 * s, y - 20 * s), (x, y)], [(x + 40 * s, y - 14 * s), (x + 16 * s, y - 20 * s), (x, y)], c='#ffffff', w=5 * s, taper=.7)
    return A.image()


def cloud():
    """最凶の時の、もくもくの黒雲"""
    A = P(900, 330, 621, k=1.4, ss=1.5)
    for cx, cy, rx, ry, s, c in ((220, 130, 210, 100, 1, '#6a5a92'), (660, 124, 230, 104, 2, '#6a5a92'), (440, 104, 260, 98, 3, '#7a69a4'), (330, 190, 220, 82, 4, '#584a80'), (610, 200, 220, 84, 5, '#584a80')):
        A.fill(cloudy(cx, cy, rx, ry, 10, .2, s, .7), c=c, lw=3, ang=0)
    for x, y, r in ((250, 150, 34), (640, 160, 40), (470, 120, 30)): A.line([(x + r * .16 * t * math.cos(t * 1.05), y + r * .16 * t * math.sin(t * 1.05)) for t in np.linspace(0, 7, 22)], c='#c9b8ee', w=3.4, op=.55)
    return A.image()


def tube():
    """みくじ筒：六角の木の筒。口から棒が出る（棒は bou）"""
    A = P(360, 520, 631, k=1.5, ss=2); A.ground(180, 496, 124, 13)
    L = [(60, 92, 1), (118, 70, 1), (242, 70, 1), (300, 92, 1), (300, 470, 1), (242, 498, 1), (118, 498, 1), (60, 470, 1)]
    A.fill(path(L), c=WOOD, lw=3.2, ang=85)
    A.fill(path([(60, 92, 1), (118, 116, 1), (118, 498, 1), (60, 470, 1)]), c=mix(WOOD, '#fff0d8', .22), lw=2.4, ang=85); A.fill(path([(242, 116, 1), (300, 92, 1), (300, 470, 1), (242, 498, 1)]), c=mix(WOOD, '#8a5a4a', .24), lw=2.4, ang=85)
    A.fill(path([(60, 92, 1), (118, 68, 1), (242, 68, 1), (300, 92, 1), (242, 116, 1), (118, 116, 1)]), c=mix(WOOD, '#fff3dc', .4), lw=3, ang=0); A.fill(ell(180, 92, 21, 9), c='#5b4450', lw=2.2, lit=0)
    for y in (140, 432):
        A.fill(path([(57, y - 24, 1), (118, y, 1), (242, y, 1), (303, y - 24, 1), (303, y + 4, 1), (242, y + 28, 1), (118, y + 28, 1), (57, y + 4, 1)]), c=RED, lw=2.8, ang=0)
        for x in (138, 180, 222): A.fill(ell(x, y + 14, 6), c=GOLD, lw=1.7, wob=.2)
    A.fill(box(130, 186, 230, 412, 8), c='#fff8e6', lw=2.8); A.contour(box(138, 194, 222, 404, 5), RED, 2)
    paw(A, 180, 262, 2.7, '#8db9f0'); blossom(A, 180, 330, 24, PINK, 2.2, '#ffe08a'); A.fill(star(180, 378, 14, .5), c=GOLD, lw=1.8)
    return A.image()


def bou():
    A = P(60, 300, 641, k=1.4, ss=2); A.fill(box(20, 8, 40, 294, 4), c='#f0cf9c', lw=2.6, ang=85); A.fill(box(20, 8, 40, 50, 4), c=RED, lw=2.4, ang=85)
    for y in (66, 78, 90): A.line([(24, y), (36, y)], c='#8a6248', w=2.4)
    return A.image()


def slip(seed, c, edge, deco):
    """おみくじの紙。字は画面の側で入れる（まん中の y=120〜600 をあけておく）"""
    A = P(520, 740, seed, k=1.5, ss=1.5)
    m = A.fill(path([(40, 34, 1), (180, 30), (340, 36), (480, 32, 1), (484, 260), (478, 480), (482, 706, 1), (330, 702), (170, 710), (38, 704, 1), (42, 480), (36, 240)]), c=c, lw=3.2, ang=80, tex=.7)
    A.contour(box(66, 60, 454, 678, 14), edge, 3.2); A.contour(box(78, 72, 442, 666, 10), edge, 1.4)
    deco(A, m); return A.image()


def kyo():
    def d(A, m):
        for x, y, s in ((40, 34, 1), (482, 704, -1)):   # かどの、すすけた色
            for r in (150, 105, 62): A.flat(ell(x, y, r, r * .8), c='#6e5a94', op=.26, soft=16, clip=m)
        for x, y, r in ((116, 128, 30), (404, 616, 34), (398, 130, 22), (118, 610, 22)): A.line([(x + r * .15 * t * math.cos(t), y + r * .15 * t * math.sin(t)) for t in np.linspace(0, 7, 22)], c='#7d6aa6', w=3.6, op=.8)
        A.line([(300, 32), (286, 58), (306, 80), (290, 112)], [(480, 420), (456, 432), (440, 424), (420, 446)], c='#6a5a86', w=2.8, taper=.4)
        for x in (214, 306): A.fill(path([(x, 636), (x - 9, 652), (x, 662), (x + 9, 652)]), c='#a9c4ee', lw=1.7)   # しずく
    return slip(651, '#ddd6e6', '#7d6aa6', d)


def kyou():
    def d(A, m):
        A.flat(box(82, 76, 438, 662, 8), c='#ffd34f', op=.32, soft=10, clip=m)
        for x, s in ((130, 1), (390, -1)):
            for k, cc in ((1.0, '#f0705c'), (.66, '#ffb14e'), (.36, '#fff0a8')): A.fill(path([(x, 664), (x - 44 * k, 636), (x - 34 * k, 636 - 44 * k), (x - 8 * s * k, 640 - 92 * k, 1), (x + 12 * k, 636 - 50 * k), (x + 40 * k, 636 - 34 * k), (x + 40 * k, 644)]), c=cc, lw=2.2)
        for x, y in ((122, 116), (398, 116)): A.fill(star(x, y, 27, .46), c=GOLD, lw=2.3)
        paw(A, 260, 634, 2.2, '#f0705c')
    return slip(652, '#fff3cf', '#e0594d', d)


def kou():
    def d(A, m):
        for i, c in enumerate(SEVEN):   # にじの輪
            r = 166 - i * 11; A.line([(260 + r * math.cos(t), 330 - r * .98 * math.sin(t)) for t in np.linspace(.12, math.pi - .12, 17)], c=mix(c, '#ffffff', .3), w=6.6, op=.7, taper=.08, clip=m)
        for x, y, r, c in ((112, 600, 34, PINK), (164, 640, 26, '#fff3f6'), (408, 600, 34, '#fff3f6'), (356, 640, 26, PINK), (104, 540, 20, RED), (416, 540, 20, RED)): blossom(A, x, y, r, c, 2.2, '#ffe08a')
        paw(A, 260, 632, 2.3, '#8db9f0')
        for x, y, r in ((104, 112, 18), (416, 112, 18), (92, 420, 12), (428, 420, 12)): A.fill(star(x, y, r, .48), c=GOLD, lw=1.9)
    return slip(653, '#fffdf2', '#e6b34a', d)


ALL = {'shrine': shrine, 'hinode': hinode, 'cloud': cloud, 'tube': tube, 'bou': bou, 'kyo': kyo, 'kyou': kyou, 'kou': kou}


def one(n):
    p = os.path.join(DST, n + '.webp'); im = ALL[n](); im.save(p, 'WEBP', quality=86, method=6, alpha_quality=90); return n, im.size, os.path.getsize(p) // 1024


if __name__ == '__main__':
    os.makedirs(DST, exist_ok=True)
    with ProcessPoolExecutor(4) as ex:
        for r in ex.map(one, sys.argv[1:] or ALL): print(*r)
    with open(os.path.join(ROOT, 'js', 'omikuji-data.js'), 'w') as f:
        f.write(f"/* tools/garden-art/omikuji.py が書く（手で直さない）：おみくじの舞台の絵の版。?v= に付ける */\nexport const OMIKUJI_V = '{time.strftime('%Y%m%d%H%M')}';\n")
