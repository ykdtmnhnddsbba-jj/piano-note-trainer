"""がちゃんの庭の背景（遠くの山・丘・草原・小道）と雲。空は CSS で時間ごとに色を変えるので、ここでは透明。
python3 backdrop.py → img/garden-bg/land-green・land-autumn・land-snow・clouds.webp（1200×900。物の置き場所は変わらない）"""
import os
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from soft import P, path, ell, cloudy, line_of, mix
from homes import flower

DST = os.path.join(os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')), 'img', 'garden-bg')
W, H = 1200, 900
PAL = {
    'green': dict(far='#c3dbe6', far2='#cfe5da', hill='#c2e2ad', mead='#cdeaae', path='#f6e6c6', grass='#8fc083', bush='#a9d69c', fl=['#f8b4c6', '#ffe08c', '#fffaf2', '#c9b8f0']),
    'autumn': dict(far='#cbd3e0', far2='#e3d6cc', hill='#ecd6a0', mead='#e9dfab', path='#f5e4c8', grass='#bda766', bush='#f0b98c', fl=['#f59a78', '#fbd07e', '#fbe7b2', '#e9b3b0']),
    'snow': dict(far='#cddcf0', far2='#dbe7f5', hill='#eef4fc', mead='#f8fbff', path='#e6eefa', grass='#b4c6e0', bush='#f4f9ff', fl=['#ffffff', '#e4eefb']),
}


def band(top, bottom=H + 30):
    return path([(-30, bottom, 1), (-30, top[0][1], 1)] + top + [(W + 30, top[-1][1], 1), (W + 30, bottom, 1)])


def land(s):
    c = PAL[s]; A = P(W, H, 77, k=1.5, ss=1.5); g = np.random.default_rng(40)
    A.fill(band([(60, 486), (220, 432), (380, 470), (540, 440), (720, 478), (900, 426), (1080, 466), (1160, 452)]), c=c['far'], line=mix(c['far'], '#8d9fc4', .55), lw=1.6, depth=.7, ang=-20)
    A.fill(band([(40, 520), (260, 500), (480, 526), (700, 498), (960, 522), (1160, 502)]), c=c['far2'], line=False, depth=.5, ang=-10)
    for i in range(26):      # 丘の向こうの小さな木
        x = i * 50 + g.uniform(-14, 14); r = g.uniform(13, 25); A.fill(cloudy(x, 560 - r * .4 - 18 * np.sin(x / 190), r, r * .9, 6, .16, i + 1), c=mix(c['bush'], c['far2'], .45), line=mix(line_of(c['bush']), c['bush'], .55), lw=1.3, tex=.6)
    A.fill(band([(40, 566), (240, 536), (460, 572), (700, 548), (940, 574), (1160, 540)]), c=c['hill'], line=mix(line_of(c['hill']), c['hill'], .45), lw=1.9, depth=.8, ang=-12)
    A.fill(band([(60, 652), (300, 630), (600, 654), (880, 632), (1140, 650)]), c=c['mead'], line=mix(line_of(c['mead']), c['mead'], .45), lw=1.9, depth=.8, ang=-8)
    road = path([(556, 652, 1), (520, 704), (462, 780), (380, 860), (330, 930, 1), (880, 930, 1), (826, 860), (744, 780), (678, 704), (644, 652, 1)])
    A.fill(road, c=c['path'], line=mix(line_of(c['path']), c['path'], .5), lw=1.8, depth=.6, ang=80)
    for x, y, r in ((566, 720, 9), (620, 752, 12), (520, 806, 14), (668, 822, 15), (590, 862, 18), (740, 876, 16), (470, 880, 16)): A.fill(ell(x, y, r, r * .42), c=mix(c['path'], '#cfc4c4', .35), line=mix(line_of(c['path']), c['path'], .5), lw=1.1)
    on = lambda x, y: abs(x - 602) < 60 + (y - 652) * .9
    tufts = []
    for _ in range(150):
        x, y = g.uniform(0, W), g.uniform(664, 892); q = 7 + (y - 640) / 22
        if on(x, y): continue
        tufts += [[(x - q * .4, y), (x - q * .5, y - q * .6), (x - q * .9, y - q)], [(x, y), (x, y - q * .7), (x + q * .1, y - q * 1.35)], [(x + q * .4, y), (x + q * .6, y - q * .6), (x + q * .95, y - q)]]
    A.line(*tufts, c=c['grass'], w=1.7, op=.75, wob=.3)
    for i in range(54):
        x, y = g.uniform(10, W - 10), g.uniform(672, 888); q = 3 + (y - 660) / 60
        if on(x, y): continue
        if s == 'snow': A.fill(ell(x, y, q * 2.6, q * 1.1), c='#ffffff', line=False)
        else: flower(A, x, y, q, c['fl'][i % len(c['fl'])], lw=.8)
    if s == 'autumn':
        for i in range(26):
            x, y = g.uniform(10, W - 10), g.uniform(690, 890); A.fill(ell(x, y, 9, 5, g.uniform(-60, 60)), c=c['fl'][i % 2], lw=1)
    A.image().save(os.path.join(DST, f'land-{s}.webp'), 'WEBP', quality=86, method=6, alpha_quality=90); return s


def clouds(_=None):
    A = P(W, H, 5, k=1.6, ss=1.5)
    for x, y, r, sd in ((196, 150, 120, 3), (760, 98, 92, 7), (1046, 236, 84, 11), (470, 296, 66, 15)):
        A.flat(cloudy(x, y + r * .06, r * 1.12, r * .52, 9, .17, sd, flat=.5), c='#ffffff', op=.35, soft=9)
        for dx, dy, q in ((-.42, .06, .62), (.45, .08, .6), (0, -.12, .8)): A.fill(cloudy(x + dx * r, y + dy * r, r * q, r * q * .56, 7, .15, sd + int(dx * 10) + 9, flat=.5), c='#fdfeff', sh='#d5e2f4', line=False, depth=1.2)
        A.fill(cloudy(x, y + r * .2, r * 1.02, r * .3, 9, .12, sd, flat=.5), c='#fdfeff', sh='#d5e2f4', line=False, depth=1.2)
    A.image().save(os.path.join(DST, 'clouds.webp'), 'WEBP', quality=86, method=6, alpha_quality=90); return 'clouds'


if __name__ == '__main__':
    with ProcessPoolExecutor(4) as ex:
        for f in [ex.submit(land, s) for s in PAL] + [ex.submit(clouds)]: print(f.result())
