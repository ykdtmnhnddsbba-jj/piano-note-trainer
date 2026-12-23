"""がちゃんの庭の背景（地面・丘・小道）を、水彩と色えんぴつのタッチで描く。空は CSS で時間ごとに色を変えるので、ここでは透明。
python3 backdrop.py 出力フォルダ  →  land-green.png / land-autumn.png / land-snow.png / clouds.png"""
import sys, os, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H = 1200, 900
rng = np.random.default_rng(7)

def noise(h, w, scale, seed):
    g = np.random.default_rng(seed)
    n = g.random((max(2, h // scale + 2), max(2, w // scale + 2))).astype('f4')
    return np.asarray(Image.fromarray((n * 255).astype('u1')).resize((w, h), Image.BICUBIC), 'f4') / 255

def blur(a, r):
    return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype('u1')).filter(ImageFilter.GaussianBlur(r)), 'f4') / 255

def hexc(h):
    return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)], 'f4')

def wash(canvas, alpha, mask, color, color2=None, seed=1, pool=0.22, gran=0.06, edge_soft=1.5):
    """水彩の1色ぬり：むら・粒・ふちのたまり。mask は 0〜1"""
    h, w = mask.shape
    m = blur(mask, edge_soft) * (0.9 + 0.1 * noise(h, w, 6, seed + 9))
    m = np.clip((m - 0.12) / 0.8, 0, 1)
    c1 = hexc(color); c2 = hexc(color2 or color)
    t = noise(h, w, 90, seed)[..., None]
    col = c1 * (1 - t) + c2 * t
    col = col * (0.93 + 0.09 * noise(h, w, 30, seed + 1))[..., None]
    col = col * (1 - gran / 2 + gran * noise(h, w, 2, seed + 2))[..., None]
    inner = blur((mask > 0.5).astype('f4'), 6)
    pl = np.clip((1 - inner) * 2.5, 0, 1) * (mask > 0.3)
    col = col * (1 - pool * pl[..., None])
    a = m[..., None]
    canvas[:] = canvas * (1 - a) + col * a
    alpha[:] = np.maximum(alpha, m)

def poly_mask(pts):
    im = Image.new('L', (W, H), 0)
    ImageDraw.Draw(im).polygon([tuple(p) for p in pts], fill=255)
    return np.asarray(im, 'f4') / 255

def ridge(y0, amp, waves, seed, jag=4):
    g = np.random.default_rng(seed)
    xs = np.linspace(-10, W + 10, 120)
    ph = g.uniform(0, 6.3, len(waves))
    ys = y0 + sum(a * np.sin(xs / l + p) for (a, l), p in zip(waves, ph)) * amp + g.normal(0, jag, len(xs))
    return list(zip(xs, ys))

def pencil(canvas, alpha, lines, color, width=2, opacity=0.55, seed=3):
    """色えんぴつの線：少しゆれて、かすれる"""
    im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im)
    g = np.random.default_rng(seed)
    for pts in lines:
        p = [(x + g.normal(0, .8), y + g.normal(0, .8)) for x, y in pts]
        d.line(p, fill=255, width=width, joint='curve')
    m = np.asarray(im, 'f4') / 255 * (0.45 + 0.55 * noise(H, W, 2, seed + 5)) * opacity
    m = blur(m, .5)
    c = hexc(color)
    canvas[:] = canvas * (1 - m[..., None]) + c * m[..., None]
    alpha[:] = np.maximum(alpha, m)

def land(season):
    canvas = np.ones((H, W, 3), 'f4'); alpha = np.zeros((H, W), 'f4')
    P = {
        'green': dict(far=('#a9c9d6', '#bcd6cf'), hill=('#a8d39a', '#cfe3a6'), mead=('#b9de9a', '#d9ecae'), path=('#ecdcbc', '#f3e8cf'), grass='#6f9e63', line='#5b7d8f', fl=['#f4a7b9', '#ffe08a', '#f7c6d8', '#c8b6ff']),
        'autumn': dict(far=('#b9c4cf', '#cdd3cc'), hill=('#d8c690', '#e6d3a1'), mead=('#d6d79b', '#e9dfb0'), path=('#ead8b8', '#f2e5cc'), grass='#9a8a52', line='#6f6a7f', fl=['#f2a66b', '#e98b6b', '#f4c86a', '#d9a0c8']),
        'snow': dict(far=('#c6d6e6', '#dbe6f0'), hill=('#eef3fa', '#dfe9f4'), mead=('#f5f8fd', '#e6eef8'), path=('#e1e8f2', '#edf2f9'), grass='#93a7bf', line='#7088a6', fl=['#ffffff', '#dfe9f5', '#f4f8fd', '#e6eef8']),
    }[season]
    # 遠くの山（うすい）
    far = ridge(470, 1, [(30, 170), (10, 70)], 11, 1.2)
    wash(canvas, alpha, poly_mask(far + [(W + 10, H), (-10, H)]), *P['far'], seed=21, pool=.12)
    # 丘
    hill = ridge(560, 1, [(34, 210), (10, 80)], 12, 1.0)
    wash(canvas, alpha, poly_mask(hill + [(W + 10, H), (-10, H)]), *P['hill'], seed=22, pool=.18)
    # 手前の草原（がちゃんが歩くところ）
    mead = ridge(650, 1, [(16, 260), (5, 90)], 13, .8)
    wash(canvas, alpha, poly_mask(mead + [(W + 10, H), (-10, H)]), *P['mead'], seed=23, pool=.16)
    # 小道（手前から奥へ、細くなる）
    path = [(520, 660), (680, 660), (760, 760), (820, 905), (380, 905), (450, 760)]
    wash(canvas, alpha, poly_mask(path), *P['path'], seed=24, pool=.2, edge_soft=3)
    # りんかくの線（丘のふち）
    pencil(canvas, alpha, [hill[::3], mead[::3]], P['line'], 2, .35, 31)
    # 草のふさ（色えんぴつ）
    g = np.random.default_rng(40)
    tufts = []
    for _ in range(220):
        x = g.uniform(0, W); y = g.uniform(640, 890)
        if 420 < x < 800 and y > 700 and abs(x - 600) < (y - 600) * 0.6: continue
        s = 6 + (y - 640) / 30
        for k in (-1, 0, 1):
            tufts.append([(x + k * s * .4, y), (x + k * s * .9 + g.normal(0, 1), y - s * (1.2 + .4 * (k == 0)))])
    pencil(canvas, alpha, tufts, P['grass'], 2, .5, 41)
    # 小さな花の点（雪のときは雪のかたまり）
    dots = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(dots)
    for i in range(70):
        x = g.uniform(20, W - 20); y = g.uniform(600, 880)
        if 420 < x < 800 and y > 700: continue
        r = 2 + (y - 600) / 90
        c = P['fl'][i % len(P['fl'])]
        d.ellipse((x - r, y - r * .8, x + r, y + r * .8), fill=c + 'cc')
    da = np.asarray(dots.filter(ImageFilter.GaussianBlur(.7)), 'f4') / 255
    canvas[:] = canvas * (1 - da[..., 3:]) + da[..., :3] * da[..., 3:]
    # 紙の目
    canvas *= (0.985 + 0.03 * noise(H, W, 1, 99))[..., None]
    return Image.fromarray((np.dstack([np.clip(canvas, 0, 1), np.clip(alpha, 0, 1)]) * 255).astype('u1'), 'RGBA')

def clouds():
    canvas = np.ones((H, W, 3), 'f4'); alpha = np.zeros((H, W), 'f4')
    g = np.random.default_rng(5)
    for i, (cx, cy, s) in enumerate([(200, 150, 1.0), (760, 90, .8), (1040, 230, .7), (470, 300, .55)]):
        m = np.zeros((H, W), 'f4'); im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im)
        for k in range(8):
            rx = g.uniform(45, 85) * s; ry = rx * g.uniform(.55, .75)
            x = cx + g.uniform(-100, 100) * s; y = cy - ry * .35 + g.uniform(-10, 4) * s
            d.ellipse((x - rx, y - ry, x + rx, y + ry), fill=255)
        d.ellipse((cx - 150 * s, cy - 25 * s, cx + 150 * s, cy + 22 * s), fill=255)
        im = im.filter(ImageFilter.GaussianBlur(3))
        m = np.asarray(im, 'f4') / 255
        tmp_c = np.ones_like(canvas); tmp_a = np.zeros_like(alpha)
        wash(tmp_c, tmp_a, m, '#ffffff', '#eef4fb', seed=60 + i, pool=.05, edge_soft=6)
        a = tmp_a[..., None] * .9
        canvas[:] = canvas * (1 - a) + tmp_c * a; alpha[:] = np.maximum(alpha, tmp_a * .9)
    return Image.fromarray((np.dstack([np.clip(canvas, 0, 1), np.clip(alpha, 0, 1)]) * 255).astype('u1'), 'RGBA')

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/garden-art'
    os.makedirs(out, exist_ok=True)
    for s in ('green', 'autumn', 'snow'):
        land(s).save(os.path.join(out, f'land-{s}.png')); print('land', s)
    clouds().save(os.path.join(out, 'clouds.png')); print('clouds')
