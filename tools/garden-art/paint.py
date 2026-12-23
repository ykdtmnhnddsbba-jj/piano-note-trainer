"""Blender で写した絵を、新しいがちゃん（やわらかい水彩＋色えんぴつ）のタッチに仕上げる。
python3 paint.py 入力.png 出力.png [--line 0.55] [--soft 3]"""
import sys
import numpy as np
from PIL import Image, ImageFilter

def boxm(a, r):
    k = 2 * r + 1
    p = np.pad(a, ((r + 1, r), (r + 1, r)) + ((0, 0),) * (a.ndim - 2), 'edge').cumsum(0, dtype='f8').cumsum(1)
    return ((p[k:, k:] - p[:-k, k:] - p[k:, :-k] + p[:-k, :-k]) / k / k).astype('f4')

def kuwahara(a, r=3):
    g = a[..., :3].mean(-1); m = boxm(a, r); v = boxm(g * g, r) - boxm(g, r) ** 2; best = None
    for dy, dx in ((-r, -r), (-r, r), (r, -r), (r, r)):
        M = np.roll(m, (dy, dx), (0, 1)); V = np.roll(v, (dy, dx), (0, 1))
        if best is None: best, bv = M.copy(), V.copy()
        else: k = V < bv; best[k] = M[k]; bv = np.minimum(bv, V)
    return best

def noise(h, w, scale, seed):
    g = np.random.default_rng(seed)
    n = g.random((max(2, h // scale + 2), max(2, w // scale + 2))).astype('f4')
    return np.asarray(Image.fromarray((n * 255).astype('u1')).resize((w, h), Image.BICUBIC), 'f4') / 255

def blur(a, r):
    return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype('u1')).filter(ImageFilter.GaussianBlur(r)), 'f4') / 255

def watercolor(im, soft=3, line=0.55, seed=1, pastel=0.22):
    im = im.convert('RGBA')
    a = np.asarray(im, 'f4') / 255
    A = a[..., 3]
    rgb = a[..., :3] * A[..., None]
    pm = np.dstack([rgb, A])
    k = kuwahara(pm, soft)
    Ak = np.maximum(k[..., 3], 1e-3)
    col = k[..., :3] / Ak[..., None]
    h, w = A.shape
    # やわらかい色：紙の色へ少しよせ、明るさの差をおさえる
    paper = np.array([0.985, 0.968, 0.935], 'f4')
    lum = col.mean(-1, keepdims=True)
    col = col * (1 - pastel) + paper * pastel
    col = lum + (col - lum) * 0.92
    # 水彩のむら（大きなむら）と、粒（細かい）
    col *= (0.94 + 0.10 * noise(h, w, 40, seed))[..., None]
    col *= (0.975 + 0.05 * noise(h, w, 3, seed + 1))[..., None]
    # ふちに絵の具がたまる：形のふちと、色のさかいを少し濃く
    mask = (A > 0.5).astype('f4')
    inner = blur(mask, 3)
    edge = np.clip((1 - inner) * 2.2, 0, 1) * mask
    g = col.mean(-1)
    gx = np.abs(np.roll(g, 1, 1) - np.roll(g, -1, 1)); gy = np.abs(np.roll(g, 1, 0) - np.roll(g, -1, 0))
    cedge = np.clip((gx + gy) * 4, 0, 1)
    pool = np.clip(edge * 0.7 + blur(cedge, 1) * 0.5, 0, 1)
    col = col * (1 - 0.18 * pool[..., None])
    # 色えんぴつの線：形のりんかくと、強い色のさかい。色はその場所の色をこくしたもの
    out = (mask - np.asarray(Image.fromarray((mask * 255).astype('u1')).filter(ImageFilter.MinFilter(3)), 'f4') / 255)
    ln = np.clip(out + np.clip(cedge - 0.35, 0, 1) * 1.2, 0, 1)
    ln *= (0.55 + 0.6 * noise(h, w, 2, seed + 2))           # えんぴつのかすれ
    ln = np.clip(blur(ln, 0.6) * 1.6, 0, 1) * line
    dark = col * np.array([0.42, 0.45, 0.6], 'f4')           # 青みのあるこい色（がちゃんの線に合わせる）
    col = col * (1 - ln[..., None]) + dark * ln[..., None]
    # ふちを少しぼかして、紙ににじむ感じに
    A2 = np.clip(blur(A, 0.8) * 1.15, 0, 1) * (A > 0.02)
    o = np.dstack([np.clip(col, 0, 1), A2])
    return Image.fromarray((o * 255).astype('u1'), 'RGBA')

if __name__ == '__main__':
    args = sys.argv[1:]
    src, dst = args[0], args[1]
    kw = {}
    if '--line' in args: kw['line'] = float(args[args.index('--line') + 1])
    if '--soft' in args: kw['soft'] = int(args[args.index('--soft') + 1])
    watercolor(Image.open(src), **kw).save(dst)
