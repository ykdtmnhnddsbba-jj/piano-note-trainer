"""がちゃんの絵（水彩＋色えんぴつ、あい色の線）に合わせて、なめらかな形を描く道具。
形は曲線（skia）で作る。ぬりは、左上が明るく右下がこい色。影と光は、ふちにそった筆のあとで入れる。
線は、太さがゆれる色えんぴつ。pip install skia-python numpy pillow"""
import math, re
import numpy as np
import skia
from PIL import Image

INK = '#48648c'      # がちゃんの線の色


def rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def mix(a, b, t):
    a, b = rgb(a), rgb(b)
    return '#%02x%02x%02x' % tuple(round(x + (y - x) * t) for x, y in zip(a, b))


def col(h, a=1.0):
    r, g, b = rgb(h)
    return skia.Color(r, g, b, int(255 * max(0, min(1, a))))


# ---- 形 ----
def path(s):
    """SVG の path の文字（M L H V C Q Z。大文字だけ）"""
    p = skia.Path()
    t = re.findall(r'[A-Z]|-?\d+\.?\d*', s)
    i, c, x, y = 0, None, 0, 0
    n = {'M': 2, 'L': 2, 'H': 1, 'V': 1, 'C': 6, 'Q': 4, 'Z': 0}
    while i < len(t):
        if t[i].isalpha():
            c = t[i]; i += 1
            if c == 'Z':
                p.close(); continue
        v = [float(k) for k in t[i:i + n[c]]]; i += n[c]
        if c == 'M': p.moveTo(*v); x, y = v; c = 'L'
        elif c == 'L': p.lineTo(*v); x, y = v
        elif c == 'H': x = v[0]; p.lineTo(x, y)
        elif c == 'V': y = v[0]; p.lineTo(x, y)
        elif c == 'C': p.cubicTo(*v); x, y = v[4:]
        elif c == 'Q': p.quadTo(*v); x, y = v[2:]
    return p


def blob(pts, close=True, k=1 / 6):
    """点をなめらかにつなぐ"""
    n = len(pts); p = skia.Path(); p.moveTo(*pts[0])
    g = (lambda i: pts[i % n]) if close else (lambda i: pts[max(0, min(n - 1, i))])
    for i in range(n if close else n - 1):
        a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
        p.cubicTo(b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k, c[0] - (d[0] - b[0]) * k, c[1] - (d[1] - b[1]) * k, c[0], c[1])
    if close: p.close()
    return p


def ell(cx, cy, rx, ry=None):
    p = skia.Path(); ry = ry or rx
    p.addOval(skia.Rect.MakeLTRB(cx - rx, cy - ry, cx + rx, cy + ry)); return p


def rr(x0, y0, x1, y1, r=12):
    p = skia.Path(); p.addRoundRect(skia.Rect.MakeLTRB(x0, y0, x1, y1), r, r); return p


def poly(pts):
    p = skia.Path(); p.moveTo(*pts[0])
    for q in pts[1:]: p.lineTo(*q)
    p.close(); return p


def rot(p, deg, cx, cy):
    m = skia.Matrix(); m.setRotate(deg, cx, cy)
    q = skia.Path(p); q.transform(m); return q


def tr(p, dx, dy, s=1):
    m = skia.Matrix(); m.setScale(s, s); m.postTranslate(dx, dy)
    q = skia.Path(p); q.transform(m); return q


def star(cx, cy, r, inner=.52, n=5, a0=-90):
    pts = []
    for i in range(n * 2):
        a = math.radians(a0 + i * 180 / n); q = r if i % 2 == 0 else r * inner
        pts.append((cx + q * math.cos(a), cy + q * math.sin(a)))
    return poly(pts)


def rounded(p, r):
    """かどを丸くした形"""
    pt = skia.Paint(PathEffect=skia.CornerPathEffect.Make(r), Style=skia.Paint.kFill_Style)
    out = skia.Path()
    try:
        if skia.FillPathWithPaint(p, pt, out): return out
    except Exception:
        try:
            q = pt.getFillPath(p, out)
            if not out.isEmpty(): return out
        except Exception: pass
    return p


def samples(p, step=4):
    out = []
    m = skia.PathMeasure(p, False, 1)
    while True:
        ln = m.getLength()
        if ln > 0:
            n = max(2, int(ln / step)); L = []
            for i in range(n + 1):
                q, v = m.getPosTan(ln * i / n)
                L.append((q.x(), q.y(), v.x(), v.y()))
            out.append((L, m.isClosed()))
        if not m.nextContour(): break
    return out


class Pic:
    def __init__(self, w, h, scale=2, seed=1):
        self.w, self.h, self.k = w, h, scale
        self.W, self.H = int(w * scale), int(h * scale)
        self.s = skia.Surface(self.W, self.H); self.c = self.s.getCanvas(); self.c.clear(0); self.c.scale(scale, scale)
        # 線は別の紙に描いて、えんぴつのかすれを入れてから重ねる
        self.g = np.random.default_rng(seed)

    # ぬり
    def fill(self, p, c, c2=None, line=None, lw=5, shade=.5, light=.5, lo=1, sc=None, dirx=.55, brush=1.0, alpha=1):
        cv = self.c; b = p.getBounds()
        c2 = c2 or mix(c, mix(c, INK, .55), .32)
        x0, y0, x1, y1 = b.left(), b.top(), b.right(), b.bottom()
        up = mix(c, '#ffffff', .16)
        sh = skia.GradientShader.MakeLinear([skia.Point(x0 + (x1 - x0) * .2, y0), skia.Point(x0 + (x1 - x0) * .8, y1)], [col(up, alpha), col(c, alpha), col(c2, alpha)], [0, .5, 1])
        cv.drawPath(p, skia.Paint(Shader=sh, AntiAlias=True))
        cv.save(); cv.clipPath(p, doAntiAlias=True)
        size = min(x1 - x0, y1 - y0)
        sc = sc or mix(c, mix(INK, c, .25), .55)
        # やわらかい影：形を左上にずらした残りをぼかす
        d = size * .13
        if shade > 0:
            m = skia.Path(p); m.offset(-d * dirx * 1.2, -d)
            inv = skia.Path(); inv.addRect(skia.Rect.MakeLTRB(x0 - 200, y0 - 200, x1 + 200, y1 + 200)); 
            q = skia.Op(inv, m, skia.PathOp.kDifference_PathOp)
            if q is not None:
                cv.drawPath(q, skia.Paint(Color=col(sc, .42 * shade), AntiAlias=True, MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, max(1, d * .5))))
        # 筆のあと
        if brush > 0:
            for L, closed in samples(p, 5):
                n = len(L)
                if n < 8: continue
                cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
                for _ in range(int(n * .55 * brush)):
                    i = int(self.g.integers(0, n)); x, y, tx, ty = L[i]
                    nx, ny = -ty, tx                       # 内向きの向きを、形の中心で決める
                    if (cx - x) * nx + (cy - y) * ny < 0: nx, ny = -nx, -ny
                    f = -(nx * .55 + ny * .83)              # >0 なら右下のふち
                    dep = size * (.03 + .17 * self.g.random())
                    ln = size * (.12 + .28 * self.g.random()); wd = size * (.02 + .05 * self.g.random())
                    j = [L[(i + k2) % n] for k2 in range(0, max(2, int(ln / 5)))] if closed else L[i:i + max(2, int(ln / 5))]
                    pts = [(a[0] + nx * dep * (1 + .25 * t / len(j)), a[1] + ny * dep * (1 + .25 * t / len(j))) for t, a in enumerate(j)]
                    if len(pts) < 2: continue
                    if f > .25 and shade > 0: self._stroke(pts, wd, sc, .16 * shade * min(1, f + .3))
                    elif f < -.35 and light > 0: self._stroke(pts, wd * .8, '#ffffff', .2 * light)
        cv.restore()
        if lo > 0: self.outline(p, line or mix(mix(c, '#000000', .38), INK, .62), lw, lo)
        return p

    def _stroke(self, pts, w, c, a):
        """両はしが細い、筆の一ふで"""
        n = len(pts)
        if n < 2: return
        l, r = [], []
        for i, (x, y) in enumerate(pts):
            x2, y2 = pts[min(n - 1, i + 1)]; x1, y1 = pts[max(0, i - 1)]
            dx, dy = x2 - x1, y2 - y1; m = math.hypot(dx, dy) or 1
            ww = w / 2 * math.sin(math.pi * min(1, max(.06, (i + .3) / n))) ** .6
            l.append((x - dy / m * ww, y + dx / m * ww)); r.append((x + dy / m * ww, y - dx / m * ww))
        self.c.drawPath(poly(l + r[::-1]), skia.Paint(Color=col(c, a), AntiAlias=True))

    def outline(self, p, c, lw=5, a=1):
        for L, closed in samples(p, 2.5):
            n = len(L)
            if n < 3: continue
            ph = self.g.random(4) * 6.3
            ws = [lw * (.86 + .2 * math.sin(i * .031 + ph[0]) + .12 * math.sin(i * .083 + ph[1]) + .16 * (L[i][1] > 0) * (abs(L[i][2]) > .7)) for i in range(n)]
            self._ribbon([(q[0], q[1]) for q in L], ws, c, a * .92)

    def _ribbon(self, pts, ws, c, a):
        """太さのかわる線。重なっても濃くならないよう、1つの層に描いてから重ねる"""
        cv = self.c
        cv.saveLayerAlpha(None, int(255 * a))
        pt = skia.Paint(Color=col(c), AntiAlias=True, Style=skia.Paint.kStroke_Style, StrokeCap=skia.Paint.kRound_Cap)
        for i in range(len(pts) - 1):
            pt.setStrokeWidth(max(.5, (ws[i] + ws[i + 1]) / 2)); cv.drawLine(*pts[i], *pts[i + 1], pt)
        # えんぴつのかすれ：細い明るいすじ
        pt.setBlendMode(skia.BlendMode.kDstOut)
        for i in range(0, len(pts) - 1):
            if self.g.random() < .16:
                o = (self.g.random() - .5) * ws[i]
                pt.setColor(col('#000000', .1 + .16 * self.g.random())); pt.setStrokeWidth(max(.4, ws[i] * .16))
                cv.drawLine(pts[i][0] + o, pts[i][1] + o, pts[i + 1][0] + o, pts[i + 1][1] + o, pt)
        cv.restore()

    def line(self, p, c=INK, w=4, a=.9, taper=True):
        """形の中の線。はしを細くする"""
        if isinstance(p, (list, tuple)): p = blob(list(p), close=False)
        for L, closed in samples(p, 2.5):
            n = len(L)
            ws = [w * ((.25 + .75 * math.sin(math.pi * min(1, max(0, i / max(1, n - 1)))) ** .5) if taper and not closed else 1) for i in range(n)]
            self._ribbon([(q[0], q[1]) for q in L], ws, c, a)

    def shine(self, pts, w=9, a=.75):
        """白い光"""
        if len(pts) > 2:
            L = samples(blob(list(pts), close=False), 3)[0][0]; pts = [(q[0], q[1]) for q in L]
        else:
            (x0, y0), (x1, y1) = pts; pts = [(x0 + (x1 - x0) * t / 12, y0 + (y1 - y0) * t / 12) for t in range(13)]
        self._stroke(pts, w, '#ffffff', a)

    def dot(self, x, y, r, c, a=1, ry=None):
        self.c.drawPath(ell(x, y, r, ry), skia.Paint(Color=col(c, a), AntiAlias=True))

    def flat(self, p, c, a=1, blur=0):
        pt = skia.Paint(Color=col(c, a), AntiAlias=True)
        if blur: pt.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur))
        self.c.drawPath(p, pt)

    def clip(self, p): self.c.save(); self.c.clipPath(p, doAntiAlias=True)
    def unclip(self): self.c.restore()

    def sparkle(self, x, y, r=14, c='#ffe38a', a=1):
        self.flat(path(f'M{x} {y-r}Q{x+r*.16} {y-r*.16} {x+r} {y}Q{x+r*.16} {y+r*.16} {x} {y+r}Q{x-r*.16} {y+r*.16} {x-r} {y}Q{x-r*.16} {y-r*.16} {x} {y-r}Z'), c, a)

    def image(self):
        a = np.array(self.s.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType, alphaType=skia.kUnpremul_AlphaType))
        # 紙のざらつき（ごく弱く）と、水彩の大きなむら
        h, w = a.shape[:2]
        f = a[..., :3].astype('f4')
        def ns(s):
            n = self.g.random((h // s + 2, w // s + 2)).astype('f4')
            return np.asarray(Image.fromarray((n * 255).astype('u1')).resize((w, h), Image.BICUBIC), 'f4') / 255
        f *= (.975 + .04 * ns(60) + .012 * ns(3))[..., None]
        a[..., :3] = np.clip(f, 0, 255)
        return Image.fromarray(a, 'RGBA')
