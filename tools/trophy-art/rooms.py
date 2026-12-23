"""7色の部屋の背景。1000×1380。棚の上の面は y=560 と y=920、床は y=1030 から。
棚1つに5つ（左から x=120, 310, 500, 690, 880）、ピアノは床の (330, 1330)、がちゃんは床の右"""
from soft import *
from motifs_a import note8, note1, sakura, WOOD, GOLD
from motifs_b import ROOM_COL

W, H, FLOOR = 1000, 1380, 1030
SHELF = (560, 920)


def wall(p, c, c2, pat=None, pc=None):
    p.flat(rr(0, 0, W, H, 0), c)
    g = skia.GradientShader.MakeLinear([skia.Point(0, 0), skia.Point(300, FLOOR)], [col(c), col(c2)])
    p.c.drawRect(skia.Rect.MakeLTRB(0, 0, W, FLOOR), skia.Paint(Shader=g))
    if pat == 'stripe':
        for x in range(0, W, 100): p.flat(rr(x, 0, x + 50, FLOOR, 0), pc, .4)
    if pat == 'dot':
        for j, y in enumerate(range(40, FLOOR, 84)):
            for x in range(40 + (j % 2) * 48, W, 96): p.dot(x, y, 7, pc, .6)
    if pat == 'check':
        for x in range(0, W, 120): p.flat(rr(x, 0, x + 60, FLOOR, 0), pc, .22)
        for y in range(0, FLOOR, 120): p.flat(rr(0, y, W, y + 60, 0), pc, .22)
    for _ in range(70):         # 水彩の大きな筆のあと
        x, y = p.g.random() * W, p.g.random() * FLOOR; L = 120 + p.g.random() * 240
        p._stroke([(x + L * t / 8, y + 14 * math.sin(t * .6)) for t in range(9)], 26 + p.g.random() * 40, '#ffffff' if p.g.random() < .6 else c2, .13)

def floor(p, c, c2, tile=False):
    p.fill(rr(-20, FLOOR, W + 20, H + 20, 0), c, c2, lo=0, shade=.3, light=.2)
    ln = mix(c2, INK, .35)
    if tile:
        for k in range(-6, 17): p.line([(500 + (k * 100 - 500) * .72, FLOOR), (500 + (k * 100 - 500) * 1.35, H)], ln, 3, .3, False)
        for y in (1092, 1176, 1280): p.line([(0, y), (W, y)], ln, 3, .3, False)
    else:
        for y in (1086, 1156, 1240, 1334): p.line([(0, y), (500, y + 2), (W, y)], ln, 3.5, .4, False)
        for i, (a, b) in enumerate(((1030, 1086), (1086, 1156), (1156, 1240), (1240, 1334))):
            for x in range(120 + (i % 2) * 130, W, 280): p.line([(x, a), (x, b)], ln, 3, .35, False)
    p.fill(rr(-20, FLOOR - 26, W + 20, FLOOR + 6, 4), '#fffaf0', '#e9dfd2', lw=4, brush=.3)

def shelves(p, key):
    c1, c2, d = ROOM_COL[key]
    for y in SHELF:
        p.flat(rr(30, y + 26, W - 30, y + 66, 10), mix(d, '#6b6a8a', .5), .2, 9)
        for x in (90, W - 90): p.fill(path(f'M{x-14} {y+20}L{x+14} {y+20}L{x+14} {y+76}Q{x-14} {y+70} {x-14} {y+20}Z'), '#d9a876', '#a9754c', lw=4)
        p.fill(rr(20, y, W - 20, y + 30, 10), '#e8bd8c', '#c08d5c', lw=5, brush=.5)
        p.fill(rr(20, y + 22, W - 20, y + 36, 7), c1, c2, lw=4, brush=.3)

def rug(p, c1, c2, cx=330):
    p.fill(ell(cx, 1316, 300, 52), c1, c2, lw=5, brush=.5); p.line(ell(cx, 1316, 264, 40), '#ffffff', 5, .6, False)

def bunting(p, cs, y=40, sag=50):
    pts = [(x, y + sag * (1 - ((x - 500) / 500) ** 2)) for x in range(-20, 1040, 20)]
    p.line(blob(pts[::4], False), '#8a7a86', 5, .8, False)
    for i, x in enumerate(range(50, 1000, 90)):
        yy = y + sag * (1 - ((x - 500) / 500) ** 2); p.fill(rounded(poly([(x - 34, yy), (x + 34, yy), (x, yy + 62)]), 6), cs[i % len(cs)], lw=4)

def window(p, x0, y0, x1, y1, sky, sky2, frame='#fffaf0', arch=False, inner=None):
    o = path(f'M{x0} {y1}L{x0} {y0+80}Q{(x0+x1)/2} {y0-60} {x1} {y0+80}L{x1} {y1}Z') if arch else rr(x0, y0, x1, y1, 16)
    p.fill(o, sky, sky2, lw=5, brush=.3); p.clip(o)
    if inner: inner()
    p.unclip()
    p.line(o, mix(frame, '#8a6a50', .55), 22, 1, False); p.line(o, frame, 14, 1, False)
    p.line([((x0 + x1) / 2, y0 + (20 if arch else 4)), ((x0 + x1) / 2, y1)], frame, 10, 1, False); p.line([(x0, (y0 + y1) / 2 + 10), (x1, (y0 + y1) / 2 + 10)], frame, 10, 1, False)
    p.fill(rr(x0 - 22, y1 - 6, x1 + 22, y1 + 18, 8), frame, '#dfd3c2', lw=4)

def spot(p, x, y, ang, c='#fff3c4'):
    p.flat(rot(path(f'M{x-22} {y}L{x+22} {y}L{x+170} {y+760}L{x-170} {y+760}Z'), ang, x, y), c, .3, 14)

def red(p):         # 歌うステージ
    wall(p, '#fdeee6', '#f8d9cf', 'stripe', '#f9d3ca'); floor(p, '#ecbb8e', '#cf966a')
    spot(p, 300, 60, 8); spot(p, 700, 60, -8)
    shelves(p, 'r'); rug(p, '#ee8076', '#c24c50')
    for s in (1, -1):
        f = lambda x: x if s == 1 else W - x
        p.fill(path(f'M{f(-20)} 0L{f(150)} 0C{f(146)} 120 {f(104)} 220 {f(30)} 300L{f(26)} 1030L{f(-20)} 1030Z'), '#ee7a70', '#b8444c', lw=5)
        for k in (18, 62, 104): p.line([(f(k), 0), (f(k * .75), 130), (f(k * .2), 230)], '#a03a46', 5, .5)
        p.fill(rot(rr(f(28) - 34, 276, f(28) + 34, 302, 10), -24 * s, f(28), 289), GOLD, lw=4)
    p.fill(path('M-20 0L1020 0L1020 60' + ''.join(f'Q{1020-130*k-65} 128 {1020-130*(k+1)} 60' for k in range(8)) + 'Z'), '#f28a7e', '#cc545a', lw=5)
    for k in range(1, 8): p.fill(ell(1020 - 130 * k, 66, 12, 16), GOLD, lw=3)
    for x in (300, 700): p.fill(rot(rr(x - 34, 96, x + 34, 162, 14), 0, x, 130), '#6d6f86', '#4d5068', lw=4); p.fill(ell(x, 162, 32, 12), '#fff0b0', lw=4)
    p.fill(tr(note8(), 380, 120, .55), '#f5a79c', lw=5, lo=.7); 

def pink(p):        # 桜のみえる小さな映画館
    wall(p, '#fef0f5', '#fbdce8', 'dot', '#f7c3d6'); floor(p, '#f3c9cf', '#d8969f')
    def sc():
        for x, y, r in ((130, 250, 80), (60, 180, 70), (210, 200, 60)): p.flat(ell(x, y, r, r * .7), '#f9b7cf', .9, 6)
        p.line([(40, 300), (110, 220), (250, 150)], '#9c6a5c', 12, .9)
        for x, y, r in ((90, 190, 18), (150, 230, 20), (200, 160, 17), (120, 140, 15), (60, 240, 16)): sakura(p, x, y, r)
    window(p, 50, 60, 260, 290, '#d8eefb', '#c3e0f5', arch=False, inner=sc)
    # スクリーン
    p.fill(rr(340, 44, 780, 270, 14), '#8f5f80', '#6d4364', lw=5); p.fill(rr(360, 62, 760, 252, 8), '#fffaf4', '#f3e3ea', lw=4, brush=.5)
    p.fill(rounded(star(560, 150, 62), 12), '#ffe08a', lw=5); p.sparkle(440, 110, 22, '#f7a9c6'); p.sparkle(680, 190, 24, '#f7a9c6'); p.line([(420, 216), (560, 226), (700, 216)], '#e3a8bf', 5, .7)
    p.fill(rot(ell(880, 150, 52), 0, 0, 0), '#fff2f7', '#f0c0d3', lw=5); p.line([(880, 150), (880, 118)], '#a8557f', 6); p.line([(880, 150), (902, 164)], '#a8557f', 6)
    shelves(p, 'p'); rug(p, '#f9a8c8', '#dd6699')
    for x, y, r in ((610, 1140, 16), (920, 1090, 14), (70, 1130, 15), (600, 1350, 13), (560, 1066, 12)): sakura(p, x, y, r)

def green(p):       # 木もれ日のカフェ
    wall(p, '#f5f8ea', '#dfeedb', 'check', '#d3e8cd'); floor(p, '#e4b98a', '#bd8a5c')
    p.fill(rr(320, 60, 680, 280, 14), '#c9965f', '#9f6d40', lw=5); p.fill(rr(338, 78, 662, 262, 8), '#5c8a72', '#456e5a', lw=4)
    p.line([(376, 116), (440, 110), (520, 116)], '#f4f7ea', 8, .85); p.line([(376, 150), (480, 150)], '#f4f7ea', 6, .6); p.line([(376, 182), (460, 180)], '#f4f7ea', 6, .6); p.line([(376, 214), (490, 214)], '#f4f7ea', 6, .6)
    p.line(path('M550 160L628 160C630 206 612 226 590 226C566 226 548 206 550 160Z'), '#f4f7ea', 6, .9, False); p.line([(628, 172), (650, 186), (622, 204)], '#f4f7ea', 6, .9); p.line([(574, 146), (568, 130), (580, 116)], '#f4f7ea', 5, .8); p.line([(602, 146), (596, 130), (608, 116)], '#f4f7ea', 5, .8)
    for x, L in ((130, 110), (870, 110)):
        p.line([(x, 0), (x, L)], '#7a7280', 5, .9, False); p.fill(path(f'M{x-60} {L+66}C{x-52} {L+10} {x-20} {L} {x} {L}C{x+20} {L} {x+52} {L+10} {x+60} {L+66}Z'), '#8fd09b', '#5ba673', lw=5); p.flat(ell(x, L + 86, 74, 50), '#fff0b0', .5, 16); p.fill(ell(x, L + 68, 24, 16), '#fff3bf', lw=4)
    shelves(p, 'g'); rug(p, '#a4dcaa', '#63ad78');
    for x in (30, 960):
        for i in range(7): p.fill(rot(ell(x + (-1) ** i * 14, 600 + i * 36, 22, 12), 30 * (-1) ** i, x, 600 + i * 36), '#9ad8a2', '#63ad78', lw=3)

def blue(p):        # 星の見える保健室
    wall(p, '#eaf3fd', '#cfe1f6', 'dot', '#ffffff'); floor(p, '#c9d8ec', '#93aed4', tile=True)
    def sc():
        p.flat(ell(500, 330, 420, 130), '#5b7fbe', .6, 20)
        for x, y, r in ((330, 90, 13), (400, 160, 9), (470, 80, 11), (545, 140, 14), (610, 76, 9), (690, 190, 12), (360, 220, 9), (450, 226, 8), (690, 90, 8)): p.sparkle(x, y, r * 1.5, '#ffeeb0')
        m = skia.Op(ell(600, 214, 44), ell(580, 200, 40), skia.PathOp.kDifference_PathOp); p.fill(m, '#ffe9a0', '#f4c964', lw=4)
        p.line([(330, 90), (400, 160), (470, 80), (545, 140), (610, 76)], '#cfe0fb', 3, .8, False)
    window(p, 280, 40, 720, 278, '#4f74b6', '#33528f', inner=sc)
    for s in (1, -1):
        f = lambda x: x if s == 1 else W - x
        p.fill(path(f'M{f(214)} 20L{f(330)} 20C{f(326)} 120 {f(300)} 180 {f(262)} 214C{f(274)} 250 {f(276)} 280 {f(276)} 306L{f(204)} 306Z'), '#c3dcf8', '#86b0e4', lw=5); p.fill(rot(rr(f(250) - 26, 200, f(250) + 26, 220, 8), 0, 0, 0), '#f7c265', lw=4)
    p.line([(180, 20), (820, 20)], '#7a6a5c', 12, .95, False)
    p.fill(rr(50, 90, 160, 250, 12), '#ffffff', '#dde8f5', lw=5); p.fill(tr(path('M100 80C40 40 30 0 60 -8Q86 -12 100 14Q114 -12 140 -8C170 0 160 40 100 80Z'), 45, 142, .6), '#f7a3b4', lw=4); p.line([(74, 206), (136, 206)], '#9db7da', 6, .8); p.line([(74, 226), (120, 226)], '#9db7da', 6, .8)
    p.fill(rr(840, 90, 950, 250, 12), '#ffffff', '#dde8f5', lw=5)
    for i, y in enumerate((116, 146, 172, 194, 212)): 
        s = 26 - i * 4.5; p.line([(895 - s / 2, y), (895 + s / 2, y)], '#5f82b8', 7 - i, .9, False); p.line([(895, y - s / 2.6), (895, y + s / 2.6)], '#5f82b8', 7 - i, .9, False)
    shelves(p, 'b'); rug(p, '#a9d0f5', '#6d9fdc')

def yellow(p):      # ひだまりのレッスン室
    wall(p, '#fffbea', '#fdeec4', 'stripe', '#fff3cf'); floor(p, '#efc78c', '#cc9554')
    def sc():
        p.flat(ell(500, 90, 60), '#fff2b8', 1, 4); p.flat(ell(500, 90, 120), '#fff2b8', .5, 26)
        p.flat(ell(320, 300, 160, 70), '#a9d89a', 1, 2); p.flat(ell(640, 310, 220, 80), '#93cb8d', 1, 2)
        for x, y in ((360, 210), (430, 224), (600, 222), (676, 212)):
            p.line([(x, y), (x, y + 60)], '#5f9f68', 5, .9, False)
            for k in range(9): p.dot(x + 15 * math.cos(k * .7), y + 15 * math.sin(k * .7), 7, '#ffc652')
            p.dot(x, y, 10, '#b5774a')
    window(p, 270, 40, 730, 270, '#cfeafb', '#e8f5fb', inner=sc)
    p.flat(path('M280 280L720 280L900 1030L460 1030Z'), '#fff6c8', .5, 16)
    for s in (1, -1):
        f = lambda x: x if s == 1 else W - x
        p.fill(path(f'M{f(206)} 16L{f(316)} 16C{f(308)} 130 {f(268)} 200 {f(258)} 300L{f(196)} 300Z'), '#fff0bc', '#f3cf74', lw=5)
    p.line([(180, 18), (820, 18)], '#a8754a', 12, .95, False)
    p.fill(rr(50, 60, 160, 280, 50), '#e9f5fb', '#c6e0ee', lw=5); p.line(rr(50, 60, 160, 280, 50), '#d99a4e', 10, 1, False); p.shine([(76, 170), (80, 120), (104, 92)], 12, .9)
    p.fill(tr(note8(), 800, 70, .6), '#f7c55e', lw=5)
    shelves(p, 'y'); 
    for x in (120, 880): p.fill(rr(x - 7, 1010, x + 7, 1120, 4), '#d9a876', lw=4)
    p.fill(rr(-20, 1000, W + 20, 1018, 8), '#e8bd8c', '#c08d5c', lw=4); rug(p, '#ffe194', '#f0b554')

def purple(p):      # 作戦とネタの部屋
    wall(p, '#f4effb', '#e0d3f2', 'check', '#e2d5f4'); floor(p, '#dcc8e6', '#b79bcb')
    p.fill(rr(290, 40, 710, 280, 14), '#d9a876', '#ac7448', lw=5); p.fill(rr(308, 58, 692, 262, 8), '#f3dcb4', '#e2c391', lw=4)
    cs = ('#fffdf6', '#fde2ec', '#e4eefb', '#fff0c4', '#e9defa', '#dff2df')
    P = [(370, 112), (480, 98), (600, 116), (410, 208), (530, 196), (640, 210)]
    p.line([P[0], P[1], P[4], P[2]], '#e0687a', 4, .8, False); p.line([P[3], P[4], P[5]], '#e0687a', 4, .8, False)
    for i, (x, y) in enumerate(P):
        p.fill(rot(rr(x - 42, y - 32, x + 42, y + 32, 5), (-6, 4, -3, 5, -4, 6)[i], x, y), cs[i], lw=4); p.dot(x, y - 26, 6, '#e0687a')
        if i % 3 == 0: p.fill(ell(x, y + 4, 14), '#ffffff', lw=3); p.line([(x - 5, y + 7), (x, y + 11), (x + 5, y + 7)], '#4a3572', 3); p.dot(x - 5, y + 1, 2.2, '#4a3572'); p.dot(x + 5, y + 1, 2.2, '#4a3572')
        elif i % 3 == 1: p.fill(tr(note8(), x - 200 * .16, y - 190 * .16, .16), '#8d6bc6', lw=9)
        else: p.line([(x - 24, y - 4), (x + 24, y - 4)], '#9a86bd', 4); p.line([(x - 24, y + 10), (x + 12, y + 10)], '#9a86bd', 4)
    # ネオンの音符と、幕
    for x, q in ((130, star(130, 160, 62)), ): p.line(rounded(q, 10), '#f7a9d0', 20, .3, False); p.line(rounded(q, 10), '#f58abf', 9, 1, False); p.line(rounded(q, 10), '#fff0f8', 3, 1, False)
    q = tr(note8(), 770, 66, .56); p.line(q, '#9fd0ff', 20, .3, False); p.line(q, '#7ab4f4', 9, 1, False); p.line(q, '#f0f8ff', 3, 1, False)
    shelves(p, 'v'); rug(p, '#b99be6', '#8765bf')

def orange(p):      # 夕やけのダンススタジオ
    wall(p, '#fff4e6', '#fcdcbc', None); floor(p, '#f0c79c', '#d8a472')
    def sc():
        p.flat(rr(0, 0, 1000, 160, 0), '#ffd9a0', .8, 30); p.flat(ell(500, 236, 66), '#ff9a62', 1, 2); p.flat(ell(500, 236, 110), '#ffd08a', .5, 22)
        for x, w, h in ((250, 60, 70), (312, 46, 110), (360, 64, 56), (590, 56, 96), (650, 70, 60), (724, 46, 100)): p.flat(rr(x, 290 - h, x + w, 300, 4), '#b56a68', .75)
        for x, y in ((262, 240), (324, 200), (334, 230), (604, 216), (620, 240), (740, 214)): p.flat(rr(x, y, x + 9, y + 12, 2), '#ffe9a8')
    window(p, 230, 84, 770, 286, '#ffb884', '#f78f6c', inner=sc)
    bunting(p, ['#f28076', '#ffdc86', '#9ad8a2', '#a5cdf6', '#b698e4', '#f9a8c8', '#ffb67c'], 14, 34)
    for x in (120, 880): p.fill(rr(x - 56, 120, x + 56, 270, 14), '#6f6470', '#4f4654', lw=5); p.fill(ell(x, 216, 38), '#ffb67c', '#e87f40', lw=4); p.fill(ell(x, 216, 13), '#6f6470', lw=3); p.fill(ell(x, 150, 17), '#ffb67c', lw=4)
    shelves(p, 'o'); rug(p, '#ffc28e', '#ea8a4c')

ROOMS = {'r': red, 'p': pink, 'g': green, 'b': blue, 'y': yellow, 'v': purple, 'o': orange}
