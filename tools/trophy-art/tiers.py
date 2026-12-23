"""銀と金の特別感。木の絵（色つき）はそのままに、銀はふちとつや、金はふち・王冠・後光・きらきらを足す。
もとの絵 400×400（2倍で描いた物）→ まわりに余白をつけた 460×472。下のはしは 12 だけ台にかくれる。"""
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from soft import Pic, path, ell, mix, rgb

K, PX, PT, PB = 2, 30, 60, 12
W, H = 400 + PX * 2, 400 + PT + PB
METAL = {2: ('#7283a4', '#ccd6e6', '#ffffff', '#55617e'), 3: ('#d08a1c', '#ffcf4a', '#fff8d4', '#8a5a1e')}
RIM = {2: 10, 3: 11}
# 王冠の場所を決めておく物（横の位置 0〜1, 下へ, かたむき）
CROWN = {'cat': (.43, 0, 0), 'chicks': (.36, 2, 16), 'dumbbell': (.13, 0, 10), 'ramen': (.5, 0, 0), 'sauna': (.2, 2, 12), 'shinai': (.8, 0, 14), 'tv': (.5, 0, 0), 'whitetee': (.5, 0, 0), 'cup': (.26, 2, 14)}
# 湯気が本体につながっている物。細い所をのぞいてから、ふちをつける
STEAM = {'cup': 8, 'pot': 8, 'mic': 9}

def _c(h): return np.array(rgb(h)[:3], 'f4')

def _over(dst, col, a):
    """dst（RGBA float 0-255, 0-1）の上に色を重ねる"""
    ab = dst[..., 3]; ao = a + ab * (1 - a); s = np.maximum(ao, 1e-6)[..., None]
    dst[..., :3] = (col * a[..., None] + dst[..., :3] * (ab * (1 - a))[..., None]) / s; dst[..., 3] = ao

def _arr(im): x = np.asarray(im, 'f4').copy(); x[..., 3] /= 255; return x

def body(a, thin=0):
    """形の本体。湯気やきらきらのような小さい物は、ふちをつけない"""
    m = a > .45
    if thin: m = m & nd.binary_dilation(nd.distance_transform_edt(m) > thin * K, iterations=(thin + 2) * K)
    lab, n = nd.label(nd.binary_closing(m, iterations=2))
    if n:
        ar = nd.sum(m, lab, range(1, n + 1)); m = m & np.isin(lab, 1 + np.where(ar > max(ar) * .06)[0])
    return nd.binary_fill_holes(m), m

def crown(c):
    p = Pic(110, 84, K, 4)
    p.fill(path('M12 66L6 22L32 40L55 8L78 40L104 22L98 66Q55 78 12 66Z'), '#ffd85e', '#e79f22', line='#7a5020', lw=4.5, sc='#b86a10')
    p.fill(path('M12 56Q55 68 98 56L97 70Q55 82 13 70Z'), '#ffe795', '#efac30', line='#7a5020', lw=3.5)
    for x, y in ((6, 20), (55, 8), (104, 20)): p.fill(ell(x if 9 < x < 101 else (9 if x < 50 else 101), y, 7), '#fff0ae', '#f0b030', line='#7a5020', lw=3)
    p.fill(ell(55, 46, 8, 9), c, lw=3); p.fill(ell(31, 52, 5), '#ffffff', '#dfe8f8', lw=2.2); p.fill(ell(79, 52, 5), '#ffffff', '#dfe8f8', lw=2.2)
    p.shine([(20, 34), (24, 50)], 5, .9)
    return p.image()

def dress(im, tier, color, name='', piano=False):
    """im: 下のはしをそろえた 800×800 の絵"""
    src = Image.new('RGBA', (W * K, H * K), (0, 0, 0, 0)); src.paste(im, (PX * K, PT * K)); s = _arr(src)
    m, raw = body(s[..., 3], STEAM.get(name, 0)); d = nd.distance_transform_edt(~m) / K; R = RIM[tier]
    out = np.zeros_like(s); dark, mid, hi, ink = map(_c, METAL[tier])
    yy, xx = np.mgrid[0:H * K, 0:W * K].astype('f4') / K
    ys, xs = np.where(m); x0, x1, y0, y1 = xs.min() / K, xs.max() / K, ys.min() / K, ys.max() / K; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    keep = 1 - (m & ~nd.binary_dilation(raw, iterations=2))  # 輪の中のすき間は、金属でうめない
    if tier == 3:
        # 後光：本体のまわりのやわらかい光
        g = np.clip(1 - (d - R) / 26, 0, 1) ** 1.7 * .62 * keep
        _over(out, _c('#ffe27a'), g)
    # 金属のふち
    _over(out, ink, np.clip((R + 2.6 - d) * K + .5, 0, 1) * keep)
    ds = nd.gaussian_filter(d - nd.distance_transform_edt(m) / K, 3 * K); gy, gx = np.gradient(ds); n = np.hypot(gx, gy) + 1e-6
    L = (-gx * .5 - gy * .86) / n * .5 + .5
    L = np.clip(L + .16 * np.sin((xx * .8 + yy * .6) * .085) + .3 * np.exp(-((d - R * .5) / (R * .22)) ** 2) - .08, 0, 1)[..., None]
    metal = np.where(L < .5, dark + (mid - dark) * L * 2, mid + (hi - mid) * (L - .5) * 2)
    _over(out, metal, np.clip((R - d) * K + .5, 0, 1) * keep)
    # 本体。つやの帯を入れる
    t = (xx - x0) * .82 + (yy - y0) * .57; span = (x1 - x0) * .82 + (y1 - y0) * .57
    band = lambda c, w: np.exp(-(np.abs(t - span * c) / (w * span)) ** 4)
    gl = band(.36, .06) * .42 + band(.485, .018) * .36 if tier == 2 else band(.34, .055) * .34 + band(.45, .016) * .32
    b = s.copy(); gl = (gl * nd.gaussian_filter(m.astype('f4'), 2))[..., None]
    b[..., :3] = b[..., :3] * (1 - gl) + _c('#ffffff' if tier == 2 else '#fffbe6') * gl
    _over(out, b[..., :3], b[..., 3])
    im = Image.fromarray(np.dstack([np.clip(out[..., :3], 0, 255), out[..., 3] * 255]).astype('u1'), 'RGBA')
    p = Pic(W, H, K, 9)
    if tier == 2:
        for x, y, r in ((x1 - 4, y0 + 14, 15), (x0 + 6, cy + 10, 10)): p.sparkle(x, y, r + 4, '#7f8fb0', .75); p.sparkle(x, y, r, '#ffffff')
    else:
        for x, y, r in ((x1 + 2, y0 + (y1 - y0) * .3, 21), (x0 - 2, y0 + (y1 - y0) * .2, 16), (x0 + 2, y0 + (y1 - y0) * .72, 13), (x1 - 2, y0 + (y1 - y0) * .8, 12)):
            x = min(W - r - 4, max(r + 4, x)); p.sparkle(x, y, r + 5, '#c9821a', .85); p.sparkle(x, y, r, '#fff3a8'); p.sparkle(x, y, r * .5, '#ffffff')
    im.alpha_composite(p.image())
    if tier == 3:
        c = crown(color); fx, dy, rot = CROWN.get(name, (None, 0, 0)); f = 1.05 if piano else 1
        top = np.where(m.any(0), m.argmax(0), 10 ** 6); near = np.abs(np.arange(W * K) / K - cx) < (x1 - x0) * .32
        ty = top[near].min(); tx = np.median(np.where(near & (top < ty + 10 * K))[0]) / K
        if fx is not None: tx = x0 + (x1 - x0) * fx; ty = np.median(top[int((tx - 16) * K):int((tx + 16) * K)])
        c = c.resize((int(c.width * f), int(c.height * f)), Image.LANCZOS).rotate(rot, Image.BICUBIC, expand=True)
        im.alpha_composite(c, (int(np.clip(tx * K - c.width / 2, 0, W * K - c.width)), max(0, int(ty - c.height * .74 + dy * K))))
    return im
