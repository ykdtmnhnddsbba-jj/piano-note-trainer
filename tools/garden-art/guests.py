"""庭に遊びに来る、小さなお客さん（がちゃんの絵に合わせた描き方。画材は soft.py）
python3 guests.py [名前…] → img/guest/名前.webp と js/guest-art-data.js（絵の大きさ）
主役の6匹は Gemini の絵を tools/guest-art/prep.py で切りぬく（同じ js/guest-art-data.js に書く）"""
import math
import os
import sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from soft import P, path, ell, box, poly, cloudy, star, heart, petal, turn, line_of, mix, crop_save
import guest_out

INK = '#3d4a72'; WHITE = '#fffaf2'; BLUE = '#9cc6f2'; RED = '#f28f88'; PINK = '#f8b4c6'; YEL = '#ffdf8c'; GRN = '#a9d79c'; PUR = '#c9b8f0'; ORG = '#f8bd8c'; BRN = '#d3a882'
K = 1.45


def new(seed, w=320, h=320): return P(w, h, seed, K)


# ---- 顔 ----
def eye(A, x, y, r, look=0):
    """がちゃんと同じ、ぱっちりした丸い目（黒ではなく紺。小さな光が2つ）"""
    A.fill(ell(x, y, r, r * 1.12), c=INK, sh='#2b3558', hi='#6d80b4', line=False, wob=.2, tex=.4)
    A.flat(ell(x + look * r * .1, y + r * .42, r * .62, r * .42), c='#7f97cf', op=.55, soft=1)
    A.flat(ell(x - r * .3, y - r * .4, r * .36, r * .4), c='#ffffff', op=1, soft=.4, wob=.1)
    A.flat(ell(x + r * .36, y + r * .34, r * .16), c='#ffffff', op=.9, soft=.4, wob=.1)


def eyes(A, cx, y, gap, r): eye(A, cx - gap, y, r); eye(A, cx + gap, y, r)


def cheeks(A, cx, y, gap, r=11, op=.55):
    for s in (-1, 1): A.flat(ell(cx + s * gap, y, r * 1.25, r * .8), c='#f79a96', op=op, soft=3)


def smile(A, cx, y, w=9, c=INK, lw=2.4):
    A.line([(cx - w, y - w * .15), (cx - w * .45, y + w * .5), (cx, y)], [(cx, y), (cx + w * .45, y + w * .5), (cx + w, y - w * .15)], c=c, w=lw, taper=.5, wob=.2)


def feet(A, cx, y, gap, c='#f3a869', s=1.0):
    for d in (-1, 1):
        x = cx + d * gap
        A.line([(x, y - 12 * s), (x, y)], c=line_of(c), w=4 * s, taper=.1)
        A.line([(x - 11 * s, y + 4 * s), (x, y - 1), (x + 11 * s, y + 4 * s)], [(x, y - 1), (x, y + 6 * s)], c=line_of(c), w=4 * s, taper=.25)


def hairs(A, pts, c):
    """輪郭からふわっと出る毛"""
    A.line(*pts, c=line_of(c), w=2.3, op=.75, wob=.3)


# ---- 鳥 ----
def bird(A, c, belly, wing=None, beak='#f6b45f', cy=176, rx=88, ry=84, feetc='#f3a869', er=13, gap=36, tuft=True, tail=True, face=None, wingup=0):
    cx = 160; wing = wing or c
    A.ground(cx, cy + ry + 16, rx * .8, 8)
    feet(A, cx, cy + ry + 10, 24, feetc)
    if tail: A.fill(path([(cx + rx * .72, cy + ry * .30), (cx + rx * 1.42, cy + ry * .10), (cx + rx * 1.36, cy + ry * .42), (cx + rx * .70, cy + ry * .74)]), c=wing, lw=3)
    if tuft: A.fill(path([(cx - 10, cy - ry + 8, 1), (cx - 15, cy - ry - 20), (cx - 1, cy - ry - 8, 1), (cx + 4, cy - ry - 26), (cx + 15, cy - ry + 8, 1)]), c=c, lw=2.8)
    body = path([(cx, cy - ry), (cx + rx * .72, cy - ry * .74), (cx + rx * .98, cy + ry * .08), (cx + rx * .80, cy + ry * .74), (cx, cy + ry), (cx - rx * .80, cy + ry * .74), (cx - rx * .98, cy + ry * .08), (cx - rx * .72, cy - ry * .74)])
    m = A.fill(body, c=c, lw=3.4)
    if face: face(A, m, cx, cy, rx, ry)
    A.flat(cloudy(cx, cy + ry * .56, rx * .66, ry * .58, 9, .10, 4), c=belly, op=.96, soft=1.6, clip=m)
    A.line([(cx - 12, cy + ry * .42), (cx - 6, cy + ry * .50), (cx, cy + ry * .42), (cx + 6, cy + ry * .50), (cx + 12, cy + ry * .42)], c=line_of(belly), w=1.9, op=.5, wob=.2)
    for s in (-1, 1):
        w = np.array([(cx + s * rx * .90, cy - ry * .06), (cx + s * rx * 1.16, cy + ry * .22), (cx + s * rx * 1.08, cy + ry * .62), (cx + s * rx * .72, cy + ry * .56), (cx + s * rx * .74, cy + ry * .16)])
        A.fill(turn(path(w), cx + s * rx * .9, cy, -s * wingup), c=wing, lw=3)
    eyes(A, cx, cy - ry * .22, gap, er); cheeks(A, cx, cy + ry * .04, gap + 14)
    A.fill(path([(cx - 13, cy - ry * .06, 1), (cx, cy - ry * .15), (cx + 13, cy - ry * .06, 1), (cx, cy + ry * .10)]), c=beak, lw=2.6, wob=.3)
    A.line([(cx - 11, cy - ry * .055), (cx, cy - ry * .015), (cx + 11, cy - ry * .055)], c=line_of(beak), w=1.8, op=.8, wob=.1)
    return m


def kotori():
    A = new(1); bird(A, '#a9d0f5', WHITE, '#84b4e8'); return A


def mejiro():
    A = new(2)

    def f(A, m, cx, cy, rx, ry):
        for s in (-1, 1): A.fill(ell(cx + s * 36, cy - ry * .22, 20, 22), c='#fffdf6', lw=2, tex=.3)
    bird(A, '#c3d98a', '#fff7dd', '#a3c273', '#9a8f86', face=f, er=12.5)
    b = [(66, 62), (90, 54), (80, 82)]
    for i, (x, y) in enumerate(b[:1]):        # さくらの花を1つ、頭にのせる
        x, y = 214, 98
        for k in range(5): A.fill(petal(x, y, 19, 18, -90 + 72 * k, .16), c='#ffdbe6', lw=2, wob=.3)
        A.fill(ell(x, y, 4.5), c='#f08fae', line=False)
    return A


def shimaenaga():
    A = new(3); cx, cy = 160, 180
    A.ground(cx, 276, 74, 8); feet(A, cx, 268, 20, '#8d86a0', .85)
    A.fill(path([(214, 214), (292, 140), (306, 152), (238, 246)]), c='#6d7698', lw=3)
    m = A.fill(cloudy(cx, cy, 96, 88, 20, .05, 6), c='#fffdfa', lw=3.2)
    for s in (-1, 1):
        A.fill(path([(cx + s * 86, 168), (cx + s * 106, 200), (cx + s * 88, 242), (cx + s * 66, 214)]), c='#a99fb6', sh='#7b7898', lw=3)
        A.line([(cx + s * 88, 184), (cx + s * 88, 224)], c='#fffaf2', w=4, op=.9)
    eyes(A, cx, 164, 34, 11); cheeks(A, cx, 188, 50, 12, .6)
    A.fill(path([(cx - 8, 177, 1), (cx, 172), (cx + 8, 177, 1), (cx, 188)]), c='#6d6a80', lw=2, wob=.2)
    hairs(A, [[(130, 252), (136, 260), (144, 256)], [(168, 256), (176, 263), (184, 256)], [(150, 104), (156, 96), (160, 104)]], '#fffdfa')
    return A


def tsubame():
    A = new(4); navy = '#7288c4'

    def f(A, m, cx, cy, rx, ry): A.flat(ell(cx, cy + 6, 44, 26), c='#f5a184', op=.95, soft=2, clip=m)
    A.fill(path([(206, 206), (262, 196), (306, 160, 1), (284, 210), (312, 226, 1), (262, 238), (208, 246)]), c=navy, lw=3)
    bird(A, navy, WHITE, '#6176b4', '#e9a35a', face=f, tail=False, tuft=False, rx=80, ry=80, wingup=16)
    return A


def fukurou():
    A = new(5); cx = 160; c = '#cfae8e'
    A.ground(cx, 284, 78, 8)
    for s in (-1, 1): A.fill(path([(cx + s * 38, 92, 1), (cx + s * 74, 52, 1), (cx + s * 82, 116, 1)]), c=c, lw=3)
    m = A.fill(path([(cx, 78), (236, 104), (252, 180), (232, 254), (cx, 278), (88, 254), (68, 180), (84, 104)]), c=c, lw=3.4)
    A.flat(cloudy(cx, 232, 54, 48, 9, .08, 3), c='#fbecd2', op=.96, soft=1.6, clip=m)
    for y, xs in ((214, (-26, 0, 26)), (234, (-13, 13)), (252, (-26, 0, 26))):
        for x in xs: A.line([(cx + x - 7, y), (cx + x, y + 7), (cx + x + 7, y)], c='#b98f70', w=2.6, op=.8, wob=.2)
    for s in (-1, 1): A.fill(path([(cx + s * 84, 168), (cx + s * 102, 214), (cx + s * 74, 258), (cx + s * 64, 210)]), c='#b8937a', lw=3)
    for s in (-1, 1): A.fill(ell(cx + s * 37, 146, 39, 41), c='#fff6e4', lw=2.6)
    eyes(A, cx, 148, 34, 18)
    A.fill(path([(cx - 10, 164, 1), (cx, 158), (cx + 10, 164, 1), (cx, 184)]), c='#f6b45f', lw=2.4, wob=.2)
    cheeks(A, cx, 184, 66, 11)
    for s in (-1, 1): A.line([(cx + s * 62, 104), (cx + s * 46, 92), (cx + s * 26, 94)], c='#a27d62', w=4, op=.8)
    feet(A, cx, 276, 24, '#f3a869', .8)
    return A


def kogamo():
    A = new(6); cx = 150; c = '#ffe59a'
    A.ground(cx + 8, 282, 86, 8); feet(A, cx + 10, 276, 24)
    m = A.fill(path([(70, 210), (110, 184), (190, 186), (232, 200), (278, 170), (270, 232), (222, 272), (122, 272), (78, 250)]), c=c, lw=3.4)
    A.fill(path([(158, 212), (214, 204), (246, 222), (206, 252), (164, 244)]), c='#f7d27a', lw=3)
    m = A.fill(ell(132, 130, 78, 72), c=c, lw=3.4)
    A.flat(path([(66, 92), (96, 58), (150, 50), (196, 76), (206, 106), (166, 92), (120, 88)]), c='#c79f6b', op=.8, soft=3, clip=m)
    A.fill(path([(124, 60, 1), (112, 38), (130, 48, 1), (136, 30), (146, 60, 1)]), c='#d9b27a', lw=2.6)
    eyes(A, 122, 126, 34, 13); cheeks(A, 122, 152, 50, 11)
    A.fill(path([(96, 146), (122, 136), (148, 146), (146, 158), (122, 164), (98, 158)]), c='#f6ab5c', lw=2.8)
    A.line([(100, 151), (122, 155), (144, 151)], c='#b46f35', w=2, op=.8)
    return A


# ---- 虫 ----
def butterfly(A, up, low, dot, body='#8d7f9c'):
    cx, cy = 160, 168
    for s in (-1, 1):
        f = lambda pts: path([(cx + s * q[0], *q[1:]) for q in pts])
        m = A.fill(f([(6, 164, 1), (40, 96), (104, 58), (140, 92), (124, 150), (64, 178)]), c=up, lw=3.3)
        A.flat(f([(26, 146), (56, 108), (100, 86), (112, 104), (94, 138), (54, 158)]), c=mix(up, '#ffffff', .55), op=.75, soft=3, clip=m)
        m = A.fill(f([(6, 176, 1), (62, 176), (110, 196), (102, 246), (62, 256), (28, 222)]), c=low, lw=3.3)
        A.flat(ell(cx + s * 68, 214, 17, 15), c=dot, op=.9, soft=1.2, clip=m)
        A.flat(ell(cx + s * 108, 92, 9), c=dot, op=.9, soft=1)
        A.line([(cx + s * 4, 128), (cx + s * 14, 100), (cx + s * 32, 88)], c=line_of(body), w=3, taper=.3); A.fill(ell(cx + s * 33, 87, 5), c=body, lw=2, wob=.2)
    A.fill(path([(160, 168), (172, 190), (166, 236), (160, 246), (154, 236), (148, 190)]), c=body, lw=3)
    A.fill(ell(160, 150, 27, 26), c='#fff1d8', lw=3)
    eyes(A, 160, 148, 11, 6.2); cheeks(A, 160, 158, 17, 5); smile(A, 160, 159, 4.5, lw=1.8)


def chou():
    A = new(7); butterfly(A, '#fff6cf', '#ffeab0', '#f8bd8c'); return A


def aoichou():
    A = new(8); A.glow(160, 164, 156, '#cfe6ff', .55); butterfly(A, '#86b6f2', '#a9b4f5', '#fff3b8', '#7180b4')
    for x, y, r in ((44, 60, 12), (282, 214, 13), (66, 268, 9)): A.fill(star(x, y, r, .42, 4), c='#fff2b0', lw=1.8, wob=.2)
    return A


def tentou():
    A = new(9, 320, 280); A.ground(164, 244, 96, 8)
    for x in (98, 146, 196): A.line([(x, 218), (x - 6, 234), (x - 14, 240)], c='#5a628c', w=5, taper=.2)
    m = A.fill(path([(84, 226, 1), (82, 150), (128, 86), (190, 78), (250, 130), (258, 226, 1), (170, 236)]), c=RED, lw=3.5)
    A.line([(168, 84), (190, 150), (194, 232)], c=line_of(RED), w=3, clip=m)
    for x, y, r in ((132, 128, 15), (150, 190, 17), (216, 126, 14), (232, 184, 16)): A.fill(ell(x, y, r), c='#5d6794', line=False, clip=m)
    A.shine(118, 156, 6, 16, 20, .6)
    for s, x in ((-1, 58), (1, 100)): A.line([(78, 126), (x, 104), (x + s * 14, 82)], c='#5a628c', w=4, taper=.2); A.fill(ell(x + s * 14, 80, 6.5), c='#f6c56c', lw=2, wob=.2)
    A.fill(ell(82, 172, 52, 50), c='#6d78a8', lw=3.4)
    A.fill(ell(78, 180, 40, 36), c='#ffeeda', lw=2.2)
    eyes(A, 76, 176, 17, 9); cheeks(A, 76, 192, 26, 8); smile(A, 76, 192, 6.5)
    return A


def hachi():
    A = new(10); c = '#ffd873'
    for a, x, y in ((-34, 176, 92), (10, 220, 98)): A.fill(ell(x, y, 34, 54, a), c='#e3f1ff', op=.9, lw=2.8, line='#8aa5cf')
    A.fill(path([(258, 178, 1), (290, 190, 1), (256, 204, 1)]), c='#7b6f80', lw=2.6)
    m = A.fill(path([(112, 186), (140, 134), (206, 126), (260, 166), (262, 204), (214, 238), (142, 234)]), c=c, lw=3.4)
    for x in (186, 230): A.flat(path([(x - 14, 116), (x + 8, 116), (x + 14, 180), (x + 6, 246), (x - 16, 246), (x - 8, 180)]), c='#8b7568', op=.92, soft=1, clip=m)
    for s, x in ((-1, 74), (1, 124)): A.line([(100, 126), (x, 96), (x + s * 10, 78)], c='#7b6f80', w=4, taper=.2); A.fill(ell(x + s * 10, 76, 7), c='#7b6f80', line=False)
    A.fill(ell(102, 172, 58, 54), c='#ffe59a', lw=3.4)
    eyes(A, 96, 168, 22, 10.5); cheeks(A, 96, 188, 34, 9); smile(A, 96, 188, 7)
    for x in (140, 166): A.line([(x, 232), (x - 2, 248)], c='#7b6f80', w=4.5, taper=.2)
    A.fill(cloudy(120, 252, 16, 13, 7, .12, 2), c='#ffc46b', lw=2.2)
    return A


def tombo():
    A = new(11, 340, 300); c = '#f39c7e'
    for s in (-1, 1):
        for a, L in ((-16, 134), (16, 122)): A.fill(ell(170 + s * L * .55 * math.cos(math.radians(a)), 128 + L * .55 * math.sin(math.radians(a)), L * .5, 18, s * a), c='#dff0ff', op=.82, lw=2.6, line='#86a3cf')
    tail = [(170, 150), (174, 200), (184, 244), (202, 282)]
    A.line(tail, c=line_of(c), w=19, taper=.2); A.line(tail, c=c, w=13, taper=.2)
    for x, y in ((174, 192), (179, 216), (187, 240)): A.line([(x - 8, y + 1), (x + 8, y - 2)], c=line_of(c), w=2.4)
    A.fill(ell(170, 140, 24, 27), c=c, lw=3.2)
    A.fill(ell(170, 92, 46, 39), c='#ffeeda', lw=3.2)
    for s in (-1, 1):
        A.fill(ell(170 + s * 32, 78, 25, 27), c='#b9d9a4', lw=3); eye(A, 170 + s * 29, 82, 11)
    cheeks(A, 170, 110, 24, 8); smile(A, 170, 108, 7)
    return A


def hotaru():
    A = new(12); A.glow(176, 226, 104, '#fff09a', 1); A.glow(176, 230, 60, '#fff6c4', .9)
    for s in (-1, 1): A.fill(path([(160 + s * 10, 122, 1), (160 + s * 92, 116), (160 + s * 104, 158), (160 + s * 40, 178)]), c='#e6eefc', op=.86, lw=2.6, line='#8c9ccb')
    m = A.fill(path([(160, 126), (198, 150), (204, 212), (180, 262), (140, 262), (116, 212), (122, 150)]), c='#7e88b8', lw=3.4)
    A.flat(path([(108, 212), (160, 222), (212, 212), (196, 276), (124, 276)]), c='#fff08c', op=1, soft=2, clip=m)
    A.line([(122, 236), (160, 242), (198, 236)], c='#d6b04c', w=2.4, op=.7, clip=m)
    for s in (-1, 1): A.line([(160 + s * 16, 72), (160 + s * 30, 44), (160 + s * 48, 36)], c='#5f6a9a', w=4, taper=.2); A.fill(ell(160 + s * 50, 36, 6.5), c='#f6c56c', lw=2, wob=.2)
    A.fill(ell(160, 112, 56, 50), c='#f28f88', lw=3.4)
    A.fill(ell(160, 120, 46, 37), c='#fff0dc', lw=2.2)
    eyes(A, 160, 116, 21, 10.5); cheeks(A, 160, 134, 33, 9); smile(A, 160, 134, 7)
    return A


def suzumushi():
    A = new(13); c = '#8e9ccb'
    A.ground(170, 268, 92, 8)
    for s in (-1, 1): 
        q = [(108 + s * 16, 108), (108 + s * 26, 62), (108 + s * 54, 48), (108 + s * 62, 70), (108 + s * 48, 74)]
        A.line(q, c=line_of('#fffdfa'), w=6.4, taper=.2); A.line(q, c='#fffdfa', w=3, taper=.2)
    A.line([(214, 214), (258, 166), (280, 258)], c='#5f6c9e', w=8, taper=.3)
    m = A.fill(path([(118, 160), (180, 146), (250, 176), (286, 222), (240, 252), (140, 250)]), c=c, lw=3.4)
    A.fill(path([(134, 152), (196, 120), (268, 148), (290, 206), (226, 214), (160, 206)]), c='#eaf6f2', op=.94, lw=3, line='#7f9fb0')
    A.line([(150, 164), (206, 150), (270, 176)], [(160, 186), (214, 176), (278, 198)], [(200, 126), (212, 206)], c='#9cc0c4', w=2.4, op=.85)
    for x in (140, 186): A.line([(x, 246), (x - 10, 258), (x - 18, 266)], c='#5f6c9e', w=5.5, taper=.2)
    A.fill(ell(106, 160, 60, 56), c='#a5b4de', lw=3.4); A.fill(ell(102, 170, 46, 38), c='#fff0dc', lw=2)
    eyes(A, 100, 164, 21, 10.5); cheeks(A, 100, 182, 32, 9); smile(A, 100, 182, 7)
    for x, y, s in ((256, 78, 1), (300, 108, .8)):       # 音
        A.fill(ell(x, y, 9 * s, 7 * s, -20), c='#8f9be0', lw=2); A.line([(x + 8 * s, y - 2), (x + 8 * s, y - 34 * s)], [(x + 8 * s, y - 34 * s), (x + 20 * s, y - 26 * s), (x + 20 * s, y - 16 * s)], c='#5f6ab0', w=3.2, taper=.2)
    return A


def koumori():
    A = new(14, 360, 280); c = '#b4a4dc'
    for s in (-1, 1):
        A.fill(path([(180 + s * 40, 140, 1), (180 + s * 84, 84), (180 + s * 164, 72, 1), (180 + s * 158, 128), (180 + s * 146, 172, 1), (180 + s * 122, 152), (180 + s * 104, 196, 1), (180 + s * 80, 172), (180 + s * 48, 198, 1)]), c='#988ac8', lw=3.3)
        A.line([(180 + s * 60, 130), (180 + s * 110, 104), (180 + s * 152, 84)], [(180 + s * 88, 118), (180 + s * 104, 184)], c='#6f63a2', w=2.4, op=.7)
        A.fill(path([(180 + s * 18, 86, 1), (180 + s * 54, 32), (180 + s * 64, 98, 1)]), c=c, lw=3.2); A.flat(path([(180 + s * 34, 82), (180 + s * 52, 52), (180 + s * 54, 90)]), c=PINK, op=.85, soft=1.5)
    for s in (-1, 1): A.fill(ell(180 + s * 18, 234, 10, 8), c='#988ac8', lw=2.6)
    m = A.fill(path([(180, 74), (240, 98), (246, 162), (224, 218), (180, 232), (136, 218), (114, 162), (120, 98)]), c=c, lw=3.4)
    A.flat(cloudy(180, 202, 38, 30, 8, .1, 3), c='#efe6ff', op=.95, soft=1.6, clip=m)
    eyes(A, 180, 134, 29, 13); cheeks(A, 180, 156, 44, 11); smile(A, 180, 156, 9)
    A.fill(path([(188, 160, 1), (198, 159, 1), (194, 171)]), c='#ffffff', lw=1.4, wob=.1)
    return A


# ---- 水辺・土・木の上 ----
def kaeru():
    A = new(15); c = '#a5d694'; cx = 160
    A.ground(cx, 280, 104, 9)
    for s in (-1, 1): A.fill(path([(cx + s * 60, 196), (cx + s * 116, 204), (cx + s * 118, 252), (cx + s * 96, 276), (cx + s * 56, 274)]), c='#8fc681', lw=3.2)
    A.fill(path([(cx - 66, 180), (cx + 66, 180), (cx + 84, 236), (cx + 62, 276), (cx - 62, 276), (cx - 84, 236)]), c=c, lw=3.4)
    A.flat(cloudy(cx, 236, 46, 34, 8, .06, 2), c='#fbf6d6', op=.96, soft=1.6)
    for s in (-1, 1):
        A.line([(cx + s * 46, 218), (cx + s * 40, 250), (cx + s * 30, 268)], c=line_of(c), w=3); A.fill(cloudy(cx + s * 30, 272, 18, 9, 5, .12, 3), c=c, lw=2.6)
    for s in (-1, 1): A.fill(ell(cx + s * 50, 86, 33, 33), c=c, lw=3.4)
    m = A.fill(path([(cx, 92), (cx + 74, 96), (cx + 106, 146), (cx + 70, 200), (cx, 208), (cx - 70, 200), (cx - 106, 146), (cx - 74, 96)]), c=c, lw=3.4)
    for s in (-1, 1): A.flat(ell(cx + s * 50, 98, 28, 24), c=c, op=1, soft=3); eye(A, cx + s * 50, 92, 17)
    cheeks(A, cx, 146, 70, 14)
    A.line([(cx - 40, 142), (cx - 20, 158), (cx, 162), (cx + 20, 158), (cx + 40, 142)], c=INK, w=3.2, taper=.4)
    A.dots([(cx - 7, 126), (cx + 7, 126)], 1.8, '#5f8d57')
    A.fill(petal(206, 60, 44, 28, -64), c='#cfe89a', lw=2.4); A.line([(206, 60), (220, 34)], c='#7fa45c', w=2)
    return A


def katatsumuri():
    A = new(16, 340, 280); b = '#fbe3bf'
    A.ground(176, 254, 122, 8)
    for x, y, x2 in ((74, 130, 54), (112, 126, 124)): A.line([(x, y + 20), ((x + x2) / 2, y - 24), (x2, y - 54)], c=line_of(b), w=11, taper=.1); A.line([(x, y + 20), ((x + x2) / 2, y - 24), (x2, y - 54)], c=b, w=6.5, taper=.1)
    m = A.fill(path([(40, 160), (92, 118), (140, 152), (146, 206), (226, 214), (314, 240, 1), (300, 252), (90, 252), (52, 224)]), c=b, lw=3.4)
    A.fill(ell(212, 156, 82, 80), c='#c6b6ee', lw=3.5)
    sp = [(212 + (70 - 62 * t) * math.cos(2.5 + t * 11.5), 156 + (68 - 60 * t) * math.sin(2.5 + t * 11.5)) for t in np.linspace(0, 1, 26)]
    A.line(sp, c='#7f6fb6', w=5, taper=.5)
    for x, y, c in ((252, 110, '#ffd9e6'), (268, 172, '#fff0b5'), (190, 104, '#cfe6ff')): A.fill(ell(x, y, 8), c=c, line=False, op=.95)
    for x, y in ((54, 74), (124, 70)): eye(A, x, y, 12.5)
    cheeks(A, 90, 186, 36, 11); smile(A, 88, 180, 9)
    return A


def mogura():
    A = new(17); c = '#b9a096'; cx = 160
    m = A.fill(path([(cx, 74), (232, 104), (246, 184), (236, 268, 1), (84, 268, 1), (74, 184), (88, 104)]), c=c, lw=3.4)
    hairs(A, [[(150, 76), (146, 60), (154, 66)], [(162, 74), (166, 56), (172, 74)]], c)
    A.flat(cloudy(cx, 176, 48, 34, 9, .06, 2), c='#fbeadb', op=.96, soft=1.6)
    eyes(A, cx, 138, 40, 10); cheeks(A, cx, 172, 62, 12)
    A.fill(ell(cx, 160, 19, 14), c='#f59fac', lw=2.8); A.shine(153, 154, 5, 3)
    A.line([(cx, 174), (cx, 184)], c=INK, w=2.4); smile(A, cx, 186, 10)
    for s in (-1, 1): A.line([(cx + s * 34, 170), (cx + s * 58, 166)], [(cx + s * 34, 178), (cx + s * 58, 182)], c=line_of(c), w=2, op=.6)
    A.fill(cloudy(cx, 276, 134, 32, 11, .13, 7), c='#c39a78', lw=3.4)
    for s in (-1, 1):
        A.fill(path([(cx + s * 40, 236), (cx + s * 76, 226), (cx + s * 86, 252), (cx + s * 66, 270), (cx + s * 40, 262)]), c='#fbd3c4', lw=3)
        A.line(*[[(cx + s * x, 250), (cx + s * (x + 2), 266)] for x in (50, 62, 74)], c='#c07f70', w=2.6)
    A.fill(path([(94, 98), (112, 60), (160, 46), (208, 60), (226, 98), (160, 84)]), c='#ffd873', lw=3.2)     # 小さなヘルメット
    A.fill(ell(160, 70, 13), c='#fffbe0', lw=2.6); A.fill(path([(82, 100), (160, 78), (238, 100), (232, 112), (160, 94), (88, 112)]), c='#f7c456', lw=2.8)
    for x, y in ((40, 270), (282, 266)): A.fill(ell(x, y, 10, 8), c='#d8b290', lw=2.4)
    return A


def risu():
    A = new(18, 340, 330); c = '#e0a878'; cx = 144
    A.ground(166, 304, 104, 9)
    m = A.fill(path([(196, 292), (246, 288), (292, 232), (286, 160), (318, 118), (284, 60), (222, 62), (200, 112), (228, 138), (240, 164), (212, 206)]), c='#d3946a', lw=3.5)
    A.line([(226, 90), (262, 84), (284, 116), (268, 152), (270, 210), (236, 258)], c='#fbe0bf', w=13, op=.75, taper=.6, clip=m)
    for s in (-1, 1): A.fill(ell(cx + s * 30, 296, 27, 13), c=c, lw=3)
    m = A.fill(path([(cx, 176), (cx + 56, 204), (cx + 64, 262), (cx + 40, 296), (cx - 40, 296), (cx - 64, 262), (cx - 56, 204)]), c=c, lw=3.4)
    A.flat(cloudy(cx, 252, 36, 40, 9, .06, 2), c='#fff3df', op=.96, soft=1.6, clip=m)
    for s in (-1, 1):
        A.fill(path([(cx + s * 30, 78, 1), (cx + s * 56, 26), (cx + s * 78, 92, 1)]), c=c, lw=3.2); A.flat(path([(cx + s * 44, 76), (cx + s * 56, 46), (cx + s * 66, 84)]), c='#fbd3c4', op=.95, soft=1.4)
    m = A.fill(path([(cx, 62), (cx + 66, 80), (cx + 92, 140), (cx + 62, 190), (cx, 202), (cx - 62, 190), (cx - 92, 140), (cx - 66, 80)]), c=c, lw=3.4)
    A.flat(path([(cx, 134), (cx + 34, 142), (cx + 60, 172), (cx + 30, 204), (cx - 30, 204), (cx - 60, 172), (cx - 34, 142)]), c='#fff3df', op=.96, soft=2, clip=m)
    A.line([(cx - 12, 66), (cx - 8, 92)], [(cx + 12, 66), (cx + 8, 92)], [(cx, 64), (cx, 98)], c='#b0744e', w=5, op=.8, clip=m)
    eyes(A, cx, 134, 42, 14); cheeks(A, cx, 164, 60, 13)
    A.fill(ell(cx, 152, 8, 6), c='#8d6457', lw=2, wob=.2); smile(A, cx, 168, 10)
    A.fill(path([(cx - 24, 226), (cx, 218), (cx + 24, 226), (cx + 16, 256), (cx, 270, 1), (cx - 16, 256)]), c='#dcae72', lw=2.8)       # どんぐり
    A.fill(path([(cx - 29, 228), (cx - 20, 212), (cx, 206), (cx + 20, 212), (cx + 29, 228), (cx, 234)]), c='#a9805e', lw=2.8); A.line([(cx, 208), (cx + 2, 198)], c='#7a5b45', w=4)
    for s in (-1, 1): A.fill(path([(cx + s * 56, 214), (cx + s * 42, 238), (cx + s * 18, 248), (cx + s * 22, 234), (cx + s * 40, 212)]), c=c, lw=3)
    hairs(A, [[(cx - 90, 150), (cx - 100, 158), (cx - 86, 164)], [(cx + 90, 150), (cx + 100, 158), (cx + 86, 164)]], c)
    return A


# りす・こがも・ふくろう・しまえながは tools/small-guests/ で描き直した（ここの絵は、もう使わない）
NAMES = ['kotori', 'chou', 'tentou', 'kaeru', 'mogura', 'hachi', 'tombo', 'katatsumuri', 'hotaru', 'suzumushi', 'mejiro', 'tsubame', 'koumori', 'aoichou']


def one(n):
    return n, crop_save(globals()[n]().image(), os.path.join(guest_out.DST, n + '.webp'), 320)


if __name__ == '__main__':
    os.makedirs(guest_out.DST, exist_ok=True)
    with ProcessPoolExecutor(4) as ex: guest_out.write(dict(ex.map(one, sys.argv[1:] or NAMES)))
