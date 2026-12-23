"""発表会の絵（ステージ・幕・客席・月ごとの飾りと賞状）。画材は soft.py、花などの部品は items.py / room.py
python3 stage.py [名前…] → img/recital/ と js/recital-data.js（絵の版）
ステージは よこ1000×たて1200。うしろから順に重ねる：back-小/大（かべ・ゆか・ピアノ）→ deco-月（花づなと手前の飾り）→（がちゃん）→ curtain-小/大（左の幕。右は裏返して使う）→ front-小/大（わくと上の幕、舞台のはし）→ seats-小/大（客席）
賞状は よこ900×たて1300（cert-01〜12 が月、card-w が週のカード 900×620）。文字は画面の側（js/recital-ui.js）で重ねる"""
import math
import os
import sys
import time
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
from soft import P, path, ell, box, poly, cloudy, star, heart, petal, turn, line_of, mix
from homes import note, flower
from items import RED, PINK, YEL, BLUE, GRN, PUR, ORG, WHITE, leaf, blossom, maple, bow
import items
import room
from room import OAK, paw
from room_shell import boards

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DST = os.path.join(ROOT, 'img', 'recital')
W, H, FY, EDGE = 1000, 1200, 800, 1046
GOLD = '#f3cf85'; CH = 1300
rad = math.radians


def put(base, im, x, y, k=1.0, foot=True):
    """絵 im を、よこのまん中 x・下のはし y に置く"""
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    layer = Image.new('RGBA', base.size); layer.paste(im, (round(x - im.width / 2), round(y - im.height) if foot else round(y)))
    return Image.alpha_composite(base, layer)


# ---------- 月ごとの飾り ----------
def snow(A, x, y, r, c='#a9d2f4', w=4.2):
    for k in range(6):
        a = rad(60 * k + 30); q = lambda d, b=0: (x + d * math.cos(a) - b * math.sin(a), y + d * math.sin(a) + b * math.cos(a))
        ls = [[q(0), q(r)], [q(r * .52), q(r * .8, r * .26)], [q(r * .52), q(r * .8, -r * .26)]]
        A.line(*ls, c=line_of(c), w=w + 2.6, taper=.05, wob=.2); A.line(*ls, c=c, w=w, taper=.05, wob=.2)
    A.fill(ell(x, y, r * .2), c='#e9f5ff', lw=1.7, wob=.2)


def layered(A, x, y, r, c, n, inner, mid, wid=.55, rows=2, notch=0):
    for row in range(rows):
        for k in range(n):
            a = 360 / n * (k + row * .5) - 90; L = r * (1 - row * .22); o = .12 if n > 5 else .03; A.fill(petal(x + r * o * math.cos(rad(a)), y + r * o * math.sin(rad(a)), L * (1.04 - o), L * wid, a, notch), c=c if row == 0 else mix(c, '#ffffff', .22), lw=1.9, wob=.4, tex=.7)
    A.fill(ell(x, y, r * inner), c=mid, lw=1.7, wob=.3)


def leaves(A, x, y, r, c='#93c88c', angs=(200, -20, 100)):
    for a in angs: leaf(A, x + r * .45 * math.cos(rad(a)), y + r * .45 * math.sin(rad(a)), r * 1.0, r * .55, a, c, 1.9)


def motif(A, m, x, y, r, i=0):
    """m 月のかざりを1つ。i で色や形がかわる"""
    if m == 1:      # つばき
        leaves(A, x, y, r, '#7fb88a', (205, -25, 95)); layered(A, x, y, r * .95, [RED, WHITE][i % 2], 5, .26, YEL, .95, 1)
        for k in range(6): A.fill(ell(x + r * .2 * math.cos(k * 1.05), y + r * .2 * math.sin(k * 1.05), r * .07), c='#fff3b8', line=False, wob=0)
    elif m == 2:    # うめ
        c = ['#f59ab4', '#fff2f4', PINK][i % 3]
        for k in range(5): A.fill(ell(x + r * .52 * math.cos(rad(72 * k - 90)), y + r * .52 * math.sin(rad(72 * k - 90)), r * .42), c=c, lw=1.9, wob=.3)
        A.fill(ell(x, y, r * .2), c=YEL, lw=1.4, wob=.2)
        for k in range(5): a = rad(72 * k - 54); A.line([(x + r * .2 * math.cos(a), y + r * .2 * math.sin(a)), (x + r * .48 * math.cos(a), y + r * .48 * math.sin(a))], c='#e0a64e', w=1.8, op=.8)
    elif m == 3:    # チューリップ
        c = [RED, YEL, PINK][i % 3]; leaf(A, x - 2, y + r * .75, r * 1.0, r * .42, 215, '#93c88c', 1.9); leaf(A, x + 2, y + r * .75, r * 1.0, r * .42, -35, '#93c88c', 1.9)
        A.fill(path([(x, y + r * .8), (x - r * .62, y + r * .45), (x - r * .68, y - r * .75, 1), (x - r * .3, y - r * .3), (x, y - r * .92, 1), (x + r * .3, y - r * .3), (x + r * .68, y - r * .75, 1), (x + r * .62, y + r * .45)]), c=c, lw=2.2)
        A.line([(x - r * .3, y - r * .3), (x - r * .22, y + r * .2)], [(x + r * .3, y - r * .3), (x + r * .22, y + r * .2)], c=line_of(c), w=1.7, op=.55)
    elif m == 4: blossom(A, x, y, r * 1.0, ['#ffd3de', '#fff0f3', '#fbbccd'][i % 3], 1.9)                       # さくら
    elif m == 5:    # 四つ葉と白い花
        if i % 2: layered(A, x, y, r * .95, WHITE, 11, .3, YEL, .36, 1)
        else:
            for k in range(4): p = heart(x, y - r * .52, r * .47, 0); A.fill(turn(p, x, y, 90 * k + 45), c=['#9fd394', '#b4dfa3'][k % 2], lw=1.9, wob=.3)
    elif m == 6:    # あじさい
        c = ['#a9c4f5', '#cbb6f0', '#f2bcdc'][i % 3]; leaves(A, x, y, r, '#93c88c', (160, 20)); A.fill(cloudy(x, y, r * .95, r * .82, 9, .1, 3 + i), c=c, lw=2.1)
        g = np.random.default_rng(i + 2)
        for q in range(9):
            a = q * 2.4; d = r * .68 * (q / 9) ** .5; px, py = x + d * math.cos(a), y + d * .85 * math.sin(a)
            for k in range(4): A.fill(petal(px, py, r * .2, r * .2, 45 + 90 * k), c=mix(c, '#ffffff', .42), lw=1.0, wob=.1, tex=.3)
            A.fill(ell(px, py, r * .04), c='#fff3b8', line=False, wob=0)
    elif m == 7:    # 七夕の星
        c = [YEL, '#a9c9f7', PINK][i % 3]; A.fill(star(x, y, r, .5, rot=-90 + (i % 3 - 1) * 9), c=c, lw=2.2); A.shine(x - r * .2, y - r * .22, r * .16, r * .08)
    elif m == 8:    # ひまわり
        layered(A, x, y, r, '#ffd873', 13, .46, '#b98a62', .34, 2)
    elif m == 9:    # 月とききょう
        if i % 3 == 1: A.glow(x, y, r * 1.3, '#fff0b8', .5); A.fill(ell(x, y, r * .82), c='#ffe9a3', lw=2.2); A.flat(ell(x - r * .2, y + r * .16, r * .16), ell(x + r * .26, y - r * .14, r * .12), ell(x + r * .14, y + r * .34, r * .09), c='#f3cf85', op=.7)
        else: layered(A, x, y, r, ['#b3a4ea', '#cfc6f6'][i % 2], 5, .15, '#fff6cf', .78, 1)
    elif m == 10: layered(A, x, y, r, ['#f6a9c8', '#fff4f8', '#e283ac'][i % 3], 8, .2, YEL, .42, 1, .1)             # コスモス
    elif m == 11:   # もみじといちょう
        if i % 2 == 0: maple(A, x, y, r * 1.12, ['#f58f72', '#f7ad85'][i // 2 % 2], (i % 5 - 2) * 9)
        else:
            A.fill(path([(x, y + r * .55, 1), (x - r * .95, y - r * .1), (x - r * .75, y - r * .62), (x - r * .1, y - r * .72), (x, y - r * .3, 1), (x + r * .1, y - r * .72), (x + r * .75, y - r * .62), (x + r * .95, y - r * .1)]), c='#ffd873', lw=2)
            A.line([(x, y + r * .5), (x, y + r)], c=line_of('#ffd873'), w=2.6); A.line(*[[(x, y + r * .4), (x + r * d, y - r * .42)] for d in (-.62, -.3, .3, .62)], c=line_of('#ffd873'), w=1.3, op=.45)
    else:           # 12月 雪と星
        if i % 2: A.fill(star(x, y, r * .86, .5), c='#ffe39a', lw=2.1); A.shine(x - r * .16, y - r * .18, r * .14, r * .07)
        else: snow(A, x, y, r)


GREEN = {1: '#7fb88a', 7: '#a9b4e4', 9: '#a9b98a', 11: '#c79a74', 12: '#8dbb9c'}
RIBBON = {1: RED, 2: PINK, 3: '#fbc7a0', 4: '#f8b4c6', 5: '#a3d49a', 6: '#b7bdf6', 7: '#8fa6ea', 8: '#8ecbf0', 9: '#b9a8ee', 10: '#ef9fc0', 11: ORG, 12: '#8fbdf0'}


def vine(A, pts, m, step=30):
    """葉のつる"""
    c = GREEN.get(m, '#9ccf96'); p = path(pts, closed=False, n=30); A.line([tuple(q) for q in pts], c=line_of(c), w=4, taper=.1)
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    for j, s in enumerate(np.arange(step / 2, d[-1], step)):
        x, y = np.interp(s, d, p[:, 0]), np.interp(s, d, p[:, 1]); A.fill(petal(x, y, 22, 12, (62 if j % 2 else -62) + 8 * ((j * 7) % 5 - 2)), c=mix(c, '#ffffff', .12 * (j % 3)), lw=1.6, wob=.3)


def deco(m):
    A = P(W, H, 300 + m, k=1.15, ss=1.5)
    f = lambda t: (158 + 684 * t, 250 + 330 * t * (1 - t))
    vine(A, [f(t) for t in np.linspace(0, 1, 9)], m)
    for i in range(9): x, y = f((i + .5) / 9); motif(A, m, x, y + 2, [37, 31, 40][i % 3], i)
    # 手前の左右：リボンのかご
    for s in (-1, 1):
        x, y = 500 + s * 318, 1022; A.ground(x, y + 6, 92, 9)
        for i, (dx, dy, r) in enumerate(((-52, -92, 36), (50, -96, 36), (0, -132, 42), (-22, -62, 34), (30, -58, 32))): motif(A, m, x + dx * s, y + dy, r, i + (s > 0))
        q = path([(x - 66, y - 44, 1), (x + 66, y - 44, 1), (x + 50, y + 4, 1), (x - 50, y + 4, 1)]); k = A.fill(q, c='#e2bd8f', lw=2.6, ang=0)
        A.line(*[[(x - 70, y - 30 + 11 * j), (x + 70, y - 30 + 11 * j)] for j in range(3)], *[[(x - 48 + 16 * j, y - 44), (x - 40 + 13.4 * j, y + 4)] for j in range(7)], c=line_of('#e2bd8f'), w=1.6, op=.5, clip=k)
        bow(A, x, y - 28, 1.05, RIBBON[m])
    return A.image()


def motif_one(m):
    A = P(220, 220, 340 + m, k=1.5); motif(A, m, 110, 112, 76, {5: 0, 9: 0, 11: 0, 12: 0}.get(m, 0)); return A.image()


# ---------- ステージ ----------
def back_s():
    """小さなステージ：木のかべ、星の見えるまるいまど、アップライトピアノ"""
    A = P(W, H, 201, k=1.35, ss=1.5); A.fill(box(-40, -40, W + 40, FY + 10, 1), c='#fbe9cb', line=False, tex=.6, depth=.3, wob=0, lit=.4)
    for x in range(-10, W, 84): A.flat(box(x, -10, x + 40, FY, 1), c='#fff5e0', op=.75, wob=.4)
    A.fill(box(-30, 598, W + 30, FY, 1), c='#dcb088', lw=2.4, ang=0)
    for x in range(-34, W, 118): A.fill(box(x + 12, 626, x + 106, 776, 8), c='#e6c09b', lw=2, ang=0)
    A.fill(box(-30, 586, W + 30, 608, 3), c=OAK, lw=2.6, ang=0)
    # まど
    A.fill(ell(330, 430, 118), c=OAK, lw=3); s = A.fill(ell(330, 430, 97), c='#8397cf', lw=2.6, tex=.6)
    g = np.random.default_rng(4)
    for _ in range(16): A.flat(ell(330 + g.uniform(-84, 84), 430 + g.uniform(-84, 84), g.uniform(1.6, 3.2)), c='#eef2ff', clip=s, wob=0)
    A.fill(path([(352, 368), (322, 384), (316, 420), (340, 446), (376, 442), (350, 428), (340, 402)]), c='#ffe9a3', lw=2, clip=s)
    for x, y in ((276, 408), (292, 474), (384, 486)): A.fill(star(x, y, 11, .5), c=YEL, line=False, clip=s)
    A.line([(330, 334), (330, 526)], [(234, 430), (426, 430)], c=line_of(OAK), w=11, taper=.02); A.line([(330, 334), (330, 526)], [(234, 430), (426, 430)], c=OAK, w=7, taper=.02)
    # かべのランプ
    for x in (560, 800): A.glow(x, 430, 120, '#ffe7a8', .55); A.fill(path([(x - 30, 446, 1), (x - 20, 396, 1), (x + 20, 396, 1), (x + 30, 446, 1)]), c='#ffeebc', lw=2.4); A.fill(box(x - 6, 446, x + 6, 476, 3), c=GOLD, lw=2)
    im = A.image(); im = put(im, boards('#dba97c', 41).image().resize((1200, 420)), 500, FY - 2, foot=False)
    B = P(W, H, 205, k=1.3, ss=1.5); B.fill(ell(360, 936, 330, 74), c='#c9736f', lw=3, ang=0); B.contour(ell(360, 936, 300, 62), '#ffe9c4', 3.2); im = Image.alpha_composite(im, B.image())
    return light(put(im, room.upright().image(), 676, 884, 1.12), 372, 560)


def back_l():
    """大きなホール：パイプオルガンと丸天井、白いグランドピアノ"""
    A = P(W, H, 211, k=1.35, ss=1.5); A.fill(box(-40, -40, W + 40, FY + 10, 1), c='#e5e4f8', line=False, tex=.6, depth=.3, wob=0, lit=.4)
    # アーチの丸天井
    A.fill(path([(110, 812, 1), (110, 470), (230, 280), (500, 210), (770, 280), (890, 470), (890, 812, 1)]), c='#f2edfb', lw=2.8)
    A.fill(path([(150, 812, 1), (150, 486), (256, 316), (500, 252), (744, 316), (850, 486), (850, 812, 1)]), c='#fdf6e6', lw=2.4)
    for k in range(9): a = rad(180 + 22.5 * k); A.fill(star(500 + 372 * math.cos(a), 512 + 270 * math.sin(a), 13, .5), c=GOLD, lw=1.7)
    # パイプ
    hs = [300, 345, 388, 425, 455, 478, 455, 425, 388, 345, 300]
    for i, h in enumerate(hs):
        x = 500 + (i - 5) * 56; top = 770 - h
        A.fill(box(x - 22, top, x + 22, 790, 21), c=['#f6dca4', '#f0cd8c'][i % 2], lw=2.3, ang=90)
        A.fill(path([(x - 13, 704), (x, 676), (x + 13, 704), (x, 712)]), c='#b98f5e', lw=1.6); A.line([(x - 10, top + 40), (x - 10, 640)], c='#fffbe9', w=5, op=.7)
    A.fill(box(176, 734, 824, 812, 6), c='#c79168', lw=2.8, ang=0)
    for x in range(200, 800, 62): A.fill(box(x, 750, x + 48, 798, 6), c='#d6a57e', lw=1.8, ang=0)
    for s in (-1, 1):   # はしら
        x = 500 + s * 452; A.fill(box(x - 46, 200, x + 46, 812, 4), c='#f8f1ff', lw=2.7, ang=90); A.line(*[[(x + d, 240), (x + d, 780)] for d in (-24, 0, 24)], c='#c6bfe2', w=2.6, op=.7, taper=.05)
        A.fill(box(x - 60, 776, x + 60, 812, 5), c=GOLD, lw=2.4, ang=0); A.glow(x, 440, 110, '#ffe7a8', .6); A.fill(ell(x, 430, 25), c='#fff3c8', lw=2.4); A.fill(box(x - 6, 455, x + 6, 494, 3), c=GOLD, lw=2)
    im = A.image(); im = put(im, boards('#e3b78c', 43).image().resize((1200, 420)), 500, FY - 2, foot=False)
    B = P(W, H, 215, k=1.3, ss=1.5); B.fill(ell(500, 936, 420, 82), c='#7f94d8', lw=3, ang=0); B.contour(ell(500, 936, 388, 69), '#ffe5a8', 3.6); im = Image.alpha_composite(im, B.image())
    return light(put(im, room.grandwhite().image(), 652, 900, 1.16), 350, 560)


def light(im, x, w):
    """上からのスポットライト"""
    yy, xx = np.mgrid[0:H, 0:W].astype('f4'); half = 60 + (w * .5 - 60) * np.clip(yy / 960, 0, 1)
    beam = np.clip(1.25 - np.abs(xx - x) / np.maximum(half, 1), 0, 1) ** 1.3 * .30 * np.clip((985 - yy) / 40, 0, 1)
    pool = np.clip(1 - np.hypot((xx - x) / (w * .62), (yy - 958) / 78), 0, 1) ** .9 * .62
    a = np.clip(np.maximum(beam, pool), 0, 1); lay = np.dstack([np.full((H, W), 255.), np.full((H, W), 246.), np.full((H, W), 207.), a * 255]).astype('u1')
    return Image.alpha_composite(im, Image.fromarray(lay, 'RGBA'))


VEL = {'s': '#df7f7d', 'l': '#6f86d2'}


def curtain(kind):
    """左の幕（とじた時に、右のはしがまん中に来る）。よこ540×たて1060"""
    c = VEL[kind]; w, h = 540, 1050; A = P(w, h, 221, k=1.5, ss=1.5); n = 9; q = w / n
    hem = [(i * q / 2, h - 22 - (12 if i % 2 else 0)) for i in range(2 * n + 1)][::-1]
    m = A.fill(path([(0, -20, 1), (w, -20, 1), *hem]), c=c, lw=3, ang=90, tex=.9)
    for i in range(n):
        x = i * q
        A.flat(path([(x + q * .62, -20), (x + q * .98, -20), (x + q * 1.0, h * .5), (x + q * .98, h), (x + q * .55, h), (x + q * .66, h * .5)]), c=mix(c, '#3f3a78', .30), op=.55, soft=9, clip=m)
        A.flat(path([(x + q * .16, -20), (x + q * .32, -20), (x + q * .34, h * .5), (x + q * .30, h), (x + q * .12, h), (x + q * .18, h * .5)]), c=mix(c, '#ffffff', .45), op=.5, soft=8, clip=m)
        A.line([(x + q, -10), (x + q + 3, h * .45), (x + q - 1, h - 30)], c=line_of(c), w=2.2, op=.55, clip=m)
    A.fill(path([(0, h - 92, 1), (w, h - 92, 1), (w, h - 66, 1), (0, h - 66, 1)]), c=GOLD, lw=2.2, ang=0, clip=m)
    for i in range(0, w, 15): A.line([(i + 7, h - 64), (i + 8, h - 36)], c='#e8bd68', w=5, clip=m, taper=.3)
    if kind == 'l':
        for r, y in enumerate(range(130, h - 160, 190)):
            for i in range(3): A.fill(star(90 + i * 180 + (r % 2) * 90, y, 15, .5), c=GOLD, line=False, clip=m)
    return A.image()


def front(kind):
    """上の幕と、舞台のはし（すける）"""
    c = VEL[kind]; A = P(W, H, 231, k=1.5, ss=1.5); g = mix(c, '#ffffff', .05)
    # 舞台のはし
    A.fill(box(-30, EDGE, W + 30, EDGE + 26, 4), c='#e9c49a' if kind == 's' else '#fbf1dc', lw=2.8, ang=0); A.fill(box(-30, EDGE + 26, W + 30, H + 30, 1), c='#b98662' if kind == 's' else '#8f9bd0', lw=2.8, ang=0)
    for x in range(40, W, 115):
        A.glow(x, EDGE - 8, 46, '#ffeab0', .75); A.fill(path([(x - 20, EDGE + 4, 1), (x - 17, EDGE - 12), (x, EDGE - 21), (x + 17, EDGE - 12), (x + 20, EDGE + 4, 1)]), c='#fff0bd', lw=2.3)
    if kind == 'l':       # 金のわく
        for x0, x1 in ((-30, 34), (W - 34, W + 30)): A.fill(box(x0, -30, x1, EDGE, 3), c=GOLD, lw=2.8, ang=90)
        for y in range(330, EDGE, 120):
            for x in (17, W - 17): A.fill(ell(x, y, 9), c='#fff3cf', lw=1.7)
    else:
        for x0, x1 in ((-30, 26), (W - 26, W + 30)): A.fill(box(x0, -30, x1, EDGE, 3), c=OAK, lw=2.8, ang=90)
    # 上の幕（ひだ）
    n = 5; q = W / n
    for i in range(n):
        x = i * q; d = 214 if i % 2 == 0 else 196
        m = A.fill(path([(x - 14, -20, 1), (x + q + 14, -20, 1), (x + q + 6, 96, 1), (x + q * .84, d - 34), (x + q * .5, d), (x + q * .16, d - 34), (x - 6, 96, 1)]), c=g, lw=3, ang=20)
        for k, t in enumerate((.32, .56, .8)):
            A.line([(x - 6, 96 * t), (x + q * .2, (d - 30) * t + 8), (x + q * .5, d * t + 8), (x + q * .8, (d - 30) * t + 8), (x + q + 6, 96 * t)], c=line_of(c), w=2.4, op=.45, clip=m)
            A.flat(path([(x + 14, 96 * t + 4), (x + q * .5, d * t + 14), (x + q - 14, 96 * t + 4), (x + q * .5, d * t + 34)]), c=mix(c, '#ffffff', .4), op=.4, soft=8, clip=m)
        e = lambda o: [(x - 6, 96 + o), (x + q * .16, d - 34 + o), (x + q * .5, d + o), (x + q * .84, d - 34 + o), (x + q + 6, 96 + o)]
        A.line(e(4), c=line_of(GOLD), w=17, taper=.02); A.line(e(4), c=GOLD, w=12, taper=.02)
    for i in range(n + 1):
        x = min(max(i * q, 30), W - 30); A.fill(ell(x, 92, 17), c=GOLD, lw=2.4); A.fill(path([(x - 10, 106, 1), (x + 10, 106, 1), (x + 17, 160, 1), (x - 17, 160, 1)]), c='#eebf6a', lw=2.3); A.line(*[[(x + dd, 116), (x + dd * 1.6, 156)] for dd in (-6, 0, 6)], c=line_of(GOLD), w=1.7, op=.5)
    A.fill(box(-30, -30, W + 30, 30, 2), c=GOLD if kind == 'l' else OAK, lw=2.8, ang=0)
    x, y = 500, 52
    A.fill(path([(x - 76, 6), (x - 64, 76), (x, 118), (x + 64, 76), (x + 76, 6)]), c='#fff6df', lw=3); A.fill(path([(x - 62, 12), (x - 52, 68), (x, 101), (x + 52, 68), (x + 62, 12)]), c=mix(c, '#ffffff', .25), lw=2)
    if kind == 'l': A.fill(star(x, y, 30, .5), c='#ffe08a', lw=2.4)
    else: note(A, x - 7, y + 20, 1.25, '#ffe08a', 2.4)
    return A.image()


FUR = ['#c9a88f', '#e6d9d0', '#a9b1cc', '#f0cfa8', '#b79a90', '#d5c4e0', '#e9b9a4']


def seat_row(A, y, n, r, off, seed, seatc, dim):
    g = np.random.default_rng(seed); gap = W / n
    for i in range(n + 1):
        x = (i + off) * gap; c = mix(FUR[int(g.integers(0, 7))], '#4a4f86', dim); t = int(g.integers(0, 4)); yy = y + g.uniform(-6, 6)
        if t == 0:
            for s in (-1, 1): A.fill(ell(x + s * r * .72, yy - r * .72, r * .34), c=c, lw=2.4)                                  # くま
        elif t == 1:
            for s in (-1, 1): A.fill(ell(x + s * r * .38, yy - r * 1.35, r * .24, r * .72, s * 9), c=c, lw=2.4)                 # うさぎ
        elif t == 2:
            for s in (-1, 1): A.fill(poly([(x + s * r * .92, yy - r * .3), (x + s * r * .82, yy - r * 1.28), (x + s * r * .16, yy - r * .84)], 6), c=c, lw=2.4)     # ねこ
        else: A.fill(path([(x - 4, yy - r * .9, 1), (x - 12, yy - r * 1.3), (x + 2, yy - r * 1.16), (x + 12, yy - r * 1.36), (x + 8, yy - r * .9, 1)]), c=c, lw=2.2)    # とり
        A.fill(ell(x, yy, r, r * .92), c=c, lw=2.7)
        A.fill(path([(x - gap * .46, y + 150, 1), (x - gap * .46, y + r * .72), (x - gap * .3, y + r * .42), (x + gap * .3, y + r * .42), (x + gap * .46, y + r * .72), (x + gap * .46, y + 150, 1)]), c=mix(seatc, '#4a4f86', dim), lw=2.8)


def seats(kind):
    """客席（うしろ姿。うすぐらい）。よこ1000×たて200"""
    A = P(W, 210, 241, k=1.4, ss=1.5)
    if kind == 's': seat_row(A, 112, 6, 50, .45, 5, '#d98583', .22)
    else: seat_row(A, 74, 10, 31, .1, 9, '#7d8fd6', .42); seat_row(A, 134, 8, 41, .5, 12, '#7d8fd6', .22)
    return A.image()


# ---------- 賞状 ----------
PAPER = '#fffaec'


def swirl(A, x, y, sx, sy, c):
    """すみの金の線：L の形で、両はしが内がわに巻く"""
    def curl(cx, cy, a0, d, R=25, turns=1.35): return [(cx + R * (1 - .82 * t) * math.cos(rad(a0) + d * 2 * math.pi * turns * t), cy + R * (1 - .82 * t) * math.sin(rad(a0) + d * 2 * math.pi * turns * t)) for t in np.linspace(0, 1, 15)]
    one = [(6, 60), (2, 100)] + curl(29, 128, 180, -1); two = [(60, 6), (100, 2)] + curl(128, 29, -90, 1)
    q = lambda ps: [(x + sx * a, y + sy * b) for a, b in ps]; ls = [q([(22, 22)] + one), q([(22, 22)] + two)]
    for w, cc in ((7.4, line_of(GOLD)), (4.6, c)): A.line(*ls, c=cc, w=w, taper=.35, wob=.2)
    A.fill(turn(heart(x + sx * 24, y + sy * 24, 11), x + sx * 24, y + sy * 24, 0), c=RED, lw=1.8)

def paper(w, h, c, seed):
    A = P(w, h, seed, k=1.25, ss=1.5); A.fill(box(6, 6, w - 6, h - 6, 16), c=PAPER, lw=2.6, tex=.5, depth=.4)
    A.fill(box(30, 30, w - 30, h - 30, 12), c=mix(c, '#ffffff', .42), lw=2.2, tex=.5, depth=.3); A.fill(box(56, 56, w - 56, h - 56, 10), c=PAPER, lw=2.2, tex=.45, depth=.3)
    A.contour(box(72, 72, w - 72, h - 72, 8), mix(GOLD, '#b98a4e', .3), 1.7)
    return A


def cluster(A, m, x, y, s, n, seed=0):
    """すみの花たば。s = (よこの向き, たての向き)"""
    c = GREEN.get(m, '#9ccf96')
    for a in (8, 34, 58, 82): aa = math.degrees(math.atan2(s[1] * math.sin(rad(a)), s[0] * math.cos(rad(a)))); leaf(A, x + s[0] * 34 * math.cos(rad(a)), y + s[1] * 34 * math.sin(rad(a)), 92 + (a % 3) * 14, 36, aa, c, 2)
    for i, (dx, dy, r) in enumerate(((118, 8, 30), (6, 122, 30), (76, 74, 27), (64, 12, 38), (12, 62, 38), (22, 14, 48))[-n:]): motif(A, m, x + s[0] * dx, y + s[1] * dy, r, i + seed)


def cert(m):
    A = paper(900, CH, RIBBON[m], 260 + m); swirl(A, 792, 108, -1, 1, GOLD)
    cluster(A, m, 82, 84, (1, 1), 6); cluster(A, m, 818, CH - 84, (-1, -1), 6, 1)
    # 上のリボンの紋
    x, y = 450, 74; c = RIBBON[m]
    for s in (-1, 1): A.fill(path([(x + s * 12, y + 30, 1), (x + s * 34, y + 96, 1), (x + s * 50, y + 80, 1), (x + s * 74, y + 82, 1), (x + s * 40, y + 14, 1)]), c=c, lw=2.3)
    for k in range(14): A.fill(petal(x, y, 60, 28, 360 / 14 * k), c=mix(c, '#ffffff', .15 * (k % 2)), lw=1.9, wob=.3)
    A.fill(ell(x, y, 38), c='#ffe5a3', lw=2.4); note(A, x - 7, y + 15, 1.0, '#fffaf0', 2)
    return A.image()


def card_w():
    A = paper(900, 620, '#f4b0a6', 281); A.flat(ell(208, 330, 122, 150), c='#fde3dc', soft=3); A.contour(ell(208, 330, 122, 150), mix(GOLD, '#b98a4e', .2), 1.8)
    for x, y, s, c in ((108, 168, 1.15, BLUE), (312, 176, 1.0, YEL), (206, 128, .95, PINK)): note(A, x, y, s, c, 1.9)
    return A.image()


def stamp():
    """がちゃんの肉球のはんこ"""
    A = P(220, 220, 291, k=1.5); c = '#e2736f'; A.flat(ell(110, 110, 96), c=c, op=.92, soft=.8); A.flat(ell(110, 110, 84), c='#fffaec', op=.96, soft=.8); A.flat(ell(110, 110, 78), c=c, op=.92, soft=.8); paw(A, 110, 124, 4.6, '#fffaec'); return A.image()


ALL = {'back-s': back_s, 'back-l': back_l, 'curtain-s': lambda: curtain('s'), 'curtain-l': lambda: curtain('l'), 'front-s': lambda: front('s'), 'front-l': lambda: front('l'), 'seats-s': lambda: seats('s'), 'seats-l': lambda: seats('l'), 'card-w': card_w, 'stamp': stamp,
       **{f'deco-{m:02d}': (lambda m=m: deco(m)) for m in range(1, 13)}, **{f'cert-{m:02d}': (lambda m=m: cert(m)) for m in range(1, 13)}, **{f'm-{m:02d}': (lambda m=m: motif_one(m)) for m in range(1, 13)}}


def one(n):
    p = os.path.join(DST, n + '.webp'); im = ALL[n]()
    if n.startswith('back'): im = im.convert('RGB')
    im.save(p, 'WEBP', quality=84, method=6, alpha_quality=88); return n, im.size, os.path.getsize(p) // 1024


if __name__ == '__main__':
    os.makedirs(DST, exist_ok=True)
    with ProcessPoolExecutor(4) as ex:
        for r in ex.map(one, sys.argv[1:] or ALL): print(*r)
    with open(os.path.join(ROOT, 'js', 'recital-data.js'), 'w') as f:
        f.write(f"/* tools/garden-art/stage.py が書く（手で直さない）：発表会の絵の版。?v= に付ける */\nexport const REC_V = '{time.strftime('%Y%m%d%H%M')}';\n")
