"""がちゃんの家の中に置く家具と小物（描き方は items.py と同じ。画材は soft.py）
python3 room.py [名前…] → img/room/名前.webp と js/room-data.js（絵の大きさ。部屋のはば1200のときの px）
部屋そのもの（かべ紙・ゆか・骨組み）は room_shell.py"""
import math
import sys
import numpy as np
from soft import P, path, ell, box, poly, cloudy, star, heart, petal, turn, line_of, mix
from homes import flower, note, WOOD, LEAF
from items import RED, PINK, YEL, BLUE, GRN, PUR, WHITE, ORG, leaf, ball, blossom, pumpkin

CREAM = '#fff3dc'; OAK = '#dcb083'; DEEP = '#c4925c'; NAVY = '#7583b4'; INK = '#4b5c86'


def paw(A, x, y, s, c, op=1.0):
    A.flat(ell(x, y + 4 * s, 9 * s, 7 * s), c=c, op=op)
    for dx, dy in ((-10, -5), (-3.6, -10), (3.6, -10), (10, -5)): A.flat(ell(x + dx * s, y + dy * s, 3.4 * s, 4 * s), c=c, op=op, wob=.2)


def grain(A, m, x0, x1, y0, y1, c=OAK, n=4):
    """木目"""
    for i in range(n):
        y = y0 + (y1 - y0) * (i + .6) / n
        A.line([(x0 + 8, y), ((x0 + x1) / 2, y + (3 if i % 2 else -3)), (x1 - 8, y + 1)], c=line_of(c), w=1.6, op=.35, clip=m)


def legs(A, xs, y0, y1, c=OAK, w=16):
    for x in xs: A.fill(path([(x - w / 2, y0, 1), (x + w / 2, y0, 1), (x + w * .34, y1, 1), (x - w * .34, y1, 1)]), c=c, lw=2.6)


def face(A, x, y, s=1.0, c=INK):
    """小さな顔（にっこり）"""
    for d in (-1, 1): A.fill(ell(x + d * 9 * s, y, 2.6 * s, 3.6 * s), c=c, line=False, wob=0); A.flat(ell(x + d * 16 * s, y + 6 * s, 5 * s, 3 * s), c='#f9a9ab', op=.7, soft=1)
    A.line([(x - 4 * s, y + 5 * s), (x, y + 8 * s), (x + 4 * s, y + 5 * s)], c=c, w=1.8, taper=.3)


# ---------- 大きな家具 ----------
def bed(cover, pat, frame=OAK):
    """横から見たベッド。まくらは左（夜はがちゃんがここで寝る）。上のかけぶとんは cover"""
    A = P(500, 330, 51); A.ground(250, 308, 220, 13)
    legs(A, (56, 444), 250, 306, frame, 26)
    m = A.fill(path([(30, 262, 1), (30, 92), (44, 58), (74, 48), (104, 58), (118, 92), (118, 262, 1)]), c=frame, lw=3.1, ang=85); A.fill(heart(74, 92, 13), c='#fffaf0', lw=2)
    A.fill(box(420, 142, 474, 264, 22), c=frame, lw=3.1, ang=85)
    A.fill(box(96, 216, 446, 268, 10), c=frame, lw=3, ang=0)
    A.fill(box(92, 176, 440, 228, 18), c='#fffaf2', lw=2.8, ang=0)                       # マットレス
    A.fill(path([(94, 178), (98, 144), (130, 132), (176, 134), (206, 150), (206, 178), (190, 190), (110, 190)]), c='#ffffff', lw=2.8)       # まくら
    A.line([(116, 150), (128, 158)], [(188, 152), (178, 160)], c='#a9b5d0', w=2.2, op=.7)
    q = A.fill(path([(196, 160), (240, 146), (330, 150), (416, 154), (446, 172), (448, 240, 1), (436, 250), (414, 242), (392, 252), (368, 242), (344, 252), (320, 242), (296, 252), (272, 242), (248, 252), (224, 242), (204, 248, 1), (190, 200)]), c=cover, lw=3.1, ang=-30)
    pat(A, q)
    A.fill(path([(192, 166), (214, 150), (244, 146, 1), (252, 196), (250, 246, 1), (226, 244), (202, 250, 1), (188, 206)]), c='#fffaf2', lw=2.6, tex=.6)
    return A


def bed_wood():
    def pat(A, m):
        for x in range(276, 460, 34): A.line([(x, 140), (x + 5, 200), (x, 260)], c='#ffffff', w=8, op=.75, clip=m, taper=.1)
    return bed(BLUE, pat)


def bed_flower():
    def pat(A, m):
        for i, (x, y) in enumerate(((284, 176), (330, 206), (376, 176), (418, 208), (296, 226), (376, 232))): flower(A, x, y, 8, ['#fffaf2', '#fff1a8'][i % 2], mid='#f7c65a', lw=1.5)
    return bed(PINK, pat, '#fdf3e4')


def bed_cloud():
    A = P(520, 370, 52); A.ground(260, 348, 226, 13)
    for x, y, r, s in ((70, 262, 62, 1), (450, 266, 58, 2), (160, 290, 66, 3), (262, 300, 70, 4), (362, 292, 64, 5)): A.fill(cloudy(x, y, r * 1.1, r * .72, 7, .15, s, flat=.6), c='#f7faff', sh='#cddcf4', lw=2.8)
    A.fill(cloudy(78, 190, 62, 76, 8, .15, 8), c='#f7faff', sh='#cddcf4', lw=2.8)
    A.fill(path([(116, 220), (122, 184), (160, 172), (204, 176), (226, 194), (222, 222), (170, 232)]), c='#ffffff', lw=2.6)
    m = A.fill(path([(214, 196), (262, 182), (360, 186), (440, 196), (478, 222), (476, 268), (452, 286), (424, 274), (396, 290), (368, 276), (340, 292), (312, 278), (284, 292), (256, 278), (228, 286), (208, 250)]), c='#8fa4d8', lw=3.1, ang=-30)
    for x, y, r in ((276, 214, 9), (330, 240, 12), (386, 212, 8), (430, 244, 11), (256, 256, 8), (366, 264, 7)): A.fill(star(x, y, r, .48), c=YEL, lw=1.6)
    A.fill(path([(210, 200), (232, 186), (262, 182, 1), (268, 230), (262, 280, 1), (240, 280), (222, 286, 1), (204, 240)]), c='#fffaf2', lw=2.6, tex=.6)
    A.line([(78, 122), (78, 60)], c='#8a6a52', w=4, taper=.1); A.glow(78, 44, 44, op=.6)
    A.fill(path([(94, 12, 1), (64, 16), (48, 42), (62, 70), (94, 76, 1), (76, 60), (74, 32)]), c=YEL, lw=2.6)
    return A


def sofa():
    A = P(470, 290, 53); A.ground(235, 270, 206, 12); c = '#a9c9ee'
    legs(A, (70, 400), 236, 268, DEEP, 20)
    A.fill(path([(52, 220, 1), (50, 90), (70, 46), (150, 36), (235, 40), (320, 36), (400, 46), (420, 90), (418, 220, 1)]), c=c, lw=3.1)
    A.line([(235, 46), (237, 100), (235, 150)], c=line_of(c), w=2.4, op=.6)
    for x in (140, 330): A.fill(ell(x, 86, 4), c='#7f9fd0', line=False)
    for x0, x1 in ((66, 236), (234, 404)): A.fill(box(x0, 146, x1, 196, 20), c='#bcd7f5', lw=2.9, ang=0)
    A.fill(box(54, 190, 416, 244, 16), c=c, lw=3, ang=0)
    for x in (18, 384): A.fill(path([(x + 4, 240, 1), (x, 150), (x + 12, 116), (x + 34, 108), (x + 56, 118), (x + 68, 150), (x + 64, 240, 1)]), c=c, lw=3.1, ang=80)
    p = turn(box(96, 92, 170, 160, 16), 133, 126, -10); A.fill(p, c=YEL, lw=2.7); note(A, 126, 140, .8, c='#fffaf2', lw=1.8)
    p = turn(box(306, 94, 376, 160, 16), 340, 127, 9); A.fill(p, c=PINK, lw=2.7); A.fill(heart(341, 128, 14), c='#fffaf2', lw=1.8)
    return A


def upright():
    A = P(430, 400, 54); A.ground(200, 380, 184, 13); c = '#c98f68'
    m = A.fill(box(40, 70, 360, 372, 10), c=c, lw=3.2, ang=0); A.fill(box(28, 54, 372, 84, 10), c=c, lw=3.1, ang=0)
    A.fill(box(62, 100, 338, 186, 8), c='#dca67c', lw=2.4, ang=0); grain(A, m, 66, 334, 104, 182)
    A.fill(path([(150, 176, 1), (146, 116, 1), (200, 108), (254, 116, 1), (250, 176, 1)]), c='#b57d58', lw=2.4)
    for s in (-1, 1):
        A.fill(path([(200, 120, 1), (200 + s * 26, 114), (200 + s * 50, 120, 1), (200 + s * 47, 170, 1), (200 + s * 24, 164), (200, 170, 1)]), c=WHITE, lw=2, tex=.5)
        for j in range(3): A.line([(200 + s * 8, 130 + j * 11), (200 + s * 42, 129 + j * 11)], c='#a7a2ba', w=1.4, op=.8)
        note(A, 197 + s * 26, 148, .42, c=INK, lw=.9)
    for x in (40, 336): A.fill(path([(x, 226, 1), (x + 24, 226, 1), (x + 20, 372, 1), (x + 4, 372, 1)]), c='#b57d58', lw=2.7)
    A.fill(box(24, 188, 376, 236, 10), c=c, lw=3.1, ang=0); k = A.fill(box(46, 196, 354, 224, 4), c='#fffdf8', lw=2.1, tex=.4)
    for i in range(1, 16): A.line([(46 + i * 19.25, 198), (46 + i * 19.25, 222)], c='#a3a4bb', w=1.7, taper=.1, clip=k)
    for i in range(1, 16):
        if i % 7 not in (3, 0): A.fill(box(46 + i * 19.25 - 5, 196, 46 + i * 19.25 + 5, 213, 2), c='#5d678f', lw=1.1, wob=.2)
    A.fill(box(64, 252, 336, 350, 8), c='#dca67c', lw=2.4, ang=0); grain(A, m, 70, 330, 256, 346)
    for x in (184, 200, 216): A.fill(ell(x, 366, 7, 5), c=YEL, lw=1.7)
    # いす
    A.ground(316, 386, 70, 7); legs(A, (276, 356), 330, 384, '#b57d58', 15); A.fill(box(258, 306, 374, 340, 14), c=RED, lw=2.8, ang=0); A.shine(290, 316, 18, 4, 0, .45)
    # 花びん
    A.fill(path([(76, 56, 1), (68, 34), (78, 18, 1), (94, 18, 1), (104, 34), (96, 56, 1)]), c=BLUE, lw=2.4)
    for x, y, q in ((70, 10, PINK), (87, 4, YEL), (104, 11, '#fffaf2')): flower(A, x, y + 4, 6, q, lw=1.3)
    return A


def grandwhite():
    import items
    # 庭のピアノと同じ形を、白と金で
    src = items.piano; A = src(); im = A.c / np.maximum(A.a, 1e-4)[..., None]
    lum = im @ np.array([.3, .55, .15], 'f4'); blue = (im[..., 2] - im[..., 0]) > .07
    t = np.clip((lum - .34) / .16, 0, 1)[..., None]
    white = np.array([.50, .50, .62], 'f4') * (1 - t) + np.array([1.0, .985, .96], 'f4') * t
    keep = lum < .435      # 線と黒いけんばん
    out = np.where((blue & ~keep)[..., None], white, im); A.c = (out * A.a[..., None]).astype('f4')
    return A


def table():
    A = P(470, 330, 56); A.ground(235, 310, 200, 12)
    for s, x in ((1, 62), (-1, 408)):      # いす
        A.fill(path([(x - 34, 176, 1), (x - 36, 84), (x - 22, 58), (x, 50), (x + 22, 58), (x + 36, 84), (x + 34, 176, 1)]), c=OAK, lw=2.9, ang=85)
        A.fill(heart(x, 104, 15), c=CREAM, lw=2.2); legs(A, (x - 24, x + 24), 190, 306, OAK, 14); A.fill(box(x - 42, 170, x + 42, 202, 13), c=GRN, lw=2.8, ang=0)
    A.fill(path([(222, 186, 1), (248, 186, 1), (246, 276, 1), (290, 300), (292, 310, 1), (178, 310, 1), (180, 300), (224, 276, 1)]), c=OAK, lw=2.9)
    m = A.fill(path([(106, 160), (112, 146), (235, 136), (358, 146), (364, 160), (370, 204), (344, 196), (318, 212), (288, 198), (262, 214), (235, 200), (208, 214), (182, 198), (152, 212), (126, 196), (100, 204)]), c='#fffaf2', lw=2.9)
    for x in range(128, 360, 34): A.flat(ell(x, 176, 5), c=RED, op=.65, clip=m)
    # ティーポットとカップ、ケーキ
    A.line([(160, 118), (138, 104), (144, 92)], c=line_of(BLUE), w=10); A.line([(160, 118), (138, 104), (144, 92)], c=BLUE, w=6)
    A.fill(path([(214, 104), (234, 100), (236, 122), (214, 126)]), c='#fffaf2', lw=2.2); A.fill(ell(188, 114, 32, 28), c=BLUE, lw=2.8); A.fill(ell(188, 88, 16, 6), c=BLUE, lw=2.3); A.fill(ell(188, 79, 5), c=YEL, lw=1.8); A.fill(heart(188, 116, 9), c='#fffaf2', lw=1.4)
    A.fill(ell(272, 146, 30, 7), c='#fffdf8', lw=2.2); A.fill(path([(250, 142, 1), (252, 116, 1), (292, 116, 1), (294, 142, 1)]), c='#ffe6c4', lw=2.4); A.fill(path([(249, 124), (250, 106), (272, 100), (294, 106), (295, 124), (284, 128), (273, 121), (262, 129)]), c='#fff6f2', lw=2.3); A.fill(heart(272, 97, 8), c=RED, lw=1.8)
    A.fill(path([(312, 120, 1), (346, 120, 1), (342, 142), (328, 147), (316, 142)]), c='#fffdf8', lw=2.3); A.fill(ell(329, 121, 15, 4), c='#dba271', line=False); A.line([(324, 110), (320, 100), (326, 92)], [(336, 110), (333, 100), (338, 92)], c='#c4c9dd', w=2.4, op=.8)
    return A


def kotatsu():
    A = P(480, 270, 57); A.ground(240, 250, 220, 12)
    m = A.fill(path([(40, 246, 1), (18, 226), (64, 124), (120, 104), (240, 98), (360, 104), (416, 124), (462, 226), (440, 246, 1), (400, 236), (360, 250), (320, 238), (280, 252), (240, 240), (200, 252), (160, 238), (120, 250), (80, 236)]), c=RED, lw=3.2)
    for i in range(7):
        x = 78 + i * 54; y = 196 + (i % 2) * 18; blossom(A, x, y, 13, '#fff0e6', 1.6)
    for i in range(6): A.flat(ell(108 + i * 53, 156 + (i % 2) * 8, 5), c=YEL, op=.9, clip=m)
    A.fill(path([(74, 110, 1), (110, 84), (240, 76), (370, 84), (406, 110, 1), (404, 122, 1), (240, 128), (76, 122, 1)]), c=OAK, lw=3, ang=0)
    A.fill(path([(182, 80), (190, 104), (240, 110), (290, 104), (298, 80), (240, 88)]), c='#c4925c', lw=2.6)       # みかんのかご
    for x, y in ((208, 74), (240, 78), (272, 74), (224, 54), (256, 54), (240, 36)): A.fill(ell(x, y, 18, 16), c='#ffb765', lw=2.4); A.fill(ell(x + 1, y - 13, 4, 2.4), c=LEAF, lw=1.2)
    A.fill(path([(338, 72, 1), (372, 72, 1), (368, 98), (355, 102), (342, 98)]), c='#cfe6d4', lw=2.3); A.fill(ell(355, 73, 14, 4), c='#a9c98a', line=False); A.line([(350, 62), (347, 52), (352, 44)], [(361, 62), (359, 52), (364, 44)], c='#c4c9dd', w=2.4, op=.8)
    return A


# ---------- 背の高い家具 ----------
def bookshelf():
    A = P(220, 390, 61); A.ground(110, 372, 92, 11)
    A.fill(box(18, 26, 202, 370, 9), c=OAK, lw=3.1, ang=85); inn = A.fill(box(34, 44, 186, 352, 4), c='#a9784f', lw=2.3, tex=.6)
    g = np.random.default_rng(3); cs = [BLUE, RED, YEL, GRN, PUR, PINK, ORG, '#fffaf2']
    for r, y in enumerate((142, 246, 350)):
        x = 38; k = r * 3
        while x < 176 and not (r == 1 and x > 112) and not (r == 0 and x > 134):
            w = int(g.integers(12, 20)); h = int(g.integers(62, 84)); h0 = y - h
            A.fill(box(x, h0, x + w, y, 3), c=cs[k % 8], lw=1.8, ang=90, tex=.6); A.line([(x + 3, h0 + 14), (x + w - 3, h0 + 14)], c='#fffaf2', w=2, op=.8, taper=.1); x += w + 1; k += 1
    note(A, 152, 122, .8, lw=1.8)
    A.fill(path([(126, 244, 1), (122, 216), (134, 200, 1), (160, 200, 1), (172, 216), (168, 244, 1)]), c='#fffaf2', lw=2.3); 
    for a in (-130, -100, -70, -45): leaf(A, 147, 202, 34, 16, a, LEAF, 1.8)
    for y in (142, 246): A.fill(box(30, y, 190, y + 13, 3), c=OAK, lw=2.4, ang=0)
    A.fill(box(10, 14, 210, 36, 8), c=OAK, lw=3, ang=0); A.fill(box(10, 352, 210, 372, 6), c=OAK, lw=2.9, ang=0)
    return A


def plant():
    A = P(240, 380, 62); A.ground(120, 362, 74, 10)
    A.line([(120, 292), (116, 200), (122, 110)], c='#9a7a5a', w=9)
    for x, y, L, w, a in ((118, 230, 86, 40, -150), (120, 236, 88, 40, -28), (117, 190, 92, 42, -160), (120, 184, 94, 42, -18), (118, 150, 86, 40, -142), (121, 146, 88, 40, -40), (121, 118, 82, 40, -112), (121, 118, 84, 38, -72)): leaf(A, x, y, L, w, a, '#93cb95', 2.5)
    A.fill(path([(70, 280, 1), (170, 280, 1), (158, 360, 1), (82, 360, 1)]), c='#f3b08f', lw=3); A.fill(box(62, 268, 178, 294, 8), c='#f3b08f', lw=2.9, ang=0); paw(A, 120, 328, 1.5, '#fffaf0')
    return A


def floorlamp():
    A = P(200, 400, 63); A.ground(92, 382, 58, 9)
    st = [(92, 372), (88, 250), (90, 130), (112, 62), (150, 62), (156, 92)]
    A.line(st, c=line_of(GRN), w=11, taper=.1); A.line(st, c='#8fca96', w=7, taper=.1)
    leaf(A, 90, 300, 74, 28, -128, '#93cb95'); leaf(A, 90, 270, 70, 26, -52, '#93cb95')
    A.glow(152, 128, 46, op=.65)
    A.fill(path([(134, 92), (152, 84), (170, 92), (184, 126), (190, 152, 1), (174, 146), (164, 158, 1), (152, 148), (140, 158, 1), (130, 146), (114, 152, 1), (120, 126)]), c='#fff4cf', lw=2.8); A.fill(ell(152, 160, 9), c=YEL, lw=2)
    st2 = [(89, 190), (76, 132), (52, 128), (46, 150)]; A.line(st2, c=line_of(GRN), w=8, taper=.1); A.line(st2, c='#8fca96', w=5, taper=.1); A.glow(45, 176, 34, op=.6)
    A.fill(path([(33, 152), (46, 146), (59, 152), (68, 176), (72, 192, 1), (61, 188), (54, 197, 1), (45, 189), (36, 197, 1), (30, 188), (19, 192, 1), (23, 176)]), c='#fff4cf', lw=2.5)
    A.fill(ell(92, 374, 46, 11), c=OAK, lw=2.8)
    return A


def dresser():
    A = P(240, 390, 64); A.ground(120, 372, 98, 11); c = '#f6d5dc'
    A.fill(ell(120, 100, 74, 86), c='#fdf3e4', lw=3.1); m = A.fill(ell(120, 100, 58, 70), c='#dcecf8', lw=2.3, tex=.5); A.line([(88, 108), (124, 58)], [(104, 124), (146, 66)], c='#ffffff', w=8, op=.8, clip=m)
    A.fill(heart(120, 16, 11), c=RED, lw=2)
    legs(A, (46, 194), 340, 370, '#fdf3e4', 18); A.fill(box(24, 200, 216, 346, 12), c=c, lw=3.1, ang=0)
    for y in (220, 282): A.fill(box(40, y, 200, y + 52, 8), c='#fbe5ea', lw=2.4, ang=0); A.fill(ell(120, y + 26, 7), c=YEL, lw=2)
    A.fill(box(14, 184, 226, 208, 9), c='#fdf3e4', lw=2.9, ang=0)
    A.fill(path([(38, 184, 1), (36, 160), (46, 152, 1), (62, 152, 1), (72, 160), (70, 184, 1)]), c=PUR, lw=2.3); A.fill(ell(54, 146, 7), c=YEL, lw=1.8)
    A.fill(box(176, 162, 206, 184, 5), c=BLUE, lw=2.2); A.fill(heart(191, 172, 6), c='#fffaf2', line=False)
    return A


def pendulum():
    A = P(200, 400, 65); A.ground(100, 382, 74, 10)
    A.fill(path([(20, 82, 1), (32, 50), (70, 40), (100, 14), (130, 40), (168, 50), (180, 82, 1)]), c='#c98f68', lw=3); A.fill(ell(100, 44, 9), c=YEL, lw=2)
    A.fill(box(30, 78, 170, 178, 8), c='#c98f68', lw=3); A.fill(ell(100, 128, 42), c='#fffaf0', lw=2.8, tex=.4)
    for k in range(12): a = math.radians(k * 30); A.flat(ell(100 + 33 * math.cos(a), 128 + 33 * math.sin(a), 2.6 if k % 3 == 0 else 1.6), c=INK, wob=0)
    A.line([(100, 128), (100, 102)], c=INK, w=4, taper=.2); A.line([(100, 128), (118, 138)], c=INK, w=4.6, taper=.2); A.fill(ell(100, 128, 4), c=RED, lw=1.4)
    A.fill(box(40, 174, 160, 346, 6), c='#c98f68', lw=3, ang=85); A.fill(box(56, 190, 144, 330, 10), c='#ffeecb', lw=2.4, tex=.5)
    A.line([(100, 192), (108, 280)], c='#c9973e', w=4, taper=.1); A.fill(ell(110, 290, 19), c=YEL, lw=2.6); note(A, 106, 298, .5, c='#fffaf2', lw=1.2)
    A.fill(box(24, 340, 176, 380, 7), c='#c98f68', lw=3, ang=0)
    return A


def roomtree():
    A = P(230, 390, 66); A.ground(115, 372, 72, 10); c = '#8fcaa0'
    A.fill(box(100, 306, 130, 340, 3), c='#c79a74', lw=2.6); A.fill(path([(66, 322, 1), (164, 322, 1), (156, 370, 1), (74, 370, 1)]), c=RED, lw=2.9); A.fill(box(60, 314, 170, 334, 6), c='#fffaf2', lw=2.5)
    for i, (y, w, h) in enumerate(((308, 98, 110), (236, 78, 100), (166, 56, 92))):
        e = [(115 - w, y - 6, 1)]; n = 4 - (i > 1)
        for k in range(n): e += [(115 - w + (k + .5) * 2 * w / n, y + 11), (115 - w + (k + 1) * 2 * w / n, y - 5, 1)]
        A.fill(path([(115, y - h, 1), (115 - w * .42, y - h * .5)] + e + [(115 + w * .42, y - h * .5)]), c=mix(c, '#fffbe6', .07 * i), lw=2.9, ang=-75)
    for x, y, r, q in ((44, 288, 9, YEL), (84, 296, 9, RED), (146, 290, 10, BLUE), (184, 292, 8, PINK), (74, 220, 9, BLUE), (120, 228, 9, YEL), (160, 218, 8, RED), (98, 158, 8, PINK), (136, 156, 8, YEL)): ball(A, x, y, r, q)
    A.glow(115, 60, 50, op=.5); A.fill(star(115, 60, 26, .48), c='#ffdf7e', lw=2.7)
    return A


# ---------- 小物 ----------
def stool():
    A = P(230, 190, 71); A.ground(115, 174, 86, 10); legs(A, (52, 178), 88, 172, OAK, 20); legs(A, (92, 138), 84, 158, DEEP, 15)
    A.fill(box(38, 116, 192, 130, 5), c=OAK, lw=2.4, ang=0); A.fill(path([(18, 74), (26, 46), (115, 34), (204, 46), (212, 74), (196, 96), (115, 104), (34, 96)]), c=BLUE, lw=3); A.fill(ell(115, 62, 9), c='#7fa9dc', lw=2); A.line([(115, 62), (70, 50)], [(115, 62), (162, 50)], [(115, 64), (78, 84)], [(115, 64), (154, 84)], c=line_of(BLUE), w=2, op=.45)
    return A


def cushion():
    A = P(230, 170, 72); A.ground(115, 154, 92, 10); A.fill(path([(16, 110), (26, 66), (70, 38), (115, 32), (162, 38), (204, 66), (214, 110), (190, 146), (115, 154), (40, 146)]), c=PINK, lw=3.1)
    p = '#fff4ec'; A.fill(path([(78, 116), (88, 92), (115, 82), (142, 92), (152, 116), (132, 130), (115, 124), (98, 130)]), c=p, lw=2.3)
    for x, y, r in ((62, 88, -30), (92, 62, -10), (138, 62, 10), (168, 88, 30)): A.fill(ell(x, y, 13, 16, r), c=p, lw=2.2)
    return A


def teddy():
    A = P(230, 240, 73); A.ground(115, 224, 82, 10); c = '#e2b98c'; l = '#fbeacd'
    for s in (-1, 1): A.fill(ell(115 + s * 46, 42, 20), c=c, lw=2.7); A.fill(ell(115 + s * 46, 43, 10), c=l, lw=1.8)
    for s in (-1, 1): A.fill(ell(115 + s * 62, 146, 18, 34, s * -28), c=c, lw=2.7)
    A.fill(ell(115, 168, 54, 52), c=c, lw=3); A.fill(ell(115, 174, 32, 32), c=l, lw=2, tex=.6)
    for s in (-1, 1): A.fill(ell(115 + s * 46, 204, 27, 23), c=c, lw=2.8); A.fill(ell(115 + s * 48, 205, 14, 12), c=l, lw=1.9)
    A.fill(ell(115, 78, 60, 52), c=c, lw=3.1); A.fill(ell(115, 98, 25, 19), c=l, lw=2); A.fill(ell(115, 89, 8, 6), c='#6b5560', line=False); A.line([(115, 95), (115, 100)], [(104, 99), (109, 105), (115, 101), (121, 105), (126, 99)], c='#6b5560', w=2.4)
    for s in (-1, 1): A.fill(ell(115 + s * 27, 76, 5, 6.6), c='#4b4a62', line=False, wob=0); A.shine(113 + s * 27, 73, 1.8, 2); A.flat(ell(115 + s * 42, 93, 9, 6), c='#f9a9ab', op=.65, soft=1.5)
    A.fill(path([(115, 134), (88, 120), (82, 146), (115, 138), (148, 146), (142, 120)]), c=BLUE, lw=2.4); A.fill(ell(115, 134, 9), c=BLUE, lw=2.1)
    return A


def toybox():
    A = P(270, 230, 74); A.ground(135, 214, 104, 11)
    ball(A, 82, 78, 32, BLUE); A.fill(star(82, 78, 14, .5), c='#fffaf2', lw=1.7); A.line([(176, 96), (200, 30)], c=line_of(OAK), w=10); A.line([(176, 96), (200, 30)], c=OAK, w=6); A.fill(ell(203, 26, 15), c=RED, lw=2.4)
    A.fill(path([(120, 100, 1), (116, 44), (128, 22), (142, 22), (152, 44), (150, 100, 1)]), c=YEL, lw=2.7); face(A, 134, 52, .8); A.fill(path([(116, 36), (134, 14), (154, 36), (134, 30)]), c=GRN, lw=2.2)
    m = A.fill(box(28, 92, 242, 210, 12), c='#cbe2c6', lw=3.1, ang=0); A.fill(box(18, 80, 252, 106, 9), c=OAK, lw=2.9, ang=0)
    for i, (x, q) in enumerate(((72, RED), (114, YEL), (156, BLUE), (198, PINK))): A.fill(turn(box(x - 17, 134, x + 17, 168, 6), x, 151, [-6, 5, -4, 7][i]), c=q, lw=2.2); note(A, x - 5, 162, .5, c='#fffaf2', lw=1.2)
    A.line([(44, 188), (135, 191), (226, 188)], c=line_of('#cbe2c6'), w=2, op=.6, clip=m)
    return A


def gramophone():
    A = P(270, 300, 75); A.ground(125, 284, 98, 11)
    m = A.fill(path([(116, 166), (128, 118), (106, 98), (72, 34, 1), (118, 14), (184, 22), (236, 66), (248, 116, 1), (190, 116), (160, 132), (150, 170)]), c=YEL, lw=3)
    for a in ((94, 42, 136, 112), (138, 26, 146, 110), (196, 44, 154, 112), (230, 88, 160, 120)): A.line([(a[0], a[1]), ((a[0] + a[2]) / 2 + 3, (a[1] + a[3]) / 2), (a[2], a[3])], c=line_of(YEL), w=2.4, op=.55, clip=m)
    A.fill(turn(ell(162, 64, 90, 26), 162, 64, 28), c='#f3bd62', lw=2.7)
    A.fill(ell(125, 188, 74, 18), c='#6e78a6', lw=2.7); A.line([(74, 188), (125, 200), (176, 188)], c='#a9b3dc', w=2, op=.8); A.fill(ell(125, 186, 20, 6), c=RED, lw=1.8)
    A.fill(box(36, 200, 214, 274, 10), c='#c98f68', lw=3.1, ang=0); A.fill(box(24, 264, 226, 284, 7), c='#c98f68', lw=2.8, ang=0); A.fill(heart(125, 236, 15), c=CREAM, lw=2.1)
    A.line([(214, 232), (240, 232), (240, 212)], c='#8a6a52', w=5, taper=.1, smooth=False); A.fill(ell(240, 208, 7), c=RED, lw=1.8)
    return A


def yarn():
    A = P(250, 190, 76); A.ground(125, 174, 96, 10)
    for x, y, r, c in ((84, 74, 34, RED), (160, 72, 36, BLUE), (122, 52, 32, YEL)):
        m = A.fill(ell(x, y, r), c=c, lw=2.7); A.line(*[[(x - r, y - r * .5 + k * 11), (x, y - r * .1 + k * 11), (x + r, y - r * .6 + k * 11)] for k in range(-1, 4)], c=line_of(c), w=1.9, op=.55, clip=m)
    A.line([(186, 66), (228, 14)], [(190, 78), (238, 34)], c=line_of(OAK), w=8); A.line([(186, 66), (228, 14)], [(190, 78), (238, 34)], c=OAK, w=5)
    m = A.fill(path([(26, 88, 1), (224, 88, 1), (206, 160), (190, 172, 1), (60, 172, 1), (44, 160)]), c=OAK, lw=3)
    for r in range(4): A.line(*[[(24 + i * 26 + (r % 2) * 13, 104 + r * 18), (36 + i * 26 + (r % 2) * 13, 98 + r * 18), (48 + i * 26 + (r % 2) * 13, 104 + r * 18)] for i in range(8)], c=line_of(OAK), w=2.2, op=.6, clip=m)
    A.fill(box(18, 78, 232, 98, 9), c='#e8c49a', lw=2.8, ang=0); A.line([(60, 172), (30, 178), (12, 170), (4, 180)], c=RED, w=4)
    return A


def fishbowl():
    A = P(230, 230, 77); A.ground(115, 214, 76, 10); A.fill(ell(115, 206, 60, 10), c=OAK, lw=2.6)
    b = path([(70, 46, 1), (32, 80), (22, 126), (44, 178), (80, 202), (150, 202), (186, 178), (208, 126), (198, 80), (160, 46, 1)])
    m = A.fill(b, c='#e6f4fc', lw=2.9, tex=.4); A.fill(path([(24, 96, 1), (70, 90), (115, 98), (160, 90), (206, 96, 1), (208, 126), (186, 178), (150, 202), (80, 202), (44, 178), (22, 126)]), c='#a9d8f3', line=False, op=.85, clip=m)
    for x in (64, 90, 118, 146, 168): A.fill(ell(x, 194, 13, 8), c=['#fff3dc', PINK, BLUE][x % 3], lw=1.6, clip=m)
    for x, s in ((62, 1), (172, -1)): A.line([(x, 188), (x + 8 * s, 158), (x - 4 * s, 134), (x + 6 * s, 112)], c='#7fc08c', w=6, clip=m)
    for x, y, s, c in ((104, 130, 1, '#f79a78'), (142, 158, -1, RED)):
        A.fill(path([(x - 20 * s, y, 1), (x - 42 * s, y - 14), (x - 36 * s, y), (x - 42 * s, y + 14)]), c=mix(c, '#ffffff', .25), lw=2); A.fill(ell(x, y, 24, 15), c=c, lw=2.4); A.fill(ell(x + 13 * s, y - 3, 2.6, 3.2), c=INK, line=False, wob=0); A.flat(ell(x + 12 * s, y + 5, 4, 2.6), c='#ffffff', op=.6)
    for x, y, r in ((130, 112, 5), (138, 100, 3.5), (84, 108, 4)): A.fill(ell(x, y, r), c='#ffffff', lw=1.3, op=.8)
    A.fill(ell(115, 46, 47, 9), c='#f4fbff', lw=2.4); A.shine(52, 116, 7, 26, 14, .75)
    return A


def books():
    A = P(230, 190, 78); A.ground(115, 174, 88, 10)
    for y, x0, x1, c, r in ((140, 26, 204, BLUE, 0), (108, 38, 192, YEL, 1), (78, 30, 180, RED, -1.5), (52, 48, 188, GRN, 1.5)):
        A.fill(turn(box(x0, y, x1, y + 32, 6), 115, y + 16, r), c=c, lw=2.8, ang=0); A.fill(turn(box(x0 + 16, y + 7, x1 + 3, y + 25, 3), 115, y + 16, r), c='#fffaf0', lw=2, tex=.4); A.line([(x0 + 22, y + 14), (x1 - 4, y + 14)], [(x0 + 22, y + 19), (x1 - 4, y + 19)], c='#cfc7bb', w=1.3)
    A.fill(path([(92, 50, 1), (90, 22), (116, 18), (142, 22), (140, 50, 1)]), c='#fffaf2', lw=2.5); A.line([(142, 28), (158, 30), (154, 44), (140, 44)], c='#7183a8', w=4); A.fill(ell(116, 22, 23, 5), c='#d9a578', lw=1.8); note(A, 113, 44, .5, lw=1.3)
    return A


def mikan():
    A = P(230, 170, 79); A.ground(115, 154, 82, 9)
    for x, y in ((66, 84), (115, 88), (164, 84), (90, 58), (140, 58), (115, 38)): A.fill(ell(x, y, 27, 24), c='#ffb765', lw=2.7); A.fill(petal(x, y - 20, 18, 10, -30), c=LEAF, lw=1.6); A.flat(ell(x - 8, y - 7, 5, 3.6, -30), c='#ffffff', op=.55)
    m = A.fill(path([(26, 92, 1), (204, 92, 1), (188, 140), (170, 154, 1), (60, 154, 1), (42, 140)]), c=OAK, lw=3)
    for r in range(3): A.line(*[[(24 + i * 26 + (r % 2) * 13, 108 + r * 17), (36 + i * 26 + (r % 2) * 13, 102 + r * 17), (48 + i * 26 + (r % 2) * 13, 108 + r * 17)] for i in range(7)], c=line_of(OAK), w=2.2, op=.6, clip=m)
    A.fill(box(18, 84, 212, 100, 8), c='#e8c49a', lw=2.7, ang=0)
    return A


def fan():
    A = P(220, 260, 80); A.ground(110, 244, 66, 9); c = '#bfe0ea'
    A.fill(box(98, 160, 122, 226, 6), c='#fffaf2', lw=2.7); A.fill(path([(48, 244, 1), (54, 226), (110, 216), (166, 226), (172, 244, 1)]), c='#fffaf2', lw=2.8)
    for i, q in enumerate((RED, BLUE, YEL)): A.fill(ell(90 + i * 20, 234, 6, 4), c=q, lw=1.5)
    A.fill(ell(110, 98, 86), c='#f6fbfd', lw=3, tex=.4)
    for a in (-90, 30, 150): A.fill(petal(110, 98, 76, 66, a), c=c, lw=2.4)
    for r in (62, 40): A.contour(ell(110, 98, r), '#a9bdd4', 1.6)
    A.line(*[[(110 + 20 * math.cos(a), 98 + 20 * math.sin(a)), (110 + 84 * math.cos(a), 98 + 84 * math.sin(a))] for a in np.linspace(0, 6.28, 17)[:-1]], c='#a9bdd4', w=1.8, taper=.1)
    A.fill(ell(110, 98, 19), c='#fffaf2', lw=2.5); A.fill(heart(110, 99, 8), c=RED, lw=1.4)
    return A


def butabuta():
    """蚊やりぶた"""
    A = P(240, 210, 81); A.ground(120, 194, 82, 10); c = '#fbe9e2'
    A.line([(148, 60), (156, 40), (146, 24), (156, 8)], c='#c4c9dd', w=4, op=.8)
    for x in (70, 100, 146, 172): A.fill(box(x - 11, 160, x + 11, 194, 7), c=c, lw=2.6)
    A.fill(path([(140, 74, 1), (150, 34, 1), (112, 58, 1)]), c=PINK, lw=2.5)
    A.fill(ell(132, 118, 80, 62), c=c, lw=3.1); A.fill(path([(74, 88, 1), (74, 44, 1), (114, 70), (100, 82)]), c=PINK, lw=2.5); A.line([(208, 104), (224, 96), (218, 84), (210, 92), (222, 104)], c=line_of(PINK), w=4)
    A.fill(ell(60, 116, 28, 26), c=PINK, lw=2.8); A.fill(ell(60, 116, 14, 13), c='#8a6d78', lw=2)
    A.fill(ell(104, 92, 4, 5.4), c=INK, line=False, wob=0); A.flat(ell(116, 110, 9, 6), c='#f9a9ab', op=.7, soft=1.5)
    for x, y in ((150, 92), (176, 122), (142, 138)): flower(A, x, y, 9, '#a9c9ee', mid=YEL, lw=1.5)
    return A


def susuki():
    A = P(230, 290, 82); A.ground(115, 274, 74, 9)
    for x, y, b in ((52, 40, -20), (92, 14, -6), (136, 20, 7), (174, 48, 18)):
        A.line([(115, 180), (115 + (x - 115) * .4, 110), (x, y + 20)], c='#b8a868', w=4)
        q = A.fill(turn(path([(x, y - 14), (x + 11, y + 10), (x + 14, y + 44), (x + 6, y + 80), (x, y + 92), (x - 6, y + 80), (x - 14, y + 44), (x - 11, y + 10)]), x, y + 92, b * 1.3), c='#f0dcae', lw=2.2, tex=1.2)
    for x, y, s in ((82, 128, -1), (150, 124, 1)): leaf(A, 115, 184, 80, 13, -90 + s * 34, '#a9c98a', 1.8)
    A.fill(path([(74, 176, 1), (156, 176, 1), (168, 214), (150, 270, 1), (80, 270, 1), (62, 214)]), c='#a9bfe4', lw=3); A.fill(ell(115, 220, 22), c='#ffedb4', lw=2.2); A.fill(ell(115, 176, 42, 8), c='#8fa8d4', lw=2.3)
    for s in (-1, 1): A.fill(ell(115 + s * 6, 212, 3, 8, s * 14), c='#fffaf2', lw=1.3)
    A.fill(ell(115, 224, 9, 7.5), c='#fffaf2', lw=1.5)
    return A


# ---------- かべの物 ----------
def frame(A, x0, y0, x1, y1, c=OAK, inner=WHITE, k=14):
    A.flat(box(x0 + 4, y0 + 8, x1 + 6, y1 + 10, 8), c='#6b6a90', op=.18, soft=4)
    A.fill(box(x0, y0, x1, y1, 7), c=c, lw=2.9); return A.fill(box(x0 + k, y0 + k, x1 - k, y1 - k, 3), c=inner, lw=2.1, tex=.6)


def notepic():
    A = P(180, 210, 91); m = frame(A, 12, 10, 164, 194, OAK, '#e4f1fb')
    for i in range(5): A.line([(28, 84 + i * 11), (88, 80 + i * 11), (150, 85 + i * 11)], c='#a9bfdc', w=1.7, clip=m, taper=.1)
    note(A, 78, 122, 1.7, lw=2.4); A.fill(star(52, 48, 9), c=YEL, lw=1.6); A.fill(star(128, 166, 8), c=PINK, lw=1.6)
    return A


def cuckoo():
    A = P(180, 270, 92); c = '#c98f68'
    A.line([(66, 158), (66, 232)], [(112, 158), (112, 210)], c='#b08a4a', w=3, taper=.1)
    for x, y in ((66, 236), (112, 214)): A.fill(path([(x, y - 10), (x + 9, y), (x + 6, y + 24), (x, y + 28), (x - 6, y + 24), (x - 9, y)]), c='#b98f70', lw=2.2)
    A.fill(box(34, 66, 146, 160, 7), c=c, lw=3); A.fill(path([(90, 8, 1), (168, 72, 1), (156, 88, 1), (90, 36, 1), (24, 88, 1), (12, 72, 1)]), c=RED, lw=3)
    A.fill(path([(72, 88, 1), (72, 66), (90, 52), (108, 66), (108, 88, 1)]), c='#8a6d66', lw=2.2); A.fill(ell(90, 76, 13, 12), c=BLUE, lw=2); A.fill(path([(98, 74, 1), (112, 78, 1), (98, 82, 1)]), c=YEL, lw=1.6); A.fill(ell(93, 73, 2, 2.6), c=INK, line=False, wob=0)
    A.fill(ell(90, 122, 29), c='#fffaf0', lw=2.5, tex=.4); A.line([(90, 122), (90, 104)], [(90, 122), (103, 128)], c=INK, w=3.4, taper=.2)
    for k in range(4): a = k * math.pi / 2; A.flat(ell(90 + 23 * math.cos(a), 122 + 23 * math.sin(a), 2.2), c=INK, wob=0)
    for s in (-1, 1): leaf(A, 90 + s * 20, 160, 34, 16, 90 - s * 62, LEAF, 1.8)
    return A


def mirror():
    A = P(180, 210, 93); A.flat(ell(94, 112, 74, 88), c='#6b6a90', op=.16, soft=4); A.fill(ell(90, 104, 74, 90), c='#ffdf9a', lw=3); m = A.fill(ell(90, 104, 57, 73), c='#dcecf8', lw=2.2, tex=.5)
    A.line([(56, 112), (96, 58)], [(72, 132), (122, 66)], c='#ffffff', w=8, op=.85, clip=m)
    for k in range(3): flower(A, 62 + k * 28, 22 - (k == 1) * 6, 8, [PINK, '#fffaf2', BLUE][k], lw=1.6)
    leaf(A, 48, 26, 26, 13, 150, LEAF, 1.7); leaf(A, 132, 26, 26, 13, 30, LEAF, 1.7)
    return A


def wreath(kind):
    A = P(200, 210, 94 + len(kind)); g = np.random.default_rng(4); 
    cs = {'xmas': ['#8fcaa0', '#7fbd93'], 'spring': ['#a9d69c', '#c2e2ad']}[kind]
    for r in (70, 50):
        for i in range(20):
            a = 2 * math.pi * i / 20 + r; leaf(A, 100 + r * .95 * math.cos(a), 106 + r * .95 * math.sin(a), 30, 15, math.degrees(a) + 62 + g.uniform(-20, 20), cs[i % 2], 1.8)
    for i in range(8):
        a = 2 * math.pi * i / 8 + .35; x, y = 100 + 60 * math.cos(a), 106 + 60 * math.sin(a)
        if kind == 'xmas': ball(A, x, y, 8, [RED, YEL, '#fffaf2'][i % 3])
        else: blossom(A, x, y, 14, ['#fff0f4', '#fac6d6', '#fff1b8'][i % 3], 1.7)
    q = RED if kind == 'xmas' else BLUE
    for s in (-1, 1): A.fill(path([(100, 170, 1), (100 + s * 14, 206, 1), (100 + s * 30, 200, 1)]), c=q, lw=2.1); A.fill(path([(100, 166, 1), (100 + s * 20, 146), (100 + s * 42, 152), (100 + s * 40, 178), (100 + s * 20, 182)]), c=q, lw=2.4)
    A.fill(ell(100, 166, 9), c=q, lw=2.2)
    return A


def shimenawa():
    A = P(210, 220, 97); c = '#ead39a'
    for a in range(0, 360, 20):
        r = math.radians(a); A.fill(ell(105 + 54 * math.cos(r), 84 + 54 * math.sin(r), 25, 14, a + 40), c=c, lw=2.1, wob=.4)
    for s in (-1, 0, 1): A.line(*[[(105 + s * 20 + k * 4, 140), (105 + s * 34 + k * 5, 176), (105 + s * 44 + k * 6, 204)] for k in (-1, 0, 1)], c=line_of(c), w=5); A.line(*[[(105 + s * 20 + k * 4, 140), (105 + s * 34 + k * 5, 176), (105 + s * 44 + k * 6, 204)] for k in (-1, 0, 1)], c=c, w=3)
    for s in (-1, 1): A.fill(poly([(105 + s * 34, 136), (105 + s * 56, 140), (105 + s * 50, 160), (105 + s * 66, 164), (105 + s * 58, 188), (105 + s * 40, 180), (105 + s * 46, 164), (105 + s * 30, 158)], 2), c='#ffffff', lw=2)
    for a in (-120, -150, -30, -60): leaf(A, 105, 132, 44, 15, a, '#8fc99a', 1.9)
    A.fill(ell(105, 134, 21, 19), c='#ffb765', lw=2.6); A.fill(petal(105, 118, 20, 11, -28), c=LEAF, lw=1.7)
    return A


# ---------- まど（ガラスはすける。うしろの空が見える） ----------
def hole(A, m, op=.86):
    """ガラスの所をすかす"""
    f = 1 - m * op; A.c *= f[..., None]; A.a *= f


def glare(A, m, *ls):
    A.line(*ls, c='#ffffff', w=9, op=.5, clip=m)


def win_wood():
    A = P(280, 270, 101); A.fill(box(26, 16, 254, 236, 9), c=OAK, lw=3); m = A.fill(box(44, 34, 236, 220, 4), c='#dff0fa', lw=False or 2.3, tex=.4); hole(A, m)
    glare(A, m, [(66, 96), (108, 48)], [(156, 200), (214, 132)])
    A.fill(box(133, 32, 147, 222, 3), c=OAK, lw=2.4, ang=90); A.fill(box(42, 120, 238, 134, 3), c=OAK, lw=2.4, ang=0); A.fill(box(10, 228, 270, 252, 7), c=OAK, lw=2.9, ang=0)
    A.contour(box(44, 34, 236, 220, 4), line_of(OAK), 2.3)
    return A


def win_lace():
    A = P(340, 290, 102); A.fill(box(56, 30, 284, 244, 9), c='#fffaf0', lw=3); m = A.fill(box(72, 46, 268, 230, 4), c='#dff0fa', lw=2.2, tex=.4); hole(A, m); glare(A, m, [(120, 116), (160, 66)], [(190, 210), (236, 150)])
    A.fill(box(164, 44, 176, 232, 3), c='#fffaf0', lw=2.2); A.contour(box(72, 46, 268, 230, 4), line_of('#fffaf0'), 2.2); A.fill(box(40, 238, 300, 260, 7), c='#fffaf0', lw=2.8, ang=0)
    for s in (-1, 1):
        X = lambda v: 170 + s * v
        q = A.fill(path([(X(4), 26, 1), (X(60), 24), (X(146), 26, 1), (X(150), 140), (X(152), 262, 1), (X(138), 268), (X(124), 260), (X(110), 268), (X(98), 262, 1), (X(108), 210), (X(92), 170), (X(44), 110)]), c='#f9dfe6', lw=2.8, ang=80)
        A.line([(X(100), 34), (X(118), 110), (X(120), 164)], [(X(128), 34), (X(136), 130), (X(134), 164)], [(X(60), 34), (X(92), 100), (X(112), 160)], c=line_of('#f9dfe6'), w=2, op=.45, clip=q)
        A.fill(turn(box(X(120) - 28, 164, X(120) + 28, 180, 7), X(120), 172, s * -8), c=YEL, lw=2.2)
    A.fill(box(12, 12, 328, 26, 7), c=OAK, lw=2.7, ang=0)
    for x in (12, 328): A.fill(ell(x, 19, 10), c=YEL, lw=2.2)
    return A


def win_round():
    A = P(300, 300, 103); A.fill(ell(150, 140, 124), c='#e3a183', lw=3.1); m = A.fill(ell(150, 140, 100), c='#dff0fa', lw=2.4, tex=.4); hole(A, m); glare(A, m, [(84, 128), (132, 70)], [(150, 214), (214, 144)])
    A.fill(box(143, 40, 157, 240, 3), c='#e3a183', lw=2.4); A.fill(box(50, 133, 250, 147, 3), c='#e3a183', lw=2.4, ang=0); A.contour(ell(150, 140, 100), line_of('#e3a183'), 2.4)
    A.fill(path([(48, 242, 1), (252, 242, 1), (240, 286, 1), (60, 286, 1)]), c=OAK, lw=2.8, ang=0)
    for i in range(8): A.fill(ell(62 + i * 25, 240, 17, 13), c=LEAF, lw=1.9)
    for i in range(8): flower(A, 62 + i * 25, 230 - (i % 2) * 8, 8, [PINK, '#fffaf2', YEL][i % 3], mid='#f7c65a', lw=1.5)
    return A


def win_stained():
    A = P(270, 330, 104); o = lambda k: path([(22 + k, 304 - k, 1), (22 + k, 120), (56 + k * .7, 56 + k * .5), (135, 14 + k), (214 - k * .7, 56 + k * .5), (248 - k, 120), (248 - k, 304 - k, 1)])
    A.fill(o(0), c='#9aa6cc', lw=3.1); m = A.fill(o(17), c='#cfe6f8', lw=2.3, tex=.6)
    cs = ['#f8b4c6', '#ffe08c', '#a9d8b0', '#9cc6f2', '#c9b8f0', '#f8bd8c']
    for i in range(12):
        a0, a1 = math.radians(i * 30 - 90), math.radians(i * 30 - 60); R = 260
        A.fill(poly([(135, 158), (135 + R * math.cos(a0), 158 + R * math.sin(a0)), (135 + R * math.cos(a1), 158 + R * math.sin(a1))], 1), c=cs[i % 6], lw=2.4, line='#7c88b4', clip=m, tex=.9)
    A.fill(ell(135, 158, 62), c='#fff3c8', line='#7c88b4', lw=2.8); note(A, 118, 186, 1.9, c='#8fa4e0', lw=2.4); hole(A, m, .22)
    A.contour(o(17), '#7c88b4', 2.6); A.fill(box(8, 296, 262, 320, 7), c='#9aa6cc', lw=2.8, ang=0)
    return A


# ---------- じゅうたん（ななめ上から見た形） ----------
def rug(c, rim, deco, w=640, h=190):
    A = P(w, h, 111); cx, cy = w / 2, h / 2 - 3
    A.flat(ell(cx, cy + 9, cx - 14, cy - 8), c='#4b5c7c', op=.22, soft=4); A.fill(ell(cx, cy, cx - 12, cy - 12), c=rim, lw=2.9, ang=0); m = A.fill(ell(cx, cy, cx - 40, cy - 25), c=c, lw=2.1, ang=0); deco(A, m, cx, cy); return A


def flatten(p, cx, cy, k=.36): p = np.asarray(p, 'f8').copy(); p[:, 1] = cy + (p[:, 1] - cy) * k; return p


def rug_blue(): return rug('#b9d7f6', '#fffaf2', lambda A, m, x, y: [A.contour(ell(x, y, r, r * .27), '#8fb4e4', 2.6) for r in (222, 150, 80)])


def rug_paw():
    def d(A, m, x, y):
        A.fill(flatten(path([(x - 74, y + 54), (x - 50, y - 6), (x, y - 34), (x + 50, y - 6), (x + 74, y + 54), (x + 34, y + 80), (x, y + 66), (x - 34, y + 80)]), x, y), c='#fffaf2', lw=2.2)
        for dx, dy in ((-110, -30), (-44, -104), (44, -104), (110, -30)): A.fill(flatten(ell(x + dx, y + dy, 34, 42), x, y), c='#fffaf2', lw=2.1)
        for s in (-1, 1): paw(A, x + s * 200, y + 2, 1.3, '#fffaf2', .9)
    return rug('#f9c3cf', '#fffaf2', d)


def rug_flower():
    def d(A, m, x, y):
        for i in range(12):
            a = i * math.pi / 6; flower(A, x + 212 * math.cos(a), y + 50 * math.sin(a), 8, [RED, YEL, BLUE][i % 3], lw=1.5)
        for i in range(8):
            a = i * math.pi / 4; A.fill(flatten(petal(x, y, 112, 74, math.degrees(a)), x, y, .4), c=['#fbd3dc', '#fff0c0'][i % 2], lw=2)
        A.fill(ell(x, y, 34, 13), c=YEL, lw=2.1)
    return rug('#cfe7c4', '#fffaf2', d)


def rug_piano():
    A = P(660, 180, 114); q = lambda x, t: (330 + (x - 330) * (.80 + .20 * t), 18 + 132 * t)
    A.flat(poly([q(10, 0), q(650, 0), (650, 160), (10, 160)], 6), c='#4b5c7c', op=.22, soft=4)
    A.fill(poly([q(12, 0), q(648, 0), q(648, 1), q(12, 1)], 6), c=NAVY, lw=2.9, ang=0); n = 14
    for i in range(n): x0, x1 = 26 + i * 608 / n, 26 + (i + 1) * 608 / n; A.fill(poly([q(x0, .08), q(x1, .08), q(x1, .92), q(x0, .92)], 3), c='#fffdf6', lw=1.9, tex=.5)
    for i in range(1, n):
        if i % 7 not in (3, 0): x = 26 + i * 608 / n; A.fill(poly([q(x - 12, .08), q(x + 12, .08), q(x + 12, .56), q(x - 12, .56)], 3), c='#66739f', lw=1.8)
    return A


# ---------- 上からつるす物 ----------
def pendant():
    A = P(200, 190, 121); A.line([(100, -4), (100, 66)], c='#8a6a52', w=4, taper=.05); A.glow(100, 146, 56, op=.6); A.fill(ell(100, 142, 18, 17), c='#fff1b8', lw=2.2)
    A.fill(path([(84, 66, 1), (116, 66, 1), (150, 96), (170, 140, 1), (100, 148), (30, 140, 1), (50, 96)]), c=GRN, lw=3); A.fill(box(82, 56, 118, 72, 5), c=YEL, lw=2.3); A.shine(66, 106, 7, 18, 30, .55)
    return A


def garland():
    A = P(760, 130, 122); s = lambda t: (t * 760, 8 + 250 * t * (1 - t)); A.line([s(t) for t in np.linspace(0, 1, 9)], c='#8a7a9a', w=3, taper=.05)
    cs = [RED, ORG, YEL, GRN, BLUE, '#a9b4ee', PUR]
    for i in range(11):
        x, y = s((i + .7) / 11.4); c = cs[i % 7]; m = A.fill(path([(x - 26, y - 1, 1), (x + 26, y - 1, 1), (x, y + 52, 1)]), c=c, lw=2.5)
        if i % 2 == 0: A.fill(heart(x, y + 16, 7), c='#fffaf2', line=False)
        else: A.fill(ell(x, y + 15, 6), c='#fffaf2', line=False)
    return A


def chandelier():
    A = P(330, 240, 123); A.line([(165, -4), (165, 70)], c='#c9973e', w=5, taper=.05); c = '#ffdf9a'
    for s in (-1, 1):
        for r, y in ((122, 128), (62, 142)): A.line([(165, 172), (165 + s * r * .6, 190 - (r == 62) * 6), (165 + s * r, y)], c=line_of(c), w=9, taper=.1); A.line([(165, 172), (165 + s * r * .6, 190 - (r == 62) * 6), (165 + s * r, y)], c=c, w=5.6, taper=.1)
    A.fill(path([(152, 64, 1), (178, 64, 1), (184, 100), (174, 130), (190, 168), (165, 194), (140, 168), (156, 130), (146, 100)]), c=c, lw=2.8)
    for x, y in ((43, 128), (103, 142), (227, 142), (287, 128)):
        A.glow(x, y - 44, 34, op=.7); A.fill(box(x - 8, y - 32, x + 8, y - 2, 3), c='#fffaf2', lw=2); A.fill(path([(x, y - 58, 1), (x + 8, y - 42), (x, y - 33), (x - 8, y - 42)]), c='#ffd06a', lw=1.8); A.fill(ell(x, y, 17, 6), c=c, lw=2.2)
        A.fill(path([(x, y + 10, 1), (x + 6, y + 24), (x, y + 32), (x - 6, y + 24)]), c='#cfe9f8', lw=1.7)
    A.fill(path([(165, 196, 1), (174, 214), (165, 228), (156, 214)]), c='#cfe9f8', lw=2)
    return A


def mobile():
    A = P(300, 250, 124); A.line([(150, -4), (150, 40)], [(34, 54), (150, 38), (266, 54)], c='#a78a66', w=5, taper=.05)
    for x, y in ((40, 128), (96, 166), (150, 112), (204, 170), (260, 132)): A.line([(x, 46), (x, y)], c='#a9b5d0', w=2.2, taper=.05)
    A.fill(star(40, 146, 25, .5), c=YEL, lw=2.5); A.fill(cloudy(96, 180, 32, 20, 7, .15, 3, flat=.6), c='#f7faff', sh='#cddcf4', lw=2.3)
    A.fill(path([(172, 104, 1), (138, 104), (118, 134), (132, 166), (168, 174, 1), (148, 154), (148, 124)]), c='#ffedb4', lw=2.6); A.fill(star(204, 188, 22, .5), c=PINK, lw=2.4); A.fill(star(260, 150, 24, .5), c=BLUE, lw=2.4)
    return A


def teruteru():
    A = P(340, 160, 125); A.line([(-4, 10), (170, 30), (344, 10)], c='#a78a66', w=3.4, taper=.05)
    for x, y, q in ((70, 62, BLUE), (170, 72, PINK), (270, 62, YEL)):
        A.line([(x, y - 44), (x, y - 20)], c='#a9b5d0', w=2.4, taper=.05); A.fill(path([(x - 10, y + 18, 1), (x + 10, y + 18, 1), (x + 34, y + 66, 1), (x + 18, y + 62), (x + 6, y + 70), (x - 8, y + 62), (x - 20, y + 70), (x - 34, y + 64, 1)]), c='#fffdf8', lw=2.5)
        A.fill(ell(x, y, 27, 25), c='#fffdf8', lw=2.6); face(A, x, y + 1, .95); A.fill(box(x - 16, y + 20, x + 16, y + 29, 4), c=q, lw=2)
    return A


def ghosts():
    A = P(760, 140, 126); s = lambda t: (t * 760, 8 + 230 * t * (1 - t)); A.line([s(t) for t in np.linspace(0, 1, 9)], c='#8a7a9a', w=3, taper=.05)
    for i in range(7):
        x, y = s((i + .7) / 7.4)
        if i % 2: pumpkin(A, x, y + 32, 27)
        else:
            A.fill(path([(x - 28, y + 66, 1), (x - 27, y + 26), (x, y + 2), (x + 27, y + 26), (x + 28, y + 66, 1), (x + 18, y + 58), (x + 9, y + 67), (x, y + 58), (x - 9, y + 67), (x - 18, y + 58)]), c='#fbfaff', sh='#d5d2f0', lw=2.5); face(A, x, y + 30, .95)
    return A


BIG = {'bed-wood': bed_wood, 'bed-flower': bed_flower, 'bed-cloud': bed_cloud, 'sofa': sofa, 'upright': upright, 'grandwhite': grandwhite, 'teatable': table, 'kotatsu': kotatsu}
TALL = {'bookshelf': bookshelf, 'plant': plant, 'floorlamp': floorlamp, 'dresser': dresser, 'pendulum': pendulum, 'roomtree': roomtree}
SMALL = {'stool': stool, 'cushion': cushion, 'teddy': teddy, 'toybox': toybox, 'gramophone': gramophone, 'yarn': yarn, 'fishbowl': fishbowl, 'books': books, 'mikan': mikan, 'fan': fan, 'kayaributa': butabuta, 'susuki': susuki}
ART = {'notepic': notepic, 'cuckoo': cuckoo, 'mirror': mirror, 'wreath-xmas': lambda: wreath('xmas'), 'wreath-spring': lambda: wreath('spring'), 'shimenawa': shimenawa}
WIN = {'win-wood': win_wood, 'win-lace': win_lace, 'win-round': win_round, 'win-stained': win_stained}
RUG = {'rug-blue': rug_blue, 'rug-paw': rug_paw, 'rug-flower': rug_flower, 'rug-piano': rug_piano}
HANG = {'pendant': pendant, 'garland': garland, 'chandelier': chandelier, 'mobile': mobile, 'teruteru': teruteru, 'ghosts': ghosts}
ALL = {**BIG, **TALL, **SMALL, **ART, **WIN, **RUG, **HANG}


def draw(name): return ALL[name]()


if __name__ == '__main__':
    from room_out import save
    save([(n, draw, n) for n in (sys.argv[1:] or ALL)])
