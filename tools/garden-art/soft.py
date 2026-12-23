"""がちゃんの絵に合わせた画材（2026-12-23〜）。brush.py のかわりに使う。
がちゃんの絵の特徴：手で引いた太さのゆれる青みの線、なめらかなぬり、右下にそろった筆あとの影、左上の明るい所。
P(幅, 高さ, seed, k) に、形（なめらかな点の列）を渡して fill / line する。k は線や筆の太さの倍率（服は 1.9）"""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

NAVY = np.array([0x45, 0x5a, 0x8a], 'f4') / 255


def rgb(c):
    if isinstance(c, str):
        return np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)], 'f4')
    return np.asarray(c, 'f4')


def mix(a, b, t):
    return rgb(a) * (1 - t) + rgb(b) * t


def shade_of(c):
    c = rgb(c); l = float(c.mean())
    return np.clip(mix(c * (.84 if l < .85 else .88), '#8a90cc', .16), 0, 1)


def light_of(c):
    return mix(c, '#fffdf6', .5)


def line_of(c):
    c = rgb(c); l = float(c.mean())
    if l > .86:                       # 白い物の線は、がちゃんの白い所と同じ青グレー
        return mix('#7183a8', c, .1)
    return np.clip(mix(c * .46, NAVY, .38), 0, 1)


# ---- 形（点の列を返す） ----
def path(pts, closed=True, n=14):
    """なめらかな曲線。点を (x, y, 1) にすると、そこは角になる"""
    P = [np.array(p[:2], 'f8') for p in pts]; C = [len(p) > 2 and p[2] for p in pts]
    N = len(P); out = []
    for i in range(N if closed else N - 1):
        a, b = P[i], P[(i + 1) % N]
        pa = P[i - 1] if (closed or i > 0) else a
        nb = P[(i + 2) % N] if (closed or i + 2 < N) else b
        ta = (b - a) if C[i] else (b - pa) / 2
        tb = (b - a) if C[(i + 1) % N] else (nb - a) / 2
        for k in range(n):
            t = k / n
            h = (2 * t**3 - 3 * t**2 + 1, t**3 - 2 * t**2 + t, -2 * t**3 + 3 * t**2, t**3 - t**2)
            out.append(a * h[0] + ta * h[1] + b * h[2] + tb * h[3])
    if not closed:
        out.append(P[-1])
    return np.array(out)


def ell(cx, cy, rx, ry=None, rot=0):
    ry = rx if ry is None else ry
    t = np.linspace(0, 2 * math.pi, 72, endpoint=False) - 2.2
    x, y = rx * np.cos(t), ry * np.sin(t); r = math.radians(rot)
    return np.stack([cx + x * math.cos(r) - y * math.sin(r), cy + x * math.sin(r) + y * math.cos(r)], 1)


def box(x0, y0, x1, y1, r=6):
    r = min(r, (x1 - x0) / 2, (y1 - y0) / 2)
    out = []
    for cx, cy, a in ((x0 + r, y0 + r, 180), (x1 - r, y0 + r, 270), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90)):
        for k in range(7):
            t = math.radians(a + k * 15); out.append((cx + r * math.cos(t), cy + r * math.sin(t)))
    return dense(np.array(out))


def poly(pts, r=5):
    """角をすこし丸めた多角形"""
    P = [np.array(p[:2], 'f8') for p in pts]; out = []
    for i, b in enumerate(P):
        a, c = P[i - 1], P[(i + 1) % len(P)]
        da, dc = np.linalg.norm(a - b), np.linalg.norm(c - b)
        q = min(r, da / 2.2, dc / 2.2)
        s, e = b + (a - b) / max(da, 1e-6) * q, b + (c - b) / max(dc, 1e-6) * q
        for k in range(6):
            t = k / 5; out.append(s * (1 - t)**2 + 2 * b * t * (1 - t) + e * t * t)
    return dense(np.array(out))


def dense(p, step=5, closed=True):
    q = np.vstack([p, p[:1]]) if closed else p
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
    s = np.linspace(0, d[-1], max(8, int(d[-1] / step)), endpoint=not closed)
    return np.stack([np.interp(s, d, q[:, 0]), np.interp(s, d, q[:, 1])], 1)


def cloudy(cx, cy, rx, ry, n=9, bump=.16, seed=1, flat=0):
    """もこもこの形（木の葉・雲・しげみ）"""
    g = np.random.default_rng(seed); out = []
    ph = g.uniform(0, 6.28); w = g.uniform(.75, 1.25, n); w = np.cumsum(w / w.sum()) * 2 * math.pi
    a0 = ph
    for i in range(n):
        a1 = ph + w[i]; b = bump * g.uniform(.75, 1.25)
        for k in range(10):
            t = k / 10; a = a0 + (a1 - a0) * t
            rr = 1 - bump + b * math.sin(math.pi * t)**.7 * 1.5
            y = ry * rr * math.sin(a)
            if flat and y > ry * flat: y = ry * flat + (y - ry * flat) * .25
            out.append((cx + rx * rr * math.cos(a), cy + y))
        a0 = a1
    return dense(np.array(out), 4)


def star(cx, cy, r, inner=.5, n=5, rot=-90):
    return poly([(cx + (r if k % 2 == 0 else r * inner) * math.cos(math.radians(rot + k * 180 / n)),
                  cy + (r if k % 2 == 0 else r * inner) * math.sin(math.radians(rot + k * 180 / n))) for k in range(2 * n)], r * .16)


def heart(cx, cy, s, rot=0):
    p = path([(0, .95, 1), (-.62, .38), (-1, -.18), (-.86, -.7), (-.45, -.86), (-.1, -.66), (0, -.42, 1), (.1, -.66), (.45, -.86), (.86, -.7), (1, -.18), (.62, .38)])
    r = math.radians(rot); R = np.array([[math.cos(r), math.sin(r)], [-math.sin(r), math.cos(r)]])
    return p @ R * s + np.array([cx, cy])


def petal(cx, cy, L, W, ang, notch=0):
    """花びら1枚：根もとが (cx,cy)、向き ang"""
    pts = [(0, 0, 1), (L * .35, -W * .42), (L * .78, -W * .5)] + ([(L * 1.02, -W * .2, 1), (L * (1 - notch), 0, 1), (L * 1.02, W * .2, 1)] if notch else [(L, 0)]) + [(L * .78, W * .5), (L * .35, W * .42)]
    p = path(pts); r = math.radians(ang); R = np.array([[math.cos(r), math.sin(r)], [-math.sin(r), math.cos(r)]])
    return p @ R + np.array([cx, cy])


def turn(p, cx, cy, deg):
    r = math.radians(deg); R = np.array([[math.cos(r), math.sin(r)], [-math.sin(r), math.cos(r)]])
    return (np.asarray(p) - (cx, cy)) @ R + (cx, cy)


_TEX = {}


def _tile(kind, ang=0, k=1.0, D=1400):
    """紙と筆のむらの大きな1枚（使いまわす）。kind: streak=筆のすじ、grain=線のかすれ、wash=ゆるいむら"""
    key = (kind, ang, round(k, 2))
    if key not in _TEX:
        g = np.random.default_rng(abs(ang) * 7 + len(kind))
        up = lambda sy, sx, n=D: np.asarray(Image.fromarray((g.random((int(n / sy) + 3, int(n / sx) + 3)) * 255).astype('u1')).resize((n, n), Image.BICUBIC), 'f4') / 255
        if kind == 'streak':
            n = int(D * 1.45); t = .5 * up(2.6 * k, 46 * k, n) + .5 * up(6 * k, 80 * k, n)
            im = Image.fromarray((np.clip(t, 0, 1) * 255).astype('u1')).rotate(-ang, Image.BICUBIC); o = (n - D) // 2
            t = np.clip((np.asarray(im.crop((o, o, o + D, o + D)), 'f4') / 255 - .5) * 1.9 + .5, 0, 1)
        elif kind == 'grain': t = up(3.2 * k, 3.2 * k)
        else: t = up(90 * k, 90 * k)
        _TEX[key] = np.block([[t, t[:, ::-1]], [t[::-1], t[::-1, ::-1]]])
    return _TEX[key]


class P:
    def __init__(self, w, h, seed=1, k=1.0, ss=2):
        self.w, self.h, self.k, self.ss = w, h, k, ss
        self.W, self.H = int(w * ss), int(h * ss)
        self.c = np.zeros((self.H, self.W, 3), 'f4'); self.a = np.zeros((self.H, self.W), 'f4')   # c は a をかけた色
        self.g = np.random.default_rng(seed)

    # ---- 下うけ（どれも、形のまわりだけの窓 (x0,y0,x1,y1) で計算する） ----
    def _win(self, ps, pad):
        q = np.vstack([np.asarray(p)[:, :2] for p in ps]) * self.ss; pad = pad * self.ss + 4
        x0, y0 = np.floor(q.min(0) - pad).astype(int); x1, y1 = np.ceil(q.max(0) + pad).astype(int)
        return max(0, x0), max(0, y0), min(self.W, x1), min(self.H, y1)

    def _tex(self, kind, win, ang=0):
        t = _tile(kind, ang, self.k * self.ss); x0, y0, x1, y1 = win; n = t.shape[0]
        oy, ox = (int(v) for v in self.g.integers(0, n, 2))
        return t[np.ix_((np.arange(y0, y1) + oy) % n, (np.arange(x0, x1) + ox) % n)]

    def _blur(self, a, r):
        r *= self.ss
        if r < .3: return a
        q = max(1, int(r / 5)); im = Image.fromarray((np.clip(a, 0, 1) * 255).astype('u1'))
        if q > 1:            # 大きなぼかしは縮めてから（速い）
            s = im.resize((max(2, im.width // q), max(2, im.height // q)), Image.BILINEAR).filter(ImageFilter.GaussianBlur(r / q)).resize(im.size, Image.BILINEAR)
        else: s = im.filter(ImageFilter.GaussianBlur(r))
        return np.asarray(s, 'f4') / 255

    def _mask(self, ps, win):
        x0, y0, x1, y1 = win
        im = Image.new('L', (max(1, x1 - x0), max(1, y1 - y0)), 0); d = ImageDraw.Draw(im)
        for p in ps:
            d.polygon([(float(x) * self.ss - x0, float(y) * self.ss - y0) for x, y in p], fill=255)
        return self._blur(np.asarray(im, 'f4') / 255, .45)

    def _full(self, m, win):
        f = np.zeros((self.H, self.W), 'f4'); x0, y0, x1, y1 = win; f[y0:y1, x0:x1] = m
        return f

    def mask(self, *paths):
        win = self._win(paths, 2); return self._full(self._mask(paths, win), win)

    def _over(self, m, col, win):
        x0, y0, x1, y1 = win; m3 = m[..., None]
        c = self.c[y0:y1, x0:x1]; a = self.a[y0:y1, x0:x1]
        c *= 1 - m3; c += (col if getattr(col, 'ndim', 1) == 3 else np.asarray(col, 'f4')) * m3
        a *= 1 - m; a += m

    def wob(self, p, amp=1.1, closed=True):
        """手で引いたゆれ"""
        p = np.asarray(p, 'f8'); n = len(p)
        if n < 6 or amp <= 0: return p
        d = np.linalg.norm(np.diff(p, axis=0), axis=1).sum()
        m = max(3, int(d / (34 * self.k)))
        k = self.g.normal(0, amp * self.k, (m, 2))
        if closed: k = np.vstack([k, k[:1]])
        s = np.linspace(0, len(k) - 1, n); i = np.minimum(s.astype(int), len(k) - 2); f = (s - i)[:, None]; f = f * f * (3 - 2 * f)
        return p + k[i] * (1 - f) + k[i + 1] * f

    # ---- ぬり ----
    def fill(self, *paths, c='#ffffff', sh=None, hi=None, line=True, lw=3.1, ang=-58, depth=1.0, wob=1.1, op=1.0, tex=1.0, clip=None, lit=1.0):
        """形をぬる。影は右下、光は左上。ang=筆の向き。line=False で線なし、色を渡すとその色。clip は mask"""
        ps = [self.wob(p, wob) for p in paths]
        q = np.vstack(ps); sz = float(min(np.ptp(q[:, 0]), np.ptp(q[:, 1])))
        win = self._win(ps, 2 + min(30, sz * .3)); m = self._mask(ps, win)
        x0, y0, x1, y1 = win
        if x1 <= x0 or y1 <= y0: return np.zeros((self.H, self.W), "f4")
        if clip is not None: m = m * clip[y0:y1, x0:x1]
        hh, ww = m.shape
        d = float(np.clip(sz * .13, 2, 26)) * depth
        off = max(1, min(int(d * self.ss), hh - 1, ww - 1))
        base = rgb(c); S = shade_of(c) if sh is None else rgb(sh); L = light_of(c) if hi is None else rgb(hi)
        st = self._tex('streak', win, int(round(ang / 10)) * 10)
        out = 1 - m
        pad = np.pad(out, off, mode='edge')        # 絵のはしまで続く形は、はしに影を付けない
        up = pad[2 * off:2 * off + hh, 2 * off:2 * off + ww]          # 右下のふち
        dn = pad[:hh, :ww]                                            # 左上のふち
        s = self._blur(up, d * .75); l = self._blur(dn, d * .7)
        s = np.clip((s + (st - .5) * .55 * tex - .30) * 2.1, 0, 1)
        l = np.clip((l + (st - .5) * .55 * tex - .42) * 1.8, 0, 1) * (1 - s)
        col = base * (1 + (self._tex('wash', win)[..., None] - .5) * .07)
        col = col * (1 - (np.clip(st - .62, 0, 1) * .30 * tex)[..., None]) + S * (np.clip(st - .62, 0, 1) * .30 * tex)[..., None]
        w = np.clip(.40 - st, 0, 1) * .55 * tex
        col = col * (1 - w[..., None]) + L * w[..., None]
        col = col * (1 - .80 * s[..., None]) + S * .80 * s[..., None]
        col = col * (1 - .62 * lit * l[..., None]) + L * .62 * lit * l[..., None]
        self._over(m * op, np.clip(col, 0, 1), win)
        if line is not False:
            lc = line_of(c) if line is True else rgb(line)
            for p in ps: self.contour(p, lc, lw, clip)
        return self._full(m, win)

    def flat(self, *paths, c='#ffffff', op=1.0, soft=.5, wob=.8, clip=None):
        """線のない、うすい一色（もよう・ほっぺ・光）"""
        ps = [self.wob(p, wob) for p in paths]; win = self._win(ps, 3 + soft * 3)
        if win[2] <= win[0] or win[3] <= win[1]: return
        m = self._blur(self._mask(ps, win), soft)
        if clip is not None: m = m * clip[win[1]:win[3], win[0]:win[2]]
        self._over(m * op, rgb(c), win)

    # ---- 線 ----
    def _ribbon(self, d, p, w, win):
        q = [(x * self.ss - win[0], y * self.ss - win[1]) for x, y in p]
        for i in range(len(q) - 1):
            (x0, y0), (x1, y1) = q[i], q[i + 1]; r0, r1 = w[i] * self.ss / 2, w[i + 1] * self.ss / 2
            L = math.hypot(x1 - x0, y1 - y0)
            if L > 1e-6:
                nx, ny = -(y1 - y0) / L, (x1 - x0) / L
                d.polygon([(x0 + nx * r0, y0 + ny * r0), (x1 + nx * r1, y1 + ny * r1), (x1 - nx * r1, y1 - ny * r1), (x0 - nx * r0, y0 - ny * r0)], fill=255)
            d.ellipse((x0 - r0, y0 - r0, x0 + r0, y0 + r0), fill=255)

    def _ink(self, im, col, win, op=.95, clip=None):
        if win[2] <= win[0] or win[3] <= win[1]: return        # 絵の外
        m = self._blur(np.asarray(im, 'f4') / 255, .42 * self.k ** .5)
        m = m * (.80 + .28 * self._tex('grain', win)) * op
        if clip is not None: m = m * clip[win[1]:win[3], win[0]:win[2]]
        self._over(np.clip(m, 0, 1), rgb(col), win)

    def contour(self, p, col, lw=3.1, clip=None):
        """りんかく：右下がすこし太く、2〜3本の線をつないだように、つぎ目が細い"""
        p = dense(np.asarray(p, 'f8'), 3 * self.k); n = len(p)
        lw = lw * self.k
        t = np.roll(p, -1, 0) - np.roll(p, 1, 0); t /= np.maximum(np.linalg.norm(t, axis=1), 1e-6)[:, None]
        area = np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1])
        nrm = np.stack([t[:, 1], -t[:, 0]], 1) * (1 if area > 0 else -1)
        w = lw * (.92 + .22 * (nrm @ np.array([.6, .8])))
        nn = self.g.normal(0, 1, max(3, n // 14)); nn = np.r_[nn, nn[:1]]
        w = w * (1 + .13 * np.interp(np.linspace(0, len(nn) - 1, n), np.arange(len(nn)), nn))
        for _ in range(2 if n > 40 else 1):
            j = int(self.g.integers(0, n)); r = max(3, int(9))
            for q in range(-r, r + 1):
                w[(j + q) % n] *= .45 + .55 * abs(q) / r
        win = self._win([p], lw * 1.5)
        im = Image.new('L', (max(1, win[2] - win[0]), max(1, win[3] - win[1])), 0)
        self._ribbon(ImageDraw.Draw(im), np.vstack([p, p[:1]]), np.r_[w, w[:1]], win)
        self._ink(im, col, win, clip=clip)

    def line(self, *pls, c='#455a8a', w=2.6, taper=.8, op=.95, smooth=True, wob=.6, clip=None):
        """入りと抜きのある線。c に色、または line_of(色)"""
        if not pls: return
        win = self._win([np.array([q[:2] for q in pl], 'f8') for pl in pls], w * self.k * 1.5 + 12)
        im = Image.new('L', (max(1, win[2] - win[0]), max(1, win[3] - win[1])), 0); d = ImageDraw.Draw(im)
        for pl in pls:
            p = path(pl, closed=False) if smooth and len(pl) > 2 else np.asarray([q[:2] for q in pl], 'f8')
            p = self.wob(dense(p, 3 * self.k, closed=False), wob, closed=False)
            t = np.linspace(0, 1, len(p))
            ww = w * self.k * (1 - taper + taper * np.clip(np.sin(math.pi * t), 0, 1) ** .55)
            self._ribbon(d, p, np.maximum(ww, .5), win)
        self._ink(im, c, win, op, clip)

    def dots(self, pts, r, c, line=False, lw=2.2):
        for x, y in pts: self.fill(ell(x, y, r), c=c, line=line, lw=lw, wob=.4, tex=.5)

    def shine(self, x, y, rx, ry, rot=-30, op=.75):
        self.flat(ell(x, y, rx, ry, rot), c='#ffffff', op=op, soft=.8)

    def glow(self, x, y, r, c='#ffe59a', op=.6):
        win = self._win([np.array([[x - r, y - r], [x + r, y + r]])], 1)
        yy, xx = np.mgrid[win[1]:win[3], win[0]:win[2]].astype('f4') / self.ss
        m = np.clip(1 - np.hypot(xx - x, yy - y) / r, 0, 1) ** 1.6 * op
        self._over(m, rgb(c), win)

    def ground(self, cx, y, rx, ry=None, op=.30):
        """足もとの影（地面が緑でも雪でも合う、青みのうすい影）"""
        self.flat(ell(cx, y, rx, ry or max(5, rx * .11)), c='#4b5c7c', op=op, soft=4 * self.k, wob=0)

    def image(self):
        a = self.a
        col = self.c / np.maximum(a, 1e-4)[..., None]
        im = Image.fromarray((np.dstack([np.clip(col, 0, 1), np.clip(a, 0, 1)]) * 255 + .5).astype('u1'), 'RGBA')
        # 透明な所の色のにじみを防ぐため、かけ算した色で縮める
        pm = im.convert('RGBa').resize((self.w, self.h), Image.LANCZOS).convert('RGBA')
        return pm


def crop_save(im, path_, max_side=None, pad=3, center=None):
    """まわりを切って WebP に。center を渡すと、そのよこ位置が絵のまん中になるように切る（家の段階をそろえるため）"""
    b = list(im.getchannel('A').point(lambda v: 255 * (v > 10)).getbbox())
    b = [b[0] - pad, b[1] - pad, b[2] + pad, b[3] + pad]
    if center is not None:
        r = max(center - b[0], b[2] - center); b[0], b[2] = int(center - r), int(center + r)
    im = im.crop(b)
    if max_side and max(im.size) > max_side:
        k = max_side / max(im.size); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    im.save(path_, 'WEBP', quality=88, method=6, alpha_quality=92)
    return im.size
