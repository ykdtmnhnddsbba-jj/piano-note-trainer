"""もふもふの動物を描く画材（がちゃんや IMP.の6匹の画風に合わせる）。numpy と Pillow だけ。生成AIは使わない。
考え方
  線   ：黒でなく体の色を暗くした色。太さが少しゆれ、毛の先と切れ目で細くなる（毛のたばは spots で指定）
  塗り ：体の色・影・明るい所の3色を、毛の流れにそった筆のかすれ（LIC）で切りかえる
  顔   ：白目・上まつげ・にじむひとみ・大小の光・ほっぺの斜線・ひらいた口
座標は 1024×1024。S 倍の大きさで描いて縮める"""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

N = 1024


def rgb(c):
    if isinstance(c, str): c = c.lstrip('#'); return np.array([int(c[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255
    return np.asarray(c, np.float32)


def mix(a, b, t): return rgb(a) * (1 - t) + rgb(b) * t


def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


# ---- 形 ----
def path(pts, closed=True, step=2.0):
    """点をなめらかにつなぐ。(x, y, 1) は角"""
    P = [tuple(p[:2]) for p in pts]; C = [len(p) > 2 and p[2] for p in pts]; n = len(P); out = []
    P = np.array(P, float)
    for i in range(n if closed else n - 1):
        j = (i + 1) % n; p1, p2 = P[i], P[j]
        p0 = P[i - 1] if closed or i else p1; p3 = P[(i + 2) % n] if closed or i + 2 < n else p2
        d = max(1e-6, np.hypot(*(p2 - p1))); da = max(1e-6, np.hypot(*(p1 - p0))); db = max(1e-6, np.hypot(*(p3 - p2)))
        m1 = np.zeros(2) + (p2 - p1) if C[i] else (p2 - p0) / (d + da) * d
        m2 = np.zeros(2) + (p2 - p1) if C[j] else (p3 - p1) / (d + db) * d
        t = np.linspace(0, 1, max(3, int(d / step)), endpoint=False)[:, None]
        out.append((2 * t**3 - 3 * t**2 + 1) * p1 + (t**3 - 2 * t**2 + t) * m1 + (-2 * t**3 + 3 * t**2) * p2 + (t**3 - t**2) * m2)
    if not closed: out.append(P[-1:])
    return np.concatenate(out)


def ell(x, y, rx, ry=None, rot=0, a0=0, a1=360):
    ry = ry or rx; t = np.radians(np.linspace(a0, a1, max(24, int((rx + ry) * abs(a1 - a0) / 360 * 1.6)), endpoint=a1 - a0 < 360))
    p = np.stack([np.cos(t) * rx, np.sin(t) * ry], 1); r = math.radians(rot); c, s = math.cos(r), math.sin(r)
    return p @ np.array([[c, s], [-s, c]]) + (x, y)


def bez(a, b, c, n=14): t = np.linspace(0, 1, n)[:, None]; a, b, c = map(np.asarray, (a, b, c)); return (1 - t)**2 * a + 2 * t * (1 - t) * b + t**2 * c


def mirror(p, cx): q = np.array(p, float); q[:, 0] = 2 * cx - q[:, 0]; return q


def mpts(pts, cx): return [(2 * cx - p[0], *p[1:]) for p in pts]


def turn(p, cx, cy, deg, sc=1):
    r = math.radians(deg); c, s = math.cos(r) * sc, math.sin(r) * sc; p = np.asarray(p, float) - (cx, cy); return p @ np.array([[c, s], [-s, c]]) + (cx, cy)


def furred(poly, spots, rng):
    """輪郭に毛のたばを足す。spots: (x, y, 数, 長さ, 間かく, むき ±1)。返り値は 輪郭と、線の切れ目つきの線"""
    p = np.asarray(poly, float); area = np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1])
    if area < 0: p = p[::-1]     # 画面で時計回り（外は進む向きの左）
    d = np.hypot(*(np.roll(p, -1, 0) - p).T); s = np.concatenate([[0], np.cumsum(d)]); T = s[-1]; q = np.vstack([p, p[:1]])
    at = lambda u: np.array([np.interp(u % T, s, q[:, 0]), np.interp(u % T, s, q[:, 1])])
    teeth = []
    for x, y, n, L, st, lean in spots:
        s0 = s[np.argmin((p[:, 0] - x)**2 + (p[:, 1] - y)**2)]
        ws = rng.uniform(.68, 1.32, n) * st; u = s0 - ws.sum() / 2
        for k in range(n):       # 大小をまぜて、くしの歯のようにそろわないように
            f = (.58 + .42 * math.sin(math.pi * (k + .7) / (n + .4))) * rng.uniform(.72, 1.18); teeth.append((u, u + ws[k], L * f, lean)); u += ws[k]
    teeth.sort(key=lambda t: t[0])
    if not teeth: return p, [p], True
    # 重なりをさける
    T2 = []; last = -1e9
    for t in teeth:
        if t[0] >= last - 1e-6: T2.append(t); last = t[1]
    off = T2[0][0]; T2 = [t for t in T2 if t[1] <= off + T + 1e-6]
    poly2, segs, cur = [], [], []
    def run(a, b):
        if b - a > 1: k = max(2, int((b - a) / 2)); cur.extend(at(u) for u in np.linspace(a, b, k))
    pos = off
    for a, b, L, lean in T2:
        run(pos, a); A, B = at(a), at(b); tv = at(b + 3) - at(a - 3); tv /= np.hypot(*tv) + 1e-9; nv = np.array([tv[1], -tv[0]]); w = b - a
        if lean > 0:
            tip = B + tv * L * .66 + nv * L * .46
            up = bez(A, A + tv * w * .80 + nv * L * .40, tip); dn = bez(tip, B + tv * L * .06 + nv * L * .26, B - nv * L * .06)
            cur.extend(up); cur.extend(dn); poly2.extend(cur); tail = bez(dn[-1], dn[-1] - nv * L * .18 - tv * L * .16, dn[-1] - nv * L * .26 - tv * L * .42, 8)
            segs.append(np.array(cur + list(tail))); cur = []; poly2.append(dn[-1])
        else:
            tip = A - tv * L * .66 + nv * L * .46; s0_ = A - nv * L * .06
            up = bez(s0_, A - tv * L * .06 + nv * L * .26, tip); dn = bez(tip, B - tv * w * .80 + nv * L * .40, B)
            poly2.extend(cur); segs.append(np.array(cur + [s0_])) if len(cur) > 3 else None
            tail = bez(s0_ - nv * L * .26 + tv * L * .42, s0_ - nv * L * .18 + tv * L * .16, s0_, 8)
            cur = list(tail) + list(up) + list(dn); poly2.extend(list(up) + list(dn)); done = len(cur)
            # つぎの run の分だけ poly2 に足すため、いったん区切る
            segs.append(np.array(cur)); cur = [np.array(B)]
        pos = b
    run(pos, off + T); poly2.extend(cur); segs.append(np.array(cur)) if len(cur) > 3 else None
    return np.array(poly2), segs, False


# ---- 紙 ----
class Paper:
    def __init__(self, seed=1, S=2, lw=5.5):
        self.S, self.n, self.lw = S, N * S, lw; self.rng = np.random.default_rng(seed)
        self.c = np.zeros((self.n, self.n, 3), np.float32); self.a = np.zeros((self.n, self.n), np.float32)
        g = Image.fromarray((self.rng.random((N, N)) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.8)).resize((self.n, self.n), 3)
        g = np.asarray(g, np.float32); self.grain = (g - g.mean()) / g.std()

    # マスク（0〜1）
    def mask(self, *polys, soft=0):
        im = Image.new('L', (self.n, self.n)); d = ImageDraw.Draw(im)
        for p in polys: d.polygon([tuple(v) for v in np.asarray(p)[:, :2] * self.S], fill=255)
        return self.blur(np.asarray(im, np.float32) / 255, soft) if soft else np.asarray(im, np.float32) / 255

    def blur(self, m, r):
        """ぼかし。大きいぼかしは縮めて小数のまま計算（8ビットだと影に横じまが出る）"""
        r = r * self.S
        if r < 5: return np.asarray(Image.fromarray((np.clip(m, 0, 1) * 255 + .5).astype('uint8')).filter(ImageFilter.GaussianBlur(r)), np.float32) / 255
        k = 1
        while r / k > 6 and self.n % (k * 2) == 0: k *= 2
        q = np.clip(m, 0, 1).reshape(self.n // k, k, self.n // k, k).mean((1, 3)); sg = r / k; h = int(sg * 3) + 1; w = np.exp(-np.arange(-h, h + 1)**2 / (2 * sg * sg)); w = (w / w.sum()).astype(np.float32)
        for _ in range(2):
            Z = np.zeros((len(q), h), np.float32); z = np.hstack([Z, q, Z]); q = sum(w[i] * z[:, i:i + q.shape[1]] for i in range(len(w))).T
        q = np.ascontiguousarray(q, np.float32); return np.asarray(Image.fromarray(q).resize((self.n, self.n), Image.BICUBIC), np.float32) if k > 1 else q

    def over(self, m, col, op=1.0):
        m = m * op; ys = np.flatnonzero(m.max(1) > .002)
        if not len(ys): return
        xs = np.flatnonzero(m.max(0) > .002); b = np.s_[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1]
        m = m[b]; col = rgb(col) if not (isinstance(col, np.ndarray) and col.ndim == 3) else col[b]
        a0 = self.a[b]; a1 = m + a0 * (1 - m); s = np.where(a1 > 1e-5, m / np.maximum(a1, 1e-5), 0)[..., None]
        self.c[b] = self.c[b] * (1 - s) + col * s; self.a[b] = a1

    # 毛の流れにそった筆のかすれ。平均0・ばらつき1
    def streak(self, flow, length=42, g=512, fine=1.0):
        cx, cy, grav = flow; sc = N / g; yy, xx = np.mgrid[0:g, 0:g].astype(np.float32); dx, dy = xx * sc - cx, yy * sc - cy
        r = np.sqrt(dx * dx + dy * dy) + 30; vx, vy = dx / r, dy / r + grav; r = np.sqrt(vx * vx + vy * vy) + 1e-6; vx, vy = vx / r, vy / r
        im = Image.fromarray((self.rng.random((g, g)) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(fine)); w = np.asarray(im, np.float32)
        # うねり
        big = np.asarray(Image.fromarray((self.rng.random((9, 9)) * 255).astype('uint8')).resize((g, g), 3), np.float32) / 255 - .5
        ca, sa = np.cos(big * .9), np.sin(big * .9); vx, vy = vx * ca - vy * sa, vx * sa + vy * ca
        acc = np.zeros_like(w); k = int(length / sc / 2)
        for sg in (-1, 1):
            px, py = xx.copy(), yy.copy()
            for _ in range(k):
                ix, iy = np.clip(px, 0, g - 1).astype(int), np.clip(py, 0, g - 1).astype(int); acc += w[iy, ix]; px += sg * vx[iy, ix]; py += sg * vy[iy, ix]
        acc = (acc - acc.mean()) / acc.std(); acc = np.clip(acc, -3, 3)
        u = Image.fromarray(((acc + 3) / 6 * 255).astype('uint8')).resize((self.n, self.n), Image.BICUBIC); return np.asarray(u, np.float32) / 255 * 6 - 3

    # 線：両はしが細く、太さがゆれる
    def stroke(self, *lines, c='#7a4a40', w=None, taper=(.0, .0), op=1.0, clip=None, soft=.35, wob=.14):
        w = w or self.lw; im = Image.new('L', (self.n, self.n)); d = ImageDraw.Draw(im); S = self.S
        for ln in lines:
            p = np.asarray(ln, float)
            if len(p) < 2: continue
            s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(p, axis=0).T))]); L = s[-1]
            if L < 1: continue
            u = np.linspace(0, L, max(2, int(L * S / 1.2))); x, y = np.interp(u, s, p[:, 0]), np.interp(u, s, p[:, 1]); t = u / L
            k = max(3, int(L / 28) + 3); ww = np.interp(np.linspace(0, k - 1, len(u)), range(k), self.rng.uniform(1 - wob, 1 + wob, k))
            if taper[0]: ww = ww * (.12 + .88 * np.clip(t / taper[0], 0, 1)**.8)
            if taper[1]: ww = ww * (.12 + .88 * np.clip((1 - t) / taper[1], 0, 1)**.8)
            r = ww * w * S / 2
            for X, Y, R in zip(x * S, y * S, r): d.ellipse((X - R, Y - R, X + R, Y + R), fill=255)
        m = self.blur(np.asarray(im, np.float32) / 255, soft)
        if clip is not None: m = m * clip
        self.over(m, c, op)

    def outline(self, segs, whole, c, w=None, clip=None):
        if whole: self.stroke(np.vstack([segs[0], segs[0][:2]]), c=c, w=w, clip=clip)
        else:
            for g in segs:
                L = np.hypot(*np.diff(g, axis=0).T).sum(); e = min(.5, 26 / max(L, 1)); self.stroke(g, c=c, w=w, taper=(min(.3, e * .5), e), clip=clip)

    def part(self, poly, cols, line, spots=(), flow=(512, 400, .3), patches=(), lw=None, R=60, amt=1.0, cast=None, brush=1.0, edge=1.0, draw_line=True, clip=None, hairs=0, light=(-.35, -.94), hiamt=1.0):
        """1つの部分。cols=(色, 影, 明)。patches=[(形, (色, 影, 明), ぼかし, かすれ)]"""
        pl, segs, whole = furred(poly, spots, self.rng); m = self.mask(pl)
        if clip is not None: m = m * clip
        lic = self.streak(flow); fine = self.streak(flow, 26, 1024, 1.0)
        nz = (.7 * lic + .45 * fine) * brush
        C = [np.broadcast_to(rgb(c), (*m.shape, 3)).copy() for c in cols]
        for pt in patches:
            p, pc, bl, am = pt[:4]; pm = p if isinstance(p, np.ndarray) and p.shape == m.shape else self.mask(*(p if isinstance(p, list) else [p]))
            pm = self.blur(pm, bl); pm = ss(.40, .60, pm + am * nz * .10) * (pt[4] if len(pt) > 4 else 1)
            for i in range(3): C[i] += (rgb(pc[i]) - C[i]) * pm[..., None]
        b = self.blur(m, R); gy, gx = np.gradient(b); k = R * self.S * 2.5; lam = (gx * light[0] + gy * light[1]) * k; e = 1 - np.clip((b - .5) * 2, 0, 1)
        # 影の強さ：下と、ふちにまわりこむ所
        v = lam * .75 + e * .42 * edge
        if cast is not None: v = v + cast * .9
        s1 = ss(.30, .52, v + nz * .085) * .55; s2 = ss(.56, .74, v + nz * .10) * .6; h = ss(.16, .42, -lam + nz * .13 - .1 * e) * .75 * hiamt
        col = C[0] * (1 + .012 * nz[..., None]); col += (C[2] - col) * h[..., None]; col += (C[1] - col) * (np.clip(s1 + s2 * (1 - s1), 0, 1) * amt)[..., None]
        col = np.clip(col + self.grain[..., None] * .008, 0, 1); self.over(m, col)
        self.last = dict(m=m, v=v, nz=nz)
        if draw_line: self.outline(segs, whole, line, lw, clip)
        return m

    def wash(self, poly, c, op=.5, soft=20, clip=None):
        m = self.mask(poly, soft=soft); self.over(m if clip is None else m * clip, c, op)

    def out(self, size=N):
        a = self.a; im = np.dstack([np.clip(self.c, 0, 1) * a[..., None], a]); pm = [Image.fromarray(im[..., i]).resize((size, size), Image.BOX if self.n % size == 0 else Image.LANCZOS) for i in range(4)]
        q = np.dstack([np.asarray(x) for x in pm]); al = np.clip(q[..., 3], 0, 1); c = np.where(al[..., None] > 1e-4, q[..., :3] / np.maximum(al[..., None], 1e-4), 0)
        return Image.fromarray((np.dstack([np.clip(c, 0, 1), al]) * 255 + .5).astype('uint8'), 'RGBA')


# ---- 顔 ----
def eye(A, x, y, w, h, side, dark, mid, light, white=1.0, iw=.74, lash=1.0, lid=None):
    """side: -1 左の目, 1 右の目。ひとみは鼻の側へ寄る。光はどちらも左上"""
    W, H = w / 2, h / 2; E = ell(x, y, W, H); m = A.mask(E); A.over(A.blur(m, .5), '#ffffff')
    A.over(m * (1 - A.mask(ell(x - side * -.06 * w, y + .20 * h, W * 1.02, H * 1.0), soft=2)), '#cfcbdd', .75)
    ix, iy = x - side * w * (1 - iw) * .5 * .92, y + h * .035; IW, IH = W * iw, H * .90; I = ell(ix, iy, IW, IH); im = A.mask(I) * m
    yy = (np.mgrid[0:A.n, 0:1][0].astype(np.float32) / A.S - (iy - IH)) / (2 * IH); yy = np.clip(yy, 0, 1)
    g = ss(.38, .80, yy)[..., None]; col = np.broadcast_to(rgb(dark) * (1 - g) + rgb(mid) * g, (A.n, A.n, 3))
    A.over(im, col)
    A.over(A.mask(ell(ix, iy + IH * .56, IW * .70, IH * .36), soft=w * .035) * im, light, .85)
    A.over(A.mask(ell(ix, iy + IH * .10, IW * .50, IH * .44), soft=1) * im, mix(dark, '#000000', .15), .95)
    A.over(A.mask(ell(ix, iy - IH * .45, IW * .95, IH * .52), soft=w * .05) * im, dark, .8)
    A.stroke(np.vstack([I, I[:2]]), c=dark, w=w * .045, clip=A.blur(m, .5), wob=.05)
    A.over(A.mask(ell(ix - IW * .34, iy - IH * .40, IW * .34, IH * .29)), '#ffffff')
    A.over(A.mask(ell(ix + IW * .46, iy + IH * .46, IW * .13, IH * .12), soft=.6), '#ffffff', .85)
    # 上まつげ：外がわの下から、上をまわって内がわへ
    a = np.radians(np.linspace(168, 368, 90) if side < 0 else np.linspace(372, 172, 90)); t = np.linspace(0, 1, 90)
    th = w * .115 * lash * np.sin(np.pi * np.clip(t * .86 + .10, 0, 1))**.75 * (1.0 - .35 * t)
    ox, oy = np.cos(a), np.sin(a); outer = np.stack([x + ox * (W + th * .62), y + oy * (H + th * .62)], 1); inner = np.stack([x + ox * (W - th * .38), y + oy * (H - th * .38)], 1)
    A.over(A.blur(A.mask(np.vstack([outer, inner[::-1]])), .4), dark)
    if lid: A.stroke(bez((x - side * W * .30, y - H * 1.34), (x - side * W * .62, y - H * 1.30), (x - side * W * .92, y - H * 1.02)), c=lid, w=w * .07, taper=(.5, .5), op=.55, soft=1.2)


def cheek(A, x, y, r, clip, c='#f59b86', hatch='#d9705f', op=.62):
    A.wash(ell(x, y, r * 1.0, r * .72), c, op, r * .30, clip)
    for i in range(4):
        X = x + (i - 1.5) * r * .24; A.stroke(bez((X - r * .10, y + r * .14), (X, y), (X + r * .14, y - r * .16)), c=hatch, w=A.lw * .42, op=.6, taper=(.4, .4))
    A.over(A.mask(ell(x - r * .22, y - r * .14, r * .11, r * .075, -35), soft=.8), '#ffffff', .9)


def nose(A, x, y, w, h, c, line, hi='#ffffff'):
    p = path([(x - w * .30, y - h * .5), (x, y - h * .52), (x + w * .30, y - h * .5), (x + w * .5, y - h * .18), (x + w * .26, y + h * .28), (x, y + h * .5), (x - w * .26, y + h * .28), (x - w * .5, y - h * .18)])
    m = A.mask(p); A.over(m, c); A.over(A.mask(ell(x, y + h * .42, w * .5, h * .38), soft=2.5) * m, mix(c, line, .55), .7)
    A.over(A.mask(ell(x - w * .14, y - h * .22, w * .15, h * .11), soft=.8), hi, .8); A.stroke(np.vstack([p, p[:2]]), c=line, w=A.lw * .72, wob=.08)


def mouth(A, x, y, w, line, stem=12, drop=.62, inner='#b4545a', tongue='#f2a09a', teeth=False, open_=True):
    """y は鼻の下。w は口もとのはばの半分"""
    y0 = y + stem; L = path([(x, y0), (x - w * .30, y0 + w * .26), (x - w * .68, y0 + w * .24), (x - w, y0 - w * .10)], False); Rr = mirror(L, x)
    if open_:
        a = L[int(len(L) * .52)]; b = Rr[int(len(L) * .52)]; top = np.vstack([L[:int(len(L) * .52)][::-1], Rr[:int(len(L) * .52)]])
        bot = path([(b[0], b[1]), (x + w * .40, y0 + w * drop * .95), (x, y0 + w * drop * 1.38), (x - w * .40, y0 + w * drop * .95), (a[0], a[1])], False); p = np.vstack([top, bot]); m = A.mask(p); A.over(m, inner)
        A.over(A.mask(ell(x, y0 + w * drop * 1.34, w * .42, w * drop * .62), soft=.6) * m, tongue)
        if teeth:
            t = path([(x - w * .17, y0 + w * .10, 1), (x + w * .17, y0 + w * .10, 1), (x + w * .15, y0 + w * .42), (x, y0 + w * .44), (x - w * .15, y0 + w * .42)]); A.over(A.mask(t), '#fffdf6'); A.stroke(np.vstack([t, t[:2]]), [(x, y0 + w * .16), (x, y0 + w * .42)], c=line, w=A.lw * .42)
        A.stroke(bot, c=line, w=A.lw * .72, wob=.08)
    A.stroke([(x, y - 1), (x, y0)], c=line, w=A.lw * .66)
    A.stroke(L, Rr, c=line, w=A.lw * .82, taper=(0, .12), wob=.08)


def brow(A, x, y, w, side, c, tilt=0): A.stroke(turn(bez((x - w / 2, y + w * .16), (x, y - w * .24), (x + w / 2, y + w * .16)), x, y, tilt * side), c=c, w=A.lw * .95, taper=(.5, .5), op=.85)


def whisk(A, cx, x, y, L, c):
    for s in (-1, 1):
        for dy, sl in ((-12, -.10), (10, .06), (32, .24)):
            X = cx + s * x; A.stroke(bez((X, y + dy), (X + s * L * .5, y + dy + L * (sl * .5 - .05)), (X + s * L, y + dy + L * sl)), c=c, w=A.lw * .42, taper=(.15, .5), op=.8)


def hairs(A, lines, c, w=.55, op=.6, clip=None):
    A.stroke(*lines, c=c, w=A.lw * w, taper=(.3, .6), op=op, clip=clip)
