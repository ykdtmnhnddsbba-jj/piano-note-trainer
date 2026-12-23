"""がちゃんの家の中：かべ紙・ゆか・部屋の骨組み（天井・はしら・扉・だんろ・ベランダなど）
python3 room_shell.py [名前…] → img/room/wall-*.webp（1200×620）floor-*.webp（1200×310。上のはしが部屋の y=590）shell-*.webp（1200×900、すける）
青い扉はどの部屋も同じ場所（まん中 x=235、下 y=606）。家の外の玄関（homes.door）と同じ形と色"""
import math
import sys
import numpy as np
from soft import P, path, ell, box, poly, star, heart, petal, line_of, mix
from homes import note, WOOD, DOOR, STONE, ROOF, bush
from items import RED, PINK, YEL, BLUE, GRN, PUR, ORG
from room import paw, hole, glare, OAK, CREAM

W, FY = 1200, 600
BEAM = '#d9ae82'


# ---------- かべ紙 ----------
def _wall(c, seed):
    A = P(W, 620, seed, k=1.4, ss=1.5); A.fill(box(-40, -40, W + 40, 660, 1), c=c, line=False, tex=.55, depth=.3, wob=0, lit=.4); return A


def _grid(dx, dy, x0=30, y0=36):
    for r, y in enumerate(range(y0, 630, dy)):
        for i, x in enumerate(range(x0 + (r % 2) * dx // 2, W + dx, dx)): yield r, i, x, y


def w_cream():
    A = _wall('#fdf0d8', 1)
    for x in range(20, W, 80): A.flat(box(x, -10, x + 38, 640, 1), c='#fff8ea', op=.8, wob=.4)
    return A


def w_mint():
    A = _wall('#e1f1e2', 2)
    for r, i, x, y in _grid(110, 78): paw(A, x, y, .8, '#c6e3ca', .9)
    return A


def w_pink():
    A = _wall('#fbe6ea', 3)
    for r, i, x, y in _grid(96, 66): A.flat(heart(x, y, 9), c='#f6ccd6', op=.85)
    return A


def w_sky():
    A = _wall('#dbe8f8', 4)
    for r, i, x, y in _grid(130, 80): A.flat(star(x, y, 11 if i % 2 else 7, .5), c='#ffffff', op=.9)
    return A


def w_stripe():
    A = _wall('#dcebfb', 5)
    for x in range(0, W, 92): A.flat(box(x, -10, x + 46, 640, 1), c='#bfd9f5', op=.85, wob=.4); A.line([(x + 60, -10), (x + 61, 300), (x + 60, 640)], c='#ffffff', w=3, op=.9, taper=.05)
    return A


def w_flower():
    A = _wall('#fff6e6', 6); cs = ['#f8b4c6', '#ffd98a', '#a9c9ee']
    for r, i, x, y in _grid(118, 74):
        c = cs[(i + r) % 3]
        for s in (-1, 1): A.flat(petal(x, y + 8, 20, 9, 90 + s * 48), c='#a9d3a0', op=.9)
        for k in range(5): a = math.radians(-90 + 72 * k); A.flat(ell(x + 8 * math.cos(a), y + 8 * math.sin(a), 6.6), c=c, op=.95)
        A.flat(ell(x, y, 4.6), c='#fffaf0')
    return A


def w_star():
    A = _wall('#8397cf', 7); g = np.random.default_rng(5)
    for r, i, x, y in _grid(120, 82): A.flat(star(x + g.uniform(-14, 14), y + g.uniform(-10, 10), g.uniform(8, 15), .48), c=YEL, op=.95)
    for _ in range(130): A.flat(ell(g.uniform(0, W), g.uniform(0, 610), g.uniform(1.4, 3)), c='#eef2ff', op=.85, wob=0)
    return A


def w_note():
    A = _wall('#f3edfb', 8)
    for y in range(66, 620, 150):
        for k in range(5): A.line([(-20, y + k * 13), (300, y + k * 13 + 7), (620, y + k * 13 - 5), (940, y + k * 13 + 6), (1230, y + k * 13)], c='#c9bfe6', w=2, op=.85, taper=.02)
        for i in range(9): note(A, 52 + i * 134 + (y // 150 % 2) * 60, y + [44, 30, 18, 36, 50, 24, 40, 12, 32][i], 1.0, c=[BLUE, PINK, YEL][i % 3], lw=1.5)
    return A


def w_brick():
    A = _wall('#f6e3d6', 9); g = np.random.default_rng(2); cs = ['#efb9a0', '#f3c5ad', '#eab096', '#f5cfb9']
    for r, y in enumerate(range(-6, 620, 44)):
        for x in range(-50 + (r % 2) * 50, W, 100): A.fill(box(x + 3, y + 3, x + 97, y + 41, 7), c=cs[int(g.integers(0, 4))], line='#d9a48e', lw=1.3, tex=.6, depth=.6)
    return A


# ---------- ゆか（590 から下） ----------
def _floor(c, seed, ang=0):
    A = P(W, 310, seed, k=1.4, ss=1.5); A.fill(box(-40, -40, W + 40, 350, 1), c=c, line=False, tex=.6, depth=.3, wob=0, ang=ang, lit=.3); return A


def boards(c, seed):
    A = _floor(c, seed); y = 0; r = 0; g = np.random.default_rng(seed)
    while y < 310:
        h = 34 + r * 9; q = mix(c, ['#ffffff', c, '#b98a62'][r % 3], .10)
        A.fill(box(-30, y, W + 30, y + h, 1), c=q, line=line_of(c), lw=1.2, tex=.8, depth=.35, ang=0, wob=.5)
        for x in range(int(g.integers(60, 260)), W, 330 + r * 30): A.line([(x, y + 2), (x + 1, y + h - 2)], c=line_of(c), w=1.9, op=.6, taper=.1)
        for x in range(int(g.integers(20, 120)), W, 260): A.line([(x, y + h * .5), (x + 50, y + h * .42), (x + 104, y + h * .52)], c=line_of(c), w=1.3, op=.28)
        y += h; r += 1
    A.flat(box(-20, -20, W + 20, 26, 1), c='#6b5a72', op=.16, soft=9); return A


def tiles(c1, c2, seed, gap=None):
    """ななめ奥へちぢむタイル"""
    A = _floor(c1, seed); ys = [0, 40, 88, 146, 218, 310]
    X = lambda i, y: 600 + (i - 8) * (92 + y * .20)
    for r in range(5):
        for i in range(-2, 18):
            p = poly([(X(i, ys[r]), ys[r]), (X(i + 1, ys[r]), ys[r]), (X(i + 1, ys[r + 1]), ys[r + 1]), (X(i, ys[r + 1]), ys[r + 1])], 2)
            if p[:, 0].max() < -10 or p[:, 0].min() > W + 10: continue
            A.fill(p, c=c1 if (i + r) % 2 else c2, line=gap or mix(line_of(c2), c2, .5), lw=1.4, tex=.6, depth=.5, wob=.4, ang=0)
    A.flat(box(-20, -20, W + 20, 26, 1), c='#6b5a72', op=.14, soft=9); return A


def f_tatami():
    A = _floor('#dfe3b0', 25); g = '#8fae7c'
    ys = [0, 128, 310]; X = lambda i, y: 600 + (i - 2) * (400 + y * .5)
    for r in range(2):
        for i in range(-1, 5):
            o = .5 * (r % 2); q = [(X(i + o, ys[r]), ys[r]), (X(i + 1 + o, ys[r]), ys[r]), (X(i + 1 + o, ys[r + 1]), ys[r + 1]), (X(i + o, ys[r + 1]), ys[r + 1])]
            if max(p[0] for p in q) < 0 or min(p[0] for p in q) > W: continue
            m = A.fill(poly(q, 1), c=['#e3e6b6', '#dbe0a8'][(i + r) % 2], line=g, lw=1.4, tex=.4, wob=.3)
            for y in range(ys[r] + 8, ys[r + 1], 8): A.line([(q[3][0] - 60, y), (q[2][0] + 60, y)], c='#b9c088', w=1.1, op=.45, clip=m, taper=.05)
            b = 14 + r * 6
            for y0, y1 in ((ys[r], ys[r] + b), (ys[r + 1] - b, ys[r + 1])): A.fill(box(q[3][0] - 90, y0, q[2][0] + 90, y1, 1), c=g, lw=1.1, line='#6e8f62', clip=m, wob=.2, ang=0)
    A.flat(box(-20, -20, W + 20, 26, 1), c='#6b5a72', op=.14, soft=9); return A


def f_carpet():
    A = _floor('#f7cbd5', 26); g = np.random.default_rng(3)
    for _ in range(900):
        x, y = g.uniform(0, W), g.uniform(4, 308); A.line([(x, y), (x + g.uniform(-3, 3), y - 6 - y / 50)], c=['#fbe0e6', '#eeb1c0'][int(g.integers(0, 2))], w=2, op=.7, wob=.1)
    for r, y in enumerate((52, 130, 236)):
        for x in range(60 + (r % 2) * 90, W, 180 + r * 14): p = heart(x, y, 11 + r * 4); p[:, 1] = y + (p[:, 1] - y) * .6; A.flat(p, c='#fff2f5', op=.9)
    A.flat(box(-20, -20, W + 20, 26, 1), c='#6b5a72', op=.14, soft=9); return A


# ---------- 骨組み ----------
def door(A, x=235, y=606, s=2.42):
    """homes.door を部屋の大きさに"""
    w, h = 78 * s, 126 * s

    def arch(k, b=0):
        ww = w / 2 - k; hh = h - k
        return path([(x - ww, y - b, 1), (x - ww, y - hh * .62), (x - ww * .68, y - hh * .92), (x, y - hh), (x + ww * .68, y - hh * .92), (x + ww, y - hh * .62), (x + ww, y - b, 1)])
    A.fill(arch(-20), c='#e7bd86', lw=3.4, tex=.7); m = A.fill(arch(0), c=DOOR, lw=3, ang=90)
    for i in range(1, 5): X = x - w / 2 + i * w / 5; A.line([(X, y - h), (X + 1, y - h / 2), (X, y)], c=line_of(DOOR), w=2.4, op=.45, clip=m)
    r = 15 * s; cy = y - h * .66
    A.fill(ell(x, cy, r), c='#ffedb4', lw=2.9, tex=.5); A.line([(x, cy - r + 2), (x, cy + r - 2)], [(x - r + 2, cy), (x + r - 2, cy)], c='#c4925c', w=5, taper=.1); A.contour(ell(x, cy, r), line_of('#ffe0a0'), 2.9)
    A.fill(ell(x + w * .35, y - h * .34, 11), c='#ffd766', lw=2.6); paw(A, x, y - h * .28, 2.3, '#fffaf0')
    A.fill(box(x - w / 2 - 34, y - 10, x + w / 2 + 34, y + 8, 6), c=OAK, lw=2.8, ang=0)


def mat(A, x=235):
    A.flat(ell(x, 642, 116, 16), c='#4b5c7c', op=.2, soft=4)
    A.fill(poly([(x - 98, 618), (x + 98, 618), (x + 116, 652), (x - 116, 652)], 8), c='#e9cfa4', lw=2.6, ang=0); A.fill(poly([(x - 84, 624), (x + 84, 624), (x + 97, 646), (x - 97, 646)], 6), c='#f6e3c0', lw=1.7, ang=0)
    for dx in (-52, 0, 52): p = 1; A.flat(ell(x + dx, 638, 11, 4.4), *[ell(x + dx + a, 629 + abs(a) * .12, 4.2, 2.4) for a in (-12, -4, 4, 12)], c='#c4925c', op=.75)


def skirting(A, x0, x1, c='#fffaf0'):
    A.fill(box(x0, FY - 30, x1, FY + 4, 3), c=c, lw=2.6, ang=0, wob=.6); A.line([(x0 + 6, FY - 20), (x1 - 6, FY - 20)], c=line_of(c), w=1.6, op=.5, taper=.05)


def side_walls(A, x0, x1, c=CREAM):
    """家を切って見た、かべのあつみ。その外は空と草"""
    for a, b in ((-20, x0), (x1, W + 20)): A.fill(box(a, -20, b, 920, 1), c='#d6e9f6', line=False, tex=.5, wob=0, depth=.1)


def main1():
    """1段階目：三角屋根の小さな部屋"""
    A = P(W, 900, 31, k=1.25, ss=1.5); L, R = 84, 1116; top = 24; ye = 300
    out = lambda d: [(600, top - d * 1.25, 1), (R + d, ye - d * .3, 1)]
    # 外（空と草）
    sky = path([(-20, -20, 1), (W + 20, -20, 1), (W + 20, 920, 1), (R, 920, 1), (R, ye, 1), (600, top, 1), (L, ye, 1), (L, 920, 1), (-20, 920, 1)]); A.fill(sky, c='#d3e8f7', line=False, tex=.6, wob=0, depth=.05)
    for a, b in ((-20, L), (R, W + 20)): A.fill(path([(a, 806, 1), ((a + b) / 2, 796), (b, 806, 1), (b, 920, 1), (a, 920, 1)]), c='#cdeaae', lw=1.8, ang=0)
    bush(A, 22, 800, 60, 44, 3, ['#f7a9bd', '#ffffff']); bush(A, 1180, 802, 56, 42, 5, ['#ffe08a', '#ffffff'])
    for x in (L - 34, R): A.fill(box(x, ye - 20, x + 34, 910, 3), c='#fff3dc', lw=2.8, ang=88)
    for x in (L - 40, R - 6): A.fill(box(x, 850, x + 46, 912, 8), c=STONE, lw=2.4)
    # 屋根
    for s in (-1, 1):
        X = lambda v: 600 + s * v
        m = A.fill(path([(X(-3), top - 74, 1), (X(300), 80 - 20), (X(598), ye + 6, 1), (X(566), ye + 52, 1), (X(280), 160), (X(-3), top + 4, 1)]), c=ROOF, lw=3.2, ang=-30 * s, tex=.7)
        for i in range(1, 9): t = i / 9; x = 600 * t; y = top - 74 + (ye + 80 - top) * t ** 1.05 - 8 * math.sin(math.pi * t); A.line([(X(x + 6), y - 6), (X(x - 14), y + 34), (X(x - 10), y + 84)], c=line_of(ROOF), w=2.4, op=.55, clip=m)
        A.fill(path([(X(-3), top + 2, 1), (X(280), 158), (X(566), ye + 50, 1), (X(530), ye + 62, 1), (X(270), 190), (X(-3), top + 40, 1)]), c=BEAM, lw=2.8, ang=-30 * s)      # 天井の木
    A.fill(box(L - 2, 260, L + 20, FY, 3), c=BEAM, lw=2.6, ang=88); A.fill(box(R - 20, 260, R + 2, FY, 3), c=BEAM, lw=2.6, ang=88)
    A.fill(heart(600, 96, 17), c=YEL, lw=2.4)
    skirting(A, L, R); door(A); mat(A); return A


def ceiling(A, c=BEAM, beams=5, crown='#fffaf0'):
    A.fill(box(-30, -30, W + 30, 20, 2), c=crown, lw=2.8, ang=0)
    for i in range(beams): x = (i + .5) * W / beams; A.fill(box(x - 20, -20, x + 20, 32, 5), c=c, lw=2.5, ang=88)


def posts(A, c=BEAM):
    for a, b in ((-20, 26), (W - 26, W + 20)): A.fill(box(a, -20, b, FY + 2, 3), c=c, lw=2.8, ang=88)


def fire(A, x, y, s=1.0):
    A.glow(x, y - 30 * s, 92 * s, '#ffcf87', .85)
    A.fill(path([(x, y - 96 * s, 1), (x + 20 * s, y - 60 * s), (x + 36 * s, y - 44 * s), (x + 34 * s, y - 10 * s), (x, y), (x - 34 * s, y - 10 * s), (x - 36 * s, y - 42 * s), (x - 18 * s, y - 56 * s)]), c='#f9a27c', lw=2.4); A.fill(path([(x + 2, y - 56 * s, 1), (x + 18 * s, y - 28 * s), (x + 12 * s, y - 5 * s), (x - 12 * s, y - 5 * s), (x - 18 * s, y - 26 * s)]), c='#ffe08a', lw=1.9)


def main2():
    """2段階目から：えんとつの下に、だんろ。天井も高く、はばも広くなる"""
    A = P(W, 900, 32, k=1.25, ss=1.5); ceiling(A); posts(A); skirting(A, 24, W - 24)
    g = np.random.default_rng(1); m = A.fill(box(530, 18, 770, 380, 2), c='#f3cdb4', lw=2.8, ang=88)      # えんとつにつづくれんが
    for r, y in enumerate(range(26, 380, 34)):
        for x in range(500 + (r % 2) * 38, 790, 76): A.fill(box(x + 2, y + 2, x + 74, y + 32, 6), c=['#eeb89e', '#f2c4ac', '#e9ae93'][int(g.integers(0, 3))], line='#d39c84', lw=1.2, tex=.6, depth=.5, clip=m)
    A.contour(box(530, 18, 770, 380, 2), line_of('#eeb89e'), 2.8)
    A.fill(box(504, 398, 796, 612, 8), c='#fbe9d8', lw=3.1, ang=88)
    A.fill(path([(558, 612, 1), (558, 500), (584, 452), (650, 432), (716, 452), (742, 500), (742, 612, 1)]), c='#7d6468', sh='#5b4a58', lw=3, tex=.7)
    for dx, r in ((-34, 8), (30, -8), (0, 0)): p = box(650 + dx - 46, 584, 650 + dx + 46, 604, 9); A.fill(p, c='#b98f70', lw=2.3, ang=0)
    fire(A, 650, 592, 1.12)
    for i in range(9): a = math.radians(180 + i * 22.5); A.fill(ell(650 + 108 * math.cos(a), 512 + 92 * math.sin(a), 17, 14, math.degrees(a) + 90), c=[STONE, '#d9d8dc', '#c0c6d6'][i % 3], lw=2)
    A.fill(box(484, 372, 816, 404, 8), c=OAK, lw=3.1, ang=0); A.fill(box(496, 604, 804, 630, 8), c=STONE, lw=2.7, ang=0)
    door(A); mat(A); return A


def music():
    """3段階目：おんがくの部屋。五線のかざりと、まるいステージ"""
    A = P(W, 900, 33, k=1.25, ss=1.5); ceiling(A, '#c9b8e6', 0); posts(A, '#fffaf0')
    y = lambda x: 62 + 12 * math.sin(x / 120)
    A.line(*[[(x, y(x) + k * 11) for x in range(20, 1190, 65)] for k in range(5)], c='#8fa0cc', w=2.4, taper=.02, op=.9)
    for i, x in enumerate(range(90, 1180, 104)): note(A, x, y(x) + [46, 34, 22, 40, 28, 12, 34, 46, 24, 36, 16][i], 1.15, c=[RED, YEL, BLUE, GRN, PUR][i % 5], lw=2)
    A.fill(box(24, 440, W - 24, 456, 4), c='#fffaf0', lw=2.5, ang=0); m = A.fill(box(24, 454, W - 24, FY, 2), c='#fbf4ea', lw=2.4, ang=88, tex=.5)
    for x in range(44, 1160, 92): A.fill(box(x, 472, x + 74, 566, 7), c='#fffaf2', lw=2, tex=.4, depth=.6)
    skirting(A, 24, W - 24)
    A.flat(ell(810, 706, 356, 66), c='#4b5c7c', op=.24, soft=6); A.fill(path([(462, 676, 1), (1158, 676, 1), (1158, 704), (1040, 748), (810, 764), (580, 748), (462, 704)]), c='#c98f68', lw=3, ang=0); A.fill(ell(810, 676, 348, 56), c='#efc79c', lw=3, ang=0); A.contour(ell(810, 676, 322, 47), line_of('#efc79c'), 1.7)
    door(A); mat(A); return A


def bed():
    """4段階目：二階のしんしつ。ななめの天井と、ベランダ"""
    A = P(W, 900, 34, k=1.25, ss=1.5)
    f = path([(388, FY, 1), (388, 292), (412, 210), (500, 172), (588, 210), (612, 292), (612, FY, 1)]); g = path([(406, FY - 6, 1), (406, 296), (428, 224), (500, 190), (572, 224), (594, 296), (594, FY - 6, 1)])
    A.fill(f, c='#fffaf0', lw=3.1); m = A.fill(g, c='#dff0fa', lw=2.3, tex=.4); hole(A, m, 1.0)
    rail = A.fill(box(400, 486, 600, 500, 5), c='#fffaf0', lw=2.4, clip=m)      # 外の手すり
    for x in range(412, 600, 25): A.fill(box(x, 498, x + 11, 600, 3), c='#fffaf0', lw=1.8, clip=m)
    glare(A, m, [(430, 400), (480, 300)], [(520, 440), (572, 330)]); A.fill(box(493, 188, 507, FY - 4, 3), c='#fffaf0', lw=2.4); A.fill(box(404, 340, 596, 352, 3), c='#fffaf0', lw=2.2, ang=0); A.contour(g, line_of('#fffaf0'), 2.4); A.fill(ell(484, 440, 6), ell(516, 440, 6), c=YEL, lw=2)
    for s in (-1, 1):
        X = lambda v: 500 + s * v
        q = A.fill(path([(X(20), 156, 1), (X(140), 156, 1), (X(146), 380), (X(148), 588, 1), (X(128), 594), (X(112), 586), (X(98), 594, 1), (X(106), 440), (X(92), 300)]), c='#d9cdf3', lw=2.8, ang=85); A.line([(X(80), 164), (X(112), 330), (X(116), 580)], [(X(118), 164), (X(130), 330), (X(132), 580)], c=line_of('#d9cdf3'), w=2.2, op=.45, clip=q); A.fill(box(min(X(92), X(150)), 402, max(X(92), X(150)), 420, 7), c=YEL, lw=2.2)
    A.fill(box(344, 142, 656, 160, 8), c=OAK, lw=2.8, ang=0); A.fill(ell(344, 151, 12), c=YEL, lw=2.3); A.fill(ell(656, 151, 12), c=YEL, lw=2.3)
    for s in (-1, 1):       # ななめの天井
        X = lambda v: 600 + s * v
        m = A.fill(path([(X(640), -30, 1), (X(330), -30, 1), (X(620), 268, 1), (X(640), 268, 1)]), c='#fdf3e2', lw=2.6, ang=-40 * s)
        A.fill(path([(X(318), -30, 1), (X(352), -30, 1), (X(622), 246, 1), (X(622), 292, 1)]), c=BEAM, lw=2.8, ang=45 * s)
        A.line([(X(420), -10), (X(620), 196)], [(X(500), -10), (X(620), 112)], c=line_of('#fdf3e2'), w=2, op=.4, clip=m)
    A.fill(box(200, -30, 1000, 14, 2), c=BEAM, lw=2.7, ang=0)
    for a, b in ((-20, 20), (W - 20, W + 20)): A.fill(box(a, 262, b, FY + 2, 3), c=BEAM, lw=2.7, ang=88)
    A.over_curtain = True
    skirting(A, 18, 392); skirting(A, 608, W - 18); door(A); mat(A); return A


def tower():
    """5段階目：塔の部屋。星の天井と大きなまるい窓、望遠鏡"""
    A = P(W, 900, 35, k=1.25, ss=1.5); c = '#8ea9de'
    cx, cy, r = 610, 330, 168
    A.fill(ell(cx, cy, r + 24), c='#fffaf0', lw=3.2); m = A.fill(ell(cx, cy, r), c='#dff0fa', lw=2.5, tex=.4); hole(A, m, 1.0); glare(A, m, [(510, 320), (590, 220)], [(620, 440), (720, 330)])
    for a in (0, 60, 120): t = math.radians(a + 30); A.line([(cx - r * math.cos(t), cy - r * math.sin(t)), (cx + r * math.cos(t), cy + r * math.sin(t))], c=line_of('#fffaf0'), w=10, taper=.02); A.line([(cx - r * math.cos(t), cy - r * math.sin(t)), (cx + r * math.cos(t), cy + r * math.sin(t))], c='#fffaf0', w=7, taper=.02)
    A.contour(ell(cx, cy, r), line_of('#fffaf0'), 2.6); A.fill(star(cx, cy, 30, .5), c=YEL, lw=2.6)
    q = A.fill(path([(-30, -30, 1), (W + 30, -30, 1), (W + 30, 236, 1), (1000, 128), (600, 84), (200, 128), (-30, 236, 1)]), c=c, lw=3.1, ang=-20)
    for x in (-160, 130, 400, 600, 800, 1070, 1360): A.line([(600 + (x - 600) * .25, -30), (x, 250)], c=line_of(c), w=2.6, op=.5, clip=q)
    for x, y, s in ((90, 90, 17), (220, 40, 11), (330, 76, 15), (470, 30, 10), (560, 52, 13), (680, 24, 11), (760, 62, 16), (890, 34, 11), (980, 84, 15), (1110, 60, 12), (1150, 150, 13), (40, 170, 10)): A.fill(star(x, y, s, .48), c=YEL, lw=1.9)
    A.line([(-30, 240, 1), (200, 132), (600, 88), (1000, 132), (W + 30, 240)], c=line_of('#ffdf9a'), w=17, taper=.02); A.line([(-30, 240, 1), (200, 132), (600, 88), (1000, 132), (W + 30, 240)], c='#ffdf9a', w=12, taper=.02)
    for a, b in ((-20, 22), (W - 22, W + 20)): A.fill(box(a, 226, b, FY + 2, 3), c='#fffaf0', lw=2.7, ang=88)
    skirting(A, 20, W - 20)
    # 望遠鏡
    A.ground(440, 634, 62, 9)
    for x in (396, 440, 484): A.line([(440, 500), (x, 632)], c=line_of(OAK), w=12, taper=.05); A.line([(440, 500), (x, 632)], c=OAK, w=8, taper=.05)
    from soft import turn
    for b, q2, k in ((box(368, 470, 440, 508, 8), '#7f97d4', 0), (box(430, 460, 516, 518, 8), '#9db3e6', 0), (box(508, 452, 532, 526, 6), YEL, 0), (box(352, 476, 372, 502, 5), YEL, 0)): A.fill(turn(b, 440, 490, -28), c=q2, lw=2.7)
    A.fill(ell(440, 502, 12), c=YEL, lw=2.2)
    door(A); mat(A); return A


ALL = {'wall-cream': w_cream, 'wall-mint': w_mint, 'wall-pink': w_pink, 'wall-sky': w_sky, 'wall-stripe': w_stripe, 'wall-flower': w_flower, 'wall-star': w_star, 'wall-note': w_note, 'wall-brick': w_brick,
       'floor-wood': lambda: boards('#e6bd92', 21), 'floor-white': lambda: boards('#f3e8dc', 22), 'floor-check': lambda: tiles('#fffaf2', '#bcd8f5', 23), 'floor-tile': lambda: tiles('#f2bd9f', '#eeb08f', 24, '#fbe6d4'), 'floor-tatami': f_tatami, 'floor-carpet': f_carpet,
       'shell-main1': main1, 'shell-main2': main2, 'shell-music': music, 'shell-bed': bed, 'shell-tower': tower}


def draw(name): return ALL[name]()


if __name__ == '__main__':
    from room_out import save
    save([(n, draw, n) for n in (sys.argv[1:] or ALL)])
