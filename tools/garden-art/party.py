"""お祝いの舞台の絵（夜の雪の庭の舞台・旗・ケーキ・風船・ぼうし・招待状）。画材は soft.py、部品は stage.py / items.py
python3 party.py [名前…] → img/party/ と js/party-data.js（絵の版）
舞台は よこ1200×たて820。空はすける（星と花火は画面の側で描く）。だん（うしろの4人が立つ所）の足もとは y=420、前の床は y=620 あたり"""
import math
import os
import sys
import time
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from soft import P, path, ell, box, poly, cloudy, star, heart, petal, line_of, mix
from homes import note
from items import RED, PINK, YEL, bow
from room import paw
from stage import swirl, GOLD, ROOT

DST = os.path.join(ROOT, 'img', 'party')
SEVEN = ['#e8716c', '#f3a3c0', '#8fcf9d', '#8db9f0', '#f7d774', '#b79be6', '#f4ab74']   # 7人の色
CREAM = '#fffaf0'
rad = math.radians


def pine(A, x, y, h, seed):
    """雪をかぶった木と、あかり"""
    c = '#4f7f86'; g = np.random.default_rng(seed); w = h * .36
    A.fill(box(x - h * .04, y - h * .12, x + h * .04, y, 2), c='#7a6a72', lw=2)
    for i, (t, k) in enumerate(((.08, 1), (.34, .78), (.58, .54))):
        b = y - h * t; ww = w * k; hh = h * .42
        m = A.fill(path([(x, b - hh, 1), (x + ww * .5, b - hh * .42), (x + ww, b, 1), (x + ww * .5, b + 5), (x, b - 2), (x - ww * .5, b + 5), (x - ww, b, 1), (x - ww * .5, b - hh * .42)]), c=mix(c, '#cfe6ee', .08 * i), lw=2.2, ang=-75)
        A.flat(path([(x, b - hh), (x + ww * .42, b - hh * .5), (x + ww * .1, b - hh * .42), (x - ww * .3, b - hh * .34), (x - ww * .56, b - hh * .4)]), c='#eef5ff', op=.9, soft=1.5, clip=m)
    for _ in range(7):
        t = g.uniform(.08, .8); q = x + g.uniform(-1, 1) * w * (1 - t) * .72; yy = y - h * t; cc = SEVEN[int(g.integers(0, 7))]
        A.glow(q, yy, 17, mix(cc, '#fff6c8', .5), .8); A.fill(ell(q, yy, 4.4), c=mix(cc, '#fffbe0', .35), line=False, wob=0)
    A.glow(x, y - h, 40, '#ffe9a0', .75); A.fill(star(x, y - h, h * .075, .5), c='#ffe08a', lw=1.9)


def stage():
    A = P(1200, 820, 501, k=1.3, ss=1.5)
    # とおくの雪の丘
    A.fill(path([(-60, 260), (160, 158), (420, 236), (640, 176), (900, 232), (1080, 150), (1270, 250), (1270, 840, 1), (-60, 840, 1)]), c='#a9b8e2', lw=2.6, ang=-20, sh='#8b9bd0', hi='#d5def6')
    for i, (x, y, h) in enumerate(((92, 316, 238), (232, 296, 150), (1112, 312, 246), (968, 294, 156), (372, 296, 104), (838, 300, 112))): pine(A, x, y, h, 60 + i)
    A.fill(path([(-60, 330), (220, 282), (520, 312), (800, 286), (1040, 300), (1270, 280), (1270, 840, 1), (-60, 840, 1)]), c='#dfe7fa', lw=2.6, ang=-15, sh='#b4c0e6')
    # だん
    top = path([(150, 372, 1), (1050, 372, 1), (1096, 452, 1), (104, 452, 1)]); A.fill(top, c='#e9c79c', lw=3, ang=0)
    for t in (.33, .66): A.line([(150 - 46 * t, 372 + 80 * t), (1050 + 46 * t, 372 + 80 * t)], c=line_of('#e9c79c'), w=1.7, op=.45)
    f = A.fill(box(104, 450, 1096, 520, 4), c='#6f86d2', lw=3, ang=0)
    for i in range(13): x = 128 + i * 78.6; A.glow(x, 486, 34, '#fff0b4', .7); A.fill(ell(x, 486, 11), c='#fff6cf', lw=2)
    A.fill(box(92, 442, 1108, 462, 5), c=GOLD, lw=2.6, ang=0)
    # 前の床
    A.fill(path([(60, 520, 1), (1140, 520, 1), (1240, 740, 1), (-40, 740, 1)]), c='#e3b78c', lw=3, ang=0)
    for t in (.18, .4, .66): A.line([(60 - 100 * t, 520 + 220 * t), (1140 + 100 * t, 520 + 220 * t)], c=line_of('#e3b78c'), w=1.9, op=.5)
    for i in range(9):
        t = [0, .18, .4, .66][i % 4]; t1 = [.18, .4, .66, 1][i % 4]; x = 160 + i * 112; k = (x - 600) / 540
        A.line([(x + k * 100 * t, 520 + 220 * t), (x + k * 100 * t1, 520 + 220 * t1)], c=line_of('#e3b78c'), w=1.7, op=.4)
    A.fill(ell(600, 640, 430, 82), c='#5f7fd0', lw=3.2, ang=0); A.contour(ell(600, 640, 398, 70), '#ffe5a8', 3.6)
    for i in range(14): a = rad(360 / 14 * i + 13); A.fill(star(600 + 372 * math.cos(a), 640 + 62 * math.sin(a), 11, .5), c=GOLD, line=False)
    # 舞台のはし
    A.fill(box(-40, 738, 1240, 768, 4), c='#fbf1dc', lw=2.8, ang=0); A.fill(box(-40, 768, 1240, 860, 1), c='#7284cc', lw=2.8, ang=0)
    for i in range(11):
        x = 50 + i * 110; A.glow(x, 730, 52, '#ffeab0', .75); A.fill(path([(x - 22, 742, 1), (x - 18, 724), (x, 714), (x + 18, 724), (x + 22, 742, 1)]), c='#fff0bd', lw=2.3)
    return A.image()


def flags():
    """7色の旗のつなぎ。上のはしは絵の外へ"""
    A = P(1200, 250, 511, k=1.35, ss=1.5)
    def rope(x0, y0, x1, y1, d, n, off, s):
        f = lambda t: (x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + d * 4 * t * (1 - t))
        A.line([f(t) for t in np.linspace(0, 1, 9)], c='#fff3cf', w=4, taper=.05)
        for i in range(n):
            t = (i + .5) / n; x, y = f(t); xa, ya = f(t - .42 / n); xb, yb = f(t + .42 / n); c = SEVEN[(i + off) % 7]
            nx, ny = -(yb - ya), (xb - xa); L = math.hypot(nx, ny); nx, ny = nx / L, ny / L; h = 92 * s
            A.fill(path([(xa, ya, 1), (xb, yb, 1), ((xa + xb) / 2 + nx * h, (ya + yb) / 2 + ny * h, 1)]), c=c, lw=2.7, ang=80)
            cx, cy = x + nx * h * .33, y + ny * h * .33
            if i % 2: A.fill(star(cx, cy, 14 * s, .5), c=CREAM, lw=1.6)
            else: note(A, cx - 5 * s, cy + 10 * s, .72 * s, CREAM, 1.6)
    rope(-30, 10, 1230, 10, 96, 14, 0, 1.0)
    return A.image()


def cake():
    """3だんのケーキ。いちばん下に鍵盤、まん中に五線と音符。ろうそくは7本（火は画面の側で）。白い札に名前がのる"""
    A = P(700, 720, 521, k=1.45, ss=1.5); cx = 350
    A.ground(cx, 700, 300, 16)
    A.fill(ell(cx, 664, 318, 44), c='#f4f0ff', lw=3.2, ang=0); A.fill(path([(cx - 316, 668), (cx - 250, 700), (cx, 712), (cx + 250, 700), (cx + 316, 668), (cx + 200, 700), (cx, 706), (cx - 200, 700)]), c=GOLD, lw=2.4, ang=0)

    def tier(w, y0, y1, e, c):
        m = A.fill(path([(cx - w, y0, 1), (cx - w, y1 - e * .4), (cx - w * .7, y1 + e * .62), (cx, y1 + e), (cx + w * .7, y1 + e * .62), (cx + w, y1 - e * .4), (cx + w, y0, 1)]), c=c, lw=3.1, ang=80)
        return m
    # 下のだん：鍵盤
    m = tier(268, 470, 646, 30, '#fff4e2')
    ar = lambda x, y: y + 30 * math.sqrt(max(0, 1 - ((x - cx) / 285) ** 2))
    n = 18
    pts = [cx + 268 * math.sin(rad(-88 + 176 * i / n)) for i in range(n + 1)]
    for i in range(n):
        a, b = pts[i], pts[i + 1]; A.fill(path([(a, ar(a, 548), 1), (b, ar(b, 548), 1), (b, ar(b, 622), 1), (a, ar(a, 622), 1)]), c='#ffffff', lw=1.9, ang=80, clip=m, tex=.4, wob=.3)
    for i in range(1, n):
        if (i - 1) % 7 in (2, 6): continue
        x = pts[i]; w = 11 * math.cos(math.asin(max(-1, min(1, (x - cx) / 285)))) + 2; A.fill(path([(x - w, ar(x, 548), 1), (x + w, ar(x, 548), 1), (x + w, ar(x, 592), 1), (x - w, ar(x, 592), 1)]), c='#4b5688', lw=1.6, clip=m, wob=.3)
    # クリーム
    def cream(w, y, e, k, c='#fffdf8', dec=None):
        for i in range(k + 1):
            a = rad(-90 + 180 * i / k); x = cx + w * math.sin(a); yy = y + e * math.cos(a); A.fill(ell(x, yy, w * 2.6 / k * .62, 15), c=c, lw=2.2, wob=.4)
    A.fill(ell(cx, 470, 268, 32), c='#fffaf0', lw=3, ang=0); cream(262, 474, 30, 17); cream(268, 636, 30, 19, '#fbd3de')
    # まん中のだん
    m2 = tier(196, 316, 470, 24, '#cfe2fb')
    for j in range(5): A.line([(cx - 196 + 392 * t, 368 + 15 * j + 24 * math.sqrt(max(0, 1 - (2 * t - 1) ** 2))) for t in np.linspace(0, 1, 11)], c='#ffffff', w=3.4, taper=.02, clip=m2)
    for i, x in enumerate((-176, 172)): note(A, cx + x - 4, 432 - 6 * i, 1.0, SEVEN[[0, 5][i]], 2.0)
    A.fill(ell(cx, 316, 196, 25), c='#fffaf0', lw=3, ang=0); cream(192, 320, 23, 14); cream(196, 462, 24, 15)
    # いちご
    def berry(x, y, s=1.0):
        A.fill(path([(x, y + 22 * s), (x - 19 * s, y - 2 * s), (x - 11 * s, y - 17 * s), (x, y - 14 * s), (x + 11 * s, y - 17 * s), (x + 19 * s, y - 2 * s)]), c='#ee6a6a', lw=2.2)
        for dx, dy in ((-7, -3), (6, -4), (0, 7)): A.fill(ell(x + dx * s, y + dy * s, 1.7 * s, 2.4 * s), c='#ffe9a3', line=False, wob=0)
        for a in (-150, -90, -30): A.fill(petal(x, y - 14 * s, 15 * s, 8 * s, a), c='#8fca90', lw=1.5, wob=.2)
    for x in (-226, -196, 196, 226): berry(cx + x, 466 + (8 if abs(x) < 200 else 0), 1.05)
    # 上のだん
    tier(124, 192, 316, 17, '#fbd3de'); A.fill(ell(cx, 192, 124, 17), c='#fffaf0', lw=3, ang=0); cream(121, 196, 16, 10); cream(124, 308, 17, 11)
    for x in (-160, 160): berry(cx + x, 312, .95)
    for i, x in enumerate((-78, -26, 26, 78)): A.fill(star(cx + x, 254 + (5 if abs(x) < 50 else 0), 14, .5), c=SEVEN[[3, 4, 2, 5][i]], lw=1.9)
    # ろうそく（まん中が青）
    for i, k in enumerate((0, 1, 2, 3, 4, 5, 6)):
        x = cx + (i - 3) * 31; y = 186 + 8 * math.cos((i - 3) / 3.4); h = 84 + (14 if i == 3 else 0); c = SEVEN[k]
        b = A.fill(box(x - 8, y - h, x + 8, y, 4), c=c, lw=2.3, ang=90)
        A.line(*[[(x - 9, y - 10 - 20 * q), (x + 9, y - 24 - 20 * q)] for q in range(5)], c='#fffaf0', w=4.6, op=.85, clip=b, taper=.05); A.line([(x, y - h), (x + 1, y - h - 10)], c='#6a5a58', w=2.6, taper=.1)
    # 名前の札
    A.fill(path([(cx - 142, 366, 1), (cx + 142, 366, 1), (cx + 158, 408), (cx + 142, 450, 1), (cx - 142, 450, 1), (cx - 158, 408)]), c='#fff6df', lw=3, ang=0); A.contour(box(cx - 136, 374, cx + 136, 442, 10), mix(GOLD, '#b98a4e', .35), 1.7)
    return A.image()


def balloons():
    """7色の風船のたば（左。右は裏返して使う）"""
    A = P(420, 700, 531, k=1.45, ss=1.5); bx, by = 214, 640
    spec = [(120, 130, 62, 0), (262, 96, 64, 4), (196, 214, 66, 3), (332, 214, 58, 2), (74, 262, 56, 5), (292, 322, 56, 1), (150, 344, 54, 6)]
    A.line(*[[(x, y + r * 1.2), ((x * .4 + bx * .6), (y + by) / 2), (bx, by)] for x, y, r, _ in spec], c='#fff3cf', w=2.4, taper=.05)
    for x, y, r, i in spec:
        c = SEVEN[i]; A.fill(poly([(x - 8, y + r * 1.26), (x, y + r * 1.1), (x + 8, y + r * 1.26)], 2), c=c, lw=2)
        A.fill(path([(x, y - r * 1.08), (x + r * .72, y - r * .8), (x + r, y - r * .06), (x + r * .62, y + r * .76), (x, y + r * 1.14), (x - r * .62, y + r * .76), (x - r, y - r * .06), (x - r * .72, y - r * .8)]), c=c, lw=2.8)
        A.shine(x - r * .42, y - r * .46, r * .15, r * .28, 28, .75)
        if i in (3, 4): (A.fill(star(x + 2, y + 6, r * .4, .5), c=CREAM, lw=2) if i == 3 else note(A, x - 10, y + 18, 1.35, CREAM, 2))
    bow(A, bx, by - 4, 1.35, '#8db9f0')
    return A.image()


def hat():
    """がちゃんのとんがりぼうし"""
    A = P(300, 330, 541, k=1.7, ss=2)
    m = A.fill(path([(150, 40, 1), (236, 276, 1), (150, 304), (64, 276, 1)]), c='#6f97e6', lw=3, ang=75)
    for i, (y, c) in enumerate(((112, YEL), (168, CREAM), (224, PINK))): A.fill(path([(20, y + 22, 1), (150, y + 40), (280, y + 22, 1), (280, y + 48, 1), (150, y + 66), (20, y + 48, 1)]), c=c, lw=2, clip=m, ang=0)
    A.contour(path([(150, 40, 1), (236, 276, 1), (150, 304), (64, 276, 1)]), line_of('#6f97e6'), 3)
    for i in range(9): t = i / 8; x = 60 + 180 * t; A.fill(ell(x, 276 + 28 * math.sin(math.pi * t), 15), c='#fffdf6', lw=2.2)
    for i in range(10): A.fill(petal(150, 42, 34, 17, 36 * i), c=SEVEN[i % 7], lw=1.7, wob=.3)
    A.fill(ell(150, 42, 11), c='#ffe08a', lw=2)
    return A.image()


def invite():
    """招待状"""
    A = P(520, 380, 551, k=1.5, ss=1.5); A.ground(260, 356, 200, 12)
    A.fill(box(40, 60, 480, 350, 16), c='#fff8e6', lw=3.2); A.line([(46, 344), (218, 206)], [(474, 344), (302, 206)], c=line_of('#fff8e6'), w=2.4, op=.7)
    A.fill(path([(42, 66, 1), (478, 66, 1), (282, 238), (238, 238)]), c='#8db9f0', lw=3.1, ang=20)
    for i, c in enumerate(SEVEN): x = 104 + i * 52; A.fill(star(x, 94 + 26 * math.sin(math.pi * i / 6), 11, .5), c=mix(c, '#fffbe8', .15), lw=1.6)
    A.fill(ell(260, 226, 42), c='#e8716c', lw=3); A.contour(ell(260, 226, 33), mix('#e8716c', '#ffffff', .4), 1.8); paw(A, 260, 234, 2.0, '#fff4ea')
    bow(A, 420, 64, 1.3, YEL)
    return A.image()


ALL = {'stage': stage, 'flags': flags, 'cake': cake, 'balloons': balloons, 'hat': hat, 'invite': invite}


def one(n):
    p = os.path.join(DST, n + '.webp'); im = ALL[n](); im.save(p, 'WEBP', quality=86, method=6, alpha_quality=90); return n, im.size, os.path.getsize(p) // 1024


if __name__ == '__main__':
    os.makedirs(DST, exist_ok=True)
    with ProcessPoolExecutor(4) as ex:
        for r in ex.map(one, sys.argv[1:] or ALL): print(*r)
    with open(os.path.join(ROOT, 'js', 'party-data.js'), 'w') as f:
        f.write(f"/* tools/garden-art/party.py が書く（手で直さない）：お祝いの舞台の絵の版。?v= に付ける */\nexport const PARTY_V = '{time.strftime('%Y%m%d%H%M')}';\n")
