"""上の服・下の服・上下がつながった服・足もと（2026-12-23〜）。wear.py が読みこむ。
体にぴったり合わせる仕組み：がちゃんの元絵の形（BODY）を少しふくらませた形と、服の範囲（多角形）の重なりを、服の形にする（fit）。
だから服は体のりんかく線をちょうどかくし、体から浮かない。スカートのようにふくらむ所は extra で足す。
重なる順は js/shop.js の WEAR_Z（足もと→下の服→長ぐつ→上の服→オーバーオール→…）"""
import math
import os
import numpy as np
import cv2
from PIL import Image
from soft import path, ell, box, poly, cloudy, star, heart, petal, turn, line_of, mix

SRC = os.environ.get('GACHAN_SRC', '/mnt/project-files/gachan-gemini/がちゃん_ほほえみ.png')
RED = '#f4a099'; PINK = '#f8b4c6'; YEL = '#ffdf8c'; BLUE = '#9cc6f2'; GRN = '#a3d49a'; PUR = '#c9b8f0'; WHITE = '#fffaf2'; ORG = '#f8bd8c'
INK = '#6d789f'; DENIM = '#7fa3d4'; BROWN = '#c79a72'; CREAM = '#fff0cf'; GOLD = '#ffd873'; GLINE = '#a8782c'; NIGHT = '#7480b4'

_B = {}


def body(grow=0):
    """がちゃんの形（True/False）。grow だけ外へふくらませる"""
    if grow not in _B:
        a = (np.asarray(Image.open(SRC).convert('RGBA'))[..., 3] >= 200).astype('u1')
        n, lab, st, _ = cv2.connectedComponentsWithStats(a)
        a = (lab == 1 + int(np.argmax(st[1:, 4]))).astype('u1')
        k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * grow + 1, 2 * grow + 1)) if grow else None
        _B[grow] = cv2.dilate(a, k) if grow else a
    return _B[grow]


def pmask(*ps):
    m = np.zeros((1024, 1024), 'u1')
    for p in ps: cv2.fillPoly(m, [np.round(np.asarray(p)[:, :2] * 16).astype(int)], 1, shift=4)
    return m


def smooth(p, s=5):
    n = len(p); r = int(s * 3); k = np.exp(-np.arange(-r, r + 1)**2 / (2 * s * s)); k /= k.sum()
    q = np.stack([np.convolve(np.r_[p[-r:, i], p[:, i], p[:r, i]], k, 'valid') for i in (0, 1)], 1)
    return q[::3]


def trace(m, s=5):
    cs, _ = cv2.findContours(m.astype('u1'), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    return [smooth(c[:, 0, :].astype('f8'), s) for c in cs if cv2.contourArea(c) > 300]


def fit(region, grow=4, extra=(), cut=(), s=5):
    m = body(grow) & pmask(region)
    for e in extra: m |= pmask(e)
    for c in cut: m &= 1 - pmask(c)
    return trace(m, s)


# ---- 体の範囲（元絵の座標） ----
CHIN = [(396, 538), (420, 545), (450, 552), (480, 557), (512, 559), (544, 557), (574, 552), (604, 545), (628, 538)]   # あごの線（服の上のはし）
ARM_L = [(402, 560), (404, 600), (396, 625), (386, 655), (374, 690)]; ARM_R = [(622, 560), (620, 600), (628, 625), (638, 655), (650, 690)]   # うでと胴のさかい


def arm(side, end='long', t=None):
    """うでの範囲。end: long=手くびまで、elbow、short"""
    a, b = {'long': ((286, 632), (346, 706)), 'elbow': ((312, 604), (372, 690)), 'short': ((330, 574), (388, 668))}[end]
    p = [(405, 530), (300, 530), (a[0] - 14, a[1] - 17), a, b, (b[0] + 14, b[1] + 17), (380, 700), (410, 640), (420, 590), (416, 541)]
    return np.array(p if side < 0 else [(1024 - x, y) for x, y in p], 'f8')


def torso(hem=776, dip=16, neck=None):
    """胴の範囲。hem=すその高さ、dip=まん中のたれ。neck=えりぐり（あごの線のかわりの点の列）"""
    top = CHIN if neck is None else [CHIN[0], *neck, CHIN[-1]]
    h = [(664 - i * 304 / 12, hem + dip * math.sin(math.pi * i / 12)) for i in range(13)]
    return np.array(top + ARM_R + [(664, 720)] + h + [(360, 720)] + ARM_L[::-1], 'f8')


VNECK = [(436, 548), (470, 606), (512, 652), (554, 606), (588, 548)]
UNECK = [(428, 547), (446, 584), (480, 604), (512, 609), (544, 604), (578, 584), (596, 547)]
OPEN = [(452, 552), (468, 640), (470, 720), (468, 800), (556, 800), (554, 720), (556, 640), (572, 552)]


def legs(top=736, end=866, dip=12, r=660):
    """ズボンの範囲。しっぽ（右）にはかからない"""
    t = [(364 + i * 296 / 12, top + dip * math.sin(math.pi * i / 12)) for i in range(13)]
    return np.array(t + [(r, 765), (656, 800), (652, 830), (650, end), (374, end), (374, 830), (366, 790)], 'f8')


def sleeves(A, c, end='long', grow=4, cuff=None, **k):
    out = []
    for s in (-1, 1):
        out.append(A.fill(*fit(arm(s, end), grow), c=c, ang=60 if s < 0 else -60, wob=.5, **k))
        if cuff is not None:
            (ax, ay), (bx, by) = {'long': ((286, 632), (346, 706)), 'elbow': ((312, 604), (372, 690)), 'short': ((330, 574), (388, 668))}[end]
            q = [(ax - 14, ay - 17), (ax - 4, ay + 5), (bx - 4, by + 5), (bx + 14, by + 17), (bx + 32, by - 2), (ax + 14, ay - 22)]
            if s > 0: q = [(1024 - x, y) for x, y in q]
            A.fill(*fit(np.array(q, 'f8'), grow + 3, s=3), c=cuff, wob=.4, lw=2.8)
    return out


def hemline(A, y, dip, c, m, w=2.2, op=.6, dash=False):
    pts = [(360 + i * 304 / 12, y + dip * math.sin(math.pi * i / 12)) for i in range(13)]
    if dash: A.line(*[[pts[i], ((pts[i][0] + pts[i + 1][0]) / 2 + 3, (pts[i][1] + pts[i + 1][1]) / 2)] for i in range(12)], c=c, w=w, op=op, taper=.1, clip=m, smooth=False)
    else: A.line(pts, c=c, w=w, op=op, taper=.1, clip=m)


def band(y0, y1, dip=16):
    """胴をよこぎる帯（しま・すそのゴム）"""
    u = [(340 + i * 344 / 14, y0 + dip * math.sin(math.pi * i / 14)) for i in range(15)]; d = [(x, y + y1 - y0) for x, y in u]
    return np.array(u + d[::-1])


def note(A, x, y, s, c, kind=1, lw=1.8, rot=0):
    """音符。(x,y)=たま、s=たまの大きさ。kind 1=8分、2=つながった8分、0=4分"""
    lc = line_of(c); r = lambda *p: [tuple(q) for q in turn(np.array(p, 'f8'), x, y, rot)]
    def head(hx, hy): A.fill(turn(ell(hx, hy, s, s * .76, -20), x, y, rot), c=c, lw=lw, wob=.2, tex=.5)
    if kind == 2:
        w = s * 3.0; A.line(r((x + s * .85, y - s * .2), (x + s * .85, y - s * 3.5)), r((x + w + s * .85, y - s * .7), (x + w + s * .85, y - s * 4)), c=lc, w=s * .26, taper=.05, wob=.1)
        A.fill(turn(poly([(x + s * .74, y - s * 3.7), (x + w + s * .97, y - s * 4.2), (x + w + s * .97, y - s * 3.3), (x + s * .74, y - s * 2.8)], 1), x, y, rot), c=c, lw=lw, wob=.1, tex=.4)
        head(x, y); head(x + w, y - s * .5)
    else:
        A.line(r((x + s * .85, y - s * .2), (x + s * .85, y - s * 3.4)), c=lc, w=s * .3, taper=.05, wob=.1)
        if kind == 1: A.line(r((x + s * .85, y - s * 3.4), (x + s * 1.5, y - s * 2.6), (x + s * 2.0, y - s * 1.9), (x + s * 1.75, y - s * 1.2)), c=lc, w=s * .42, taper=.7, wob=.1)
        head(x, y)


def clef(A, x, y, s, c, w=3.0):
    """ト音記号（s=高さの半分）"""
    p = [(-.02, .02), (.16, -.02), (.24, .16), (.08, .34), (-.2, .30), (-.36, .06), (-.26, -.24), (.02, -.48), (.18, -.76), (.10, -1.0), (-.06, -.86), (-.04, -.5), (.06, .1), (.12, .62), (.0, .86), (-.18, .80), (-.16, .64)]
    A.line([(x + a * s, y + b * s) for a, b in p], c=c, w=w, taper=.25, wob=.1)


def buttons(A, pts, c=WHITE, r=8):
    for x, y in pts: A.fill(ell(x, y, r), c=c, lw=1.8, wob=.2, tex=.4); A.line([(x - 2.5, y), (x + 2.5, y)], c=line_of(c), w=1.6, taper=.1, wob=0)


def keys(A, x0, y0, x1, y1, n, clip=None, bw=.55):
    """けんばん（よこならび）。n=白鍵の数"""
    w = (x1 - x0) / n
    A.fill(poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], 2), c='#fffdf6', lw=2, clip=clip, wob=.3)
    A.line(*[[(x0 + w * i, y0), (x0 + w * i, y1)] for i in range(1, n)], c='#8d98b8', w=1.3, taper=.02, wob=.1, clip=clip)
    for i in range(n - 1):
        if i % 7 not in (2, 6): A.fill(poly([(x0 + w * (i + 1) - w * .3, y0), (x0 + w * (i + 1) + w * .3, y0), (x0 + w * (i + 1) + w * .3, y0 + (y1 - y0) * bw), (x0 + w * (i + 1) - w * .3, y0 + (y1 - y0) * bw)], 1), c=INK, lw=1.1, clip=clip, wob=.1, tex=.4)


# ================= 上の服 =================
def tee(A, c, neck=None, hem=776, end='short', trim=None, grow=4):
    ms = sleeves(A, c, end, grow, trim)
    m = A.fill(*fit(torso(hem, 16, neck), grow), c=c, ang=80, wob=.5)
    return m, ms


def collarband(A, c, w=15):
    p = [(x, y - 1) for x, y in CHIN[1:-1]]; q = [(x, y + w * (1 - .25 * abs(x - 512) / 116)) for x, y in p[::-1]]
    A.fill(path([(*p[0], 1), *p[1:-1], (*p[-1], 1), (*q[0], 1), *q[1:-1], (*q[-1], 1)]), c=c, lw=2.4, wob=.3)


def tee_stripe(A):
    c = '#fffaf2'; m, ms = tee(A, c, hem=772)
    for y in range(590, 790, 34): A.flat(band(y, y + 15), c='#93bdec', op=.95, clip=m)
    for s, k in zip((-1, 1), ms):
        for t in (0, 34): A.flat(np.array([(512 + s * (512 - x), y) for x, y in ((372 - t * .8, 530 + t * .55), (386 - t * .8, 524 + t * .55), (420 - t * .5, 650 + t), (405 - t * .5, 656 + t))], 'f8'), c='#93bdec', op=.95, clip=k)
    for k in ms + [m]: pass
    for p in fit(torso(772, 16), 4): A.contour(p, line_of(c), 3)
    collarband(A, '#93bdec'); hemline(A, 762, 16, line_of(c), m)


def tee_keys(A):
    c = '#ffd9dc'; m, ms = tee(A, c, hem=772); collarband(A, '#f7a9b4'); hemline(A, 762, 16, line_of(c), m)
    keys(A, 416, 652, 608, 716, 10)
    note(A, 470, 632, 9, '#f7a9b4', 2)


def hoodie(A):
    c = '#ffe29a'; d = '#f7cd74'; sleeves(A, c, 'long', 8, d); m = A.fill(*fit(torso(772, 16), 8), c=c, ang=80, wob=.6)
    r = A.fill(*fit(np.array(band(758, 796)), 8, cut=[np.array([(660, 700), (760, 700), (760, 830), (668, 830)])], s=4), c=d, lw=2.8)
    A.line(*[[(x, 755), (x + (x - 512) * .01, 812)] for x in range(376, 660, 14)], c=line_of(d), w=1.6, op=.5, clip=r)
    A.fill(path([(430, 696, 1), (594, 696, 1), (622, 760, 1), (512, 776), (402, 760, 1)]), c=c, lw=2.4); A.line([(436, 704), (412, 756)], [(588, 704), (612, 756)], c=line_of(c), w=2, op=.6)
    A.fill(path([(382, 530, 1), (440, 549), (512, 558), (584, 549), (642, 530, 1), (664, 552), (650, 586), (590, 612), (512, 622), (434, 612), (374, 586), (360, 552)]), c=c, ang=10)
    A.line([(392, 570), (450, 592), (512, 598), (574, 592), (632, 570)], c=line_of(c), w=2.4, op=.6)
    for s in (-1, 1): A.line([(512 + s * 38, 612), (512 + s * 42, 650), (512 + s * 38, 678)], c='#fffaf2', w=5, taper=.1); A.line([(512 + s * 38, 612), (512 + s * 42, 650), (512 + s * 38, 678)], c=line_of(c), w=1.4, op=.5); A.fill(ell(512 + s * 38, 682, 6), c='#fffaf2', lw=1.8)


def sweater(A):
    c = '#a9cfee'; d = '#fffaf2'; ms = sleeves(A, c, 'long', 7, d); m = A.fill(*fit(torso(770, 16), 7), c=c, ang=90, wob=.8)
    for k in ms + [m]:
        A.line(*[[(x, 530), (x, 800)] for x in range(280, 760, 13)], c=line_of(c), w=1.3, op=.22, clip=k)
    for y in (602, 742): A.line([(340 + i * 14, y + 14 * math.sin(math.pi * i / 25) + (6 if i % 2 else -6)) for i in range(26)], c=d, w=4.4, taper=.02, op=.95, clip=m, smooth=False)
    r = A.fill(*fit(np.array(band(758, 792)), 7, cut=[np.array([(660, 700), (760, 700), (760, 830), (668, 830)])], s=4), c=d, lw=2.8)
    A.line(*[[(x, 755), (x, 812)] for x in range(376, 660, 13)], c='#8fa0c4', w=1.6, op=.5, clip=r)
    note(A, 446, 706, 13, d, 1, 1.6); note(A, 500, 712, 13, d, 2, 1.6); note(A, 582, 706, 13, d, 1, 1.6)
    collarband(A, d, 26); A.line(*[[(x, 545), (x + (x - 512) * .04, 590)] for x in range(430, 600, 13)], c='#8fa0c4', w=1.6, op=.45, clip=A.mask(path([(420, 546, 1), (512, 558), (604, 546, 1), (600, 562, 1), (512, 584), (424, 562, 1)])))


def sailor(A):
    c = '#fffaf2'; n = '#8fb1e2'; sleeves(A, c, 'elbow', 5, n); m = A.fill(*fit(torso(764, 14), 5), c=c, ang=80, wob=.5); hemline(A, 752, 14, '#8fb1e2', m, 5, .9)
    K = path([(392, 538, 1), (452, 552), (512, 560), (572, 552), (632, 538, 1), (652, 570), (640, 622, 1), (582, 622), (512, 678, 1), (442, 622), (384, 622, 1), (372, 570)])
    A.fill(K, c=n, ang=10); k = A.mask(K)
    A.fill(path([(446, 552, 1), (512, 560), (578, 552, 1), (512, 634, 1)]), c=c, lw=2.2)
    A.line([(384, 608), (446, 608), (512, 662), (578, 608), (640, 608)], c='#fffaf2', w=4, taper=.05, clip=k, smooth=False)
    for s in (-1, 1): A.fill(path([(512, 664, 1), (512 + s * 24, 690), (512 + s * 44, 738, 1), (512 + s * 12, 742, 1), (512 + s * 4, 700)]), c=RED, lw=2.6); A.fill(path([(512, 662, 1), (512 + s * 30, 640), (512 + s * 60, 640), (512 + s * 60, 676), (512 + s * 30, 684)]), c=RED, lw=2.6)
    A.fill(ell(512, 663, 14, 16), c=mix(RED, '#d9706e', .3), lw=2.4)


def vest(A):
    c = '#d8ae86'; m = A.fill(*fit(torso(764, 14, VNECK), 5, cut=[np.array([(512, 768), (536, 830), (488, 830)], 'f8')]), c=c, ang=80, wob=.4)
    A.line([(512, 652), (512, 770)], c=line_of(c), w=2.6, taper=.1); A.line([(430, 552), (464, 614), (512, 666), (560, 614), (594, 552)], c=line_of(c), w=2, op=.5, clip=m)
    for x in (396, 426, 598, 628): A.line([(x, 560), (x + (x - 512) * .04, 790)], c='#fff0d6', w=2.2, op=.6, clip=m, taper=.05)
    buttons(A, [(526, y) for y in (676, 708, 740)], '#fff0d6'); A.line([(420, 724), (468, 730)], [(604, 724), (556, 730)], c=line_of(c), w=4, taper=.2)
    A.line([(526, 708), (548, 736), (580, 728)], c='#c79434', w=3, taper=.1)


def cardigan(A):
    c = '#d3c3f3'; d = '#e9dffc'; ms = sleeves(A, c, 'long', 7, d)
    m = A.fill(*fit(torso(782, 14, OPEN[:4]) if 0 else torso(782, 14), 7, cut=[np.array([(446, 540), (470, 640), (478, 700), (482, 840), (542, 840), (546, 700), (554, 640), (578, 540)], 'f8')]), c=c, ang=85, wob=.6)
    for k in ms + [m]: A.line(*[[(x, 530), (x, 810)] for x in range(280, 760, 14)], c=line_of(c), w=1.3, op=.2, clip=k)
    for s in (-1, 1):
        q = [(66, 545), (42, 640), (34, 700), (30, 790), (46, 790), (50, 700), (58, 640), (84, 541)]
        A.fill(path([(512 + s * x, y, 1 if y in (545, 541, 790) else 0) for x, y in q]), c=d, lw=2.4)
        A.fill(poly([(512 + s * 66, 716), (512 + s * 116, 712), (512 + s * 118, 756), (512 + s * 68, 762)], 6), c=c, lw=2.2); A.line([(512 + s * 66, 726), (512 + s * 116, 722)], c=line_of(c), w=2, op=.6)
    buttons(A, [(551, 700), (549, 738), (548, 774)], '#fff6d8', 7)
    for k in range(5): A.fill(petal(420, 690, 13, 11, -90 + 72 * k), c=WHITE, lw=1.4)
    A.fill(ell(420, 690, 4), c=GOLD, line=False)


def denim_jacket(A):
    c = '#8db0dd'; ms = sleeves(A, c, 'long', 7, mix(c, '#ffffff', .25))
    m = A.fill(*fit(torso(752, 12), 7, cut=[np.array([(440, 540), (468, 640), (474, 700), (476, 840), (548, 840), (550, 700), (556, 640), (584, 540)], 'f8')]), c=c, ang=70, wob=.5)
    st = '#ffe0a6'
    for s in (-1, 1):
        f = lambda x: 512 + s * x
        A.line([(f(40), 740), (f(140), 730)], [(f(44), 660), (f(118), 650)], [(f(74), 664), (f(70), 734)], c=st, w=2, op=.95, clip=m, taper=.05)
        A.fill(poly([(f(56), 622), (f(108), 616), (f(108), 646), (f(82), 658), (f(56), 650)], 3), c=mix(c, '#ffffff', .15), lw=2.2); A.fill(ell(f(82), 644, 5), c=GOLD, lw=1.4)
        A.fill(path([(f(118), 536, 1), (f(66), 548), (f(40), 596, 1), (f(84), 612, 1), (f(132), 570, 1)]), c=mix(c, '#ffffff', .3), lw=2.6)
    for y in (676, 708): A.fill(ell(554, y, 6), c=GOLD, lw=1.6)
    star_ = star(430, 700, 15); A.fill(star_, c=YEL, lw=1.8)


def tailcoat(A):
    c = NIGHT; ms = sleeves(A, c, 'long', 5)
    for s in (-1, 1):       # そで口の白いシャツ
        q = np.array([(280, 628), (274, 640), (332, 714), (346, 706)], 'f8'); q = q if s < 0 else np.array([(1024 - x, y) for x, y in q]); A.fill(*fit(q, 5, s=3), c=WHITE, lw=2.2)
    A.fill(*fit(torso(752, 10), 3), c=WHITE, ang=80, wob=.3)
    A.line(*[[(x, 580), (x, 756)] for x in (488, 536)], c='#b9c3dc', w=2, op=.7); A.fill(*[np.array(p) for p in fit(np.array(band(716, 752, 10)), 3, cut=[np.array([(658, 700), (760, 700), (760, 830), (664, 830)])])], c='#fff3d6', lw=2.2)
    buttons(A, [(512, y) for y in (618, 652, 686)], GOLD, 7)
    m = A.fill(*fit(torso(764, 6), 5, cut=[np.array([(430, 540), (474, 690), (440, 800), (584, 800), (550, 690), (594, 540)], 'f8')]), c=c, ang=80, wob=.4)
    for s in (-1, 1):
        f = lambda x: 512 + s * x
        A.fill(path([(f(112), 540, 1), (f(74), 552), (f(38), 686, 1), (f(84), 640, 1), (f(76), 618, 1), (f(112), 606, 1), (f(122), 560)]), c='#93a0d2', lw=2.6)
    A.fill(ell(512, 578, 12), c='#fffaf2', lw=2.2)
    for s in (-1, 1): A.fill(path([(512, 578, 1), (512 + s * 24, 562), (512 + s * 50, 558), (512 + s * 50, 598), (512 + s * 24, 594)]), c='#fffaf2', lw=2.4)


def tailcoat_back(A):
    for s in (-1, 1): A.fill(path([(512 + s * 30, 740, 1), (512 + s * 150, 740, 1), (512 + s * 166, 810), (512 + s * 140, 882, 1), (512 + s * 90, 860), (512 + s * 20, 800, 1)]), c='#6a75a8', ang=80)


# ================= 上下がつながった服 =================
def flare(top, end, w0, w1, wave=6, amp=9, dip=8):
    """すそが広がるスカートの形"""
    n = wave * 6; b = []
    for i in range(n + 1):
        t = i / n; x = 512 + w1 * (1 - 2 * t); b.append((x, end + dip * math.sin(math.pi * t) + amp * abs(math.sin(math.pi * wave * t))))
    side = lambda s: [(512 + s * (w0 + (w1 - w0) * t**1.25), top + (end - top) * t) for t in np.linspace(0, 1, 8)]
    return np.array(side(1) + b[1:-1] + side(-1)[::-1])


def folds(A, m, top, end, w0, w1, n, c, op=.5, w=2.2):
    A.line(*[[(512 + w0 * k * .9, top + 8), (512 + (w0 + (w1 - w0) * .5) * k * .97, (top + end) / 2), (512 + w1 * k, end + 6)] for k in np.linspace(-1, 1, n + 2)[1:-1]], c=line_of(c), w=w, op=op, clip=m)


def puffs(A, c, trim):
    for s in (-1, 1):
        A.fill(path([(512 + s * x, y) for x, y in ((112, 545), (150, 548), (186, 580), (194, 624), (170, 654), (138, 654), (116, 620), (106, 580))]), c=c, ang=60)
        A.line([(512 + s * 150, 560), (512 + s * 156, 600), (512 + s * 152, 642)], [(512 + s * 128, 566), (512 + s * 132, 610)], [(512 + s * 172, 580), (512 + s * 176, 620)], c=line_of(c), w=2, op=.45)
        A.fill(turn(box(512 + s * 160 - 34, 640, 512 + s * 160 + 34, 656, 7), 512 + s * 160, 648, s * 42 * -1), c=trim, lw=2.4)


def dress(A):
    c = '#a9d3f5'; w = WHITE; puffs(A, c, w)
    F = flare(700, 832, 140, 196, 7); A.fill(flare(708, 844, 140, 198, 7), c=w, lw=2.6); m = A.fill(F, c=c, ang=80); folds(A, m, 700, 832, 140, 196, 7, c)
    b = A.fill(*fit(torso(712, 10), 4), c=c, ang=80, wob=.4)
    A.fill(*fit(np.array(band(694, 722, 10)), 5, s=3, cut=[np.array([(661, 640), (760, 640), (760, 830), (661, 830)])]), c=w, lw=2.6)
    for s in (-1, 1): A.fill(path([(512, 552, 1), (512 + s * 40, 550), (512 + s * 104, 540, 1), (512 + s * 112, 574), (512 + s * 72, 604), (512 + s * 22, 592)]), c=w, lw=2.6)
    buttons(A, [(512, 628), (512, 662)], '#fff6d8', 7)
    for s in (-1, 1): A.fill(path([(512, 708, 1), (512 + s * 26, 690), (512 + s * 48, 696), (512 + s * 46, 724), (512 + s * 24, 726)]), c=w, lw=2.2)
    A.fill(ell(512, 708, 9), c=w, lw=2)


def gown(A):
    c = '#f6b7cb'; g = '#fbd6e1'
    for s in (-1, 1): A.fill(path([(512 + s * x, y) for x, y in ((104, 556), (140, 552), (172, 578), (170, 616), (138, 632), (110, 606))]), c=g, ang=60)
    A.fill(flare(700, 892, 138, 262, 9, 10, 10), c=g, ang=80)
    m = A.fill(flare(700, 846, 138, 234, 8, 12, 16), c=c, ang=80); folds(A, m, 700, 846, 138, 234, 8, c)
    A.fill(path([(512, 716, 1), (560, 780), (600, 868), (512, 884), (424, 868), (464, 780)]), c='#fff3f6', lw=2.4); A.line([(512, 740), (512, 872)], [(494, 770), (466, 866)], [(530, 770), (558, 866)], c=line_of(g), w=1.8, op=.4)
    b = A.fill(*fit(torso(716, 14, UNECK), 4), c=c, ang=80, wob=.4)
    A.line([(470, 620), (478, 712)], [(554, 620), (546, 712)], c=line_of(c), w=2, op=.5)
    A.fill(path([(420, 546, 1), (440, 590), (478, 612), (512, 616), (546, 612), (584, 590), (604, 546, 1), (622, 560), (596, 618), (550, 640), (512, 644), (474, 640), (428, 618), (402, 560)]), c='#fff3f6', lw=2.6)
    for i, a in enumerate(np.linspace(20, 160, 9)): x, y = 512 + 92 * math.cos(math.radians(a)), 556 + 74 * math.sin(math.radians(a)); A.fill(ell(x, y, 5), c='#fff6d8', lw=1.3)
    for x, y in ((394, 838), (448, 756), (576, 756), (630, 838), (334, 850), (690, 850), (360, 778), (664, 778)):
        for k in range(5): A.fill(petal(x, y, 13, 12, -90 + 72 * k), c='#fff6fa', lw=1.4)
        A.fill(ell(x, y, 4), c=GOLD, line=False)
    for k in range(6): A.fill(petal(512, 712, 22, 20, -90 + 60 * k), c='#fffaf2', lw=1.8)
    A.fill(ell(512, 712, 8), c=GOLD, lw=1.6)


def suit(A, c, grow=6, end=872, neck=None, cuff=None):
    """上下がつながった体ぜんぶの服"""
    m2 = A.fill(*fit(legs(700, end), grow, s=5), c=c, ang=80, wob=.5)
    ms = sleeves(A, c, 'long', grow, cuff)
    t = torso(800, 4, neck); L = legs(690, end)
    m = A.fill(*trace((body(grow) & pmask(t)) | (body(grow) & pmask(L)), 5), c=c, ang=80, wob=.5)
    return m, ms


def moon(x, y, r, rot=-25):
    """三日月"""
    o = [(x + r * math.cos(a), y + r * math.sin(a)) for a in np.linspace(math.radians(50), math.radians(310), 24)]
    i = [(x + r * .42 + r * .78 * math.cos(a), y + r * .78 * math.sin(a)) for a in np.linspace(math.radians(282), math.radians(78), 18)]
    return turn(np.array(o + i), x, y, rot)


def pajama(A):
    c = '#aebcec'; w = '#fff6dc'
    lg = A.fill(*fit(legs(744, 866), 7), c=c, ang=80); ms = sleeves(A, c, 'long', 7, w); m = A.fill(*fit(torso(784, 14), 8), c=c, ang=80, wob=.5)
    g = np.random.default_rng(5)
    for x, y, r, k in ((420, 640, 13, 0), (590, 624, 12, 1), (452, 716, 13, 1), (598, 716, 14, 0), (402, 756, 9, 0), (552, 762, 9, 0), (418, 834, 11, 0), (596, 836, 11, 1), (470, 818, 7, 0), (340, 616, 10, 0), (688, 618, 11, 1), (356, 652, 8, 1), (668, 656, 8, 0)):
        if k: A.fill(moon(x, y, r * 1.15), c=YEL, lw=1.3, wob=0)
        else: A.fill(star(x, y, r), c=YEL, lw=1.4, wob=.1)
    A.line([(512, 640), (512, 792)], c=line_of(c), w=2.4, taper=.1); buttons(A, [(512, y) for y in (662, 704, 746)], w)
    for s in (-1, 1): A.fill(path([(512, 634, 1), (512 + s * 34, 574), (512 + s * 60, 548), (512 + s * 112, 538, 1), (512 + s * 116, 580), (512 + s * 78, 622, 1)]), c=w, lw=2.6)


def chick(A):
    c = '#ffe48f'; m, ms = suit(A, c, 9)
    A.fill(ell(512, 700, 92, 84), c='#fff8dd', line=False, sh='#ffeeb4', wob=.6); A.contour(ell(512, 700, 92, 84), '#e2bb62', 1.8)
    F = [(388 + 248 * t, 536 + 24 * math.sin(math.pi * t)) for t in np.linspace(0, 1, 14)]; G = []
    for i in range(8): x, y = 640 - 256 * (i + .5) / 8, 572 + 30 * math.sin(math.pi * (i + .5) / 8); G += [(x + 15 * math.cos(a), y + 14 * math.sin(a)) for a in np.linspace(-.1, math.pi + .1, 8)]
    A.fill(np.array(F + G), c='#fff6d0', lw=2.8, wob=.3)
    for s in (-1, 1):
        x = 512 + s * 80; A.fill(path([(x - 44, 872, 1), (x - 34, 846), (x + 34, 846), (x + 44, 872, 1), (x + 60, 910), (x + 30, 926), (x + 14, 912, 1), (x, 930), (x - 14, 912, 1), (x - 30, 926), (x - 60, 910)]), c=ORG, lw=3)
    A.fill(heart(512, 690, 24), c='#ffd77c', lw=2)


def stage(A):
    """きらきらのステージ衣装（自分で考えた形：白い上着、七色のかざりひも、金のふち）"""
    c = '#fffaf4'; b = '#aac4f0'
    lg = A.fill(*fit(legs(740, 866), 5), c=c, ang=80)
    seven = ['#f4a09c', '#f8bf8f', '#fbe192', '#a9d9a3', '#a4cdf5', '#b7b6f0', '#e9b2de']
    for s in (-1, 1): A.line([(512 + s * 138, 770), (512 + s * 126, 830), (512 + s * 116, 872)], c=GOLD, w=6, taper=.05, clip=lg)
    ms = sleeves(A, c, 'long', 6, GOLD)
    m = A.fill(*fit(torso(780, 12), 6, cut=[np.array([(512, 700), (548, 840), (476, 840)], 'f8')]), c=c, ang=80, wob=.4)
    P1 = path([(440, 549, 1), (512, 559), (584, 549, 1), (564, 640), (512, 712, 1), (460, 640)]); q = A.fill(P1, c=b, lw=2.6)
    g = np.random.default_rng(3)
    for _ in range(26):
        x, y = g.uniform(450, 574), g.uniform(560, 700); A.flat(star(x, y, g.uniform(3, 7), .35, 4), c='#ffffff', op=.95, clip=q, soft=.3, wob=0)
    for s in (-1, 1):
        A.fill(path([(512 + s * 116, 538, 1), (512 + s * 72, 549, 1), (512 + s * 52, 640), (512, 712, 1), (512 + s * 78, 664, 1), (512 + s * 70, 640, 1), (512 + s * 112, 620, 1), (512 + s * 128, 566)]), c='#fff0c4', lw=2.6)
        x = 512 + s * 142; A.fill(ell(x, 556, 44, 17, s * 30), c=GOLD, lw=2.6)
        for i in range(7): t = (i - 3) * 11; a = math.radians(s * 30); px, py = x + t * math.cos(a), 562 + t * math.sin(a); A.line([(px, py + 4), (px + s * 2, py + 32)], c=line_of(GOLD), w=5, taper=.1); A.line([(px, py + 4), (px + s * 2, py + 32)], c='#ffe7a0', w=3, taper=.1)
    for i, col in enumerate(seven):      # 胸の七色のひも
        d = i * 5.2; A.line([(604 + 0 * d, 640 + d * .3), (596 - d * .5, 690 + d), (560 - d * .2, 700 + d * 1.2), (536, 690 + d * .8)] if 0 else [(634, 612 + d), (600, 664 + d), (566, 676 + d), (538, 700 + d)], c=col, w=3.2, taper=.1, clip=m, wob=.2)
    A.fill(star(632, 622, 19), c=GOLD, lw=2.2); buttons(A, [(448, 712), (456, 748), (576, 748)], GOLD, 7)
    hemline(A, 774, 12, GOLD, m, 5, 1)


# ================= 下の服 =================
def pants(A, c, top=736, end=866, grow=6, line=True):
    m = A.fill(*fit(legs(top, end), grow, s=4), c=c, ang=80, wob=.5)
    A.line([(512, top + 14), (512, 822)], c=line_of(c), w=2.2, op=.6)
    A.line([(384, top + 34), (408, top + 46), (430, top + 26)], [(640, top + 34), (616, top + 46), (594, top + 26)], c=line_of(c), w=2, op=.6, clip=m)
    return m


def waist(A, c, y=736, h=20, grow=6):
    return A.fill(*fit(np.array(band(y, y + h, 12)), grow, s=3, cut=[np.array([(664, 640), (760, 640), (760, 860), (664, 860)])]), c=c, lw=2.6, wob=.3)


def cuffs(A, c, y=850, h=22, grow=9):
    for s in (-1, 1): A.fill(*fit(np.array([(512, y), (512 + s * 142, y), (512 + s * 142, y + h), (512, y + h)], 'f8'), grow, s=3, cut=[np.array([(506, 700), (518, 700), (518, 900), (506, 900)])]), c=c, lw=2.6, wob=.3)


def jeans(A):
    c = DENIM; m = pants(A, c); waist(A, mix(c, '#5c7fb4', .25)); cuffs(A, '#c8dcf4')
    A.fill(ell(512, 757, 8), c=GOLD, lw=1.8); A.flat(ell(436, 806, 24, 16), ell(588, 806, 24, 16), c='#bcd5f3', op=.55, soft=6, clip=m)
    A.line([(526, 760), (524, 800), (512, 816)], [(388, 772), (412, 786), (436, 764)], [(636, 772), (612, 786), (588, 764)], c='#ffe0a6', w=1.8, op=.9, clip=m)


def shorts(A):
    c = '#ecd2a4'; m = A.fill(*fit(legs(738, 836), 11, s=4), c=c, ang=80, wob=.5); A.line([(512, 752), (512, 822)], c=line_of(c), w=2.2, op=.6)
    waist(A, '#b98d62', 738, 17, 9); A.fill(box(496, 744, 528, 770, 5), c=GOLD, lw=2.2); A.fill(box(504, 751, 520, 763, 3), c='#b98d62', lw=1.4)
    A.line([(376, 822), (440, 826), (490, 822)], [(534, 822), (584, 826), (648, 822)], c=line_of(c), w=2, op=.6, clip=m); A.line([(386, 768), (410, 784), (432, 766)], [(638, 768), (614, 784), (592, 766)], c=line_of(c), w=2, op=.6, clip=m)


def checkpants(A):
    c = '#f2b9a6'; m = A.fill(*fit(legs(736, 866), 7, s=4), c=c, ang=80, wob=.5)
    A.line(*[[(x, 730), (x + (x - 512) * -.05, 880)] for x in range(372, 660, 28)], c='#fff4e4', w=5, taper=.02, op=.85, clip=m); A.line(*[[(350, y), (512, y + 9), (674, y)] for y in range(764, 870, 26)], c='#fff4e4', w=5, taper=.02, op=.85, clip=m)
    A.line(*[[(x + 14, 730), (x + 14 + (x - 512) * -.05, 880)] for x in range(372, 660, 28)], c='#c9786a', w=1.8, taper=.02, op=.7, clip=m)
    for p in fit(legs(736, 866), 7, s=4): A.contour(p, line_of(c), 3)
    A.line([(512, 752), (512, 822)], c=line_of(c), w=2.4, op=.7); waist(A, mix(c, '#c9786a', .3))


def slacks(A):
    c = NIGHT; m = pants(A, c, 736, 868, 4); waist(A, '#93a0d2', 736, 18, 4)
    A.line([(434, 770), (438, 862)], [(590, 770), (586, 862)], c='#a9b4de', w=2.4, op=.8, clip=m); A.line([(378, 762), (386, 820), (396, 868)], [(646, 762), (638, 820), (628, 868)], c='#a9b4de', w=5, op=.9, clip=m, taper=.05)
    A.fill(ell(512, 757, 6), c=GOLD, lw=1.6)


def overalls(A):
    c = DENIM; d = mix(c, '#5c7fb4', .25); st = '#ffe0a6'
    for s in (-1, 1): A.fill(path([(512 + s * 114, 540, 1), (512 + s * 86, 546, 1), (512 + s * 58, 640, 1), (512 + s * 84, 640, 1)]), c=c, lw=2.8)
    m = A.fill(*trace((body(8) & pmask(legs(720, 866))) | pmask(poly([(426, 626), (598, 626), (616, 740), (408, 740)], 8)), 4), c=c, ang=80, wob=.5)
    A.line([(436, 638), (588, 638)], c=st, w=2, op=.9, taper=.05); A.line([(512, 770), (512, 822)], c=line_of(c), w=2.2, op=.6); A.line([(366, 734), (420, 742), (512, 748), (604, 742), (660, 734)], c=line_of(c), w=2.4, op=.6, clip=m)
    A.fill(path([(456, 668, 1), (568, 668, 1), (566, 716), (546, 734, 1), (478, 734, 1), (458, 716)]), c=mix(c, '#ffffff', .14), lw=2.4); A.line([(462, 680), (562, 680)], c=st, w=1.8, op=.9, taper=.05)
    note(A, 500, 716, 9, YEL, 1, 1.5)
    for s in (-1, 1): A.fill(ell(512 + s * 71, 645, 10), c=GOLD, lw=2); A.line([(512 + s * 132, 768), (512 + s * 106, 784), (512 + s * 84, 760)], c=st, w=1.8, op=.9)
    cuffs(A, '#c8dcf4', 850, 22, 11)


def skirt(A):
    c = '#f4a8a4'; F = flare(742, 822, 142, 188, 9, 5, 14); m = A.fill(F, c=c, ang=80)
    for i, k in enumerate(np.linspace(-1, 1, 11)[1:-1]): A.line([(512 + 142 * k, 748), (512 + 188 * k, 834)], c=line_of(c), w=2.4, op=.55, clip=m)
    A.line([(330, 808), (420, 820), (512, 824), (604, 820), (694, 808)], c='#fffaf2', w=5, taper=.05, op=.95, clip=m); waist(A, mix(c, '#d9706e', .25), 736, 18, 6)


def tutu(A):
    for i, (e, w, c) in enumerate(((812, 236, '#e9defb'), (800, 218, '#dccdf7'), (786, 196, '#f3ebff'))):
        F = flare(744, e, 138, w, 11 - i, 9, 16); m = A.fill(F, c=c, lw=2.4); folds(A, m, 744, e, 138, w, 13, c, .35, 1.6)
    waist(A, PUR, 734, 22, 5)
    for x, y in ((372, 792), (440, 806), (512, 790), (584, 806), (652, 792), (320, 806), (704, 806)): A.flat(star(x, y, 9, .35, 4), c='#ffffff', soft=.3, wob=0); A.flat(star(x, y, 5, .35, 4), c='#ffe89a', soft=.3, wob=0)
    for s in (-1, 1): A.fill(path([(512, 752, 1), (512 + s * 24, 736), (512 + s * 42, 742), (512 + s * 40, 768), (512 + s * 22, 768)]), c='#fbf6ff', lw=2)
    A.fill(ell(512, 752, 8), c='#fbf6ff', lw=1.8)


def pianoskirt(A):
    c = '#fffdf6'; F = flare(742, 826, 142, 186, 1, 0, 18); m = A.fill(F, c=c, ang=80, tex=.4); n = 14
    X = lambda k, t: (512 + (142 + 44 * t) * k, 742 + 84 * t + 18 * math.sin(math.pi * (k + 1) / 2) * (.6 + .4 * t))
    ks = np.linspace(-1, 1, n + 1); A.line(*[[X(k, 0), X(k, 1.1)] for k in ks[1:-1]], c='#8d98b8', w=1.6, taper=.02, clip=m)
    for i in range(1, n):
        if i % 7 in (3, 0): continue
        a, b = ks[i] - .042, ks[i] + .042; A.fill(poly([X(a, .05), X(b, .05), X(b, .62), X(a, .62)], 2), c=INK, lw=1.4, clip=m, wob=.2)
    A.contour(F, line_of(c), 3); waist(A, RED, 736, 18, 6)


# ================= 足もと =================
FEET = (430, 594)


def foot(top, grow=5, s=4):
    return [fit(np.array([(512, top), (512 + k * 160, top), (512 + k * 160, 940), (512, 940)], 'f8'), grow, s=s, cut=[np.array([(508, 700), (516, 700), (516, 940), (508, 940)])]) for k in (-1, 1)]


def shoe(A, c, top, grow=5, sole=None, sh=14):
    ms = []
    for k, p in zip((-1, 1), foot(top, grow)):
        m = A.fill(*p, c=c, wob=.4); ms.append(m)
        if sole is not None:
            y = 926 + grow - sh; x = 512 + k * 82; A.fill(*fit(np.array([(512, y), (512 + k * 170, y), (512 + k * 170, 945), (512, 945)], 'f8'), grow + 1, s=3, cut=[np.array([(508, 700), (516, 700), (516, 945), (508, 945)])]), c=sole, lw=2.6, wob=.3)
    return ms


def lace(A, x, y, w, c='#fffaf2', n=2):
    for i in range(n): A.line([(x - w, y + i * 12), (x, y + 4 + i * 12), (x + w, y + i * 12)], c=line_of('#e8e2d8'), w=6, taper=.05); A.line([(x - w, y + i * 12), (x, y + 4 + i * 12), (x + w, y + i * 12)], c=c, w=3.6, taper=.05)


def sneakers(A):
    ms = shoe(A, RED, 868, 6, WHITE, 18)
    for k, m in zip((-1, 1), ms):
        x = 512 + k * 82; A.fill(path([(x - 34, 915, 1), (x - 26, 897), (x, 890), (x + 26, 897), (x + 34, 915, 1)]), c='#fffaf2', lw=2.2); lace(A, x, 872, 20, n=1); A.fill(star(x + k * 45, 890, 9), c=YEL, lw=1.6)
        A.line([(x - 48, 921), (x, 923), (x + 48, 921)], c=RED, w=2.6, op=.85, taper=.1)


def boots(A):
    c = '#c99a70'; shoe(A, c, 838, 7, '#9a7454', 14)
    for k, p in zip((-1, 1), (0, 0)):
        x = 512 + k * 74; A.fill(*fit(np.array([(512, 834), (512 + k * 142, 834), (512 + k * 142, 856), (512, 856)], 'f8'), 11, s=3, cut=[np.array([(507, 700), (517, 700), (517, 940), (507, 940)])]), c='#fff0d6', lw=2.6); lace(A, x, 872, 20, '#ffe9bd', 2)


def rainboots(A):
    c = '#ffe07a'; shoe(A, c, 836, 7, '#f7c65c', 13)
    for k in (-1, 1):
        x = 512 + k * 76; A.fill(*fit(np.array([(512, 832), (512 + k * 142, 832), (512 + k * 142, 848), (512, 848)], 'f8'), 10, s=3, cut=[np.array([(507, 700), (517, 700), (517, 940), (507, 940)])]), c='#f7c65c', lw=2.4); A.shine(x - 28, 890, 8, 13, 20); A.fill(path([(x + 8, 862, 1), (x + 17, 880), (x + 8, 889), (x - 1, 880)]), c=BLUE, lw=1.8)


def socks(A):
    c = '#fffaf2'; ms = shoe(A, c, 838, 4)
    for m in ms:
        for y, q in ((846, '#f4a099'), (866, '#9cc6f2'), (886, '#f4a099'), (906, '#9cc6f2')): A.flat(np.array([(350, y), (680, y), (680, y + 9), (350, y + 9)], 'f8'), c=q, op=.9, clip=m)
    for p in foot(838, 4): [A.contour(q, line_of(c), 3) for q in p]


def slippers(A):
    c = '#fffaf4'; shoe(A, c, 876, 8)
    for k in (-1, 1):
        x = 512 + k * 82
        for s in (-1, 1): A.fill(turn(path([(x - 9, 882, 1), (x - 12, 852), (x, 832), (x + 12, 852), (x + 9, 882, 1)]), x, 884, -s * 20), c=c, lw=2.6); A.fill(turn(ell(x, 858, 5, 15), x, 884, -s * 20), c='#fbc8d2', line=False)
        A.fill(ell(x - 16, 900, 4, 5), ell(x + 16, 900, 4, 5), c='#5d6a92', line=False, wob=0); A.flat(ell(x - 28, 909, 8, 5), ell(x + 28, 909, 8, 5), c='#fbc0cc', op=.9, soft=1.5); A.line([(x - 6, 908), (x, 912), (x + 6, 908)], c='#5d6a92', w=2, wob=0)


def ballet(A):
    c = '#f9b9c9'; shoe(A, c, 884, 5)
    for k in (-1, 1):
        x = 512 + k * 78; A.line([(x - 44, 892), (x + 38, 862)], [(x + 44, 892), (x - 38, 862)], [(x - 38, 862), (x + 36, 840)], [(x + 38, 862), (x - 36, 840)], c=line_of(c), w=7, taper=.05); A.line([(x - 44, 892), (x + 38, 862)], [(x + 44, 892), (x - 38, 862)], [(x - 38, 862), (x + 36, 840)], [(x + 38, 862), (x - 36, 840)], c='#fcd3dd', w=4.4, taper=.05)
        for s in (-1, 1): A.fill(path([(x, 890, 1), (x + s * 14, 880), (x + s * 26, 882), (x + s * 25, 900), (x + s * 13, 900)]), c='#fcd3dd', lw=1.8)
        A.fill(ell(x, 890, 6), c='#fcd3dd', lw=1.6)


def loafers(A):
    c = NIGHT; shoe(A, c, 878, 5, '#59638f', 11)
    for k in (-1, 1): x = 512 + k * 82; A.shine(x - 24, 896, 13, 6, -20, .6); A.fill(path([(x - 34, 888, 1), (x, 880), (x + 34, 888, 1), (x + 32, 902, 1), (x, 896), (x - 32, 902, 1)]), c='#93a0d2', lw=2); A.fill(ell(x, 890, 6), c=GOLD, lw=1.6)


def wingboots(A):
    c = '#fff0c4'; shoe(A, c, 846, 6, GOLD, 13)
    for k in (-1, 1):
        x = 512 + k * 122
        for i, (L, a) in enumerate(((62, -62), (54, -36), (42, -8))): A.fill(petal(x, 878, L, 24, a if k > 0 else 180 - a), c='#fffdf8', lw=2.4)
        A.fill(ell(x, 878, 9), c=GOLD, lw=1.8); A.line([(512 + k * 30, 862), (512 + k * 76, 868), (512 + k * 120, 860)], c=GOLD, w=5, taper=.05)


CLOTHES = {'tee-stripe': tee_stripe, 'tee-keys': tee_keys, 'hoodie': hoodie, 'sweater': sweater, 'sailor': sailor, 'vest': vest, 'cardigan': cardigan, 'denimjacket': denim_jacket, 'tailcoat': tailcoat,
           'dress': dress, 'gown': gown, 'pajama': pajama, 'chick': chick, 'stage': stage,
           'jeans': jeans, 'shorts': shorts, 'checkpants': checkpants, 'slacks': slacks, 'overalls': overalls, 'skirt': skirt, 'tutu': tutu, 'pianoskirt': pianoskirt,
           'sneakers': sneakers, 'boots': boots, 'rainboots': rainboots, 'socks': socks, 'slippers': slippers, 'ballet': ballet, 'loafers': loafers, 'wingboots': wingboots}
CLOTHES_BACK = {'tailcoat': tailcoat_back}
