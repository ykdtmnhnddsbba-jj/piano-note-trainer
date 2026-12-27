"""小さなお客さんの描き直し。python3 animals.py 出力フォルダ [名前…] [--final]"""
import sys, os, time
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from furkit import *

CREAM = ('#fdf3de', '#e6cfae', '#fffaf0')
EYE_BR = ('#33201c', '#8a5a44', '#c99372'); EYE_NV = ('#252a40', '#56648c', '#93a5cb')


def pawtoes(A, x, y, gap, L, c):
    for s in (-1, 1): A.stroke(bez((x + s * gap, y), (x + s * gap * 1.25, y - L * .5), (x + s * gap * .9, y - L)), c=c, w=A.lw * .85, taper=(0, .4))


def risu(S):
    A = Paper(11, S, 5.6); cx = 470; LN = '#744530'
    F = ('#efb27c', '#d18650', '#f9cfa0'); D = ('#c97a48', '#a85f36', '#dc9561')
    # しっぽ：大きくふくらんで、先がくるんと外へ
    t = path([(560, 846), (680, 892), (806, 860), (884, 764), (892, 650), (862, 560), (872, 486), (926, 462), (964, 408), (950, 316), (872, 250), (772, 252), (690, 316), (656, 420), (668, 540), (672, 660), (600, 750)])
    A.part(t, F, LN, [(866, 800, 3, 34, 36, -1), (892, 640, 3, 32, 36, -1), (962, 390, 2, 30, 34, -1), (850, 246, 4, 34, 38, -1), (700, 306, 2, 28, 34, -1)], (700, 940, -.2), R=62,
           patches=[(path([(650, 850), (752, 820), (806, 726), (800, 620), (770, 540), (776, 440), (834, 380), (910, 380), (930, 330), (870, 280), (780, 300), (722, 370), (712, 470), (726, 580), (724, 690), (680, 790)]), ('#fbe0b8', '#e9b985', '#fff0d4'), 14, 2.0, .8)])
    # 体
    b = path([(cx - 92, 560), (cx - 132, 680), (cx - 150, 790), (cx - 118, 880), (cx, 902), (cx + 118, 880), (cx + 150, 790), (cx + 132, 680), (cx + 92, 560)])
    cast = A.mask(ell(cx, 520, 250, 112), soft=14)
    A.part(b, F, LN, [(cx - 148, 760, 2, 20, 24, -1), (cx + 148, 760, 2, 20, 24, 1)], (cx, 480, .5), R=48, cast=cast,
           patches=[(path([(cx - 74, 590), (cx - 92, 720), (cx - 84, 830), (cx, 872), (cx + 84, 830), (cx + 92, 720), (cx + 74, 590)]), CREAM, 7, 1.5)])
    # 足
    for s in (-1, 1):
        x = cx + s * 84; f = path([(x - 62, 884), (x - 52, 846), (x, 832), (x + 52, 846), (x + 62, 884), (x + 40, 910), (x, 914), (x - 40, 910)])
        A.part(f, F, LN, (), (x, 800, .4), R=22); pawtoes(A, x, 911, 19, 30, LN)
    # どんぐり
    ax, ay = cx, 716
    A.part(path([(ax - 46, ay - 20), (ax - 44, ay + 24), (ax - 16, ay + 58), (ax, ay + 72, 1), (ax + 16, ay + 58), (ax + 44, ay + 24), (ax + 46, ay - 20)]), ('#d99a55', '#a96a34', '#f3c587'), '#6d4024', (), (ax, 500, 1), R=20, brush=.5)
    A.over(A.mask(ell(ax - 20, ay + 8, 7, 18, 12), soft=2), '#fff3da', .75)
    cap = path([(ax - 60, ay - 14), (ax - 48, ay - 48), (ax, ay - 64), (ax + 48, ay - 48), (ax + 60, ay - 14), (ax + 30, ay - 6), (ax, ay - 3), (ax - 30, ay - 6)])
    A.stroke(bez((ax, ay - 62), (ax + 2, ay - 76), (ax + 12, ay - 84)), c='#6d4024', w=12)
    cm = A.part(cap, ('#a8703f', '#7d4c2a', '#c58d57'), '#6d4024', (), (ax, 500, 1), R=16, brush=.5)
    A.stroke(*[bez((ax + d - 24, ay - 60), (ax + d, ay - 34), (ax + d + 26, ay - 6)) for d in (-40, -14, 12, 38)], *[bez((ax + d + 24, ay - 60), (ax + d, ay - 34), (ax + d - 26, ay - 6)) for d in (-40, -14, 12, 38)], c='#6d4024', w=2.4, op=.5, clip=cm)
    # うで
    for s in (-1, 1):
        q = [(cx - 118, 610), (cx - 142, 680), (cx - 116, 748), (cx - 62, 768), (cx - 26, 752), (cx - 24, 720), (cx - 52, 706), (cx - 76, 690), (cx - 72, 640), (cx - 84, 600)]
        q = path(q if s < 0 else mpts(q, cx)); A.part(q, F, LN, [(cx + s * 136, 700, 2, 18, 22, s)], (cx + s * 90, 520, .6), R=22, cast=cast)
        for k in (0, 1): A.stroke(bez((cx + s * (26 + k * 3), 730 + k * 14), (cx + s * 38, 728 + k * 14), (cx + s * 48, 731 + k * 13)), c=LN, w=A.lw * .7, taper=(0, .4))
    # 耳
    for s in (-1, 1):
        e = [(cx - 214, 330), (cx - 226, 220), (cx - 196, 118), (cx - 172, 104, 1), (cx - 112, 156), (cx - 66, 236)]
        i = [(cx - 192, 300), (cx - 198, 226), (cx - 180, 156), (cx - 138, 190), (cx - 108, 250)]
        f = (lambda q: q) if s < 0 else (lambda q: mpts(q, cx))
        A.part(path(f(e)), F, LN, [(cx + s * 180, 116, 3, 44, 20, -s)], (cx + s * 130, 330, -.3), R=26, patches=[(path(f([(cx - 230, 200), (cx - 200, 90), (cx - 150, 90), (cx - 128, 172), (cx - 180, 176)])), D, 12, 2)])
        im = A.part(path(f(i)), ('#fbd3b4', '#eaa584', '#ffe6d0'), LN, (), (cx + s * 130, 330, -.3), R=22, lw=3.6)
        for k in range(4):
            bx, by = cx + s * (104 + k * 17), 262 + k * 13; tx, ty = bx + s * 34, by - 46 + k * 10
            tf = np.vstack([bez((bx - s * 12, by + 4), (bx - s * 2, by - 26), (tx, ty)), bez((tx, ty), (bx + s * 14, by - 8), (bx + s * 16, by + 14))]); A.over(A.mask(tf), '#fff6e6'); A.stroke(tf, c=LN, w=2.6, taper=(.2, .2), op=.8)
    # 頭
    h = path([(cx, 178), (cx + 130, 204), (cx + 222, 300), (cx + 262, 420), (cx + 230, 520), (cx + 120, 582), (cx, 598), (cx - 120, 582), (cx - 230, 520), (cx - 262, 420), (cx - 222, 300), (cx - 130, 204)])
    st = lambda x, w, y1: path([(cx + x - w, 176), (cx + x - w * .8, 240), (cx + x * .8, y1), (cx + x + w * .8, 240), (cx + x + w, 176)])
    muz = path([(cx, 418), (cx + 70, 424), (cx + 150, 470), (cx + 262, 452), (cx + 280, 620), (cx - 280, 620), (cx - 262, 452), (cx - 150, 470), (cx - 70, 424)])
    hm = A.part(h, F, LN, [(cx + 10, 178, 4, 38, 30, 1), (cx - 258, 420, 3, 36, 32, -1), (cx + 258, 420, 3, 36, 32, 1), (cx - 226, 520, 2, 26, 28, -1), (cx + 226, 520, 2, 26, 28, 1)], (cx, 400, .12), R=70,
                patches=[(muz, CREAM, 10, 1.6), (st(0, 20, 316), D, 4, 1.4, .85), (st(-54, 15, 286), D, 4, 1.4, .85), (st(54, 15, 286), D, 4, 1.4, .85)])
    face(A, cx, 418, 118, 104, 116, hm, EYE_BR, LN, '#a8674a', teeth=True)
    return A


def face(A, cx, y, gap, ew, eh, clip, EY, LN, browc, teeth=False, nosec='#a55c48', mw=62, nw=44, chk=66, lid='#c07a4e', whiskers=True):
    A.wash(ell(cx, y + 6, 46, 26), '#e98a6c', .34, 14, clip)
    for i in range(5): A.stroke(bez((cx + (i - 2) * 13 - 7, y + 10), (cx + (i - 2) * 13, y + 2), (cx + (i - 2) * 13 + 8, y - 6)), c='#c26f52', w=2.1, op=.6, taper=(.4, .4))
    for s in (-1, 1):
        cheek(A, cx + s * (gap + 62), y + 78, chk, clip); eye(A, cx + s * gap, y, ew, eh, s, *EY, lid=lid); brow(A, cx + s * (gap - 8), y - eh * .5 - 44, 40, s, browc, 8)
    nose(A, cx, y + 52, nw, nw * .62, nosec, LN); mouth(A, cx, y + 52 + nw * .31, mw, LN, teeth=teeth)
    if whiskers: whisk(A, cx, gap + 96, y + 78, 70, LN)


def beak(A, x, y, w, c, line, open_=True, k=1.0):
    """正面から見た、小さくひらいたくちばし"""
    if open_:
        p = path([(x - w * .40, y + 2), (x - w * .30, y + w * .50 * k), (x, y + w * .74 * k), (x + w * .30, y + w * .50 * k), (x + w * .40, y + 2)]); m = A.mask(p); A.over(m, '#b4545a'); A.over(A.mask(ell(x, y + w * .66 * k, w * .24, w * .26 * k), soft=.6) * m, '#f2a09a'); A.stroke(np.vstack([p, p[:2]]), c=line, w=A.lw * .7)
    p = path([(x - w * .52, y + w * .06), (x - w * .30, y - w * .22), (x, y - w * .36), (x + w * .30, y - w * .22), (x + w * .52, y + w * .06), (x + w * .24, y + w * .10), (x, y + w * .24), (x - w * .24, y + w * .10)])
    m = A.mask(p); A.over(m, c); A.over(A.mask(ell(x, y + w * .16, w * .5, w * .16), soft=2) * m, mix(c, line, .4), .6); A.over(A.mask(ell(x - w * .14, y - w * .16, w * .12, w * .05, -20), soft=.8), '#ffffff', .85); A.stroke(np.vstack([p, p[:2]]), c=line, w=A.lw * .72)


def birdfeet(A, cx, y, gap, c, line, r=1.0):
    for s in (-1, 1):
        x = cx + s * gap
        f = path([(x - 13 * r, y - 40 * r), (x - 15 * r, y - 14 * r), (x - 50 * r, y + 2 * r), (x - 48 * r, y + 20 * r), (x - 22 * r, y + 14 * r), (x - 14 * r, y + 26 * r), (x + 14 * r, y + 26 * r), (x + 22 * r, y + 14 * r), (x + 48 * r, y + 20 * r), (x + 50 * r, y + 2 * r), (x + 15 * r, y - 14 * r), (x + 13 * r, y - 40 * r)])
        A.part(f, (c, mix(c, line, .4), mix(c, '#ffffff', .3)), line, (), (x, y - 90, 1), R=14, brush=.4, lw=A.lw * .85)


def birdface(A, cx, y, gap, ew, eh, m, EY, bw, bc, LN, browc, chk=62, iw=.84, by=40, k=1.0, lid=None):
    for s in (-1, 1): cheek(A, cx + s * (gap + 58), y + 76, chk, m); eye(A, cx + s * gap, y, ew, eh, s, *EY, iw=iw, lid=lid); brow(A, cx + s * (gap - 6), y - eh * .5 - 40, 36, s, browc, 8)
    beak(A, cx, y + by, bw, bc, LN, k=k)


def shimaenaga(S):
    A = Paper(21, S, 5.6); cx = 500; LN = '#6f6880'; W = ('#ffffff', '#cdcfe2', '#ffffff'); G = ('#8d8296', '#645b75', '#a99db0')
    # 長い尾
    A.part(path([(700, 520), (806, 400), (886, 268), (930, 214), (968, 236), (954, 316), (884, 452), (780, 600)]), G, LN, [], (700, 580, 0), R=30, patches=[(path([(760, 540), (850, 420), (926, 262), (980, 280), (900, 460), (790, 600)]), ('#f7f4f6', '#cbc6d6', '#ffffff'), 5, 1.2)])
    birdfeet(A, cx, 866, 76, '#8a7f8e', LN, 1.05)
    b = path([(cx, 196), (cx + 150, 222), (cx + 268, 330), (cx + 318, 500), (cx + 290, 680), (cx + 180, 812), (cx, 850), (cx - 180, 812), (cx - 290, 680), (cx - 318, 500), (cx - 268, 330), (cx - 150, 222)])
    m = A.part(b, W, LN, [(cx + 6, 196, 4, 44, 34, 1), (cx - 306, 440, 3, 30, 36, -1), (cx + 306, 440, 3, 30, 36, 1), (cx - 226, 768, 3, 30, 34, -1), (cx + 226, 768, 3, 30, 34, 1), (cx - 60, 846, 2, 24, 32, -1), (cx + 60, 846, 2, 24, 32, 1)], (cx, 420, .15), R=95, amt=.9)
    hairs(A, [bez((cx + d, 700 + abs(d) * -.25), (cx + d + 6, 716 - abs(d) * .25), (cx + d + 22, 722 - abs(d) * .25)) for d in (-110, -70, 40, 84)] + [bez((cx + d, 760), (cx + d + 6, 774), (cx + d + 22, 780)) for d in (-60, -14, 30)], '#a9a8c4', .6, .8, m)
    # はね：少し広げて、うれしそうに。白いふちどりの羽
    for s in (-1, 1):
        f = (lambda q: path(q)) if s < 0 else (lambda q: path(mpts(q, cx)))
        w = f([(cx - 284, 500), (cx - 332, 536), (cx - 362, 620), (cx - 366, 700), (cx - 346, 742), (cx - 306, 726), (cx - 262, 660), (cx - 246, 574)])
        wm = A.part(w, G, LN, (), (cx + s * 230, 520, .4), R=30)
        A.stroke(bez((cx + s * 300, 560), (cx + s * 334, 610), (cx + s * 336, 690)), bez((cx + s * 280, 600), (cx + s * 304, 640), (cx + s * 304, 696)), c='#f7f3f7', w=11, taper=(.35, .5), clip=wm, op=.92)
    birdface(A, cx, 440, 116, 94, 104, m, (('#26222e', '#5b5068', '#9c90ab')), 54, '#5d5566', '#3b3546', '#8d8296', chk=70, iw=.92, by=52)
    return A


def hamster(S):
    A = Paper(31, S, 5.6); cx = 512; LN = '#7d5238'; F = ('#f6c98e', '#dc9d5e', '#fde0b4'); W = ('#fffaf0', '#e8d3b8', '#ffffff')
    b = path([(cx - 130, 540), (cx - 196, 660), (cx - 214, 780), (cx - 160, 880), (cx, 908), (cx + 160, 880), (cx + 214, 780), (cx + 196, 660), (cx + 130, 540)])
    cast = A.mask(ell(cx, 530, 290, 112), soft=14)
    A.part(path([(cx + 196, 830), (cx + 232, 818), (cx + 244, 846), (cx + 214, 868), (cx + 180, 860)]), ('#f8bfae', '#e0937f', '#ffdcd0'), LN, R=14)
    A.part(b, F, LN, [(cx - 212, 770, 2, 24, 30, -1), (cx + 212, 770, 2, 24, 30, 1)], (cx, 480, .5), R=60, cast=cast, patches=[(path([(cx - 110, 580), (cx - 146, 720), (cx - 118, 850), (cx, 900), (cx + 118, 850), (cx + 146, 720), (cx + 110, 580)]), W, 8, 1.6)])
    PK = ('#f9c3b2', '#e2937f', '#ffe0d6')
    for s in (-1, 1):
        x = cx + s * 104; A.part(path([(x - 58, 892), (x - 46, 860), (x, 848), (x + 46, 860), (x + 58, 892), (x + 38, 914), (x, 918), (x - 38, 914)]), PK, LN, (), (x, 800, .4), R=20); pawtoes(A, x, 915, 18, 26, LN)
    for s in (-1, 1):      # 耳
        x, y = cx + s * 196, 236; e = turn(ell(0, 0, 70, 78), 0, 0, s * 22) + (x, y)
        A.part(e, F, LN, [(x + s * 40, y - 60, 2, 20, 26, s)], (x, y + 120, 0), R=26); A.part(turn(ell(0, 0, 42, 48), 0, 0, s * 22) + (x - s * 4, y + 12), PK, LN, (), (x, y + 90, 0), R=22, lw=3.4)
    # 頭：ほっぺがぷくっと
    h = path([(cx, 186), (cx + 144, 206), (cx + 242, 292), (cx + 290, 392), (cx + 318, 476), (cx + 280, 568), (cx + 160, 624), (cx, 640), (cx - 160, 624), (cx - 280, 568), (cx - 318, 476), (cx - 290, 392), (cx - 242, 292), (cx - 144, 206)])
    blaze = path([(cx, 236), (cx + 26, 300), (cx + 40, 380), (cx + 110, 470), (cx + 200, 470), (cx + 350, 420), (cx + 380, 660), (cx - 380, 660), (cx - 350, 420), (cx - 200, 470), (cx - 110, 470), (cx - 40, 380), (cx - 26, 300)])
    m = A.part(h, F, LN, [(cx + 6, 190, 3, 38, 32, 1), (cx - 316, 490, 2, 32, 36, -1), (cx + 316, 490, 2, 32, 36, 1)], (cx, 420, .1), R=80, patches=[(blaze, W, 10, 1.8)])
    face(A, cx, 416, 124, 100, 112, m, EYE_BR, LN, '#b87a4a', teeth=True, nosec='#e48a80', mw=54, nw=38, chk=78)
    # ひまわりの種を両手で
    sx, sy = cx, 716; sd = path([(sx, sy - 76, 1), (sx + 40, sy - 24), (sx + 46, sy + 30), (sx, sy + 66), (sx - 46, sy + 30), (sx - 40, sy - 24)])
    mm = A.part(sd, ('#5d5560', '#3b3440', '#7d7480'), '#3b3036', (), (sx, 500, 1), R=20, brush=.4)
    A.stroke(*[bez((sx + d * .3, sy - 62), (sx + d * 1.1, sy), (sx + d * .5, sy + 58)) for d in (-26, 0, 26)], c='#fbf3e2', w=8, taper=(.5, .4), clip=mm)
    for s in (-1, 1):
        q = [(cx - 156, 632), (cx - 170, 690), (cx - 134, 744), (cx - 76, 756), (cx - 34, 742), (cx - 30, 712), (cx - 62, 696), (cx - 92, 676), (cx - 104, 628)]; q = path(q if s < 0 else mpts(q, cx))
        A.part(q, F, LN, [(cx + s * 160, 700, 2, 18, 24, s)], (cx + s * 110, 520, .6), R=22, cast=cast, patches=[(ell(cx + s * 42, 726, 34, 40), PK, 6, 1.2)])
        for k in (0, 1): A.stroke(bez((cx + s * (32 + k * 3), 722 + k * 13), (cx + s * 44, 720 + k * 13), (cx + s * 54, 723 + k * 12)), c=LN, w=A.lw * .7, taper=(0, .4))
    return A


def fukurou(S):
    A = Paper(41, S, 5.6); cx = 512; LN = '#6d4c3e'; F = ('#d6a983', '#ad7c5a', '#ebc9a6'); D = ('#b07f5d', '#865c43', '#c99b78'); W = ('#fdf1dc', '#e2cba9', '#fffaf0')
    birdfeet(A, cx, 872, 84, '#f0ac5c', '#8d5a34', 1.05)
    for s in (-1, 1):
        f = (lambda q: q) if s < 0 else (lambda q: mpts(q, cx)); A.part(path(f([(cx - 246, 350), (cx - 262, 260), (cx - 258, 176), (cx - 240, 158, 1), (cx - 176, 186), (cx - 96, 244)])), F, LN, [(cx + s * 250, 168, 2, 34, 26, -s)], (cx + s * 130, 340, -.3), R=30, patches=[(path(f([(cx - 290, 230), (cx - 260, 120), (cx - 180, 140), (cx - 190, 214)])), D, 12, 2)])
    b = path([(cx, 206), (cx + 160, 220), (cx + 264, 316), (cx + 292, 470), (cx + 286, 660), (cx + 196, 808), (cx, 856), (cx - 196, 808), (cx - 286, 660), (cx - 292, 470), (cx - 264, 316), (cx - 160, 220)])
    disk = path([(cx, 316), (cx + 80, 268), (cx + 190, 290), (cx + 250, 400), (cx + 220, 516), (cx + 110, 574), (cx, 560), (cx - 110, 574), (cx - 220, 516), (cx - 250, 400), (cx - 190, 290), (cx - 80, 268)])
    m = A.part(b, F, LN, [(cx + 6, 206, 4, 40, 34, 1), (cx - 292, 500, 3, 30, 34, -1), (cx + 292, 500, 3, 30, 34, 1), (cx - 160, 826, 2, 26, 30, -1), (cx + 160, 826, 2, 26, 30, 1)], (cx, 430, .2), R=85,
               patches=[(path([(cx - 130, 590), (cx - 190, 700), (cx - 130, 810), (cx, 850), (cx + 130, 810), (cx + 190, 700), (cx + 130, 590), (cx, 570)]), W, 9, 1.7), (disk, D, 14, 1.8, .55), (turn(disk, cx, 420, 0, .94), W, 9, 1.8)], cast=A.mask(ell(cx, 556, 210, 48), soft=16) * .7)
    # むねのもよう
    for y, xs in ((648, (-66, 0, 66)), (706, (-100, -34, 34, 100)), (764, (-66, 0, 66))):
        for x in xs: A.over(A.mask(path([(cx + x - 15, y - 4), (cx + x, y + 4), (cx + x + 15, y - 4), (cx + x + 8, y + 15), (cx + x, y + 22), (cx + x - 8, y + 15)]), soft=.7), '#c79b78', .75)
    for s in (-1, 1):
        g = (lambda q: path(q)) if s < 0 else (lambda q: path(mpts(q, cx)))
        A.part(g([(cx - 276, 568), (cx - 330, 590), (cx - 378, 650), (cx - 392, 716), (cx - 362, 744), (cx - 300, 744), (cx - 246, 706), (cx - 226, 632)]), F, LN, [(cx + s * 386, 726, 2, 26, 30, s), (cx + s * 310, 744, 2, 24, 32, s)], (cx + s * 220, 540, .3), R=30, patches=[(g([(cx - 410, 660), (cx - 330, 690), (cx - 220, 700), (cx - 230, 790), (cx - 410, 790)]), D, 10, 2)])
    birdface(A, cx, 416, 118, 124, 134, m, (('#38241c', '#a9693c', '#e9a95f')), 62, '#f0a94f', '#8d5a34', '#8a6450', chk=60, iw=.80, by=66)
    return A


def kogamo(S):
    A = Paper(51, S, 5.6); cx = 512; LN = '#8a6230'; F = ('#ffe08a', '#eab555', '#fff2bd'); OR = '#f59f4c'
    birdfeet(A, cx, 872, 92, OR, '#9a5a26', 1.25)
    A.part(path([(cx + 150, 760), (cx + 236, 740), (cx + 290, 690), (cx + 300, 742), (cx + 262, 812), (cx + 150, 830)]), F, LN, [(cx + 292, 700, 2, 24, 26, 1)], (cx + 100, 800, 0), R=26)
    b = path([(cx - 120, 560), (cx - 206, 660), (cx - 226, 760), (cx - 160, 846), (cx, 868), (cx + 160, 846), (cx + 226, 760), (cx + 206, 660), (cx + 120, 560)])
    cast = A.mask(ell(cx, 556, 270, 104), soft=14)
    A.part(b, F, LN, [(cx - 224, 740, 2, 26, 32, -1), (cx + 90, 862, 2, 22, 28, 1), (cx - 90, 862, 2, 22, 28, -1)], (cx, 500, .5), R=60, cast=cast, patches=[(path([(cx - 90, 600), (cx - 136, 730), (cx - 96, 830), (cx, 860), (cx + 96, 830), (cx + 136, 730), (cx + 90, 600)]), ('#fff8dc', '#f0d596', '#fffef4'), 9, 1.7)])
    for s in (-1, 1):
        q = [(cx - 150, 632), (cx - 224, 640), (cx - 296, 610), (cx - 332, 634), (cx - 320, 700), (cx - 262, 752), (cx - 188, 746), (cx - 148, 700)]; q = path(q if s < 0 else mpts(q, cx))
        A.part(q, F, LN, [(cx + s * 326, 660, 2, 24, 28, s), (cx + s * 270, 746, 2, 22, 28, s)], (cx + s * 120, 640, .1), R=30, cast=cast)
    h = path([(cx, 190), (cx + 140, 210), (cx + 240, 304), (cx + 282, 430), (cx + 250, 550), (cx + 140, 622), (cx, 638), (cx - 140, 622), (cx - 250, 550), (cx - 282, 430), (cx - 240, 304), (cx - 140, 210)])
    m = A.part(h, F, LN, [(cx + 4, 190, 4, 62, 30, 1), (cx - 276, 470, 3, 34, 36, -1), (cx + 276, 470, 3, 34, 36, 1)], (cx, 420, .12), R=80, patches=[(path([(cx, 150), (cx + 120, 170), (cx + 90, 262), (cx, 300), (cx - 90, 262), (cx - 120, 170)]), ('#f3bd62', '#d3913c', '#ffd98c'), 16, 2.2, .75)])
    for s in (-1, 1): cheek(A, cx + s * 186, 496, 66, m); eye(A, cx + s * 128, 420, 100, 112, s, *EYE_BR, iw=.80, lid='#dba04a'); brow(A, cx + s * 120, 326, 38, s, '#c98f45', 8)
    # くちばし：横に広い、にっこり
    x, y = cx, 482; L2 = '#9a5a26'; p = path([(x - 62, y + 8), (x - 40, y + 50), (x, y + 70), (x + 40, y + 50), (x + 62, y + 8)]); mm = A.mask(p); A.over(mm, '#b4545a'); A.over(A.mask(ell(x, y + 66, 34, 26), soft=.6) * mm, '#f2a09a'); A.stroke(np.vstack([p, p[:2]]), c=L2, w=A.lw * .75)
    p = path([(x - 84, y + 2), (x - 60, y - 20), (x - 26, y - 34), (x, y - 38), (x + 26, y - 34), (x + 60, y - 20), (x + 84, y + 2), (x + 66, y + 18), (x + 30, y + 14), (x, y + 22), (x - 30, y + 14), (x - 66, y + 18)])
    A.part(p, (OR, '#dc7c30', '#ffc27a'), L2, (), (x, y - 100, 1), R=16, brush=.4, lw=A.lw * .8)
    for s in (-1, 1): A.stroke(bez((x + s * 14, y - 18), (x + s * 18, y - 14), (x + s * 20, y - 8)), c=L2, w=4)
    return A


def usagi(S):
    A = Paper(61, S, 5.6); cx = 512; LN = '#7e5646'; F = ('#fbe9d3', '#e3bfa0', '#fffaf0'); D = ('#e0b08a', '#bd8562', '#efcdae'); W = ('#fffdf8', '#ead9cc', '#ffffff'); PK = ('#f8c4bd', '#e39b95', '#ffe2dd')
    A.part(ell(cx + 158, 800, 66, 62), W, LN, [(cx + 220, 790, 3, 26, 30, 1)], (cx + 150, 800, 0), R=30)
    b = path([(cx - 100, 540), (cx - 152, 670), (cx - 172, 780), (cx - 134, 880), (cx, 906), (cx + 134, 880), (cx + 172, 780), (cx + 152, 670), (cx + 100, 540)]); cast = A.mask(ell(cx, 534, 260, 108), soft=14)
    A.part(b, F, LN, [(cx - 170, 760, 2, 22, 28, -1), (cx + 170, 760, 2, 22, 28, 1)], (cx, 480, .5), R=52, cast=cast, patches=[(path([(cx - 84, 580), (cx - 108, 720), (cx - 90, 840), (cx, 886), (cx + 90, 840), (cx + 108, 720), (cx + 84, 580)]), W, 8, 1.6)])
    for s in (-1, 1):
        x = cx + s * 92; A.part(path([(x - 66, 884), (x - 54, 844), (x, 828), (x + 54, 844), (x + 66, 884), (x + 42, 912), (x, 916), (x - 42, 912)]), F, LN, (), (x, 800, .4), R=22); pawtoes(A, x, 913, 20, 30, LN)
    # クローバー
    A.stroke(bez((cx + 4, 800), (cx + 8, 740), (cx, 690)), c='#5f8a4c', w=11)
    for d in (-90, 0, 90, 180): lf = turn(path([(0, 0, 1), (-34, -26), (-30, -58), (-10, -62), (0, -50, 1), (10, -62), (30, -58), (34, -26)]), 0, 0, d + 45) + (cx, 676); A.part(lf, ('#9fd07f', '#6fa85a', '#c8e8a8'), '#4d7540', (), (cx, 676, 0), R=14, brush=.6, lw=4)
    for s in (-1, 1):
        q = [(cx - 118, 606), (cx - 144, 680), (cx - 120, 748), (cx - 60, 772), (cx - 16, 758), (cx - 14, 726), (cx - 48, 708), (cx - 76, 690), (cx - 74, 640), (cx - 86, 600)]; q = path(q if s < 0 else mpts(q, cx))
        A.part(q, F, LN, [(cx + s * 136, 700, 2, 18, 24, s)], (cx + s * 90, 520, .6), R=22, cast=cast)
        for k in (0, 1): A.stroke(bez((cx + s * (16 + k * 3), 736 + k * 14), (cx + s * 28, 734 + k * 14), (cx + s * 38, 737 + k * 13)), c=LN, w=A.lw * .7, taper=(0, .4))
    h = path([(cx, 196), (cx + 136, 214), (cx + 226, 306), (cx + 262, 430), (cx + 228, 536), (cx + 124, 598), (cx, 612), (cx - 124, 598), (cx - 228, 536), (cx - 262, 430), (cx - 226, 306), (cx - 136, 214)])
    m = A.part(h, F, LN, [(cx + 2, 196, 4, 46, 30, 1), (cx - 254, 480, 3, 30, 32, -1), (cx + 254, 480, 3, 30, 32, 1)], (cx, 410, .12), R=74, patches=[(path([(cx, 240), (cx + 26, 340), (cx + 60, 430), (cx + 160, 470), (cx + 280, 450), (cx + 290, 640), (cx - 290, 640), (cx - 280, 450), (cx - 160, 470), (cx - 60, 430), (cx - 26, 340)]), W, 10, 1.7)])
    # たれ耳
    for s in (-1, 1):
        f = (lambda q: q) if s < 0 else (lambda q: mpts(q, cx)); sh = A.mask(path(f([(cx - 90, 220), (cx - 200, 250), (cx - 240, 400), (cx - 240, 590), (cx - 330, 620), (cx - 340, 300)])), soft=14) * m; A.over(sh, D[1], .30)
        A.part(path(f([(cx - 82, 214), (cx - 142, 174), (cx - 232, 200), (cx - 296, 300), (cx - 336, 440), (cx - 340, 560), (cx - 304, 626), (cx - 254, 610), (cx - 226, 520), (cx - 208, 400), (cx - 172, 300), (cx - 116, 254)])), F, LN, [(cx + s * 330, 590, 2, 26, 30, s), (cx + s * 250, 230, 2, 24, 32, s)], (cx + s * 100, 200, .8), R=36, patches=[(path(f([(cx - 380, 480), (cx - 280, 470), (cx - 200, 480), (cx - 220, 660), (cx - 380, 660)])), D, 26, 2.4)])
    face(A, cx, 420, 116, 102, 114, m, (('#3a2226', '#9a5a5c', '#d99a94')), LN, '#b08072', teeth=True, nosec='#ea9590', mw=54, nw=38, chk=66, lid='#d1a292')
    return A


ALL = {k: v for k, v in globals().items() if k in ('risu', 'shimaenaga', 'hamster', 'fukurou', 'usagi', 'kogamo', 'kotori', 'mogura')}


def run(n, d, S):
    t = time.time(); im = ALL[n](S).out(); im.save(f'{d}/{n}.png'); g = Image.new('RGBA', im.size, '#ecf3e2'); g.alpha_composite(im); g.convert('RGB').save(f'{d}/{n}-bg.png'); print(n, round(time.time() - t, 1), im.getbbox(), flush=True)


if __name__ == '__main__':
    d = sys.argv[1]; names = [a for a in sys.argv[2:] if a in ALL] or list(ALL); S = 3 if '--final' in sys.argv else 2; os.makedirs(d, exist_ok=True)
    with ProcessPoolExecutor(4) as ex: list(ex.map(run, names, [d] * len(names), [S] * len(names)))
