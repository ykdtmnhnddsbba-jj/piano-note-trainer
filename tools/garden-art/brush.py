"""水彩と色えんぴつの道具箱。がちゃんの絵（やわらかい水彩＋色えんぴつの線）に合わせて、庭の物や服を描く。
形は PIL の図形で作り、ぬりは「むら・粒・ふちのたまり」、線は「ゆれて、かすれる色えんぴつ」にする。"""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter


def hexc(h):
    return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)], 'f4')


def noise(h, w, scale, seed):
    g = np.random.default_rng(seed)
    n = g.random((max(2, h // scale + 2), max(2, w // scale + 2))).astype('f4')
    return np.asarray(Image.fromarray((n * 255).astype('u1')).resize((w, h), Image.BICUBIC), 'f4') / 255


def blur(a, r):
    r = float(r)
    if r <= 0:
        return a
    return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype('u1')).filter(ImageFilter.GaussianBlur(r)), 'f4') / 255


class Art:
    def __init__(self, w, h, seed=1):
        self.w, self.h = w, h
        self.rgb = np.ones((h, w, 3), 'f4')
        self.a = np.zeros((h, w), 'f4')
        self.seed = seed

    def _s(self):
        self.seed += 7
        return self.seed

    # ---- 形（mask） ----
    def mask(self, draw_fn):
        im = Image.new('L', (self.w, self.h), 0)
        draw_fn(ImageDraw.Draw(im))
        return np.asarray(im, 'f4') / 255

    def ell(self, box):
        return self.mask(lambda d: d.ellipse(box, fill=255))

    def poly(self, pts):
        return self.mask(lambda d: d.polygon([tuple(p) for p in pts], fill=255))

    def rrect(self, box, r):
        return self.mask(lambda d: d.rounded_rectangle(box, r, fill=255))

    def stroke_mask(self, pts, width):
        return self.mask(lambda d: d.line([tuple(p) for p in pts], fill=255, width=int(width), joint='curve'))

    # ---- ぬり ----
    def fill(self, m, color, color2=None, light=0.10, pool=0.20, gran=0.05, soft=1.0, opacity=1.0, line=None, lw=2.2, lo=0.75):
        """水彩でぬる。light=上が明るく下が暗い差。line=りんかくの色（None なら、ぬりの色をこくした青み）"""
        h, w = m.shape
        s = self._s()
        mm = blur(m, soft)
        mm = np.clip(mm * (0.94 + 0.06 * noise(h, w, 5, s)), 0, 1) * opacity
        c1 = hexc(color); c2 = hexc(color2 or color)
        ys, xs = np.nonzero(m > 0.5)
        if len(ys) == 0:
            return
        y0, y1 = ys.min(), ys.max() + 1; x0, x1 = xs.min(), xs.max() + 1
        yy = (np.arange(h, dtype='f4')[:, None] - y0) / max(1, y1 - y0)
        xx = (np.arange(w, dtype='f4')[None, :] - x0) / max(1, x1 - x0)
        t = np.clip(noise(h, w, max(8, (x1 - x0) // 3), s) * 0.6 + yy * 0.4, 0, 1)[..., None]
        col = c1 * (1 - t) + c2 * t
        sh = (1 + light) - light * 2 * np.clip(yy * 0.7 + xx * 0.3, 0, 1)
        col = col * sh[..., None]
        col = col * (0.95 + 0.08 * noise(h, w, max(6, (x1 - x0) // 8), s + 1))[..., None]
        col = col * (1 - gran / 2 + gran * noise(h, w, 2, s + 2))[..., None]
        inner = blur((m > 0.5).astype('f4'), max(2, min(x1 - x0, y1 - y0) / 14))
        pl = np.clip((1 - inner) * 2.4, 0, 1) * (m > 0.3)
        col = col * (1 - pool * pl[..., None])
        a = mm[..., None]
        self.rgb = self.rgb * (1 - a) + np.clip(col, 0, 1) * a
        self.a = np.maximum(self.a, mm)
        if lo > 0:
            lc = line or tuple_hex(hexc(color) * np.array([0.42, 0.46, 0.62]))
            self.outline(m, lc, lw, lo)

    def outline(self, m, color, width=2.2, opacity=0.75):
        """形のりんかくを、色えんぴつでなぞる"""
        im = Image.fromarray((np.clip(m, 0, 1) * 255).astype('u1'))
        k = max(3, int(round(width)) * 2 + 1)
        inner = np.asarray(im.filter(ImageFilter.MinFilter(k if k % 2 else k + 1)), 'f4') / 255
        e = np.clip((m > 0.5).astype('f4') - (inner > 0.5).astype('f4'), 0, 1)
        self._ink(e, color, opacity)

    def lines(self, polylines, color, width=2.0, opacity=0.7):
        """色えんぴつの線（ゆれる・かすれる）"""
        g = np.random.default_rng(self._s())
        im = Image.new('L', (self.w, self.h), 0); d = ImageDraw.Draw(im)
        for pts in polylines:
            p = [(x + g.normal(0, .6), y + g.normal(0, .6)) for x, y in pts]
            d.line(p, fill=255, width=max(1, int(round(width))), joint='curve')
        self._ink(np.asarray(im, 'f4') / 255, color, opacity)

    def _ink(self, e, color, opacity):
        h, w = e.shape
        s = self._s()
        e = e * (0.5 + 0.6 * noise(h, w, 2, s))
        e = np.clip(blur(e, 0.55) * 1.5, 0, 1) * opacity
        c = hexc(color) if isinstance(color, str) else np.array(color, 'f4')
        self.rgb = self.rgb * (1 - e[..., None]) + c * e[..., None]
        self.a = np.maximum(self.a, e)

    def hatch(self, m, color, step=7, angle=-35, width=1.4, opacity=0.35):
        """色えんぴつの斜線（影のところに）"""
        im = Image.new('L', (self.w, self.h), 0); d = ImageDraw.Draw(im)
        r = math.radians(angle); dx, dy = math.cos(r), math.sin(r)
        L = self.w + self.h
        for k in range(-L, L, step):
            cx, cy = self.w / 2 + k * -dy, self.h / 2 + k * dx
            d.line((cx - dx * L, cy - dy * L, cx + dx * L, cy + dy * L), fill=255, width=max(1, int(width)))
        hm = np.asarray(im, 'f4') / 255 * np.clip(m, 0, 1)
        self._ink(hm, color, opacity)

    def dots(self, pts, r, color, opacity=0.9):
        m = self.mask(lambda d: [d.ellipse((x - r, y - r, x + r, y + r), fill=255) for x, y in pts])
        self.fill(m, color, lo=0, pool=0.1, opacity=opacity)

    def image(self):
        a = np.clip(blur(self.a, 0.5) * 1.08, 0, 1) * (self.a > 0.01)
        return Image.fromarray((np.dstack([np.clip(self.rgb, 0, 1), a]) * 255).astype('u1'), 'RGBA')


def tuple_hex(c):
    c = np.clip(c, 0, 1)
    return '#' + ''.join(f'{int(v * 255):02x}' for v in c)


def crop_save(im, path, max_side=None, pad=4):
    b = im.getchannel('A').point(lambda v: 255 * (v > 8)).getbbox()
    im = im.crop((max(0, b[0] - pad), max(0, b[1] - pad), min(im.width, b[2] + pad), min(im.height, b[3] + pad)))
    if max_side and max(im.size) > max_side:
        k = max_side / max(im.size)
        im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    im.save(path, 'WEBP', quality=86, method=6, alpha_quality=88)
    return im.size
