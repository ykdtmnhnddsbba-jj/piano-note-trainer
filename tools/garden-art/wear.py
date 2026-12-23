"""がちゃんが身につける物。がちゃんの元の絵（1024×1024）と同じ場所に描き、表情の絵と同じに切りぬくので、体からずれない。
python3 wear.py [名前…]  →  img/gachan-art/w-名前.webp（BEHIND の物は体のうしろに重ねる。js/garden.js の BEHIND と同じにする）
切りぬきの中：よこ 161〜947、たて 62〜940"""
import math
import os
import sys
import json
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
from soft import P, path, ell, box, poly, cloudy, star, heart, petal, turn, line_of, mix

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DST = os.path.join(ROOT, 'img', 'gachan-art')
# がちゃんの体の場所（元の絵の座標）。手は PAW_L（見る人の左）と PAW_R
EYE_L = (415, 380); EYE_R = (607, 380); N = 556; CHEST = (548, 668); PAW_L = (300, 690); PAW_R = (724, 690)
RED = '#f4a099'; PINK = '#f8b4c6'; YEL = '#ffdf8c'; BLUE = '#9cc6f2'; GRN = '#a3d49a'; PUR = '#c9b8f0'; WHITE = '#fffaf2'; ORG = '#f8bd8c'; DARK = '#66729c'; WOOD = '#d9ab78'


def flower(A, x, y, r, c, mid=YEL, n=5, lw=2.0, rot=0):
    for k in range(n): A.fill(petal(x, y, r * 1.5, r * 1.15, -90 + rot + 360 / n * k), c=c, lw=lw, wob=.3)
    A.fill(ell(x, y, r * .42), c=mid, lw=1.4, wob=.2)


def sakura(A, x, y, r, c=PINK, lw=2.0):
    for k in range(5): A.fill(petal(x, y, r, r * .95, -90 + 72 * k, .16), c=c, lw=lw, wob=.3)
    A.fill(ell(x, y, r * .2), c='#f28fae', line=False, wob=.1)


def leaf(A, x, y, L, W, ang, c=GRN, lw=2.2):
    A.fill(petal(x, y, L, W, ang), c=c, lw=lw); a = math.radians(ang)
    A.line([(x + L * .15 * math.cos(a), y + L * .15 * math.sin(a)), (x + L * .8 * math.cos(a), y + L * .8 * math.sin(a))], c=line_of(c), w=1.4, op=.6)


def bowtie(A):
    cx, cy = 512, N + 8
    for k in (-1, 1):
        A.fill(path([(cx, cy, 1), (cx + k * 40, cy - 34), (cx + k * 86, cy - 44), (cx + k * 94, cy), (cx + k * 86, cy + 42), (cx + k * 40, cy + 30)]), c=BLUE)
        A.line([(cx + k * 22, cy - 6), (cx + k * 56, cy - 16)], [(cx + k * 22, cy + 7), (cx + k * 52, cy + 16)], c=line_of(BLUE), w=2, op=.7)
    A.fill(path([(cx - 22, cy - 18), (cx, cy - 24), (cx + 22, cy - 18), (cx + 24, cy + 16), (cx, cy + 23), (cx - 24, cy + 16)]), c=mix(BLUE, '#7f9fe0', .4))


def bell(A):
    A.fill(path([(390, N - 26, 1), (450, N + 2), (512, N + 10), (574, N + 2), (634, N - 26, 1), (638, N + 2, 1), (576, N + 30), (512, N + 38), (448, N + 30), (386, N + 2, 1)]), c=RED)
    y = N + 58; A.fill(ell(512, y, 35), c='#ffd873'); A.line([(480, y + 2), (512, y + 9), (544, y + 2)], c='#a8782c', w=3, taper=.2); A.fill(ell(512, y + 16, 6), c='#8a6236', line=False, wob=0); A.line([(512, y + 18), (512, y + 33)], c='#a8782c', w=3, taper=.2); A.shine(498, y - 15, 8, 5)


def scarf_any(A, c, tail=1, dec=None):
    T = path([(546, N + 14, 1), (612, N + 2, 1), (626, N + 80), (616, N + 156, 1), (560, N + 162, 1), (552, N + 80)])
    A.fill(T, c=c, ang=80); m = A.mask(T)
    for x in range(566, 616, 12): A.line([(x, N + 158), (x + 1, N + 178)], c=line_of(c), w=3.6, taper=.3)
    if dec: dec(A, m, 1)
    B = path([(380, N - 34), (440, N - 12), (512, N - 4), (584, N - 12), (644, N - 34), (656, N - 6), (640, N + 24), (580, N + 40), (512, N + 46), (444, N + 40), (384, N + 24), (368, N - 6)])
    A.fill(B, c=c, ang=10)
    if dec: dec(A, A.mask(B), 0)
    A.line([(400, N + 4), (450, N + 20), (512, N + 24)], [(622, N + 2), (590, N + 14)], c=line_of(c), w=2, op=.6)


def stripes(c):
    def d(A, m, t):
        if t: A.line([(540, N + 70), (640, N + 64)], [(540, N + 104), (640, N + 98)], [(540, N + 136), (640, N + 130)], c=c, w=6, taper=.05, op=.85, clip=m)
        else: A.line(*[[(x, N - 44), (x + (x - 512) * .05, N + 50)] for x in (410, 450, 490, 534, 574, 614)], c=c, w=6, taper=.05, op=.85, clip=m)
    return d


def bluescarf(A): scarf_any(A, BLUE, dec=stripes('#e6f3ff'))
def scarf(A): scarf_any(A, RED, dec=stripes('#ffe9e2'))


def checkscarf(A):
    def d(A, m, t):
        stripes('#c98f5c')(A, m, t)
        if t: A.line([(570, N), (574, N + 170)], [(598, N), (602, N + 170)], c='#fff3d6', w=4, taper=.05, op=.85, clip=m)
        else: A.line([(370, N + 4), (512, N + 24), (654, N + 4)], c='#fff3d6', w=5, taper=.05, op=.85, clip=m)
    scarf_any(A, '#ebc08a', dec=d)


def muff_snow(A):
    def d(A, m, t):
        for x, y in (((586, N + 60), (592, N + 116)) if t else ((410, N + 2), (462, N + 18), (516, N + 22), (568, N + 14), (616, N - 2))):
            A.line(*[[(x - 13 * math.cos(q), y - 13 * math.sin(q)), (x + 13 * math.cos(q), y + 13 * math.sin(q))] for q in (math.pi / 2, math.pi / 6, -math.pi / 6)], c='#8fb6e8', w=2.6, taper=.2, clip=m)
    scarf_any(A, '#fbfcff', dec=d)


def beret(A):
    A.fill(path([(376, 226), (350, 190), (396, 140), (490, 112), (590, 116), (668, 154), (690, 200), (648, 232), (560, 246), (460, 246)]), c=BLUE, ang=-20)
    A.fill(path([(398, 226), (460, 240), (540, 242), (630, 226), (626, 244), (540, 260), (460, 258), (402, 244)]), c=mix(BLUE, '#7f9fe0', .45), lw=2.8)
    A.fill(path([(508, 116, 1), (512, 92), (524, 88), (530, 96), (528, 116, 1)]), c=mix(BLUE, '#7f9fe0', .45), lw=2.6); A.line([(420, 184), (480, 150), (540, 142)], c='#e6f3ff', w=5, op=.7)


def crown(A):
    A.fill(path([(416, 230, 1), (404, 142, 1), (462, 188, 1), (512, 110, 1), (562, 188, 1), (620, 142, 1), (608, 230, 1), (512, 244)]), c='#ffdc7e'); A.fill(path([(412, 220, 1), (512, 234), (612, 220, 1), (610, 250, 1), (512, 264), (414, 250, 1)]), c='#f9cc66')
    for x, y, c in ((512, 249, RED), (452, 243, BLUE), (572, 243, GRN)): A.fill(ell(x, y, 11, 9), c=c, lw=2.2); A.shine(x - 3, y - 3, 3, 2)
    for x, y in ((404, 138), (512, 106), (620, 138)): A.fill(ell(x, y, 11), c=WHITE, lw=2.4)
    A.line([(440, 196), (452, 212)], c='#fff6d6', w=5, op=.8)


def phones(A):
    t = np.linspace(math.pi * 1.0, math.pi * 2.0, 40)
    A.fill(np.r_[np.stack([512 + 246 * np.cos(t), 372 + 236 * np.sin(t)], 1), np.stack([512 + 224 * np.cos(t[::-1]), 372 + 212 * np.sin(t[::-1])], 1)], c=DARK)
    for s in (-1, 1): A.fill(ell(512 + s * 236, 398, 40, 60), c=PINK, lw=3); A.fill(ell(512 + s * 252, 398, 28, 50), c=DARK, lw=3); A.fill(ell(512 + s * 256, 398, 13, 26), c='#8f9bc6', lw=2)


def glasses(A):
    for x, y in (EYE_L, EYE_R):
        A.contour(ell(x, y, 68, 65), '#a8783e', 4.2); A.contour(ell(x, y, 67, 64), '#e0b063', 1.8); A.line([(x - 42, y - 30), (x - 26, y - 46)], c='#ffffff', w=4, op=.7)
    A.line([(482, 372), (511, 360), (540, 372)], c='#a8783e', w=4.4, taper=.1); A.line([(348, 372), (316, 362), (290, 364)], [(674, 372), (706, 362), (734, 364)], c='#a8783e', w=4, taper=.2)


def heartglasses(A):
    for x, y in (EYE_L, EYE_R):
        o, i = heart(x, y + 6, 76), heart(x, y + 5, 60)
        A.flat(i, c='#ffd3e0', op=.35, soft=1); A.contour(o, line_of('#f59bb8'), 3); im = np.r_[o, o[:1], i[:1], i[::-1]]
        A.fill(im, c='#f7a3bd', line=False); A.contour(o, line_of('#f59bb8'), 2.6); A.contour(i, line_of('#f59bb8'), 1.8); A.line([(x - 40, y - 20), (x - 28, y - 32)], c='#ffffff', w=4, op=.8)
    A.line([(486, 372), (511, 362), (536, 372)], c='#d9708f', w=4.4, taper=.1); A.line([(342, 368), (310, 362), (288, 366)], [(682, 368), (712, 362), (736, 366)], c='#d9708f', w=4, taper=.2)


def badge(A):
    cx, cy = CHEST
    for s in (-1, 1): A.fill(poly([(cx + s * 6, cy + 24), (cx + s * 34, cy + 20), (cx + s * 40, cy + 76), (cx + s * 24, cy + 66), (cx + s * 12, cy + 80)], 3), c=BLUE, lw=2.4)
    A.fill(ell(cx, cy, 43), c='#fff6e0')
    for i, c in enumerate(('#f4a09c', '#f8bf8f', '#fbe192', '#a9d9a3', '#a4cdf5', '#b7b6f0', '#e9b2de')):
        t = [math.radians(-90 + (i + k / 6) * 360 / 7) for k in range(7)]; A.fill(np.array([(cx, cy)] + [(cx + 33 * math.cos(a), cy + 33 * math.sin(a)) for a in t]), c=c, line=False, wob=.2)
    A.fill(ell(cx, cy, 13), c='#fffaf2', lw=2); A.contour(ell(cx, cy, 33), '#a08a86', 1.4)


def cape(A):
    A.fill(path([(420, 540, 1), (610, 540, 1), (700, 560), (752, 632), (782, 750), (796, 862, 1), (700, 884), (620, 872), (512, 890), (400, 872), (320, 884), (228, 862, 1), (242, 750), (272, 632), (324, 560)]), c=PUR, ang=80)
    A.line([(710, 720), (726, 780), (738, 866)], [(314, 720), (298, 780), (286, 866)], [(670, 760), (680, 870)], [(354, 760), (344, 870)], c=line_of(PUR), w=2.6, op=.6)
    for x, y in ((262, 836), (312, 852), (712, 852), (762, 836), (746, 762), (278, 762)): A.fill(star(x, y, 13), c=YEL, lw=2)




def santa(A):
    A.fill(path([(384, 230, 1), (410, 160), (480, 106), (570, 92), (668, 122), (742, 190), (772, 262, 1), (742, 268, 1), (706, 224), (664, 204), (640, 232, 1), (512, 246)]), c=RED, ang=-30); A.line([(610, 130), (650, 168), (660, 200)], c=line_of(RED), w=2.6, op=.7)
    A.fill(cloudy(760, 284, 34, 33, 8, .1, 3), c='#fffdf8'); A.fill(path([(368, 222), (440, 214), (512, 218), (590, 212), (656, 222), (668, 246), (650, 268), (580, 262), (512, 270), (440, 262), (376, 270), (356, 246)]), c='#fffdf8')


def tonakai(A):
    for s in (-1, 1):
        x = 512 + s * 78
        A.fill(path([(x - 11, 226, 1), (x - 9 + s * 6, 170), (x + s * 30, 122), (x + s * 40, 84, 1), (x + s * 58, 82, 1), (x + s * 54, 122), (x + s * 66, 118), (x + s * 90, 96, 1), (x + s * 100, 112, 1), (x + s * 74, 142), (x + s * 36, 158), (x + 12 + s * 8, 180), (x + 13, 226, 1)]), c='#d0a17c')
    A.fill(path([(392, 232), (450, 212), (512, 206), (574, 212), (632, 232), (630, 250), (574, 232), (512, 226), (450, 232), (394, 250)]), c=RED, lw=2.8)
    for s in (-1, 1): leaf(A, 512, 218, 48, 26, 90 + s * 78, GRN, 2.4)
    A.fill(ell(512, 218, 16), c='#ffd873', lw=2.6); A.line([(499, 220), (512, 224), (525, 220)], c='#a8782c', w=2.4)


def knitcap(A):
    m = A.fill(path([(384, 226, 1), (396, 150), (450, 108), (512, 98), (574, 108), (628, 150), (640, 226, 1), (512, 240)]), c=BLUE, ang=90)
    A.line(*[[(x, 90), (512 + (x - 512) * 1.12, 240)] for x in range(412, 630, 25)], c=line_of(BLUE), w=2.2, op=.45, clip=m); A.line([(380, 176), (512, 158), (644, 176)], c='#fffaf2', w=12, taper=.02, op=.9, clip=m)
    A.fill(cloudy(512, 92, 32, 28, 9, .1, 4), c='#fffaf2'); b = A.fill(path([(370, 216), (440, 210), (512, 212), (584, 210), (654, 216), (662, 244), (650, 264), (512, 270), (374, 264), (362, 244)]), c='#fffaf2')
    A.line(*[[(x, 212), (x, 268)] for x in range(386, 650, 21)], c='#8fa0c4', w=2.2, op=.5, clip=b)


def oni(A):
    for s in (-1, 1): x = 512 + s * 74; m = A.fill(path([(x - 32, 226, 1), (x - 14 + s * 4, 160), (x + s * 16, 104, 1), (x + 18 + s * 4, 160), (x + 32, 226, 1)]), c='#ffe08c'); A.line([(x - 30, 196), (x, 204), (x + 32, 192)], [(x - 20, 162), (x + 2, 168), (x + 24, 158)], c='#c79a4a', w=5, clip=m)
    A.fill(path([(386, 236), (440, 206), (512, 198), (584, 206), (638, 236), (634, 256), (584, 236), (512, 230), (440, 236), (390, 256)]), c=RED, lw=2.8)


def pinepin(A):
    x, y = 384, 226
    for q in range(-5, 6): a = math.radians(-125 + q * 15); A.line([(x, y), (x + 84 * math.cos(a), y + 84 * math.sin(a))], c=['#6da57c', '#8cc494'][q % 2], w=5)
    A.line([(x + 10, y + 16), (x - 6, y + 56)], [(x + 18, y + 16), (x + 14, y + 60)], c=RED, w=6, taper=.1); sakura(A, x + 14, y + 4, 34, RED, 2.6); sakura(A, x - 24, y - 8, 22, WHITE, 2.2)
    for dx, dy in ((40, -28), (52, -14), (30, -42)): A.fill(ell(x + dx, y + dy, 8), c=YEL, lw=2)


def momopin(A):
    x, y = 390, 218; A.line([(x - 70, y + 34), (x - 20, y - 6), (x + 60, y - 44)], c='#a87e62', w=7, taper=.4)
    for i, (dx, dy, r) in enumerate(((-6, 2, 30), (40, -26, 24), (-48, 24, 20))): flower(A, x + dx, y + dy, r * .72, [PINK, '#fcd0dc', PINK][i], '#fff0b0', 5, 2.4)
    leaf(A, x + 62, y - 44, 36, 16, -20); leaf(A, x - 70, y + 32, 34, 15, 150); A.fill(ell(x + 14, y - 40, 9), c=PINK, lw=2)


def flowercrown(A):
    pts = [(512 + 150 * math.cos(math.radians(a)), 262 + 84 * math.sin(math.radians(a))) for a in np.linspace(188, 352, 11)]
    for i, (x, y) in enumerate(pts): leaf(A, x, y, 38, 20, -90 + (i - 5) * 16 + 35, GRN); leaf(A, x, y, 38, 20, 90 + (i - 5) * 16 - 25, '#93c88c')
    for i, (x, y) in enumerate(pts): flower(A, x, y, [17, 21][i % 2], [PINK, WHITE, YEL, PUR][i % 4], '#ffd873' if i % 4 != 2 else '#f8b48c', 5 + i % 2, 2.2, i * 20)


def kabuto(A):
    c = '#bcd8f5'
    A.fill(poly([(512, 92), (690, 236), (512, 236), (334, 236)], 6), c=c); A.line([(512, 94), (512, 234)], c=line_of(c), w=2.6, taper=.1)
    for s in (-1, 1): A.fill(poly([(512 + s * 6, 212), (512 + s * 66, 160), (512 + s * 156, 88), (512 + s * 124, 190), (512 + s * 60, 226)], 4), c='#ffe08c'); A.line([(512 + s * 30, 206), (512 + s * 130, 118)], c='#c79a4a', w=2.4, op=.6)
    A.fill(poly([(358, 214), (666, 214), (700, 258), (324, 258)], 5), c='#a4cbf2'); A.line([(346, 236), (512, 240), (678, 236)], c='#ffffff', w=4, op=.7); A.fill(ell(512, 214, 20), c=RED, lw=2.8)


def umbrella(A):
    cx, cy = 742, 336; R = 192
    A.line([(cx, cy), (740, 520), (728, 760)], c='#8a6a52', w=9, taper=.05); A.line([(cx, cy), (740, 520), (728, 760)], c='#e0b684', w=4.6, taper=.05)
    n = 8; o = []
    for k in range(n):
        a0 = 360 / n * k + 10
        for q in range(8): a = math.radians(a0 + q * 45 / 8); r = R * (1 - .075 * math.sin(math.pi * q / 8)); o.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    m = A.fill(np.array(o), c=YEL, lw=3.4)
    for k in range(0, n, 2):
        a = [math.radians(360 / n * k + 10 + q * 45 / 6) for q in range(7)]; A.fill(np.array([(cx, cy)] + [(cx + R * 1.02 * math.cos(t), cy + R * 1.02 * math.sin(t)) for t in a]), c='#fff4d0', lw=2, clip=m, wob=.4)
    A.contour(np.array(o), line_of(YEL), 3.2); A.fill(ell(cx, cy, 13), c='#e0b684', lw=2.4)
    for x, y in ((900, 330), (840, 460), (850, 214), (742, 190)): A.fill(path([(x, y - 14, 1), (x + 8, y + 3), (x, y + 10), (x - 8, y + 3)]), c=BLUE, lw=2)


def starwand(A):
    A.line([(306, 742), (290, 660), (262, 580)], c='#a8783e', w=9, taper=.05); A.line([(306, 742), (290, 660), (262, 580)], c='#ffe9b8', w=4.6, taper=.05); A.glow(252, 566, 80, op=.5)
    A.line([(256, 600), (214, 640), (222, 690)], c=PINK, w=6); A.line([(262, 604), (246, 652), (262, 700)], c=BLUE, w=6); A.fill(star(252, 562, 56, .5), c='#ffe08a'); A.shine(238, 546, 9, 6)
    for x, y, r in ((190, 610, 12), (330, 590, 10), (196, 500, 9)): A.fill(star(x, y, r), c='#fff0b8', lw=1.8)


def uchiwa(A):
    A.fill(turn(box(250, 610, 264, 752, 4), 257, 640, -14), c='#e6bd8c', lw=2.8); m = A.fill(path([(236, 508), (290, 520), (318, 570), (300, 622), (262, 640), (212, 626), (184, 580), (194, 530)]), c='#fffaf0')
    A.fill(path([(180, 590), (220, 572), (260, 590), (300, 572), (330, 590), (320, 650), (180, 650)]), c=BLUE, lw=2.2, clip=m)
    for k in range(5): A.fill(petal(252, 562, 26, 20, -90 + 72 * k), c=RED, lw=1.8)
    A.fill(ell(252, 562, 6), c=YEL, line=False); A.contour(path([(236, 508), (290, 520), (318, 570), (300, 622), (262, 640), (212, 626), (184, 580), (194, 530)]), line_of('#e6bd8c'), 3.2)


def sensu(A):
    cx, cy = 306, 700
    t = [math.radians(a) for a in np.linspace(188, 296, 11)]
    for a in t[::2]: A.line([(cx, cy), (cx + 100 * math.cos(a), cy + 100 * math.sin(a))], c='#c79a5c', w=6, taper=.05)
    ring = lambda r0, r1, ts: np.array([(cx + r1 * math.cos(a), cy + r1 * math.sin(a)) for a in ts] + [(cx + r0 * math.cos(a), cy + r0 * math.sin(a)) for a in ts[::-1]])
    m = A.fill(ring(56, 126, t), c=RED)
    for i in range(1, 10): A.line([(cx + 58 * math.cos(t[i]), cy + 58 * math.sin(t[i])), (cx + 126 * math.cos(t[i]), cy + 126 * math.sin(t[i]))], c=line_of(RED), w=2, op=.5, taper=.1)
    a = math.radians(242); A.fill(ell(cx + 92 * math.cos(a), cy + 92 * math.sin(a), 24), c='#ffe08a', lw=2.4, clip=m); A.fill(ring(116, 126, t), c='#ffe08a', lw=1.8)


def strawhat(A):
    c = '#f7dca0'
    A.fill(path([(300, 238), (390, 206), (512, 196), (634, 206), (724, 238), (716, 262), (620, 276), (512, 280), (404, 276), (308, 262)]), c=c, ang=5); m = A.fill(path([(398, 240, 1), (408, 160), (450, 112), (512, 100), (574, 112), (616, 160), (626, 240, 1), (512, 252)]), c=c, ang=5)
    A.line(*[[(390, y), (512, y - 8), (634, y)] for y in range(130, 210, 17)], c='#c79a5c', w=2, op=.5, clip=m); A.line([(330, 252), (512, 266), (694, 252)], c='#c79a5c', w=2, op=.5)
    A.fill(path([(396, 212, 1), (512, 222), (628, 212, 1), (630, 240, 1), (512, 252), (394, 240, 1)]), c=BLUE, lw=2.8); flower(A, 598, 228, 19, WHITE, '#ffd873', 7, 2.2); flower(A, 566, 240, 12, YEL, '#f8b48c', 5, 2)


def bunny(A):
    for s, r in ((-1, -9), (1, 13)):
        x = 512 + s * 60; A.fill(turn(path([(x - 26, 232, 1), (x - 32, 150), (x - 14, 86), (x, 78), (x + 14, 86), (x + 32, 150), (x + 26, 232, 1)]), x, 232, r), c='#fffaf4'); A.fill(turn(path([(x - 12, 220, 1), (x - 16, 150), (x - 4, 106), (x + 4, 106), (x + 16, 150), (x + 12, 220, 1)]), x, 232, r), c='#fbc8d2', line=False)
    A.fill(path([(384, 240), (440, 208), (512, 200), (584, 208), (640, 240), (636, 260), (584, 240), (512, 232), (440, 240), (388, 260)]), c='#fffaf4', lw=2.8)
    A.fill(ell(604, 226, 24), c='#ffe9a0', lw=2.6); A.flat(ell(611, 220, 5, 4), ell(598, 233, 6, 4), c='#f0cd80', op=.7)


def acorn(A):
    c = '#c99a70'; m = A.fill(path([(362, 236), (376, 170), (440, 122), (512, 110), (584, 122), (648, 170), (662, 236), (640, 262), (512, 272), (384, 262)]), c=c)
    for r in range(5): A.line(*[[(364 + (r % 2) * 17 + i * 34, 140 + r * 28), (381 + (r % 2) * 17 + i * 34, 156 + r * 28), (398 + (r % 2) * 17 + i * 34, 140 + r * 28)] for i in range(9)], c=line_of(c), w=2.6, op=.55, clip=m)
    A.fill(path([(500, 114, 1), (504, 84), (520, 70, 1), (534, 78, 1), (524, 94), (526, 114, 1)]), c='#a87e5c', lw=2.8); leaf(A, 526, 88, 58, 30, 8, '#f8bd8c', 2.4)


def witch(A):
    c = '#8f87bf'
    A.fill(path([(308, 240), (400, 210), (512, 202), (624, 210), (716, 240), (700, 264), (610, 276), (512, 280), (414, 276), (324, 264)]), c=c, ang=5); A.fill(path([(406, 240, 1), (446, 160), (486, 100), (540, 70), (606, 82, 1), (626, 108, 1), (582, 114), (574, 150), (618, 240, 1), (512, 254)]), c=c, ang=-70); A.line([(540, 108), (566, 116), (580, 112)], [(486, 150), (530, 160)], c=line_of(c), w=2.6, op=.6)
    A.fill(path([(406, 212, 1), (512, 224), (608, 212, 1), (620, 242, 1), (512, 256), (400, 242, 1)]), c=ORG, lw=2.8); A.fill(box(488, 216, 532, 256, 5), c=YEL, lw=2.6); A.fill(box(499, 226, 521, 246, 3), c=ORG, lw=1.8); A.fill(star(606, 90, 15), c=YEL, lw=2)


def batwing(A):
    c = '#a79fd6'
    for s in (-1, 1):
        q = lambda x: 512 + s * x
        A.fill(path([(q(90), 640, 1), (q(150), 560), (q(230), 500), (q(300), 486, 1), (q(336), 560), (q(340), 660, 1), (q(300), 640), (q(272), 690, 1), (q(236), 670), (q(200), 726, 1), (q(160), 690), (q(90), 720, 1)]), c=c)
        A.line([(q(300), 490), (q(284), 590), (q(272), 684)], [(q(296), 492), (q(230), 590), (q(200), 718)], [(q(298), 490), (q(328), 570), (q(338), 652)], c=line_of(c), w=2.6, op=.7)


WEAR = {'bowtie': bowtie, 'bell': bell, 'bluescarf': bluescarf, 'scarf': scarf, 'muff-snow': muff_snow, 'checkscarf': checkscarf, 'beret': beret, 'crown': crown, 'phones': phones,
        'glasses': glasses, 'heartglasses': heartglasses, 'badge': badge, 'cape': cape, 'santa': santa, 'tonakai': tonakai, 'knitcap': knitcap, 'kadomatsu-pin': pinepin, 'oni': oni,
        'momo-pin': momopin, 'flowercrown': flowercrown, 'kabuto': kabuto, 'umbrella': umbrella, 'starwand': starwand, 'uchiwa': uchiwa, 'sensu': sensu, 'strawhat': strawhat,
        'bunny': bunny, 'acorn': acorn, 'witch': witch, 'batwing': batwing}
BEHIND = {'cape', 'batwing', 'umbrella'}
BACK = {}                                                     # 前と後ろの2枚に分けて描く物の、後ろの絵（w-名前-b.webp）
from wear_clothes import CLOTHES, CLOTHES_BACK                # 服と足もと  # noqa: E402
from wear_more import MORE, MORE_BEHIND, MORE_BACK, HELD            # 小物  # noqa: E402
WEAR.update(CLOTHES); WEAR.update(MORE); BACK.update(CLOTHES_BACK); BACK.update(MORE_BACK); BEHIND |= MORE_BEHIND


def save(im, n, size=None, art=None):
    im = im.crop(art['crop']).convert('RGBa').resize(size or (art['w'], art['h']), Image.LANCZOS).convert('RGBA')
    p = os.path.join(DST, f'w-{n}.webp'); im.save(p, 'WEBP', quality=90, method=6, alpha_quality=92)
    return os.path.getsize(p) // 1024


def one(n):
    src = open(os.path.join(ROOT, 'js', 'gachan-art-data.js')).read(); art = json.loads(src[src.index('{'):src.rindex('}') + 1])
    A = P(1024, 1024, seed=sum(map(ord, n)), k=1.75, ss=1.5); WEAR[n](A); im = A.image(); kb = save(im, n, art=art)
    if n in BACK:        # 後ろの絵（-b）と、お店のカード用に2枚を重ねた絵（-t）
        A = P(1024, 1024, seed=sum(map(ord, n)) + 1, k=1.75, ss=1.5); BACK[n](A); b = A.image(); kb += save(b, n + '-b', art=art); b.alpha_composite(im); save(b, n + '-t', (art['w'] // 2, art['h'] // 2), art)
    if n in HELD:
        A = P(1024, 1024, seed=sum(map(ord, n)), k=1.75, ss=1.5); HELD[n](A); save(A.image(), n + '-t', art=art)
    if n.startswith('ear-'):        # イヤリングのカード用：左右を近づけた絵
        L, R = im.crop((0, 0, 512, 1024)), im.crop((512, 0, 1024, 1024)); a, b = L.getbbox(), R.getbbox(); g = 14
        t = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0)); t.paste(L.crop(a), (512 - g - (a[2] - a[0]), 440)); t.paste(R.crop(b), (512 + g, 440)); save(t, n + '-t', art=art)
    return n, kb


if __name__ == '__main__':
    os.makedirs(DST, exist_ok=True)
    with ProcessPoolExecutor(4) as ex:
        for n, kb in ex.map(one, sys.argv[1:] or list(WEAR)): print(n, kb, 'KB')
