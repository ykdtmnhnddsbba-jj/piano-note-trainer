"""頭・目・耳・首・胸・背中・手の品（2026-12-23〜）。wear.py が読みこむ。季節に関係なく買える物"""
import math
import numpy as np
import cv2
from PIL import Image
from soft import path, ell, box, poly, cloudy, star, heart, petal, turn, line_of, mix
from wear_clothes import (SRC, RED, PINK, YEL, BLUE, GRN, PUR, WHITE, ORG, INK, DENIM, BROWN, CREAM, GOLD, GLINE, NIGHT, note, clef, keys, moon, buttons, body, fit, torso, folds)

EYE_L = (415, 380); EYE_R = (607, 380); N = 556; CHEST = (548, 668)
EAR = ((294, 258), (731, 258))       # 耳かざりをつり下げる所（耳の外がわの下）
SILVER = '#dfe8f5'


def ring(p, q): return np.r_[p, p[:1], q[:1], q[::-1]]


def bow(A, x, y, s, c, tails=0, rot=0, lw=2.4):
    t = lambda p: turn(np.array(p), x, y, rot)
    if tails:
        for k in (-1, 1): A.fill(t(path([(x, y, 1), (x + k * s * .5, y + s * .7), (x + k * s * .75, y + tails, 1), (x + k * s * .38, y + tails * .88, 1), (x + k * s * .12, y + tails, 1), (x + k * s * .02, y + s * .6)])), c=c, lw=lw)
    for k in (-1, 1):
        A.fill(t(path([(x, y, 1), (x + k * s * .5, y - s * .42), (x + k * s, y - s * .5), (x + k * s * 1.08, y), (x + k * s, y + s * .48), (x + k * s * .5, y + s * .38)])), c=c, lw=lw)
        A.line([tuple(q) for q in t([(x + k * s * .25, y - s * .06), (x + k * s * .66, y - s * .18)])], [tuple(q) for q in t([(x + k * s * .25, y + s * .09), (x + k * s * .6, y + s * .2)])], c=line_of(c), w=1.8, op=.6)
    A.fill(t(path([(x - s * .22, y - s * .2), (x, y - s * .27), (x + s * .22, y - s * .2), (x + s * .24, y + s * .2), (x, y + s * .26), (x - s * .24, y + s * .2)])), c=mix(c, line_of(c), .18), lw=lw)


def flower5(A, x, y, r, c, mid=GOLD, lw=1.8, n=5):
    for k in range(n): A.fill(petal(x, y, r, r * .85, -90 + 360 / n * k), c=c, lw=lw, wob=.2)
    A.fill(ell(x, y, r * .3), c=mid, lw=1.2, wob=.1)


def gem(A, x, y, r, c, n=8, lw=2.2):
    o = np.array([(x + r * math.cos(a), y + r * math.sin(a)) for a in np.linspace(0, 2 * math.pi, n, endpoint=False) + math.pi / n]); i = (o - (x, y)) * .52 + (x, y)
    A.fill(poly(o, 1), c=c, lw=lw, wob=.1); A.flat(poly(i, 1), c='#ffffff', op=.45, wob=0); A.line(*[[tuple(o[k]), tuple(i[k])] for k in range(n)], c='#ffffff', w=1.3, op=.8, wob=0, taper=.1); A.shine(x - r * .3, y - r * .35, r * .2, r * .13)


# ================= め =================
def frames(A, shape, inner, c, tint=None, op=.35, bridge=True, temple=True, lw=2.6):
    lc = line_of(c)
    for (x, y), k in ((EYE_L, -1), (EYE_R, 1)):
        o, i = shape(x, y, k), inner(x, y, k)
        if tint is not None: A.flat(i, c=tint, op=op, soft=1, wob=0)
        A.fill(ring(o, i), c=c, line=False, wob=0); A.contour(o, lc, lw); A.contour(i, lc, lw * .65)
        A.line([(x - 42, y - 22), (x - 28, y - 38)], c='#ffffff', w=4, op=.8)
        if temple: A.line([(x + k * 68, y - 8), (x + k * 100, y - 17), (x + k * 124, y - 14)], c=lc, w=4.4, taper=.2)
    if bridge: A.line([(478, 371), (511, 360), (544, 371)], c=lc, w=5.4, taper=.1); A.line([(480, 371), (511, 361), (542, 371)], c=c, w=2.4, taper=.1)


def squareglasses(A):
    b = lambda q: (lambda x, y, k: path([(x - q, y - q * .74), (x, y - q * .84), (x + q, y - q * .74), (x + q * .96, y + q * .5), (x + q * .55, y + q * .86), (x - q * .55, y + q * .86), (x - q * .96, y + q * .5)]))
    frames(A, b(76), b(64), '#8fb1e2')


def sunglasses(A):
    b = lambda q: (lambda x, y, k: path([(x - k * q * 1.02, y - q * .62), (x, y - q * .74), (x + k * q * 1.12, y - q * .8), (x + k * q * .98, y + q * .3), (x + k * q * .4, y + q * .82), (x - k * q * .42, y + q * .74), (x - k * q * .9, y + q * .2)]))
    frames(A, b(76), b(66), INK, '#6a78b0', .62)
    for x, y in (EYE_L, EYE_R): A.flat(poly([(x - 36, y + 34), (x + 6, y - 44), (x + 22, y - 44), (x - 20, y + 36)], 2), c='#ffffff', op=.28, soft=1.5)


def starglasses(A):
    f = lambda q, i: (lambda x, y, k: star(x, y + 5, q, i))
    frames(A, f(98, .64), f(76, .68), '#ffd36e', '#fff0b8', .28, temple=False); A.line([(330, 366), (304, 360), (288, 364)], [(692, 366), (718, 360), (736, 364)], c=GLINE, w=4.4, taper=.2)


def noteglasses(A):
    """2つのレンズが、つながった音符のたまになっているめがね"""
    c = '#93a6dc'; e = lambda q: (lambda x, y, k: ell(x, y + 2, q * 1.06, q * .94, -14)); lc = line_of(c)
    for x in (EYE_L[0] + 68, EYE_R[0] + 68): A.fill(poly([(x - 6, 372), (x + 6, 372), (x + 6, 262 if x < 512 else 246), (x - 6, 262 if x < 512 else 246)], 2), c=c, lw=2.2, wob=.2)
    A.fill(poly([(477, 254), (681, 228), (681, 260), (477, 286)], 4), c=c, lw=2.6, wob=.3); A.line([(490, 262), (668, 239)], c='#ffffff', w=3, op=.6)
    frames(A, e(72), e(59), c, bridge=False); A.line([(486, 384), (511, 376), (538, 384)], c=lc, w=5, taper=.1); A.line([(488, 384), (511, 377), (536, 384)], c=c, w=2.2, taper=.1)


def monocle(A):
    x, y = EYE_R; A.fill(ring(ell(x, y, 78, 76), ell(x, y, 65, 63)), c='#ffd36e', line=False, wob=0); A.contour(ell(x, y, 78, 76), GLINE, 2.6); A.contour(ell(x, y, 65, 63), GLINE, 1.7); A.line([(x - 40, y - 26), (x - 24, y - 42)], c='#ffffff', w=4.4, op=.85)
    A.line([(x + 66, y + 42), (x + 92, y + 96), (x + 58, y + 158), (x + 4, 566)], c=GLINE, w=4, taper=.05, wob=.2); A.line([(x + 66, y + 42), (x + 92, y + 96), (x + 58, y + 158), (x + 4, 566)], c='#ffe08a', w=1.8, taper=.05, wob=.2); A.fill(ell(x + 66, y + 42, 7), c='#ffd36e', lw=1.8)


def eyepatch(A):
    c = NIGHT; x, y = EYE_R
    A.line([(x + 50, y - 40), (672, 318), (716, 300)], [(x - 46, y - 38), (470, 270), (360, 206)], [(x + 56, y + 30), (700, 424), (736, 430)], c=line_of(c), w=7, taper=.05); A.line([(x + 50, y - 40), (672, 318), (716, 300)], [(x - 46, y - 38), (470, 270), (360, 206)], [(x + 56, y + 30), (700, 424), (736, 430)], c=c, w=4, taper=.05)
    A.fill(path([(x - 66, y - 46), (x, y - 60), (x + 66, y - 46), (x + 66, y + 10), (x + 34, y + 58), (x, y + 70), (x - 34, y + 58), (x - 66, y + 10)]), c=c, lw=3); A.fill(star(x, y + 2, 30), c=GOLD, lw=2.2)


def mask(A):
    """仮面舞踏会の仮面"""
    c = '#c4b0f0'; o = path([(512, 326), (560, 318), (620, 300), (700, 286, 1), (712, 340), (692, 408), (640, 452), (572, 446), (512, 410), (452, 446), (384, 452), (332, 408), (312, 340), (324, 286, 1), (404, 300), (464, 318)])
    m = A.mask(o); h = np.zeros((1024, 1024), 'u1'); 
    cut = 1 - A.mask(ell(415, 384, 53, 54), ell(607, 384, 53, 54)); A.fill(o, c=c, clip=cut, line=False, wob=0); A.contour(o, line_of(c), 3)
    for x, y in ((415, 384), (607, 384)): A.contour(ell(x, y, 55, 56), GLINE, 3.6); A.contour(ell(x, y, 55, 56), '#ffd873', 2)
    A.line([(330, 296), (404, 312), (464, 330), (512, 338), (560, 330), (620, 312), (694, 296)], c=GOLD, w=3.6, taper=.3); gem(A, 512, 356, 13, '#f59bb8', 6, 1.8)
    for a, L, k in ((-116, 74, PINK), (-88, 88, WHITE), (-60, 74, '#a9d3f5')): A.fill(petal(692, 296, L, 26, a), c=k, lw=2.4); A.line([(692, 296), (692 + L * .8 * math.cos(math.radians(a)), 296 + L * .8 * math.sin(math.radians(a)))], c=line_of(k), w=1.6, op=.6)
    A.fill(ell(692, 298, 11), c=GOLD, lw=2)


# ================= みみ =================
def both(f):
    def g(A):
        for k, (x, y) in zip((-1, 1), EAR): f(Big(A, x, y, 1.32), x, y, k)
    return g


class Big:
    """(x,y) を中心に、形を s 倍にして描く（耳かざりは小さいと見えないので）"""
    def __init__(self, A, x, y, s): self.A, self.o, self.s = A, np.array([x, y], 'f8'), s
    def _p(self, p): p = np.asarray(p, 'f8').copy(); p[:, :2] = self.o + (p[:, :2] - self.o) * self.s; return p
    def fill(self, *ps, **k): return self.A.fill(*[self._p(p) for p in ps], **k)
    def flat(self, *ps, **k): return self.A.flat(*[self._p(p) for p in ps], **k)
    def contour(self, p, *a, **k): return self.A.contour(self._p(p), *a, **k)
    def line(self, *ps, w=2.6, **k): return self.A.line(*[[tuple(q) for q in self._p([r[:2] for r in p])] for p in ps], w=w * 1.12, **k)
    def shine(self, x, y, rx, ry, rot=-30, op=.75): self.flat(ell(x, y, rx, ry, rot), c='#ffffff', op=op, soft=.8)


def hook(A, x, y, L=14):
    A.line([(x, y), (x, y + L)], c=GLINE, w=3.4, taper=.05, wob=.1); A.fill(ell(x, y, 8), c=GOLD, lw=1.8, wob=.1)


def ear_pearl(A, x, y, k): hook(A, x, y, 20); A.fill(ell(x, y + 34, 19), c='#fdf6fb', lw=2.4); A.shine(x - 6, y + 27, 6, 4); A.flat(ell(x + 5, y + 41, 8, 5), c='#f6cfe0', op=.6, soft=2)
def ear_star(A, x, y, k): hook(A, x, y, 16); A.fill(star(x, y + 40, 27), c='#ffe08a', lw=2.4); A.shine(x - 7, y + 32, 5, 3)
def ear_heart(A, x, y, k): hook(A, x, y, 16); A.fill(heart(x, y + 38, 23, -k * 8), c='#f59bb0', lw=2.4); A.shine(x - 9, y + 30, 6, 4)
def ear_note(A, x, y, k): hook(A, x, y, 12); note(A, x - 7, y + 60, 14, '#8fa8e6', 1, 2.2)


def ear_cherry(A, x, y, k):
    A.line([(x, y), (x - 13, y + 26), (x - 15, y + 40)], [(x, y), (x + 10, y + 30), (x + 14, y + 50)], c='#7d9a62', w=4, taper=.1); A.fill(petal(x, y + 2, 32, 17, 10 if k > 0 else 170), c=GRN, lw=2)
    for a, b in ((-15, 50), (15, 60)): A.fill(ell(x + a, y + b, 15), c='#f08f92', lw=2.2); A.shine(x + a - 5, y + b - 5, 5, 3)


def ear_hoop(A, x, y, k):
    A.fill(ring(ell(x, y + 32, 27, 31), ell(x, y + 30, 18, 22)), c='#ffd36e', line=False, wob=0); A.contour(ell(x, y + 32, 27, 31), GLINE, 2.2); A.contour(ell(x, y + 30, 18, 22), GLINE, 1.6); A.line([(x - 19, y + 18), (x - 23, y + 34)], c='#fffbe6', w=3.4); A.fill(ell(x, y, 7), c=GOLD, lw=1.6)


def ear_drop(A, x, y, k):
    hook(A, x, y, 10); A.fill(moon(x, y + 27, 18, -70), c='#ffe08a', lw=2); A.line([(x, y + 44), (x, y + 54)], c=GLINE, w=2.6, taper=.05)
    A.fill(path([(x, y + 48, 1), (x + 14, y + 74), (x, y + 90), (x - 14, y + 74)]), c='#a9d8f5', lw=2.2); A.flat(path([(x, y + 56, 1), (x + 6, y + 74), (x, y + 82), (x - 6, y + 74)]), c='#ffffff', op=.5); A.shine(x - 5, y + 72, 3, 6, 10)


def earribbon(A): bow(A, 690, 292, 44, RED, 0, 14); [A.fill(ell(690 + a, 292 + b, 4.5), c='#fff3ee', line=False) for a, b in ((-28, -10), (-24, 10), (28, 4), (24, -14), (34, 18))]


# ================= くび =================
def string(A, pts, c, w): A.line(pts, c=line_of(c), w=w + 2.4, taper=.02, wob=.2); A.line(pts, c=c, w=w, taper=.02, wob=.2)


def noteneck(A):
    p = [(408, 545), (430, 580), (470, 606), (512, 616), (554, 606), (594, 580), (616, 545)]; string(A, p, '#ffe08a', 2.6); A.fill(ell(512, 618, 7), c=GOLD, lw=1.6); note(A, 502, 672, 18, '#8fa8e6', 1, 2.6); A.shine(495, 666, 6, 3)


def pearlneck(A):
    for i in range(15): t = i / 14; x = 402 + 220 * t; y = 545 + 62 * math.sin(math.pi * t); A.fill(ell(x, y, 11 + 3.5 * math.sin(math.pi * t)), c='#fdf6fb', lw=2, wob=.1); A.shine(x - 4, y - 4, 3.6, 2.4)
    gem(A, 512, 632, 17, '#a9c8f5')


def redbow(A): bow(A, 512, 578, 72, RED, 108, 0, 3); 


def frillcollar(A):
    c = '#fffaf4'
    for R, dy in ((1, 14), (0, 0)):
        n = 11 - R
        for i in range(n): t = (i + .5) / n; x = 392 + 240 * t; y = 552 + 26 * math.sin(math.pi * t) + dy; A.fill(ell(x, y, 19, 21), c=c, lw=2.4); A.line([(x, y - 12), (x, y + 14)], c='#a9b6d4', w=1.6, op=.6)
    A.fill(path([(488, 584, 1), (536, 584, 1), (552, 624), (540, 640), (548, 664), (512, 680), (476, 664), (484, 640), (472, 624)]), c=c, lw=2.6); A.line([(512, 600), (512, 670)], [(494, 604), (488, 654)], [(530, 604), (536, 654)], c='#a9b6d4', w=1.8, op=.7); gem(A, 512, 588, 15, '#a9c8f5')


def lei(A):
    pts = [(396 + 232 * t, 548 + 84 * math.sin(math.pi * t)) for t in np.linspace(0, 1, 13)]
    for i, (x, y) in enumerate(pts): A.fill(petal(x, y, 27, 15, 60 + i * 5), c=GRN, lw=1.8)
    for i, (x, y) in enumerate(pts): flower5(A, x, y, [22, 18][i % 2], ['#f9b3c4', '#fff3ee', '#ffd98a', '#f8bd8c'][i % 4], '#fff0b0' if i % 4 != 1 else '#f8c26a', 2)


def keytie(A):
    A.fill(path([(398, 538, 1), (450, 552), (512, 560), (574, 552), (626, 538, 1), (626, 558, 1), (574, 574), (512, 582), (450, 574), (398, 558, 1)]), c=INK, lw=2.6)
    T = poly([(494, 590), (530, 590), (548, 720), (512, 752), (476, 720)], 4); m = A.fill(T, c='#fffdf6', ang=90)
    A.line(*[[(460, y), (564, y)] for y in range(606, 750, 17)], c='#8d98b8', w=1.7, taper=.02, clip=m, wob=0)
    for i, y in enumerate(range(606, 750, 17)):
        if i % 7 not in (2, 6): A.fill(poly([(460, y - 5), (516, y - 5), (516, y + 5), (460, y + 5)], 1), c=INK, lw=1.2, clip=m, wob=0)
    A.contour(T, line_of('#fffdf6'), 3); A.fill(path([(488, 564, 1), (536, 564, 1), (530, 594, 1), (494, 594, 1)]), c=INK, lw=2.6)


def bandana(A):
    c = '#ffdb80'; F = path([(388, 530, 1), (450, 550), (512, 557), (574, 550), (636, 530, 1), (640, 562), (584, 600), (512, 660, 1), (440, 600), (384, 562)]); m = A.fill(F, c=c, ang=20)
    for x, y in ((430, 566), (470, 578), (512, 584), (554, 578), (594, 566), (490, 604), (534, 604), (512, 628), (404, 552), (620, 552)): A.flat(ell(x, y, 5.5), c='#fffaf2', soft=.3)
    A.line([(394, 552), (450, 592), (512, 642), (574, 592), (630, 552)], c='#fffaf2', w=2.6, op=.9, clip=m, taper=.05)


# ================= むね =================
def rosette(A):
    x, y = CHEST; c = '#9cc6f2'
    for k in (-1, 1): A.fill(poly([(x + k * 4, y + 18), (x + k * 30, y + 14), (x + k * 40, y + 84), (x + k * 24, y + 74), (x + k * 10, y + 88)], 3), c=c, lw=2.2)
    for i in range(12): a = i * 30; A.fill(petal(x, y, 46, 25, a), c=c, lw=1.8, wob=.2)
    A.fill(ell(x, y, 28), c=WHITE, lw=2.4); A.contour(ell(x, y, 23), GLINE, 1.4); note(A, x - 5, y + 8, 9, '#8fa8e6', 1, 1.6)


def corsage(A):
    x, y = 584, 640
    for a in (150, 60, 100, 20, -160): A.fill(petal(x, y, 48, 24, a), c=GRN, lw=2)
    A.line([(x - 6, y + 20), (x - 14, y + 72)], [(x + 8, y + 20), (x + 14, y + 66)], c=PINK, w=7, taper=.1)
    flower5(A, x - 20, y - 12, 25, WHITE, GOLD, 2, 6)
    for R, c in ((31, '#f59bb0'), (22, '#f8b0c0'), (13, '#fbc6d2')): [A.fill(ell(x + 10 + R * .55 * math.cos(a), y + 4 + R * .55 * math.sin(a), R * .62), c=c, lw=1.8, wob=.2) for a in np.linspace(0, 6.28, 6)[:-1] + R]
    A.fill(ell(x + 10, y + 4, 6), c='#f08fa6', lw=1.4); flower5(A, x - 14, y + 26, 14, YEL, ORG, 1.7)


def medal(A):
    for k, c in ((-1, '#9cc6f2'), (1, '#f4a099')): A.fill(poly([(512 + k * 112, 540), (512 + k * 84, 546), (506 + (k > 0) * 2, 664), (522 - (k < 0) * 2, 676)] if 0 else [(512 + k * 114, 540), (512 + k * 86, 547), (512 - k * 8, 676), (512 + k * 14, 684)], 2), c=c, lw=2.4)
    x, y = 512, 706; A.fill(ell(x, y, 40), c='#ffd36e', lw=3); A.contour(ell(x, y, 31), GLINE, 1.6); A.fill(star(x, y, 21), c='#fff0b8', lw=1.8); A.shine(x - 22, y - 22, 9, 5)


def clefpin(A):
    x, y = 584, 654; A.glow(x, y, 60, '#fff0b8', .5)
    clef(A, x, y, 52, line_of('#ffcf5e'), 9.4); clef(A, x, y, 52, '#ffd36e', 5.4)
    A.fill(ell(x - 6, y + 42, 9), c='#ffd36e', lw=1.8); gem(A, x + 1, y + 8, 10, '#a9c8f5', 6, 1.6)


def starbadge(A):
    x, y = 588, 646; A.fill(star(x, y, 40, .56), c='#ffdc7e', lw=2.8); A.fill(ell(x - 9, y - 1, 3.4, 4.6), ell(x + 9, y - 1, 3.4, 4.6), c='#6a5a48', line=False, wob=0); A.line([(x - 6, y + 9), (x, y + 13), (x + 6, y + 9)], c='#6a5a48', w=2, wob=0); A.flat(ell(x - 17, y + 7, 5, 3.4), ell(x + 17, y + 7, 5, 3.4), c='#f8b0a0', op=.8, soft=1)


def gembrooch(A):
    x, y = 584, 650
    for i in range(12): a = math.radians(i * 30); A.fill(ell(x + 34 * math.cos(a), y + 40 * math.sin(a), 8.5), c='#ffe08a', lw=1.7, wob=.1)
    A.fill(ell(x, y, 31, 37), c='#ffd36e', lw=2); A.fill(ell(x, y, 25, 31), c='#a48ee6', lw=2); A.flat(ell(x, y + 6, 15, 18), c='#d5c6fb', op=.6, soft=3); A.shine(x - 9, y - 14, 8, 5); A.shine(x + 9, y + 14, 3, 5, 0, .6)


def nametag(A):
    x, y = 566, 660; A.fill(turn(box(x - 58, y - 27, x + 58, y + 31, 9), x, y, -4), c='#fffaf0', lw=2.8); A.fill(turn(box(x - 58, y - 27, x + 58, y - 10, 7), x, y, -4), c='#9cc6f2', lw=2.2)
    # 肉球と名前（がちゃん）
    X, Y = x - 38, y + 13; A.fill(ell(X, Y + 3, 7, 6), c='#f59bb0', line=False, wob=0); [A.fill(ell(X + a, Y + b, 3), c='#f59bb0', line=False, wob=0) for a, b in ((-8, -5), (-3, -9), (3, -9), (8, -5))]
    from PIL import ImageDraw, ImageFont
    import glob
    fs = [f for f in glob.glob('/usr/share/fonts/**/*', recursive=True) if any(k in f for k in ('CJK', 'ipa', 'Takao', 'noto-cjk', 'wqy')) and f.lower().endswith(('ttc', 'otf', 'ttf'))]
    im = Image.new('L', (A.W, A.H), 0)
    if fs:
        t = Image.new('L', (A.W, A.H), 0); ImageDraw.Draw(t).text(((x - 24) * A.ss, (y + 1) * A.ss), 'がちゃん', font=ImageFont.truetype(sorted(fs)[0], int(20 * A.ss)), fill=255, stroke_width=1); t = t.rotate(4, Image.BICUBIC, center=(x * A.ss, y * A.ss)); im = t
    m = np.asarray(im, 'f4') / 255; A._over(m * .95, np.array([.36, .42, .57], 'f4'), (0, 0, A.W, A.H))


# ================= せなか =================
def angel(A):
    c = '#fffdf8'
    for s in (-1, 1):
        for R, (L0, W, n, cc) in enumerate(((236, 58, 6, c), (168, 48, 5, '#f3f6ff'), (104, 40, 4, c))):
            for i in range(n): a = -48 + i * (92 / n); L = L0 * (1 - .085 * i); A.fill(petal(512 + s * 92, 622 + i * 5, L, W, a if s > 0 else 180 - a), c=cc, lw=2.6)


def butterfly(A):
    for s in (-1, 1):
        f = lambda x, y: (512 + s * x, y)
        A.fill(path([(*f(80, 650), 1), f(130, 560), f(230, 480), f(316, 474), f(336, 540), f(296, 630), f(200, 672)]), c='#a9d3f5', lw=3)
        A.fill(path([(*f(80, 650), 1), f(200, 668), f(276, 700), f(284, 760), f(236, 806), f(160, 780), f(110, 720)]), c='#c9b8f0', lw=3)
        A.fill(path([f(196, 566), f(270, 516), f(300, 540), f(262, 606), f(204, 626)]), c='#e6f3ff', lw=1.8); A.fill(path([f(186, 704), f(242, 716), f(240, 760), f(190, 752)]), c='#f3ebff', lw=1.8)
        for x, y in ((312, 506), (318, 548), (300, 590), (264, 738)): A.fill(ell(*f(x, y), 7), c='#fff3b8', lw=1.4)


def backpack_back(A):
    A.fill(path([(376, 560), (512, 536), (648, 560), (690, 610), (700, 720), (680, 776), (512, 790), (344, 776), (324, 720), (334, 610)]), c='#f2a08c', ang=80)
    for s in (-1, 1): A.fill(path([(512 + s * x, y) for x, y in ((166, 660), (200, 664), (208, 720), (196, 762), (166, 764))]), c='#ffd9a0', lw=2.6)


def backpack(A):
    c = '#f2a08c'
    for s in (-1, 1):
        A.fill(path([(512 + s * x, y, k) for x, y, k in ((116, 538, 1), (88, 545, 1), (84, 620, 0), (104, 690, 0), (146, 722, 1), (152, 694, 1), (128, 664, 0), (118, 610, 0))]), c=c, lw=2.8)
        A.line([(512 + s * 101, 548), (512 + s * 101, 618), (512 + s * 118, 680), (512 + s * 144, 706)], c='#fff0d6', w=2, op=.9, taper=.05); A.fill(box(512 + s * 101 - 16, 620, 512 + s * 101 + 16, 640, 4), c=GOLD, lw=2)


def royalcape_back(A):
    c = '#ea9aa0'
    A.fill(path([(420, 540, 1), (604, 540, 1), (690, 556), (752, 632), (790, 760), (812, 880, 1), (720, 906), (612, 896), (512, 910), (412, 896), (304, 906), (212, 880, 1), (234, 760), (272, 632), (334, 556)]), c=c, ang=80)
    A.line([(712, 720), (734, 790), (748, 880)], [(312, 720), (290, 790), (276, 880)], [(676, 770), (688, 884)], [(348, 770), (336, 884)], c=line_of(c), w=2.6, op=.6)
    pts = [(212 + 600 * t, 884 + 18 * abs(math.sin(3 * math.pi * t))) for t in np.linspace(0, 1, 15)]
    A.fill(path([(204, 862), *[(x, y - 18) for x, y in pts[1:-1]], (820, 862), (826, 896), *[(x, y + 18) for x, y in pts[::-1][1:-1]], (198, 896)]), c='#fffdf8', lw=2.8)
    for x, y in pts[1::2]: A.fill(ell(x, y, 4, 7), c=INK, line=False, wob=.2)


def royalcape(A):
    A.fill(path([(384, 530, 1), (440, 549), (512, 558), (584, 549), (640, 530, 1), (668, 556), (640, 592), (580, 610), (512, 618), (444, 610), (384, 592), (356, 556)]), c='#fffdf8', ang=10)
    for x, y in ((392, 562), (436, 584), (482, 594), (542, 594), (588, 584), (632, 562)): A.fill(ell(x, y, 4, 7, (512 - x) * .2), c=INK, line=False, wob=.2)
    A.fill(ell(512, 604, 15), c=GOLD, lw=2.2); gem(A, 512, 604, 9, '#f08f92', 6, 1.4)


def balloons(A):
    for (x, y, c, r) in ((822, 236, '#f4a099', 60), (884, 340, '#ffdf8c', 54), (778, 372, '#9cc6f2', 54)):
        A.line([(x, y + r), ((x + 700) / 2 + 10, (y + 640) / 2 + 30), (672, 640)], c='#8a92ac', w=2.6, taper=.1)
        A.fill(path([(x, y - r), (x + r * .86, y - r * .3), (x + r * .6, y + r * .6), (x, y + r), (x - r * .6, y + r * .6), (x - r * .86, y - r * .3)]), c=c, lw=3); A.fill(poly([(x, y + r - 2), (x + 9, y + r + 12), (x - 9, y + r + 12)], 2), c=c, lw=2); A.shine(x - r * .34, y - r * .42, 13, 8)


# ================= 手（見る人の左手に持つ） =================
def grip(A):
    """指を物の上に重ねて、にぎっているように見せる"""
    im = Image.open(SRC).convert('RGBA'); a = np.asarray(im.resize((A.W, A.H), Image.LANCZOS), 'f4') / 255
    b = cv2.resize(body(0), (A.W, A.H), interpolation=cv2.INTER_LINEAR).astype('f4')
    m = np.zeros((A.H, A.W), 'f4'); q = np.round(np.array([(240, 676), (276, 690), (300, 700), (322, 690), (344, 700), (330, 740), (240, 740)]) * A.ss).astype(int); cv2.fillPoly(m, [q], 1.0)
    m = cv2.GaussianBlur(m, (0, 0), 1.6 * A.ss) * a[..., 3] * b; A._over(m, a[..., :3], (0, 0, A.W, A.H))


def held(f):
    def g(A): f(A); grip(A)
    return g


def rod(A, p, q, c, w=9): A.line([p, q], c=line_of(c), w=w, taper=.05, wob=.2); A.line([p, q], c=c, w=w - 4.4, taper=.05, wob=.2)


def baton(A): rod(A, (322, 716), (196, 520), '#fffaf0', 8); A.fill(turn(path([(308, 676), (322, 700), (318, 730), (300, 736), (288, 716), (296, 690)]), 304, 706, 8), c='#e0b684', lw=2.6); [A.fill(star(x, y, r, .4, 4), c='#ffe9a0', lw=1.6) for x, y, r in ((190, 506, 17), (222, 480, 9), (176, 552, 8))]


def score(A):
    q = poly([(182, 560), (306, 540), (326, 690), (200, 712)], 4); m = A.fill(q, c='#fffdf6', lw=2.8)
    for j in range(2): A.line(*[[(196 + j * 7, 588 + j * 56 + i * 8), (308 + j * 7, 570 + j * 56 + i * 8)] for i in range(5)], c='#9aa6c4', w=1.4, taper=.05, wob=.1, clip=m)
    for x, y, k in ((222, 600, 1), (252, 592, 1), (282, 594, 1), (230, 660, 1), (262, 646, 1), (292, 648, 1)): note(A, x, y, 7, ['#f4a099', '#8fa8e6', '#8cc494'][(x + y) % 3], k, 1.4)
    A.fill(poly([(182, 560), (306, 540), (308, 552), (184, 572)], 2), c='#9cc6f2', lw=2)


def mic(A):
    rod(A, (322, 722), (262, 620), NIGHT, 20); A.fill(ell(248, 594, 33, 36, -30), c=SILVER, lw=2.8); m = A.mask(ell(248, 594, 31, 34, -30))
    A.line(*[[(200 + i * 13, 556), (236 + i * 13, 640)] for i in range(-2, 7)], *[[(204, 640 - i * 13), (292, 600 - i * 13)] for i in range(-3, 6)], c='#95a3c2', w=1.5, op=.7, clip=m, wob=0); A.fill(turn(box(236, 614, 288, 628, 5), 262, 621, 30), c=GOLD, lw=2.2); A.shine(236, 578, 8, 5)


def bouquet(A):
    A.fill(path([(300, 722, 1), (176, 604, 1), (232, 556), (300, 548), (344, 588, 1)]), c='#fff6e8', lw=2.8); A.line([(292, 704), (216, 606)], [(300, 706), (270, 590)], [(306, 706), (320, 592)], c='#c9b99a', w=1.8, op=.6)
    for x, y, a in ((190, 590, 200), (236, 538, 250), (292, 526, 285), (340, 570, 330)): A.fill(petal(x, y + 10, 42, 22, a), c=GRN, lw=2)
    for x, y, r, c in ((206, 586, 26, '#f9b3c4'), (252, 550, 28, '#fffaf2'), (304, 550, 26, '#ffd98a'), (328, 588, 22, '#c9b8f0'), (274, 588, 27, '#f59bb0'), (234, 612, 20, '#a9d3f5')): flower5(A, x, y, r, c, GOLD if c != '#ffd98a' else ORG, 2, 6)
    bow(A, 292, 676, 24, '#9cc6f2', 0, 30, 2)


def tambourine(A):
    x, y = 246, 624; A.fill(ell(x, y, 74, 72), c='#f4a099', lw=3); A.fill(ell(x, y, 56, 54), c='#fff6e8', lw=2.2)
    for i in range(7): a = math.radians(i * 360 / 7 + 12); px, py = x + 65 * math.cos(a), y + 63 * math.sin(a); A.fill(ell(px, py, 12, 8, math.degrees(a) + 90), c=GOLD, lw=1.8)
    A.fill(star(x, y, 22), c='#ffe08a', lw=1.8)


def violin(A):
    c = '#dba06c'; R = lambda p: turn(np.asarray(p, 'f8'), 262, 600, -24)
    A.fill(R(box(254, 420, 270, 560, 3)), c='#8a6a5a', lw=2.4); A.fill(R(ell(262, 414, 13, 16)), c=c, lw=2.2)
    A.fill(R(path([(262, 520), (296, 528), (306, 556), (292, 590), (312, 620), (318, 668), (292, 700), (262, 706), (232, 700), (206, 668), (212, 620), (232, 590), (218, 556), (228, 528)])), c=c, lw=3)
    A.fill(R(box(255, 520, 269, 620, 2)), c='#8a6a5a', lw=1.8); A.fill(R(box(244, 634, 280, 642, 2)), c='#fff0d6', lw=1.6); A.fill(R(poly([(252, 660), (272, 660), (268, 694), (256, 694)], 2)), c='#8a6a5a', lw=1.6)
    for x in (258, 262, 266): A.line([tuple(q) for q in R([(x, 430), (x, 664)])], c='#fffaf2', w=1.1, taper=.02, wob=0)
    for k in (-1, 1): A.line([tuple(q) for q in R([(262 + k * 26, 610), (262 + k * 22, 630), (262 + k * 27, 652)])], c='#7a5440', w=2.6)


# ================= あたま =================
def cap(A):
    c = '#8fb1e2'; A.fill(path([(384, 232, 1), (396, 158), (450, 112), (512, 102), (574, 112), (628, 158), (640, 232, 1), (512, 244)]), c=c); A.line([(512, 104), (512, 226)], [(456, 112), (436, 170), (432, 230)], [(568, 112), (588, 170), (592, 230)], c=line_of(c), w=2, op=.55)
    A.fill(path([(380, 230, 1), (440, 214), (512, 209), (584, 214), (644, 230, 1), (672, 262), (640, 276), (512, 262), (384, 276), (352, 262)]), c='#fffaf2'); A.line([(372, 262), (512, 248), (652, 262)], c='#a9b6d4', w=2, op=.8); A.fill(ell(512, 104, 11, 8), c='#fffaf2', lw=2.2)
    A.fill(ell(512, 168, 33), c='#fffaf2', lw=2.2); note(A, 506, 180, 11, RED, 1, 1.7)


def silkhat(A):
    c = NIGHT; A.fill(path([(420, 228, 1), (408, 96, 1), (460, 84), (512, 81), (564, 84), (616, 96, 1), (604, 228, 1), (512, 244)]), c=c, ang=85); A.fill(path([(414, 184, 1), (512, 198), (610, 184, 1), (606, 224, 1), (512, 238), (418, 224, 1)]), c='#a4cbf2', lw=2.6)
    A.fill(path([(344, 226), (420, 218), (512, 230), (604, 218), (680, 226), (690, 246), (620, 262), (512, 268), (404, 262), (334, 246)]), c=c); A.fill(ell(512, 97, 90, 11), c='#8f9bd0', lw=2); A.line([(436, 118), (442, 172)], c='#b3bee6', w=6, op=.7)
    flower5(A, 588, 206, 22, WHITE, GOLD, 2, 6)


def tiara(A):
    A.fill(path([(376, 250, 1), (384, 214, 1), (424, 228), (440, 176, 1), (468, 210), (512, 124, 1), (556, 210), (584, 176, 1), (600, 228), (640, 214, 1), (648, 250, 1), (584, 228), (512, 220), (440, 228)]), c=SILVER, lw=3); A.line([(384, 240), (440, 219), (512, 211), (584, 219), (640, 240)], c='#ffffff', w=3, op=.9)
    gem(A, 512, 184, 19, '#a9c8f5'); [A.fill(ell(x, y, 7), c='#fdf6fb', lw=1.7) for x, y in ((384, 210), (440, 172), (512, 118), (584, 172), (640, 210))]; [gem(A, x, 214, 9, '#f7b6cb', 6, 1.6) for x in (456, 568)]


def headbow(A):
    A.line([(364, 260), (396, 216), (452, 190), (512, 182), (572, 190), (628, 216), (660, 260)], c=line_of(PINK), w=13, taper=.05); A.line([(364, 260), (396, 216), (452, 190), (512, 182), (572, 190), (628, 216), (660, 260)], c=PINK, w=9.6, taper=.05); bow(A, 512, 168, 76, PINK, 0, 0, 3)
    [A.flat(ell(512 + a, 168 + b, 5), c='#fffaf2') for a, b in ((-56, -16), (-40, 10), (-64, 12), (56, -16), (40, 10), (64, 12), (-36, -14), (36, -14))]


def notepin(A):
    c = '#8fa8e6'; A.fill(turn(box(598, 210, 676, 224, 6), 637, 217, 28), c=GOLD, lw=2.4); note(A, 604, 236, 19, c, 2, 2.6); A.shine(598, 230, 6, 3); A.fill(star(588, 188, 13), c='#ffe08a', lw=1.8)


def buckethat(A):
    c = '#cfe3b4'; A.fill(path([(406, 214, 1), (424, 128), (468, 108), (512, 104), (556, 108), (600, 128), (618, 214, 1), (512, 226)]), c=c, ang=80); m = A.fill(path([(406, 206, 1), (512, 218), (618, 206, 1), (676, 256), (650, 272), (512, 276), (374, 272), (348, 256)]), c=c, ang=10)
    A.line([(388, 240), (512, 252), (636, 240)], [(368, 256), (512, 266), (656, 256)], c=line_of(c), w=1.8, op=.55, clip=m); [flower5(A, x, y, r, k, GOLD, 1.7) for x, y, r, k in ((456, 164, 17, WHITE), (560, 150, 15, PINK), (520, 192, 13, YEL), (430, 196, 11, PINK), (590, 194, 14, WHITE))]


MORE = {'squareglasses': squareglasses, 'sunglasses': sunglasses, 'starglasses': starglasses, 'noteglasses': noteglasses, 'monocle': monocle, 'eyepatch': eyepatch, 'mask': mask,
        'ear-pearl': both(ear_pearl), 'ear-star': both(ear_star), 'ear-heart': both(ear_heart), 'ear-note': both(ear_note), 'ear-cherry': both(ear_cherry), 'ear-hoop': both(ear_hoop), 'ear-drop': both(ear_drop), 'earribbon': earribbon,
        'noteneck': noteneck, 'pearlneck': pearlneck, 'redbow': redbow, 'frillcollar': frillcollar, 'lei': lei, 'keytie': keytie, 'bandana': bandana,
        'rosette': rosette, 'corsage': corsage, 'medal': medal, 'clefpin': clefpin, 'starbadge': starbadge, 'gembrooch': gembrooch, 'nametag': nametag,
        'angel': angel, 'butterfly': butterfly, 'backpack': backpack, 'royalcape': royalcape, 'balloons': balloons,
        'baton': held(baton), 'score': held(score), 'mic': held(mic), 'bouquet': held(bouquet), 'tambourine': held(tambourine), 'violin': held(violin),
        'cap': cap, 'silkhat': silkhat, 'tiara': tiara, 'headbow': headbow, 'notepin': notepin, 'buckethat': buckethat}
HELD = {'baton': baton, 'score': score, 'mic': mic, 'bouquet': bouquet, 'tambourine': tambourine, 'violin': violin}      # カードには、指を重ねない絵（-t）を使う
MORE_BEHIND = {'angel', 'butterfly', 'balloons'}
MORE_BACK = {'backpack': backpack_back, 'royalcape': royalcape_back}
