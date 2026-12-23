"""がちゃんのおうち（5段階）。同じ家が建て増しされて大きくなる。玄関（青いドア）は、あとで家の中への入口に使う。
python3 homes.py → img/garden/home-1〜5.webp と js/garden-data.js。土台のまん中の下をそろえてある（絵のよこのまん中＝土台のまん中、絵の下のはし＝地面）"""
import math
from soft import P, path, ell, box, poly, cloudy, heart, line_of

WALL = '#fff3dc'; ROOF = '#f6aca1'; WOOD = '#d3a06c'; DOOR = '#9cc6f2'; GLASS = '#cfe9f8'; STONE = '#c9ccd8'; LEAF = '#9ccf92'


def flower(A, x, y, r, c, mid='#ffe08a', n=5, lw=1.8):
    for k in range(n):
        a = math.radians(-90 + 360 / n * k)
        A.fill(ell(x + r * .95 * math.cos(a), y + r * .95 * math.sin(a), r * .78), c=c, lw=lw, wob=.3)
    A.fill(ell(x, y, r * .62), c=mid, line=False, wob=.3)


def bush(A, x, y, rx, ry, seed=1, fl=None, c=LEAF):
    A.fill(cloudy(x, y, rx, ry, 8, .16, seed, flat=.55), c=c, lw=2.6)
    for i in range(int(rx / 11)):
        a = seed * 1.7 + i * 2.4
        px, py = x + rx * .62 * math.cos(a), y + ry * .5 * math.sin(a) - ry * .08
        if fl: flower(A, px, py, 4.6, fl[i % len(fl)], lw=1.2)
        else: A.line([(px - 6, py), (px, py - 4), (px + 6, py)], c=line_of(c), w=1.8, op=.6)


def planks(A, m, x0, x1, y0, y1, c, step=16):
    for x in range(int(x0 + step), int(x1 - 4), step):
        A.line([(x, y0), (x + 1, (y0 + y1) / 2), (x, y1)], c=line_of(c), w=1.6, op=.45, clip=m)


def window(A, x, y, w, h, arch=True, flowers=True, lit=False):
    """x はまん中、y は下"""
    top = path([(x - w / 2, y, 1), (x - w / 2, y - h * .62), (x - w * .3, y - h * .94), (x, y - h), (x + w * .3, y - h * .94), (x + w / 2, y - h * .62), (x + w / 2, y, 1)]) if arch else box(x - w / 2, y - h, x + w / 2, y, 5)
    A.fill(top, c='#e7bd86', lw=2.6, tex=.6)
    k = 6
    inner = path([(x - w / 2 + k, y - k, 1), (x - w / 2 + k, y - h * .60), (x - w * .27, y - h * .94 + k), (x, y - h + k), (x + w * .27, y - h * .94 + k), (x + w / 2 - k, y - h * .60), (x + w / 2 - k, y - k, 1)]) if arch else box(x - w / 2 + k, y - h + k, x + w / 2 - k, y - k, 3)
    m = A.fill(inner, c='#ffe9ae' if lit else GLASS, lw=1.8, tex=.7)
    for s in (-1, 1):      # カーテン
        A.fill(path([(x + s * (w / 2 - k), y - h + k, 1), (x + s * w * .12, y - h + k), (x + s * w * .26, y - h * .6), (x + s * (w / 2 - k), y - h * .38, 1)]), c='#fff6ee', lw=1.4, clip=m, tex=.5)
    A.line([(x, y - h + k), (x, y - k)], [(x - w / 2 + k, y - h * .45), (x + w / 2 - k, y - h * .45)], c='#c4925c', w=3.4, taper=.1)
    if flowers:
        for i in range(max(3, int(w / 13))):
            fx = x - w / 2 + 4 + i * (w - 8) / max(1, int(w / 13) - 1)
            A.fill(ell(fx, y - 1, 8, 7), c=LEAF, lw=1.6, wob=.4)
        for i in range(max(3, int(w / 13))):
            fx = x - w / 2 + 4 + i * (w - 8) / max(1, int(w / 13) - 1)
            flower(A, fx, y - 4 - (i % 2) * 4, 4.4, ['#f7a9bd', '#fff1a8', '#ffffff'][i % 3], mid='#f7c65a', lw=1.2)
        A.fill(box(x - w / 2 - 6, y + 3, x + w / 2 + 6, y + 17, 5), c=WOOD, lw=2.4)
    else:
        A.fill(box(x - w / 2 - 5, y - 4, x + w / 2 + 5, y + 6, 4), c=WOOD, lw=2.2)


def door(A, x, y, w=78, h=126):
    """玄関。どの段階でも同じ大きさ・同じ青"""
    def arch(k, b=0):
        ww = w / 2 - k; hh = h - k
        return path([(x - ww, y - b, 1), (x - ww, y - hh * .62), (x - ww * .68, y - hh * .92), (x, y - hh), (x + ww * .68, y - hh * .92), (x + ww, y - hh * .62), (x + ww, y - b, 1)])
    A.fill(arch(-9), c='#e7bd86', lw=2.8, tex=.7)
    m = A.fill(arch(0), c=DOOR, lw=2.6, ang=90)
    planks(A, m, x - w / 2, x + w / 2, y - h, y, DOOR, 19)
    A.fill(ell(x, y - h * .66, 15), c='#ffedb4', lw=2.4, tex=.5)
    A.line([(x, y - h * .66 - 14), (x, y - h * .66 + 14)], [(x - 14, y - h * .66), (x + 14, y - h * .66)], c='#c4925c', w=2.4, taper=.1)
    A.fill(ell(x + w * .32, y - h * .32, 4.6), c='#ffd766', lw=1.8)
    # にくきゅうのかざり
    px, py = x, y - h * .30
    A.fill(ell(px, py + 4, 9, 7), c='#fffaf0', line=False)
    for dx, dy in ((-10, -5), (-3.6, -10), (3.6, -10), (10, -5)): A.fill(ell(px + dx, py + dy, 3.4, 4), c='#fffaf0', line=False, wob=.2)
    A.fill(box(x - w / 2 - 18, y - 6, x + w / 2 + 18, y + 7, 5), c=STONE, lw=2.4)


def stones(A, x0, x1, y):
    x = x0
    i = 0
    while x < x1 - 6:
        w = min([27, 34, 23, 30][i % 4], x1 - x)
        A.fill(box(x, y - 17 - (i % 2) * 2, x + w - 1, y, 6), c=['#cfd2dd', '#c0c6d6', '#d9d8dc'][i % 3], lw=2.0)
        x += w; i += 1


def gable(A, cx, base, w, wall, roof, over=26, band=30, stonesrow=True, c=ROOF, wallc=WALL):
    """正面が三角の家。かべは屋根のすぐ下まで（三角の所もぬる）"""
    x0, x1 = cx - w / 2, cx + w / 2; yt = base - wall; ya = yt - roof
    dip = roof * .07 + band * .35
    m = A.fill(path([(x0, base, 1), (x0 + 2, yt + band * .5, 1), ((x0 + cx) / 2, yt - roof / 2 + dip), (cx, ya + 10, 1), ((x1 + cx) / 2, yt - roof / 2 + dip), (x1 - 2, yt + band * .5, 1), (x1, base, 1)]), c=wallc, lw=2.9, ang=80, tex=.6)
    for (fx, fy) in ((.12, .3), (.86, .22), (.2, .72), (.78, .62), (.5, .04)):     # しっくいのあと
        px, py = x0 + w * fx, yt + wall * fy
        A.line([(px - 8, py), (px, py - 2), (px + 9, py)], c='#d8b98c', w=2, op=.7)
    if stonesrow: stones(A, x0 - 2, x1 + 2, base)
    L, R = x0 - over, x1 + over; ye = yt + over * roof / (w / 2) * .92
    sag = roof * .07
    # のきの影
    A.flat(path([(x0 + 4, yt + band * .9, 1), (cx, ya + band * 1.75, 1), (x1 - 4, yt + band * .9, 1), (x1 - 4, yt + band * 1.5, 1), (cx, ya + band * 2.3, 1), (x0 + 4, yt + band * 1.5, 1)]), c='#b98f86', op=.28, soft=2, clip=m)
    outer = [(L, ye, 1), ((L + cx) / 2 - 4, (ye + ya) / 2 + sag), (cx - 8, ya - band * .55), (cx, ya - band * .75), (cx + 8, ya - band * .55), ((R + cx) / 2 + 4, (ye + ya) / 2 + sag), (R, ye, 1)]
    inner = [(R - 7, ye + band * .8, 1), ((R + cx) / 2 - 2, (ye + ya) / 2 + sag + band * 1.05), (cx, ya + band * .62, 1), ((L + cx) / 2 + 2, (ye + ya) / 2 + sag + band * 1.05), (L + 7, ye + band * .8, 1)]
    rp = path(outer + inner)
    rm = A.fill(rp, c=c, lw=3.1, ang=-30, tex=.7)
    n = max(3, int(w / 46))
    for s in (-1, 1):
        for i in range(1, n + 1):
            t = i / (n + .6)
            ox = cx + s * (w / 2 + over) * t; oy = ya - band * .6 + (ye - ya + band * .6) * t + sag * math.sin(math.pi * t)
            A.line([(ox + s * 2, oy + 3), (ox - s * 9, oy + band * .5), (ox - s * 8, oy + band * .98)], c=line_of(c), w=2, op=.6, clip=rm)
    return m


def slope(A, x0, x1, yb, h, lean=0, rows=3, c=ROOF, over=14):
    """横から見た、かわらの屋根"""
    p = path([(x0 - over, yb, 1), (x0 + lean, yb - h, 1), ((x0 + x1) / 2, yb - h + 3), (x1 - 16, yb - h, 1), (x1 + over, yb, 1), ((x0 + x1) / 2, yb + 4)])
    m = A.fill(p, c=c, lw=3.1, ang=-70, tex=.7)
    for r in range(1, rows + 1):
        y = yb - h + h * r / rows
        pl = []
        n = int((x1 - x0) / 24) + 2
        for i in range(n):
            sx = x0 - 14 + i * 24 + (r % 2) * 12
            pl.append([(sx, y - 7), (sx + 6, y - 1), (sx + 12, y), (sx + 18, y - 1), (sx + 24, y - 7)])
        A.line(*pl, c=line_of(c), w=2, op=.6, clip=m, taper=.5)
    return m


def chimney(A, x, y, h=70, w=34):
    A.fill(box(x - w / 2, y - h, x + w / 2, y, 3), c='#e3a183', lw=2.8)
    for i in range(int(h / 13)):
        yy = y - h + 18 + i * 12
        A.line([(x - w / 2 + 3, yy), (x + w / 2 - 3, yy)], c='#a8644e', w=1.6, op=.6)
        A.line([(x - 5 + (i % 2) * 10, yy), (x - 5 + (i % 2) * 10, yy + 11)], c='#a8644e', w=1.6, op=.6)
    A.fill(box(x - w / 2 - 5, y - h - 9, x + w / 2 + 5, y - h + 5, 4), c='#d9d3d6', lw=2.6)


def note(A, x, y, s=1.0, c='#ffd766', lw=2.4):
    """音符のかざり"""
    A.fill(path([(x + 7 * s, y, 1), (x + 7 * s, y - 34 * s, 1), (x + 22 * s, y - 26 * s), (x + 20 * s, y - 12 * s, 1), (x + 12 * s, y - 22 * s, 1), (x + 12 * s, y, 1)]), c=c, lw=lw, wob=.3)
    A.fill(ell(x + 2 * s, y + 1 * s, 10 * s, 7.6 * s, -18), c=c, lw=lw, wob=.3)


def lantern(A, x, y):
    A.line([(x, y - 26), (x, y - 14)], c='#5a688c', w=2.6, taper=.1)
    A.glow(x, y, 24, op=.5)
    A.fill(path([(x - 8, y - 12, 1), (x + 8, y - 12, 1), (x + 10, y + 8, 1), (x - 10, y + 8, 1)]), c='#ffe9a6', lw=2.2)
    A.fill(poly([(x - 12, y - 12), (x, y - 22), (x + 12, y - 12)], 3), c='#7f8cb0', lw=2.2)


def home(n):
    W, H, B = 900, 860, 820
    A = P(W, H, 100 + n)
    if n == 1:
        cx = 450
        A.ground(cx, B - 2, 170, 13)
        gable(A, cx, B, 232, 132, 124, 26, 30)
        door(A, cx, B)
        A.fill(heart(cx, B - 160, 13), c='#ffe2a0', lw=2.4, tex=.5)
        bush(A, cx - 118, B - 20, 34, 28, 3, ['#f7a9bd', '#ffffff'])
    elif n == 2:
        cx = 450
        A.ground(cx, B - 2, 220, 14)
        chimney(A, cx + 88, B - 176, 124)
        gable(A, cx, B, 330, 146, 142, 28, 34)
        door(A, cx - 62, B)
        window(A, cx + 82, B - 44, 88, 82)
        window(A, cx, B - 192, 46, 46, flowers=False)
        bush(A, cx - 156, B - 20, 38, 30, 3, ['#f7a9bd', '#ffffff'])
        lantern(A, cx + 8, B - 104)
    elif n == 3:
        cx = 400
        A.ground(450, B - 2, 285, 15)
        # 右の部屋
        A.fill(box(cx + 120, B - 132, cx + 320, B, 3), c='#ffeed4', lw=2.9, ang=80, tex=.6)
        stones(A, cx + 160, cx + 322, B)
        slope(A, cx + 110, cx + 322, B - 120, 84, 10)
        window(A, cx + 246, B - 36, 92, 74)
        chimney(A, cx + 90, B - 196, 130)
        gable(A, cx, B, 346, 160, 152, 28, 35)
        door(A, cx - 66, B)
        window(A, cx + 84, B - 46, 92, 86)
        window(A, cx, B - 204, 54, 54, flowers=True)
        bush(A, cx - 166, B - 21, 42, 32, 3, ['#f7a9bd', '#ffffff'])
        lantern(A, cx + 8, B - 110)
    else:
        cx = 400 if n == 4 else 440
        mid = 450 if n == 4 else 450
        A.ground(mid, B - 2, 300 if n == 4 else 370, 17)
        if n == 5:   # 左の塔
            tx = cx - 232
            A.fill(path([(tx - 62, B, 1), (tx - 56, B - 200), (tx - 58, B - 372, 1), (tx + 58, B - 372, 1), (tx + 56, B - 200), (tx + 62, B, 1)]), c='#fdeedd', lw=2.9, ang=85, tex=.6)
            stones(A, tx - 64, tx + 64, B)
            A.line([(tx, B - 560), (tx, B - 610)], c='#8a6a52', w=4, taper=.1)
            A.fill(path([(tx + 2, B - 612, 1), (tx + 28, B - 618), (tx + 58, B - 604, 1), (tx + 40, B - 592), (tx + 56, B - 578, 1), (tx + 26, B - 584), (tx + 2, B - 578, 1)]), c='#ffd985', lw=2.6)
            m = A.fill(path([(tx - 90, B - 360, 1), (tx - 44, B - 440), (tx, B - 566, 1), (tx + 44, B - 440), (tx + 90, B - 360, 1), (tx, B - 344)]), c='#a3c8f0', lw=3.1, ang=-75, tex=.7)
            for r in range(4):
                y = B - 470 + r * 34; hw = 34 + r * 19
                A.line(*[[(tx - hw + i * 24, y - 6), (tx - hw + 12 + i * 24, y + 2), (tx - hw + 24 + i * 24, y - 6)] for i in range(int(hw * 2 / 24) + 1)], c=line_of('#a3c8f0'), w=2, op=.6, clip=m, taper=.5)
            window(A, tx, B - 252, 56, 72)
            window(A, tx, B - 96, 50, 60, flowers=False)
        # 右の部屋
        A.fill(box(cx + 120, B - 146, cx + 326, B, 3), c='#ffeed4', lw=2.9, ang=80, tex=.6)
        stones(A, cx + 160, cx + 328, B)
        slope(A, cx + 110, cx + 328, B - 134, 88, 10)
        window(A, cx + 250, B - 40, 96, 80)
        # 2階だて
        chimney(A, cx + 96, B - 332, 140)
        gable(A, cx, B, 360, 300, 156, 30, 37)
        # 2階のベランダ
        window(A, cx, B - 180, 74, 100, flowers=False)
        window(A, cx - 118, B - 190, 58, 66)
        window(A, cx + 118, B - 190, 58, 66)
        window(A, cx, B - 348, 48, 48, flowers=False)
        A.fill(box(cx - 66, B - 184, cx + 66, B - 172, 4), c=WOOD, lw=2.6)
        for i in range(7): A.fill(box(cx - 60 + i * 18.6, B - 214, cx - 52 + i * 18.6, B - 182, 3), c='#fffaf0', lw=1.8)
        A.fill(box(cx - 68, B - 222, cx + 68, B - 211, 5), c='#fffaf0', lw=2.4)
        door(A, cx - 66, B)
        window(A, cx + 88, B - 46, 98, 86)
        lantern(A, cx + 8, B - 100)
        # 屋根のてっぺんの音符
        A.line([(cx, B - 480), (cx, B - 514)], c='#8a6a52', w=4, taper=.1)
        note(A, cx - 7, B - 514, 1.1)
        bush(A, cx - 176, B - 22, 44, 34, 3, ['#f7a9bd', '#ffffff'])
        if n == 5:
            bush(A, cx + 326, B - 20, 40, 30, 5, ['#ffe08a', '#ffffff', '#f7a9bd'])
    return A


if __name__ == '__main__':
    from out import save
    save([(f'home-{n}', home, n) for n in range(1, 6)], max_side=900, center=450)
