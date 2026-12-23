"""庭に置く物（がちゃんの絵に合わせた描き方。画材は soft.py、家の部品は homes.py）
python3 items.py [名前…] → img/garden/名前.webp と js/garden-data.js（絵の大きさ。庭のはば1200のときの px）"""
import math
import sys
import numpy as np
from soft import P, path, ell, box, poly, cloudy, star, heart, petal, turn, line_of, mix
import homes
from homes import flower, bush, planks, gable, note, window, stones, WOOD, LEAF

RED = '#f4a099'; PINK = '#f8b4c6'; YEL = '#ffdf8c'; BLUE = '#9cc6f2'; GRN = '#a3d49a'; PUR = '#c9b8f0'; WHITE = '#fffaf2'; ORG = '#f8bd8c'
DARK = '#66729c'; SOIL = '#b98f70'; SNOW = '#f8fbff'


def tuft(A, x, y, s=10, c='#7fb27c'):
    A.line([(x - s * .5, y), (x - s * .7, y - s * .6), (x - s, y - s)], [(x, y), (x, y - s * .7), (x + s * .1, y - s * 1.3)], [(x + s * .5, y), (x + s * .7, y - s * .6), (x + s, y - s)], c=c, w=2.4, op=.9)


def stem(A, x0, y0, x1, y1, c='#86bd7f', w=5):
    A.line([(x0, y0), ((x0 + x1) / 2 + (y0 - y1) * .06, (y0 + y1) / 2), (x1, y1)], c=line_of(c), w=w + 3, taper=.1)
    A.line([(x0, y0), ((x0 + x1) / 2 + (y0 - y1) * .06, (y0 + y1) / 2), (x1, y1)], c=c, w=w, taper=.1)


def leaf(A, x, y, L, W, ang, c=GRN, lw=2.2):
    m = A.fill(petal(x, y, L, W, ang), c=c, lw=lw)
    a = math.radians(ang)
    A.line([(x + L * .1 * math.cos(a), y + L * .1 * math.sin(a)), (x + L * .8 * math.cos(a), y + L * .8 * math.sin(a))], c=line_of(c), w=1.6, op=.6, clip=m)


def kennel():
    A = P(420, 400, 11); A.ground(210, 372, 170, 14)
    m = gable(A, 210, 370, 250, 140, 118, 28, 32, stonesrow=False, c=BLUE, wallc='#f3d3a4')
    for y in (262, 296, 330): A.line([(90, y), (210, y + 2), (330, y)], c='#b98652', w=2, op=.5, clip=m, taper=.2)
    A.fill(path([(158, 368, 1), (158, 300), (176, 262), (210, 250), (244, 262), (262, 300), (262, 368, 1)]), c='#8a6d66', sh='#6b5560', lw=3, tex=.6)
    A.fill(path([(162, 366, 1), (172, 346), (210, 340), (248, 346), (258, 366, 1)]), c=PINK, lw=2.4)
    A.fill(box(158, 204, 262, 234, 9), c='#fff3d4', lw=2.6)
    A.fill(ell(210, 222, 8, 6.5), c=BLUE, line=False)
    for dx, dy in ((-10, -5), (-4, -10), (4, -10), (10, -5)): A.fill(ell(210 + dx, 219 + dy, 3), c=BLUE, line=False, wob=.2)
    note(A, 178, 226, .5, lw=1.6); note(A, 236, 226, .5, lw=1.6)
    A.fill(path([(286, 372, 1), (292, 348), (340, 348), (346, 372, 1)]), c=RED, lw=2.6); A.fill(ell(316, 348, 26, 7), c='#fbe6c8', lw=2.2)
    tuft(A, 84, 374); tuft(A, 366, 374)
    return A


def house(): return homes.home(3)


def trunk(A, cx, y0, y1, w, c='#c79a74'):
    m = A.fill(path([(cx - w * .8, y1, 1), (cx - w * .42, y1 - (y1 - y0) * .35), (cx - w * .4, y0, 1), (cx + w * .4, y0, 1), (cx + w * .42, y1 - (y1 - y0) * .35), (cx + w * .85, y1, 1), (cx + w * .2, y1 - 6), (cx - w * .2, y1 + 2)]), c=c, lw=3.1, ang=85)
    A.line([(cx - w * .1, y0 + 30), (cx - w * .14, y1 - 40)], [(cx + w * .15, y0 + 60), (cx + w * .2, y1 - 24)], c=line_of(c), w=2, op=.5, clip=m)


def crown(A, cx, cy, c, seed, k=1.0, dec=None):
    """木の葉のかたまり：大きなもこもこを重ねる"""
    for i, (dx, dy, rx, ry, n) in enumerate([(-92, 44, 100, 80, 8), (94, 40, 102, 82, 8), (0, -34, 128, 108, 10), (2, 66, 116, 74, 9)]):
        A.fill(cloudy(cx + dx * k, cy + dy * k, rx * k, ry * k, n, .14, seed + i), c=c if i % 2 else mix(c, '#fffbe6', .12), lw=3)
    g = np.random.default_rng(seed + 9)
    for _ in range(16):
        x = cx + g.uniform(-150, 150) * k; y = cy + g.uniform(-90, 100) * k
        if ((x - cx) / (165 * k))**2 + ((y - cy) / (115 * k))**2 < .85:
            A.line([(x - 9, y), (x - 4, y + 5), (x, y + 1), (x + 5, y + 5), (x + 10, y - 1)], c=line_of(c), w=2, op=.5)
    if dec: dec(A)


def tree():
    A = P(440, 560, 13); A.ground(220, 536, 110, 12); trunk(A, 220, 310, 536, 58)

    def d(A):
        for x, y in ((150, 150), (276, 130), (330, 238), (206, 226), (110, 246), (256, 306)):
            A.fill(path([(x, y - 11, 1), (x + 10, y - 13), (x + 14, y), (x + 6, y + 13), (x, y + 11), (x - 6, y + 13), (x - 14, y), (x - 10, y - 13)]), c=RED, lw=2.4); A.line([(x, y - 11), (x + 3, y - 19)], c='#7a6048', w=2.6); A.shine(x - 5, y - 4, 3.5, 2.6)
    crown(A, 220, 190, GRN, 21, 1.0, d); tuft(A, 160, 540); tuft(A, 282, 540)
    return A


def sakura():
    A = P(460, 560, 14); A.ground(230, 536, 110, 12); trunk(A, 230, 300, 536, 60, '#b58d7c')
    A.line([(214, 330), (170, 280), (140, 262)], [(246, 330), (290, 280), (320, 256)], c='#8d6a62', w=9)

    def d(A):
        g = np.random.default_rng(3)
        for _ in range(26):
            a, r = g.uniform(0, 6.28), g.uniform(.1, .95)**.6; x, y = 230 + 160 * r * math.cos(a), 188 + 112 * r * math.sin(a)
            blossom(A, x, y, g.uniform(9, 13), '#fff0f4', 1.6)
    crown(A, 230, 190, '#fac6d6', 31, 1.02, d)
    for x, y, r in ((90, 420, 20), (350, 400, 50), (380, 470, 10), (120, 490, 80), (300, 512, 30)): A.fill(petal(x, y, 13, 11, r, .2), c='#fcd3df', lw=1.4)
    return A


def blossom(A, x, y, r, c, lw=1.8, mid='#f59ab4'):
    for k in range(5): A.fill(petal(x, y, r, r * .95, -90 + 72 * k, .16), c=c, lw=lw, wob=.3, tex=.6)
    A.fill(ell(x, y, r * .22), c=mid, line=False, wob=.1)


def momiji():
    A = P(460, 560, 15); A.ground(230, 536, 110, 12); trunk(A, 230, 300, 536, 60, '#b58d6c')

    def d(A):
        g = np.random.default_rng(5)
        for i in range(17):
            a, r = g.uniform(0, 6.28), g.uniform(.1, .95)**.6; maple(A, 230 + 155 * r * math.cos(a), 188 + 108 * r * math.sin(a), g.uniform(14, 19), ['#fbd07e', '#f58f72', '#fbb36f'][i % 3], g.uniform(-40, 40))
    crown(A, 230, 190, '#f7ad85', 41, 1.02, d)
    for i, (x, y) in enumerate(((84, 500), (120, 526), (340, 522), (386, 494), (300, 534))): maple(A, x, y, 15, ['#f58f72', '#fbd07e'][i % 2], i * 50)
    return A


def maple(A, x, y, r, c, rot=0):
    pts = []
    for k, L in enumerate((.62, .9, 1.08, .9, .62)):
        a = -90 + (k - 2) * 50
        pts += [(x + r * L * math.cos(math.radians(a)), y + r * L * math.sin(math.radians(a))), (x + r * .42 * math.cos(math.radians(a + 25)), y + r * .42 * math.sin(math.radians(a + 25)))]
    pts[-1] = (x, y + r * .35)
    p = turn(poly(pts, 2.5), x, y, rot); A.fill(p, c=c, lw=1.8, wob=.3)
    e = turn(np.array([(x, y + r * .3), (x, y + r * .95)]), x, y, rot); A.line([tuple(e[0]), tuple(e[1])], c=line_of(c), w=2)


def sasa():
    A = P(440, 560, 16); A.ground(220, 540, 90, 10)
    stalk = [(226, 540), (222, 400), (228, 260), (250, 130), (300, 50)]
    A.line(stalk, c=line_of(GRN), w=16, taper=.35); A.line(stalk, c='#b5dc9a', w=11, taper=.35)
    for y in (470, 390, 310, 230): A.line([(214, y), (224, y + 3), (236, y)], c=line_of(GRN), w=2.4)
    g = np.random.default_rng(4); ends = []
    for (x, y, s) in ((222, 420, -1), (226, 360, 1), (226, 300, -1), (232, 240, 1), (240, 180, -1), (258, 120, 1), (270, 96, -1), (300, 52, 1)):
        ex, ey = x + s * g.uniform(80, 120), y - g.uniform(10, 40)
        ex = min(396, ex); ends += [(ex - s * 6, ey), ((x + ex) / 2, (y + ey) / 2 - 8)]
        A.line([(x, y), ((x + ex) / 2, (y + ey) / 2 - 12), (ex, ey)], c='#6f9f6b', w=3.4)
        for k in range(5):
            t = .35 + k * .16; leaf(A, x + (ex - x) * t, y + (ey - y) * t - 9, g.uniform(36, 48), 13, (0 if s > 0 else 180) + g.uniform(-50, 60) * (1 if k % 2 else -1), ['#a3d49a', '#b5dc9a'][k % 2], 1.8)
    for i, (x, y) in enumerate(ends[:13]):
        y += 18; c = [PINK, YEL, BLUE, PUR, '#fffaf2', ORG][i % 6]; A.line([(x, y - 18), (x + 1, y)], c='#8a7a90', w=1.6)
        A.fill(turn(box(x - 10, y, x + 10, y + 50, 2), x, y, (-6, 5)[i % 2]), c=c, lw=2)
        A.line(*[[(x - 1, y + 10 + j * 9), (x + 3, y + 14 + j * 9)] for j in range(4)], c='#7d7596', w=1.8, op=.7)
    for i, (x, y) in enumerate(((200, 200), (286, 262), (176, 320), (300, 160))): A.fill(star(x, y, 13), c=YEL, lw=2)
    return A


def piano():
    A = P(480, 430, 17); A.ground(240, 408, 190, 13)
    c = '#7583b4'; ins = '#f5d9a8'
    A.fill(box(222, 250, 246, 382, 6), c='#66739f', lw=2.8)                                        # うしろの脚
    lid = path([(72, 190, 1), (60, 110), (74, 52), (130, 26), (206, 34), (262, 66), (322, 82), (392, 92), (418, 128), (410, 190, 1)])   # 開いたふた
    m = A.fill(lid, c=c, lw=3.2, ang=-40)
    A.fill(path([(92, 184, 1), (82, 116), (92, 68), (134, 46), (200, 52), (252, 82), (318, 100), (380, 110), (398, 136), (392, 184, 1)]), c=ins, lw=2.2, tex=.8, clip=m)
    for i in range(9): A.line([(112 + i * 30, 176), (106 + i * 27, [70, 60, 60, 74, 92, 106, 114, 118, 128][i] + 8)], c='#c79a5c', w=1.6, op=.55)
    A.line([(364, 190), (352, 118)], c='#8a6a52', w=5, taper=.1)
    for x in (72, 376):                                                                           # 前の脚
        A.fill(path([(x, 262, 1), (x + 34, 262, 1), (x + 27, 320), (x + 24, 384, 1), (x + 9, 384, 1), (x + 7, 320)]), c=c, lw=3); A.fill(ell(x + 17, 391, 12, 10), c=YEL, lw=2.4)
    A.fill(path([(214, 262, 1), (254, 262, 1), (246, 320), (250, 372, 1), (218, 372, 1), (222, 320)]), c='#66739f', lw=2.6)
    A.fill(box(204, 368, 264, 384, 6), c=c, lw=2.6)
    for x in (216, 234, 252): A.fill(ell(x, 387, 7, 5), c=YEL, lw=1.8)
    A.fill(box(56, 178, 422, 222, 14), c=c, lw=3.1, ang=0)                                         # 本体
    A.fill(path([(168, 180, 1), (158, 118, 1), (240, 110), (318, 118, 1), (308, 180, 1)]), c='#8a97c4', lw=2.6)       # 楽譜
    for s in (-1, 1): A.fill(path([(239, 122, 1), (239 + s * 34, 114), (239 + s * 66, 122, 1), (239 + s * 62, 178, 1), (239 + s * 34, 170), (239, 178, 1)]), c=WHITE, lw=2.2, tex=.5)
    for s in (-1, 1):
        for j in range(3): A.line([(239 + s * 10, 132 + j * 13), (239 + s * 56, 131 + j * 13)], c='#a7a2ba', w=1.4, op=.8)
        note(A, 236 + s * 34, 152, .5, c='#7583b4', lw=1)
    A.fill(box(44, 214, 434, 268, 12), c=c, lw=3.1, ang=0)                                         # けんばん
    k = A.fill(box(70, 222, 408, 254, 4), c='#fffdf8', lw=2.2, tex=.4)
    for i in range(1, 17): A.line([(70 + i * 19.9, 224), (70 + i * 19.9, 252)], c='#a3a4bb', w=1.8, taper=.1, clip=k)
    for i in range(1, 17):
        if i % 7 not in (3, 0): A.fill(box(70 + i * 19.9 - 5.5, 222, 70 + i * 19.9 + 5.5, 241, 2), c='#5d678f', lw=1.2, wob=.2)
    A.line([(92, 193), (170, 191)], c='#c3cdf0', w=5, op=.7); A.line([(300, 260), (400, 260)], c='#c3cdf0', w=3, op=.5)
    A.fill(heart(239, 200, 8), c=YEL, lw=1.8)
    return A


def swing():
    A = P(440, 460, 18); A.ground(220, 436, 190, 13)
    for x, s in ((62, -1), (378, 1)):
        for q in (-1, 1): A.fill(path([(x + q * 6 - 9, 40, 1), (x + q * 6 + 9, 40, 1), (x + q * 26 + 10, 436, 1), (x + q * 26 - 10, 436, 1)]), c=WOOD, lw=2.9, ang=85)
        A.fill(box(x - 24, 270, x + 24, 286, 5), c=WOOD, lw=2.4)
    A.fill(box(30, 28, 410, 56, 12), c='#deb07c', lw=3.1, ang=5)
    for x in (152, 288):
        A.line([(x, 54), (x + 2, 180), (x, 322)], c='#9c7a5c', w=6, taper=.05); A.line([(x, 54), (x + 2, 180), (x, 322)], c='#e6c79c', w=2.6, taper=.05, op=.8)
        for i, y in enumerate(range(80, 310, 34)):
            leaf(A, x, y, 20, 13, (-30, 210)[i % 2], GRN, 1.8)
            if i % 2: flower(A, x + (8, -8)[(i // 2) % 2], y + 8, 5.5, [PINK, WHITE][(i // 2) % 2], lw=1.4)
    A.fill(box(122, 314, 318, 340, 9), c=RED, lw=3, ang=5); A.fill(path([(134, 316, 1), (150, 302), (220, 298), (290, 302), (306, 316, 1)]), c='#fff0d8', lw=2.6)
    for i in range(9): leaf(A, 44 + i * 44, 34, 24, 16, (20, 150)[i % 2], GRN, 1.8)
    for i in range(5): flower(A, 60 + i * 80, 32, 8, [PINK, YEL, WHITE][i % 3], lw=1.8)
    for x in (30, 96, 346, 412): tuft(A, x, 440)
    return A


def flowers():
    A = P(360, 210, 19); A.ground(180, 188, 160, 12)
    A.fill(path([(22, 172), (60, 146), (180, 138), (300, 146), (338, 172), (300, 192), (180, 198), (60, 192)]), c=SOIL, lw=2.8)
    cols = [PINK, YEL, PUR, ORG, '#fffaf2', RED, BLUE]
    for i, x in enumerate(range(48, 330, 44)):
        y = 78 + (i % 2) * 26; stem(A, x, 160, x + 2, y + 10, w=4); leaf(A, x, 146, 28, 14, -28); leaf(A, x, 150, 26, 13, 208)
        flower(A, x + 2, y, 15, cols[i % 7], n=5 + i % 2, lw=2.2)
    for i in range(8): A.fill(ell(40 + i * 40, 184 + 6 * math.sin(i * 1.0), 20, 10), c=['#d3d5df', '#c4cad8'][i % 2], lw=2.2)
    return A


def tulip():
    A = P(360, 230, 20); A.ground(180, 208, 150, 11)
    for i, x in enumerate((60, 108, 156, 204, 252, 300)):
        y = 70 + (i * 37 % 34); stem(A, x, 200, x, y + 24, w=5)
        leaf(A, x, 200, 74, 20, -112); leaf(A, x, 200, 66, 20, -66)
        c = [RED, YEL, PINK, '#fffaf2', PUR, ORG][i]
        A.fill(path([(x, y + 34), (x - 22, y + 20), (x - 22, y - 14, 1), (x - 10, y - 2, 1), (x, y - 20, 1), (x + 10, y - 2, 1), (x + 22, y - 14, 1), (x + 22, y + 20)]), c=c, lw=2.6)
        A.line([(x - 9, y), (x - 8, y + 16)], [(x + 9, y), (x + 8, y + 16)], c=line_of(c), w=1.8, op=.5)
    for x in range(30, 340, 34): tuft(A, x, 210, 12)
    return A


def himawari():
    A = P(360, 330, 21); A.ground(180, 308, 140, 11)
    for x, y, r in ((70, 128, 30), (290, 142, 30), (180, 84, 40)):
        stem(A, x, 304, x, y + 20, w=7); leaf(A, x, 240, 52, 32, -30); leaf(A, x, 262, 50, 30, 212)
        for off, L in ((0, 1.72), (15, 1.55)):
            for k in range(12): A.fill(petal(x + r * .6 * math.cos(math.radians(30 * k + off)), y + r * .6 * math.sin(math.radians(30 * k + off)), r * (L - .6), r * .5, 30 * k + off), c='#ffd873', lw=1.9, wob=.4)
        m = A.fill(ell(x, y, r * .86), c='#b98a62', lw=2.6)
        for j in range(-3, 4): A.line([(x - r, y + j * r * .3 - r * .5), (x + r, y + j * r * .3 + r * .5)], [(x - r, y + j * r * .3 + r * .5), (x + r, y + j * r * .3 - r * .5)], c='#7c5a48', w=1.6, op=.5, clip=m)
    for x in range(40, 340, 40): tuft(A, x, 310, 12)
    return A


def ajisai():
    A = P(360, 280, 22); A.ground(180, 222, 150, 12)
    for x, y, a in ((60, 170, 170), (300, 172, 10), (120, 192, 150), (240, 194, 30), (180, 196, 90), (100, 130, 215), (262, 130, -35)): leaf(A, 180 + (x - 180) * .6, y, 78, 50, a, '#93c88c', 2.6)
    g = np.random.default_rng(6)
    for (x, y, r, c) in ((92, 122, 52, '#a9c4f5'), (268, 126, 52, '#cbb6f0'), (180, 92, 60, '#b7bdf6'), (180, 160, 44, '#f2bcdc')):
        A.fill(cloudy(x, y, r, r * .84, 9, .1, int(x)), c=c, lw=2.6)
        for _ in range(int(r * .42)):
            a, q = g.uniform(0, 6.28), g.uniform(0, 1)**.55 * .8; px, py = x + r * q * math.cos(a), y + r * .84 * q * math.sin(a)
            for k in range(4): A.fill(petal(px, py, 9, 9, 45 + 90 * k), c=mix(c, '#ffffff', .35), lw=1.2, wob=.2, tex=.4)
            A.fill(ell(px, py, 1.8), c='#fff3b8', line=False, wob=0)
    for x, y in ((60, 60), (300, 66), (238, 40)): A.fill(path([(x, y - 12, 1), (x + 7, y + 2), (x, y + 8), (x - 7, y + 2)]), c='#bfe0f8', lw=1.8)
    A.fill(path([(296, 208), (300, 192), (318, 184), (334, 192), (336, 208)]), c='#f0c9a0', lw=2.2); A.line([(310, 202), (318, 194), (324, 202), (316, 204)], c='#a87a5c', w=2)   # かたつむり
    A.fill(path([(286, 210), (290, 194), (284, 180), (294, 176), (302, 194), (344, 206), (340, 212)]), c='#fff0d2', lw=2.0)
    A.line([(288, 178), (284, 166)], [(294, 176), (298, 166)], c='#a08a78', w=2)
    A.fill(path([(296, 204), (298, 186), (318, 176), (336, 188), (334, 206)]), c='#f0c9a0', lw=2.2); A.line([(308, 198), (312, 186), (324, 188), (322, 198), (315, 197)], c='#a87a5c', w=2)
    return A


def mushroom():
    A = P(260, 230, 23); A.ground(130, 208, 104, 10)
    for x, b, s, c in ((186, 204, .72, '#f8c08c'), (92, 208, 1.0, RED)):
        A.fill(path([(x - 20 * s, b - 74 * s, 1), (x - 22 * s, b - 24 * s), (x - 28 * s, b - 4), (x, b + 2), (x + 28 * s, b - 4), (x + 22 * s, b - 24 * s), (x + 20 * s, b - 74 * s, 1)]), c='#fff3de', lw=2.9)
        A.fill(path([(x - 74 * s, b - 78 * s), (x - 66 * s, b - 122 * s), (x - 30 * s, b - 158 * s), (x + 12 * s, b - 164 * s), (x + 56 * s, b - 136 * s), (x + 76 * s, b - 82 * s), (x + 40 * s, b - 68 * s), (x, b - 64 * s), (x - 44 * s, b - 68 * s)]), c=c, lw=3)
        for dx, dy, r in ((-34, -116, 13), (6, -138, 11), (38, -108, 14), (0, -92, 9), (-54, -88, 7), (62, -84, 6)): A.fill(ell(x + dx * s, b + dy * s, r * s, r * .82 * s), c='#fffaf0', line=False)
        A.fill(ell(x - 9 * s, b - 42 * s, 3 * s), c='#5d5a78', line=False, wob=0); A.fill(ell(x + 9 * s, b - 42 * s, 3 * s), c='#5d5a78', line=False, wob=0)
        A.line([(x - 5 * s, b - 34 * s), (x, b - 31 * s), (x + 5 * s, b - 34 * s)], c='#5d5a78', w=2); A.flat(ell(x - 16 * s, b - 35 * s, 5 * s, 3 * s), ell(x + 16 * s, b - 35 * s, 5 * s, 3 * s), c='#f7a9b0', op=.7, soft=1)
    for x in (34, 58, 134, 158, 220): tuft(A, x, 210, 12)
    return A


def pond():
    A = P(430, 220, 24)
    outer = path([(26, 118), (70, 66), (180, 44), (310, 52), (396, 96), (400, 146), (330, 186), (200, 196), (80, 178)])
    A.fill(outer, c='#a9cfa0', lw=2.8); w = 0
    m = A.fill(path([(52, 120), (90, 82), (186, 64), (302, 70), (372, 104), (374, 140), (316, 168), (200, 176), (96, 162)]), c='#a8d8f5', sh='#86b9e8', lw=2.6, ang=5)
    A.line([(110, 104), (150, 98), (186, 100)], [(250, 90), (290, 92), (320, 98)], [(140, 152), (190, 156), (230, 152)], c='#ffffff', w=4, op=.8, clip=m)
    for x, y, r in ((292, 132, 30), (250, 152, 20), (120, 128, 22)):
        A.fill(path([(x, y, 1), (x + r, y - r * .22), (x + r * .6, y + r * .45), (x - r * .5, y + r * .48), (x - r, y), (x - r * .5, y - r * .45), (x + r * .45, y - r * .48, 1)]), c='#9fd397', lw=2.2)
    for k in range(5): A.fill(petal(290, 128, 21, 13, -162 + 36 * k), c='#fbc9d8', lw=1.8)
    A.fill(path([(176, 122), (198, 112), (220, 120), (236, 110, 1), (234, 134, 1), (220, 126), (198, 134)]), c=ORG, lw=2.2); A.fill(ell(186, 120, 2), c='#5d5a78', line=False, wob=0)
    for i, t in enumerate(range(0, 360, 24)):
        a = math.radians(t); r = 13 + (i * 7 % 6); A.fill(ell(213 + 184 * math.cos(a), 120 + 72 * math.sin(a), r + 5, r * .72), c=['#d6d8e2', '#c3c9d8', '#e0dcda'][i % 3], lw=2.3)
    for x, h in ((66, 70), (80, 86), (94, 62)):
        A.line([(x, 90), (x - 2, 90 - h)], c='#7fb27c', w=4); A.fill(ell(x - 2, 94 - h, 5, 13), c='#c08d66', lw=2)
    return A


def lamp():
    A = P(220, 430, 25); A.ground(110, 408, 60, 9)
    A.glow(110, 98, 100, op=.5)
    A.fill(path([(103, 160, 1), (117, 160, 1), (118, 380, 1), (102, 380, 1)]), c='#7d8ab8', lw=2.8, ang=85)
    A.fill(path([(74, 410, 1), (80, 388), (98, 376), (122, 376), (140, 388), (146, 410, 1)]), c='#7d8ab8', lw=2.9); A.fill(ell(110, 252, 13, 8), c='#8f9bc6', lw=2.4)
    A.line([(110, 178), (86, 184), (76, 170), (86, 160)], [(110, 178), (134, 184), (144, 170), (134, 160)], c='#5f6b98', w=4.6)
    A.fill(path([(68, 66, 1), (152, 66, 1), (140, 152, 1), (80, 152, 1)]), c='#fff0b8', sh='#ffd98a', lw=2.9)
    A.fill(path([(110, 84, 1), (124, 112), (118, 132), (102, 132), (96, 112)]), c='#ffc268', lw=1.8, line='#e79a4a'); A.line([(110, 68), (110, 82)], [(82, 72), (90, 148)], [(138, 72), (130, 148)], c='#7d8ab8', w=3, op=.8)
    A.fill(path([(54, 70, 1), (76, 44), (110, 24, 1), (144, 44), (166, 70, 1), (110, 74)]), c='#7d8ab8', lw=3); A.fill(ell(110, 20, 8), c=YEL, lw=2.4); A.fill(box(74, 148, 146, 162, 5), c='#7d8ab8', lw=2.6)
    leaf(A, 104, 330, 30, 17, -150); leaf(A, 116, 300, 30, 17, -20); leaf(A, 104, 276, 26, 15, -145); flower(A, 118, 318, 7, PINK, lw=1.6); flower(A, 102, 296, 6, WHITE, lw=1.6)
    tuft(A, 68, 412); tuft(A, 152, 412)
    return A


def sign():
    A = P(300, 310, 26); A.ground(150, 290, 70, 9)
    A.fill(path([(136, 150, 1), (164, 150, 1), (166, 292, 1), (134, 292, 1)]), c=WOOD, lw=2.9, ang=85)
    m = A.fill(path([(32, 50, 1), (90, 42), (150, 46), (214, 40), (268, 50, 1), (264, 110), (270, 172, 1), (200, 178), (150, 172), (90, 180), (34, 172, 1), (38, 110)]), c='#f0cf9c', lw=3.1, ang=5)
    A.line([(40, 84), (150, 88), (262, 82)], [(40, 138), (150, 134), (262, 140)], c='#b98652', w=2, op=.4, clip=m)
    for cx, cy, s in ((112, 116, 1.25),):
        A.fill(ell(cx, cy + 8, 20 * s, 16 * s), c=BLUE, lw=2.4)
        for dx, dy in ((-24, -10), (-9, -22), (9, -22), (24, -10)): A.fill(ell(cx + dx * s, cy + dy * s, 7.5 * s, 9 * s), c=BLUE, lw=2.2)
    note(A, 192, 136, 1.7, lw=2.6)
    for x, y in ((48, 62), (252, 62), (48, 160), (252, 160)): A.fill(ell(x, y, 4), c='#c0a080', lw=1.4, wob=.2)
    bush(A, 108, 278, 30, 20, 4, [PINK, WHITE]); tuft(A, 186, 292, 13)
    return A


def fence():
    A = P(1200, 180, 27)
    for y in (66, 122): A.fill(path([(-20, y, 1), (300, y + 3), (600, y - 2), (900, y + 3), (1220, y, 1), (1220, y + 20, 1), (900, y + 23), (600, y + 18), (300, y + 23), (-20, y + 20, 1)]), c='#fffaf0', lw=2.8, ang=0)
    for i, x in enumerate(range(15, 1200, 65)):
        d = (i * 5 % 7) - 3; A.fill(path([(x, 172, 1), (x + 1, 44 + d), (x + 6, 30 + d), (x + 16, 20 + d), (x + 26, 30 + d), (x + 31, 44 + d), (x + 32, 172, 1)]), c='#fffcf5', lw=2.9, ang=85)
    return A


def hedge():
    A = P(1200, 190, 28); g = np.random.default_rng(8)
    for i, x in enumerate(range(-10, 1220, 82)): A.fill(cloudy(x + 10, 112 + (i % 2) * 8, 66, 62, 9, .13, i + 3), c=mix(GRN, '#fffbe6', .1 * (i % 2)), lw=2.9)
    A.fill(path([(-20, 128, 1), (200, 118), (420, 128), (640, 120), (860, 128), (1060, 120), (1220, 128, 1), (1220, 184, 1), (-20, 184, 1)]), c=GRN, line=False)
    for i in range(46):
        x, y = g.uniform(10, 1190), g.uniform(74, 172)
        if i % 3: A.line([(x - 9, y), (x - 4, y + 5), (x, y + 1), (x + 5, y + 5), (x + 10, y - 1)], c=line_of(GRN), w=2, op=.5)
        else: flower(A, x, y, 8, [PINK, '#fffaf2', RED][(i // 3) % 3], lw=1.8)
    A.line([(-10, 183), (300, 181), (600, 184), (900, 181), (1210, 183)], c=line_of(GRN), w=3, taper=0)
    return A


def balloon():
    A = P(280, 400, 29)
    m = A.fill(path([(140, 14), (212, 34), (254, 96), (246, 164), (196, 226), (168, 262, 1), (112, 262, 1), (84, 226), (34, 164), (26, 96), (68, 34)]), c='#fbc3d0', lw=3.1, ang=80)
    for s, c in ((-1, '#fff2dc'), (1, '#fff2dc')): A.fill(path([(140 + s * 6, 12, 1), (140 + s * 56, 60), (140 + s * 66, 120), (140 + s * 44, 200), (140 + s * 20, 266, 1), (140 + s * 6, 266, 1), (140 + s * 20, 200), (140 + s * 30, 120), (140 + s * 24, 60)]), c=c, lw=2, clip=m)
    A.contour(path([(140, 14), (212, 34), (254, 96), (246, 164), (196, 226), (168, 262, 1), (112, 262, 1), (84, 226), (34, 164), (26, 96), (68, 34)]), line_of('#fbc3d0'), 3.1)
    A.fill(path([(26, 116), (80, 140), (140, 146), (200, 140), (254, 116), (252, 140), (200, 166), (140, 172), (80, 166), (28, 140)]), c=BLUE, lw=2.4, clip=m); A.fill(heart(140, 158, 9), c='#fffaf2', lw=1.6)
    for i, x in enumerate((62, 100, 180, 218)): A.fill(ell(x, 150 - (8 if i in (0, 3) else 0), 4), c=YEL, lw=1.4)
    A.shine(78, 72, 12, 24, 28, .55)
    A.line([(114, 262), (106, 316)], [(166, 262), (174, 316)], [(134, 264), (130, 316)], [(148, 264), (152, 316)], c='#9c7a5c', w=2.8, taper=.05)
    b = A.fill(path([(96, 316, 1), (184, 316, 1), (174, 380), (158, 388), (122, 388), (106, 380)]), c=WOOD, lw=3)
    for y in (336, 352, 368): A.line([(98, y), (140, y + 3), (184, y)], c='#9c6c40', w=2, op=.6, clip=b)
    for x in range(108, 180, 13): A.line([(x, 322), (x + 1, 384)], c='#9c6c40', w=1.6, op=.4, clip=b)
    A.fill(box(90, 308, 190, 324, 8), c='#e6bd8c', lw=2.8)
    return A


def rainbow():
    A = P(560, 320, 30)
    for i, c in enumerate(('#f7b0ae', '#fbcf9f', '#fdeba6', '#bfe3b4', '#b3d8f6', '#c0c3f3', '#dcc3f0')):
        r0, r1 = 236 - i * 17, 219 - i * 17; t = np.linspace(math.pi, 2 * math.pi, 60)
        A.fill(np.r_[np.stack([280 + r0 * np.cos(t), 280 + r0 * np.sin(t)], 1), np.stack([280 + (r1 - 1) * np.cos(t[::-1]), 280 + (r1 - 1) * np.sin(t[::-1])], 1)], c=c, line=False, op=.92, wob=.4, depth=.5)
    t = np.linspace(math.pi, 2 * math.pi, 40)
    for r in (236, 117): A.line([(280 + r * math.cos(a), 280 + r * math.sin(a)) for a in t], c='#9aa3cf', w=2.6, op=.7, smooth=False)
    for x, s in ((102, 4), (458, 9)): A.fill(cloudy(x, 268, 84, 42, 8, .17, s, flat=.6), c='#fdfeff', lw=2.8)
    for x, y in ((280, 26), (90, 90), (474, 100)): A.fill(star(x, y, 11), c=YEL, lw=1.8)
    return A


def kite():
    A = P(300, 420, 31)
    A.line([(150, 150), (190, 300), (250, 414)], c='#9aa0c0', w=2, taper=.1)
    for s in (-1, 1): A.fill(path([(150 + s * 60, 214, 1), (150 + s * 74, 214, 1), (150 + s * 80, 270), (150 + s * 66, 320), (150 + s * 78, 366, 1), (150 + s * 62, 366, 1), (150 + s * 52, 320), (150 + s * 64, 270)]), c=RED, lw=2.4)
    m = A.fill(box(62, 30, 238, 222, 5), c='#fffaf0', lw=3.1)
    A.fill(path([(62, 30, 1), (238, 30, 1), (238, 62, 1), (150, 72), (62, 62, 1)]), c=RED, lw=2.4, clip=m); A.fill(path([(62, 222, 1), (62, 190, 1), (150, 182), (238, 190, 1), (238, 222, 1)]), c=BLUE, lw=2.4, clip=m)
    # とらの顔
    for s in (-1, 1): A.fill(ell(150 + s * 38, 88, 15), c=BLUE, lw=2.4); A.fill(ell(150 + s * 38, 90, 7), c='#fffaf2', line=False)
    A.fill(path([(150, 82), (194, 96), (204, 132), (180, 168), (150, 174), (120, 168), (96, 132), (106, 96)]), c='#b9dcf7', lw=2.6)
    A.fill(ell(150, 150, 30, 19), c='#fffdf6', line=False)
    A.line([(150, 86), (150, 104)], [(138, 88), (141, 100)], [(162, 88), (159, 100)], [(100, 128), (114, 131)], [(104, 142), (117, 143)], [(200, 128), (186, 131)], [(196, 142), (183, 143)], c='#6787b8', w=5)
    A.fill(ell(130, 126, 5.5, 7), c='#4b5c86', line=False, wob=0); A.fill(ell(170, 126, 5.5, 7), c='#4b5c86', line=False, wob=0)
    A.fill(ell(150, 140, 7, 5), c='#4b5c86', line=False, wob=0); A.line([(140, 152), (146, 156), (150, 150), (154, 156), (160, 152)], c='#4b5c86', w=2.4); A.flat(ell(118, 144, 9, 6), ell(182, 144, 9, 6), c='#f9a9ab', op=.7, soft=1.5)
    return A


def hanabi():
    A = P(520, 420, 32)
    for cx, cy, R, cs in ((190, 160, 130, ('#f9a9bd', '#ffe08a', '#fff6d8')), (390, 120, 88, ('#9cc6f2', '#c9b8f0', '#fffaf2')), (360, 290, 76, ('#a9dca0', '#ffe08a', '#fffaf2'))):
        A.glow(cx, cy, R * 1.1, cs[0], .35)
        for ring, (r0, r1, n, c) in enumerate(((.55, 1.0, 18, cs[0]), (.28, .62, 12, cs[1]), (.06, .26, 8, cs[2]))):
            for k in range(n):
                a = 2 * math.pi * (k + .5 * (ring % 2)) / n; x, y = math.cos(a), math.sin(a)
                A.fill(petal(cx + R * r0 * x, cy + R * r0 * y, R * (r1 - r0), R * .085, math.degrees(a)), c=c, lw=1.6, wob=.3)
                if ring == 0: A.fill(ell(cx + R * 1.08 * x, cy + R * 1.08 * y, R * .035), c='#fff2b8', lw=1.2, wob=0)
    return A


def fountain():
    A = P(480, 420, 33); A.ground(240, 396, 220, 14); S = '#dfe1ec'
    A.fill(path([(30, 312, 1), (450, 312, 1), (436, 372), (408, 398, 1), (72, 398, 1), (44, 372)]), c=S, lw=3.1); A.fill(ell(240, 312, 212, 34), c='#eceef5', lw=3)
    A.fill(ell(240, 313, 188, 25), c='#a8d8f5', lw=2.4, ang=0)
    A.fill(path([(214, 316, 1), (224, 250), (214, 204, 1), (266, 204, 1), (256, 250), (266, 316, 1)]), c=S, lw=2.9)
    A.fill(path([(132, 192, 1), (348, 192, 1), (306, 226), (240, 236), (174, 226)]), c=S, lw=3); A.fill(ell(240, 192, 108, 18), c='#eceef5', lw=2.8); A.fill(ell(240, 192, 90, 12), c='#a8d8f5', lw=2, ang=0)
    A.fill(path([(228, 194, 1), (232, 140), (248, 140), (252, 194, 1)]), c=S, lw=2.6)
    for s in (-1, 1):
        A.fill(path([(240, 118, 1), (240 + s * 40, 84), (240 + s * 78, 112), (240 + s * 86, 186, 1), (240 + s * 70, 186, 1), (240 + s * 60, 126), (240 + s * 36, 108)]), c='#c6e6fa', lw=2.2, op=.9)
        A.fill(path([(240 + s * 96, 200, 1), (240 + s * 128, 214), (240 + s * 146, 306, 1), (240 + s * 128, 306, 1), (240 + s * 114, 228), (240 + s * 92, 208, 1)]), c='#c6e6fa', lw=2.2, op=.9)
        A.fill(ell(240 + s * 138, 312, 24, 7), c='#eaf7ff', line=False)
    note(A, 230, 128, 1.5, lw=2.6)
    for x, y in ((120, 120), (364, 128), (90, 250), (400, 240)): A.fill(path([(x, y - 10, 1), (x + 6, y + 2), (x, y + 7), (x - 6, y + 2)]), c='#c6e6fa', lw=1.8)
    for x in range(90, 420, 75): A.fill(heart(x, 356, 10), c=['#f8c5d2', '#cfe2fb'][(x // 75) % 2], lw=1.8)
    tuft(A, 40, 400); tuft(A, 446, 400)
    return A


def rosearch():
    A = P(420, 470, 34); A.ground(210, 446, 180, 12); g = np.random.default_rng(12)
    for x in (52, 330):
        for q in (0, 34): A.fill(box(x + q, 150, x + q + 12, 446, 4), c='#fffaf0', lw=2.6, ang=85)
        for y in range(190, 440, 46): A.fill(box(x - 2, y, x + 48, y + 10, 4), c='#fffaf0', lw=2.2)
    t = np.linspace(math.pi, 2 * math.pi, 50)
    for r0, r1 in ((162, 150), (124, 112)): A.fill(np.r_[np.stack([210 + r0 * np.cos(t), 176 + r0 * np.sin(t)], 1), np.stack([210 + r1 * np.cos(t[::-1]), 176 + r1 * np.sin(t[::-1])], 1)], c='#fffaf0', lw=2.6)
    pts = [(210 + 138 * math.cos(a), 176 + 138 * math.sin(a)) for a in np.linspace(math.pi * .97, 2.03 * math.pi, 17)] + [(76 + g.uniform(-14, 14), y) for y in range(210, 420, 34)] + [(354 + g.uniform(-14, 14), y) for y in range(210, 420, 34)]
    for i, (x, y) in enumerate(pts):
        for k in range(3): leaf(A, x, y, 32, 19, g.uniform(0, 360), ['#a3d49a', '#93c88c'][k % 2], 1.9)
    for i, (x, y) in enumerate(pts):
        if i % 4 == 3: flower(A, x, y, 7, '#fffaf2', lw=1.5); continue
        r = 17 if i < 17 else 15; c = [PINK, RED, '#fbd3c0'][i % 3]
        A.fill(cloudy(x, y, r, r, 5, .16, i), c=c, lw=2.2); A.line([(x - r * .45, y + 1), (x - r * .1, y - r * .45), (x + r * .4, y - r * .05), (x + r * .02, y + r * .4), (x - r * .2, y)], c=line_of(c), w=2, op=.8)
    tuft(A, 40, 448); tuft(A, 380, 448)
    return A


def bench():
    A = P(330, 220, 35); A.ground(165, 200, 140, 10)
    for x in (52, 262): A.fill(path([(x, 40, 1), (x + 16, 40, 1), (x + 18, 200, 1), (x + 2, 200, 1)]), c='#e6bd8c', lw=2.8, ang=85)
    for y in (48, 80): A.fill(box(34, y, 296, y + 24, 8), c=BLUE, lw=2.8, ang=2)
    A.fill(path([(38, 124, 1), (292, 124, 1), (310, 146, 1), (20, 146, 1)]), c=BLUE, lw=2.9, ang=2); A.fill(box(20, 144, 310, 158, 6), c='#8cb8ea', lw=2.6)
    for x in (36, 278): A.fill(path([(x, 158, 1), (x + 18, 158, 1), (x + 15, 204, 1), (x + 3, 204, 1)]), c='#e6bd8c', lw=2.6)
    A.fill(path([(200, 128), (196, 92), (240, 86), (276, 92), (274, 128), (236, 134)]), c=PINK, lw=2.8); A.fill(heart(236, 112, 11), c='#fff6ee', line=False)
    A.fill(box(70, 104, 122, 126, 3), c='#fffaf0', lw=2.2); note(A, 92, 122, .45, lw=1.2)
    return A


def ball(A, x, y, r, c):
    A.fill(ell(x, y, r), c=c, lw=2.2); A.shine(x - r * .35, y - r * .4, r * .28, r * .18); A.fill(box(x - 3, y - r - 5, x + 3, y - r + 1, 1), c=YEL, lw=1.2, wob=.1)


def xmastree():
    A = P(380, 520, 36); A.ground(190, 498, 120, 12); c = '#8fcaa0'
    A.fill(box(170, 420, 210, 470, 4), c='#c79a74', lw=2.8); A.fill(path([(134, 452, 1), (246, 452, 1), (234, 498, 1), (146, 498, 1)]), c=RED, lw=3); A.fill(box(126, 444, 254, 462, 6), c='#fffaf2', lw=2.6)
    for i, (y, w, h) in enumerate(((432, 162, 170), (330, 130, 150), (232, 96, 132))):
        e = [(190 - w, y - 8, 1)]; n = 5 - (i > 1)
        for k in range(n): e += [(190 - w + (k + .5) * 2 * w / n, y + 16), (190 - w + (k + 1) * 2 * w / n, y - 6, 1)]
        A.fill(path([(190, y - h, 1), (190 - w * .42, y - h * .5)] + e + [(190 + w * .42, y - h * .5)]), c=mix(c, '#fffbe6', .07 * i), lw=3.1, ang=-75)
        A.line(*[[(190 - w * .8 + k * w * .4, y - 26 - 8 * math.sin(k)), (190 - w * .72 + k * w * .4, y - 14)] for k in range(5)], c=line_of(c), w=2, op=.45)
        A.line([(190 - w * .66, y - h * .28), (190, y - h * .12), (190 + w * .70, y - h * .34)], c='#c9973e', w=7); A.line([(190 - w * .66, y - h * .28), (190, y - h * .12), (190 + w * .70, y - h * .34)], c='#ffe49a', w=4)
    for x, y, r, q in ((78, 396, 12, RED), (142, 412, 11, BLUE), (246, 410, 12, PINK), (306, 398, 11, YEL), (116, 306, 11, YEL), (188, 330, 11, RED), (262, 312, 11, BLUE), (158, 214, 10, PINK), (222, 222, 10, RED)): ball(A, x, y, r, q)
    note(A, 220, 370, .8, lw=1.8); A.fill(heart(122, 362, 9), c=PINK, lw=1.8); A.fill(heart(232, 270, 8), c='#fffaf2', lw=1.6)
    A.glow(190, 86, 64, op=.5); A.fill(star(190, 86, 34, .48), c='#ffdf7e', lw=2.9); A.shine(182, 76, 6, 4)
    return A


def gift_(A, x, y, w, h, c, r):
    A.fill(box(x, y - h, x + w, y, 5), c=c, lw=2.9); A.fill(box(x + w / 2 - 8, y - h, x + w / 2 + 8, y, 1), c=r, lw=2, wob=.4); A.fill(box(x - 6, y - h - 4, x + w + 6, y - h + 18, 5), c=mix(c, '#ffffff', .15), lw=2.8); A.fill(box(x + w / 2 - 9, y - h - 4, x + w / 2 + 9, y - h + 18, 1), c=r, lw=2, wob=.4)
    bow(A, x + w / 2, y - h - 6, 1.0, r)


def bow(A, x, y, s, c):
    for q in (-1, 1): A.fill(path([(x, y, 1), (x + q * 14 * s, y - 20 * s), (x + q * 34 * s, y - 16 * s), (x + q * 32 * s, y + 4 * s), (x + q * 14 * s, y + 5 * s)]), c=c, lw=2.4); A.line([(x + q * 6 * s, y - 3 * s), (x + q * 20 * s, y - 8 * s)], c=line_of(c), w=1.8, op=.6)
    A.fill(ell(x, y, 8 * s, 7 * s), c=c, lw=2.2)


def presents():
    A = P(330, 260, 37); A.ground(165, 236, 145, 11)
    gift_(A, 96, 236, 116, 128, '#fff3dc', RED); gift_(A, 200, 238, 96, 78, BLUE, '#fffaf2'); gift_(A, 30, 240, 92, 64, PINK, YEL)
    return A


def snowman():
    A = P(300, 370, 38); A.ground(150, 346, 104, 11)
    A.line([(66, 226), (36, 196), (22, 174)], [(36, 196), (16, 200)], [(232, 226), (262, 200), (282, 190)], [(262, 200), (268, 180)], c='#9a7660', w=6, taper=.3)
    A.fill(path([(150, 176), (216, 200), (238, 270), (206, 334), (150, 348), (94, 334), (62, 270), (84, 200)]), c=SNOW, lw=3.1); A.fill(ell(150, 130, 68, 62), c=SNOW, lw=3.1)
    A.fill(path([(90, 172), (150, 192), (210, 172), (216, 194), (150, 214), (84, 194)]), c=RED, lw=2.8); A.fill(path([(184, 196, 1), (212, 190, 1), (222, 252, 1), (194, 256, 1)]), c=RED, lw=2.7); A.line([(200, 254), (200, 264)], [(210, 253), (211, 263)], c=line_of(RED), w=2.6)
    for x in (128, 172): A.fill(ell(x, 124, 6, 8), c='#4b5c86', line=False, wob=0); A.shine(x - 2, 121, 2, 2, op=.95)
    A.fill(path([(148, 134, 1), (176, 146), (150, 148)]), c=ORG, lw=2.2); A.line([(134, 156), (150, 164), (166, 156)], c='#4b5c86', w=2.6); A.flat(ell(108, 146, 12, 8), ell(192, 146, 12, 8), c='#f9a9ab', op=.6, soft=2)
    A.fill(path([(96, 84, 1), (102, 42), (116, 30), (184, 30), (198, 42), (204, 84, 1)]), c=DARK, lw=3); A.fill(path([(99, 64, 1), (150, 70), (201, 64, 1), (204, 84, 1), (96, 84, 1)]), c=BLUE, lw=2.2); A.fill(path([(74, 84), (150, 74), (226, 84), (222, 98), (150, 102), (78, 98)]), c=DARK, lw=2.9)
    for y in (244, 284): A.fill(ell(148, y, 7.5), c=BLUE, lw=2)
    return A


def kamakura():
    A = P(480, 360, 39); A.ground(240, 338, 210, 13)
    m = A.fill(path([(30, 338, 1), (36, 230), (90, 110), (190, 48), (290, 48), (390, 110), (444, 230), (450, 338, 1), (240, 344)]), c=SNOW, lw=3.2)
    for r, n in ((1, 6), (2, 5), (3, 4)):
        y = 338 - r * 68; A.line([(40, y), (240, y - 12), (440, y)], c='#a8bcdc', w=2.2, op=.6, clip=m, taper=.2)
    for i, (x, y) in enumerate(((90, 302), (118, 240), (376, 246), (398, 306), (150, 176), (334, 178), (240, 116), (200, 78), (284, 80))): A.line([(x, y - 26), (x + 2, y + 24)], c='#a8bcdc', w=2.2, op=.55, clip=m)
    d = path([(156, 340, 1), (158, 250), (190, 190), (240, 172), (290, 190), (322, 250), (324, 340, 1)]); q = A.fill(d, c='#ffdf9c', sh='#e8a86c', lw=3)
    A.glow(240, 268, 110, '#fff3c4', .7); A.contour(d, '#7183a8', 3)
    A.fill(path([(180, 338, 1), (186, 306), (240, 298), (294, 306), (300, 338, 1)]), c=RED, lw=2.8); A.fill(ell(240, 304, 46, 8), c='#e6bd8c', lw=2.4); A.fill(cloudy(228, 292, 12, 9, 5), c=ORG, lw=2); A.fill(ell(252, 293, 10, 9), c=ORG, lw=2)
    for x in (112, 368): A.fill(path([(x - 14, 340, 1), (x - 16, 318), (x + 16, 318), (x + 14, 340, 1)]), c=SNOW, lw=2.4); A.glow(x, 306, 26, op=.8); A.fill(path([(x, 294, 1), (x + 6, 308), (x, 314), (x - 6, 308)]), c='#ffc268', line='#e79a4a', lw=1.6)
    return A


def kagami():
    A = P(260, 260, 40); A.ground(130, 240, 96, 9)
    A.fill(path([(50, 186, 1), (210, 186, 1), (200, 240, 1), (60, 240, 1)]), c='#f0cf9c', lw=2.9); A.fill(ell(130, 214, 13), c='#b98f70', lw=2.2); A.fill(box(30, 168, 230, 190, 5), c='#f3d8aa', lw=2.9)
    A.fill(poly([(80, 168), (180, 168), (164, 204), (150, 184), (130, 210), (110, 184), (96, 204)], 2), c='#fffdf8', lw=2.2); 
    A.fill(path([(48, 146), (76, 116), (130, 108), (184, 116), (212, 146), (184, 170), (130, 174), (76, 170)]), c='#fffaf0', lw=3); A.fill(path([(72, 98), (94, 74), (130, 68), (166, 74), (188, 98), (166, 118), (130, 121), (94, 118)]), c='#fffaf0', lw=3)
    leaf(A, 132, 42, 38, 20, -28, '#93c88c'); A.fill(path([(130, 30), (156, 38), (162, 58), (146, 74), (114, 74), (98, 58), (104, 38)]), c='#fbb878', lw=2.8); A.fill(ell(130, 34, 4, 3), c='#93c88c', lw=1.4, wob=.1); A.shine(114, 48, 7, 4)
    return A


def kadomatsu():
    A = P(280, 380, 41); A.ground(140, 356, 100, 10)
    for k, (x, y, a) in enumerate(((62, 190, 200), (74, 150, 220), (218, 190, -20), (206, 150, -40), (70, 226, 180), (212, 226, 0))):
        r = math.radians(a)
        for q in range(-4, 5): A.line([(x, y), (x + 54 * math.cos(r + q * .16), y + 54 * math.sin(r + q * .16))], c=['#6da57c', '#86bd8a'][q % 2], w=3)
    for x, y in ((98, 92), (182, 74), (140, 26)):
        A.fill(path([(x - 23, y + 40, 1), (x + 23, y, 1), (x + 23, 280, 1), (x - 23, 280, 1)]), c='#acd99a', lw=3, ang=85); A.fill(path([(x - 23, y + 40), (x - 6, y + 12), (x + 23, y), (x + 8, y + 30)]), c='#fff6d6', lw=2.6)
        A.line([(x - 22, y + 100), (x, y + 104), (x + 22, y + 100)], c=line_of(GRN), w=2.8)
    m = A.fill(path([(74, 252, 1), (206, 252, 1), (212, 356, 1), (68, 356, 1)]), c='#ecc98e', lw=3, ang=85)
    for x in range(84, 206, 13): A.line([(x, 254), (x - 1, 354)], c='#b98652', w=1.8, op=.5, clip=m)
    for y in (272, 330): A.fill(box(68, y, 212, y + 12, 5), c='#fff3dc', lw=2.4)
    for x, c in ((92, PINK), (188, RED)): blossom(A, x, 244, 17, c, 2.2, '#ffe08a')
    A.fill(ell(126, 250, 7), c=RED, lw=2); A.fill(ell(142, 254, 7), c=RED, lw=2); A.fill(ell(156, 248, 7), c=RED, lw=2)
    return A


def mame():
    A = P(260, 200, 42); A.ground(130, 178, 110, 10)
    A.fill(path([(48, 84, 1), (212, 84, 1), (200, 178, 1), (60, 178, 1)]), c='#f0cf9c', lw=3, ang=3); A.fill(path([(48, 84), (130, 56), (212, 84), (130, 112)]), c='#d9b07c', lw=2.6)
    g = np.random.default_rng(2)
    for y in (88, 78, 68, 60):
        for x in range(76 + int((88 - y) * .6), 190 - int((88 - y) * .6), 15): A.fill(ell(x + g.uniform(-2, 2), y + g.uniform(-2, 2), 9, 8), c='#fbe3ab', lw=1.8, wob=.3)
    A.contour(path([(48, 84, 1), (130, 112, 1), (212, 84, 1), (200, 178, 1), (60, 178, 1)]), line_of('#f0cf9c'), 3) if False else None
    A.fill(box(104, 116, 156, 162, 4), c='#fffaf0', lw=2.2)
    A.fill(path([(118, 148), (114, 134), (130, 126), (146, 134), (142, 148), (130, 154)]), c=RED, lw=1.8); A.fill(path([(120, 131, 1), (120, 119, 1), (128, 127, 1)]), c=YEL, lw=1.4); A.fill(path([(140, 131, 1), (140, 119, 1), (132, 127, 1)]), c=YEL, lw=1.4)
    A.fill(ell(125, 138, 1.8), c='#4b5c86', line=False, wob=0); A.fill(ell(135, 138, 1.8), c='#4b5c86', line=False, wob=0); A.line([(125, 145), (130, 148), (135, 145)], c='#4b5c86', w=1.6)
    for x, y in ((34, 174), (226, 178), (20, 184), (242, 168)): A.fill(ell(x, y, 8, 7), c='#fbe3ab', lw=1.8)
    return A


def choco():
    A = P(280, 230, 43); A.ground(140, 200, 74, 9)
    A.fill(path([(140, 70, 1), (110, 30), (54, 34), (26, 82), (52, 140), (140, 200, 1), (228, 140), (254, 82), (226, 34), (170, 30)]), c=RED, lw=3.2); m = A.fill(path([(140, 84, 1), (112, 48), (64, 50), (42, 86), (64, 132), (140, 182, 1), (216, 132), (238, 86), (216, 50), (168, 48)]), c='#fff0e2', lw=2.4)
    for i, (x, y) in enumerate(((76, 78), (112, 82), (168, 82), (206, 78), (92, 112), (128, 118), (164, 116), (192, 108), (140, 150))):
        c = ['#c49a86', '#f8cdd6', '#fff0d0', '#b88c78'][i % 4]
        if i % 3 == 0: A.fill(heart(x, y, 15), c=c, lw=2.2)
        elif i % 3 == 1: A.fill(ell(x, y, 15, 14), c=c, lw=2.2); A.line([(x - 9, y - 3), (x - 2, y + 3), (x + 4, y - 4), (x + 9, y + 2)], c='#fffaf2', w=2.6)
        else: A.fill(box(x - 13, y - 12, x + 13, y + 12, 5), c=c, lw=2.2); A.fill(heart(x, y, 5), c=PINK, line=False)
    bow(A, 58, 176, 1.1, PINK)
    return A


def hina():
    A = P(400, 300, 44); A.ground(200, 280, 180, 11)
    for i in range(6): A.fill(box(26 + i * 58, 34, 26 + i * 58 + 58, 214, 2), c='#ffe7a8', lw=2.6)
    A.fill(box(14, 214, 386, 246, 4), c=RED, lw=3, ang=2); A.fill(box(14, 246, 386, 280, 4), c='#f0918c', lw=3, ang=2)
    for i in range(24): A.fill(box(18 + i * 15.2, 214, 18 + i * 15.2 + 7.6, 222, 1), c=['#fffaf2', GRN, PINK][i % 3], line=False, wob=.2)
    for cx, c1, c2, girl in ((126, BLUE, '#b9b3e8', 0), (274, PINK, '#f7a9a4', 1)):
        A.fill(path([(cx - 72, 214, 1), (cx - 56, 160), (cx - 24, 124), (cx + 24, 124), (cx + 56, 160), (cx + 72, 214, 1)]), c=c1, lw=3)
        for k, q in enumerate(('#fffaf2', c2, YEL)): A.fill(path([(cx - 26 + k * 6, 126, 1), (cx, 156 - k * 6, 1), (cx + 26 - k * 6, 126, 1), (cx + 18 - k * 5, 122, 1), (cx, 142 - k * 6, 1), (cx - 18 + k * 5, 122, 1)]), c=q, lw=1.6, wob=.3)
        A.line([(cx - 40, 172), (cx - 20, 190), (cx, 194), (cx + 20, 190), (cx + 40, 172)], c=line_of(c1), w=2.2, op=.7); flower(A, cx - 46, 194, 7, WHITE, lw=1.4); flower(A, cx + 46, 194, 7, WHITE, lw=1.4)
        if girl: A.fill(path([(cx - 40, 128), (cx - 44, 84), (cx, 50), (cx + 44, 84), (cx + 40, 128)]), c=DARK, lw=2.6)
        A.fill(ell(cx, 96, 34, 32), c='#fff0e0', lw=2.8)
        A.fill(path([(cx - 35, 92), (cx - 30, 66), (cx, 56), (cx + 30, 66), (cx + 35, 92), (cx + 20, 78), (cx, 76), (cx - 20, 78)]), c=DARK, lw=2.4)
        if girl:
            A.fill(path([(cx - 22, 62, 1), (cx - 26, 40, 1), (cx - 10, 50, 1), (cx, 32, 1), (cx + 10, 50, 1), (cx + 26, 40, 1), (cx + 22, 62, 1)]), c=YEL, lw=2.2); A.fill(path([(cx - 20, 170, 1), (cx - 26, 146), (cx, 138), (cx + 26, 146), (cx + 20, 170, 1), (cx, 176)]), c='#ffe7a8', lw=2.2)
        else:
            A.fill(path([(cx - 18, 62, 1), (cx - 14, 46), (cx + 14, 46), (cx + 18, 62, 1)]), c=DARK, lw=2.2); A.fill(path([(cx + 4, 50, 1), (cx + 4, 14), (cx + 16, 12), (cx + 14, 50, 1)]), c=DARK, lw=2); A.fill(path([(cx - 5, 178, 1), (cx - 9, 134), (cx + 9, 134), (cx + 5, 178, 1)]), c='#f0cf9c', lw=2)
        for s in (-1, 1): A.fill(ell(cx + s * 12, 98, 3.2, 4), c='#4b5c86', line=False, wob=0)
        A.line([(cx - 4, 108), (cx, 111), (cx + 4, 108)], c='#c9616a', w=2.4); A.flat(ell(cx - 20, 107, 6, 4), ell(cx + 20, 107, 6, 4), c='#f9a9ab', op=.7, soft=1)
    for x in (40, 360): A.fill(ell(x, 118, 17, 24), c='#fff0b8', lw=2.4); A.fill(box(x - 3, 142, x + 3, 206, 1), c=DARK, lw=1.8); A.fill(ell(x, 208, 15, 6), c=DARK, lw=2); blossom(A, x, 118, 8, PINK, 1.2)
    return A


def koinobori():
    A = P(440, 520, 45); A.ground(80, 500, 46, 8)
    A.fill(path([(72, 60, 1), (86, 60, 1), (90, 500, 1), (68, 500, 1)]), c='#e6bd8c', lw=2.8, ang=85); A.fill(ell(79, 46, 14), c=YEL, lw=2.6)
    for k in range(8): A.fill(petal(79, 46, 34, 15, 45 * k + 22), c=[RED, YEL, BLUE, '#fffaf2'][k % 4], lw=1.8)
    A.fill(ell(79, 46, 9), c='#fffaf2', lw=2)
    for y, L, h, c in ((132, 320, 74, '#7f8fc4'), (232, 272, 62, RED), (320, 222, 52, BLUE)):
        x0 = 96
        A.line([(86, y - 14), (x0 + 6, y - h * .36)], [(86, y - 14), (x0 + 6, y + h * .3)], c='#9aa0c0', w=2)
        b = A.fill(path([(x0, y - h / 2, 1), (x0 + L * .3, y - h * .56 - 6), (x0 + L * .62, y - h * .36 + 6), (x0 + L * .82, y - h * .16 + 2), (x0 + L, y - h * .5 + 4, 1), (x0 + L * .93, y + 4), (x0 + L, y + h * .5 + 6, 1), (x0 + L * .8, y + h * .26 + 6), (x0 + L * .6, y + h * .42 + 8), (x0 + L * .3, y + h * .48 - 4), (x0, y + h / 2, 1), (x0 + 8, y)]), c=c, lw=3.1, ang=5)
        A.fill(path([(x0, y - h / 2, 1), (x0 + L * .16, y - h * .56 - 2, 1), (x0 + L * .21, y), (x0 + L * .16, y + h * .5, 1), (x0, y + h / 2, 1), (x0 + 8, y)]), c='#fffaf2', lw=2.4, clip=b)
        A.fill(ell(x0 + L * .1, y - h * .12, h * .16), c='#fffdf6', lw=2.2); A.fill(ell(x0 + L * .105, y - h * .12, h * .085), c='#4b5c86', line=False, wob=0)
        for i in range(4):
            for j in (-1, 0, 1):
                sx, sy = x0 + L * (.30 + i * .115) + (j % 2) * L * .055, y + j * h * .27; A.line([(sx, sy - h * .15), (sx + h * .17, sy), (sx, sy + h * .15)], c=mix(c, '#ffffff', .65), w=3.4, op=.9, clip=b)
        A.line([(x0 + L * .84, y - 4), (x0 + L * .95, y - h * .24)], [(x0 + L * .84, y + 8), (x0 + L * .95, y + h * .3)], c=line_of(c), w=2, op=.5, clip=b)
        A.fill(path([(x0 + L * .32, y + h * .1, 1), (x0 + L * .46, y + h * .16), (x0 + L * .44, y + h * .42, 1), (x0 + L * .34, y + h * .32)]), c=mix(c, '#ffffff', .3), lw=2)
    return A


def pool():
    A = P(420, 240, 46); A.ground(210, 218, 190, 12)
    t = np.linspace(0, math.pi, 40)

    def wall(y0, y1): return np.r_[np.stack([210 + 188 * np.cos(t), 122 + y0 + 58 * np.sin(t)], 1), np.stack([210 + 182 * np.cos(t[::-1]), 122 + y1 + 50 * np.sin(t[::-1])], 1)]
    A.fill(wall(0, 50), c='#fff3dc', lw=3.1, ang=5); A.fill(wall(20, 36), c=PINK, lw=2.4, ang=5)
    A.fill(ell(210, 126, 188, 58), c=BLUE, lw=3.1, ang=5); m = A.fill(ell(210, 126, 156, 40), c='#b4e0f8', lw=2.6, ang=5)
    A.line([(100, 118), (130, 112), (160, 116)], [(230, 146), (260, 150), (296, 144)], [(270, 108), (296, 106), (316, 112)], c='#ffffff', w=4, op=.85, clip=m)
    A.fill(path([(150, 128), (156, 110), (178, 106), (184, 92), (200, 84), (216, 94), (214, 110), (228, 116), (244, 108, 1), (240, 134), (216, 146), (174, 146)]), c='#ffe493', lw=2.7); A.fill(path([(190, 98, 1), (170, 100), (188, 108, 1)]), c=ORG, lw=2); A.fill(ell(199, 97, 2.8), c='#4b5c86', line=False, wob=0); A.line([(196, 122), (208, 130), (222, 124)], c=line_of(YEL), w=2.2)
    A.fill(ell(304, 128, 23, 17), c='#fffaf2', lw=2.4)
    for k in range(3): A.fill(petal(304, 113, 32, 13, 90 + (k - 1) * 62), c=[RED, YEL, BLUE][k], lw=1.4)
    for i in range(9): a = math.pi * (i + 1) / 10; A.fill(star(210 + 184 * math.cos(a), 151 + 54 * math.sin(a), 8), c='#fffaf2', line=False)
    return A


def tsukimi():
    A = P(340, 330, 47); A.ground(170, 308, 130, 10)
    A.glow(170, 110, 112, '#fff0b8', .55); A.fill(ell(170, 110, 78), c='#fff0b0', lw=2.8); A.flat(ell(192, 96, 14, 10), ell(150, 132, 18, 12), ell(148, 84, 9, 7), c='#f7d98c', op=.6, soft=2)
    A.fill(path([(248, 308, 1), (242, 274), (254, 262), (252, 250, 1), (276, 250, 1), (274, 262), (288, 274), (282, 308, 1)]), c=BLUE, lw=2.7)
    for i, (x, y, b) in enumerate(((228, 116, -8), (262, 98, 4), (298, 122, 14))):
        A.line([(264, 252), ((264 + x) / 2 + b, 190), (x, y)], c='#c0a06c', w=3.2)
        for k in range(7): A.fill(petal(x + (264 - x) * k * .055, y + (252 - y) * k * .055, 20, 6, (200 if k % 2 else -20) + b), c='#f3dcab', lw=1.2, wob=.2)
    A.fill(path([(74, 262, 1), (206, 262, 1), (196, 308, 1), (84, 308, 1)]), c='#f0cf9c', lw=2.8); A.fill(ell(140, 286, 11), c='#b98f70', lw=2); A.fill(box(52, 246, 228, 266, 5), c='#f3d8aa', lw=2.8)
    for row, (n, y) in enumerate(((4, 230), (3, 204), (2, 180), (1, 157))):
        for i in range(n): A.fill(ell(140 + (i - (n - 1) / 2) * 34, y, 18, 17), c='#fffaf0', lw=2.6)
    A.fill(path([(22, 306), (18, 278), (40, 262), (66, 272), (70, 306)]), c='#fffaf2', lw=2.7); A.fill(ell(34, 262, 21, 19), c='#fffaf2', lw=2.7)   # うさぎ
    for x, r in ((26, -10), (42, 12)): A.fill(ell(x, 234, 7, 20, r), c='#fffaf2', lw=2.4); A.fill(ell(x, 236, 3, 12, r), c='#f9c3cd', line=False)
    A.fill(ell(34, 262, 20, 18), c='#fffaf2', line=False)
    A.fill(ell(27, 262, 2.6, 3.4), c='#4b5c86', line=False, wob=0); A.fill(ell(43, 262, 2.6, 3.4), c='#4b5c86', line=False, wob=0); A.line([(31, 269), (35, 271), (39, 269)], c='#4b5c86', w=1.8); A.flat(ell(22, 269, 4, 3), ell(48, 269, 4, 3), c='#f9a9ab', op=.7, soft=1)
    return A


def pumpkin(A, x, y, r, face=True):
    c = '#fbb878'
    for dx, w in ((-.62, .42), (.62, .42), (-.32, .5), (.32, .5), (0, .46)): A.fill(ell(x + dx * r, y, w * r, r * .78), c=c, lw=2.8, ang=85)
    A.fill(path([(x - 9, y - r * .7, 1), (x - 5, y - r * .95), (x + 6, y - r * 1.12, 1), (x + 16, y - r * 1.04, 1), (x + 8, y - r * .9), (x + 10, y - r * .7, 1)]), c='#a8cf8e', lw=2.5)
    if face:
        A.glow(x, y, r * .8, '#ffe59a', .5)
        for s in (-1, 1): A.fill(path([(x + s * r * .16, y - r * .06, 1), (x + s * r * .34, y - r * .36, 1), (x + s * r * .52, y - r * .06, 1)]), c='#ffe88c', line='#a8643a', lw=2.4)
        A.fill(path([(x - r * .52, y + r * .16, 1), (x - r * .2, y + r * .24), (x + r * .2, y + r * .24), (x + r * .52, y + r * .16, 1), (x + r * .3, y + r * .46), (x + r * .1, y + r * .5, 1), (x + r * .06, y + r * .38, 1), (x - r * .1, y + r * .38, 1), (x - r * .12, y + r * .52, 1), (x - r * .32, y + r * .44)]), c='#ffe88c', line='#a8643a', lw=2.4)


def jack():
    A = P(330, 260, 48); A.ground(165, 236, 140, 11); pumpkin(A, 246, 196, 50, False); pumpkin(A, 132, 160, 96)
    A.fill(path([(30, 240, 1), (30, 200), (52, 178), (74, 200), (74, 240, 1), (64, 232), (52, 240), (42, 232)]), c='#fffaf2', lw=2.7); A.fill(ell(45, 204, 3, 4.4), c='#4b5c86', line=False, wob=0); A.fill(ell(60, 204, 3, 4.4), c='#4b5c86', line=False, wob=0); A.fill(ell(52, 214, 3, 3.6), c='#4b5c86', line=False, wob=0); A.flat(ell(39, 212, 4, 3), ell(66, 212, 4, 3), c='#f9a9ab', op=.7, soft=1)
    for i, x in enumerate((196, 214, 290)): A.fill(ell(x, 236, 8, 6), c=[PUR, YEL, PINK][i], lw=1.8)
    return A


NAMES = ['kennel', 'house', 'tree', 'piano', 'swing', 'flowers', 'mushroom', 'pond', 'lamp', 'sign', 'fence', 'balloon', 'xmastree', 'snowman', 'kagami',
         'hedge', 'rainbow', 'fountain', 'rosearch', 'bench', 'presents', 'kamakura', 'kadomatsu', 'kite', 'mame', 'choco', 'hina', 'sakura', 'tulip', 'koinobori',
         'ajisai', 'sasa', 'himawari', 'pool', 'hanabi', 'tsukimi', 'momiji', 'jack']

if __name__ == '__main__':
    from out import save
    save([(n, globals()[n], None) for n in (sys.argv[1:] or NAMES)])
