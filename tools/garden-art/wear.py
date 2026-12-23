"""がちゃんが身につける物。がちゃんの元の絵（1024×1024）と同じ場所に描き、表情の絵と同じに切りぬくので、体からずれない。
python3 wear.py [名前…]  →  img/gachan-art/w-名前.webp（せなかの物は、体のうしろに重ねる）"""
import sys, os, json, math
from PIL import Image
from brush import Art

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DST = os.path.join(ROOT, 'img', 'gachan-art')
# がちゃんの体の場所（元の絵の座標）
HEAD_TOP = (510, 165); EYE_L = (415, 380); EYE_R = (605, 380); NECK_Y = 552; CHEST = (548, 668)


def bowtie(A):
    cx, cy = 510, NECK_Y + 8
    for k in (-1, 1):
        A.fill(A.poly([(cx, cy), (cx + k * 78, cy - 44), (cx + k * 90, cy - 6), (cx + k * 80, cy + 40)]), '#7fa6e6', '#6089d2', line='#35558f')
    A.fill(A.ell((cx - 24, cy - 22, cx + 24, cy + 22)), '#6089d2', '#4f78c2', line='#35558f')
    A.lines([[(cx + 30, cy - 18), (cx + 60, cy - 26)], [(cx - 30, cy - 18), (cx - 60, cy - 26)]], '#9cc0f5', 2.4, .6)


def bell(A):
    A.fill(A.rrect((392, NECK_Y - 14, 628, NECK_Y + 14), 14), '#ef7f78', '#de6662', line='#8a3a36')
    A.fill(A.ell((478, NECK_Y + 2, 542, NECK_Y + 66)), '#ffd76a', '#e3a92c', line='#8a5a12')
    A.lines([[(486, NECK_Y + 36), (534, NECK_Y + 36)]], '#a8741a', 3, .8)
    A.fill(A.ell((503, NECK_Y + 44, 517, NECK_Y + 58)), '#6b4310', lo=0)
    A.dots([(497, NECK_Y + 18)], 6, '#fff6cf', .8)


def scarf_any(A, c1, c2, line, stripe=None):
    band = A.poly([(388, NECK_Y - 30), (632, NECK_Y - 30), (640, NECK_Y + 22), (512, NECK_Y + 40), (380, NECK_Y + 22)])
    A.fill(band, c1, c2, line=line)
    tail = A.poly([(540, NECK_Y + 10), (604, NECK_Y + 2), (612, NECK_Y + 150), (556, NECK_Y + 160)])
    A.fill(tail, c2, c1, line=line)
    for y in (NECK_Y + 124, NECK_Y + 140):
        A.lines([[(558, y), (610, y - 6)]], line, 2, .55)
    if stripe:
        for y in range(NECK_Y - 14, NECK_Y + 24, 18):
            A.lines([[(394, y), (512, y + 10), (630, y)]], stripe, 5, .55)


def bluescarf(A): scarf_any(A, '#8cb2ec', '#729dde', '#3d5f9a', '#d2e3fb')
def scarf(A): scarf_any(A, '#f08a86', '#e2706f', '#8a3a3a', '#ffe1dc')
def muff_snow(A):
    scarf_any(A, '#f4f7fb', '#dfe7f2', '#6f86a6', None)
    for x in range(410, 620, 46):
        A.lines([[(x - 9, NECK_Y - 4), (x + 9, NECK_Y + 10)], [(x + 9, NECK_Y - 4), (x - 9, NECK_Y + 10)], [(x, NECK_Y - 8), (x, NECK_Y + 14)]], '#e05a5a', 2.6, .8)


def beret(A):
    m = A.poly([(330, 230), (400, 168), (510, 140), (630, 158), (700, 214), (650, 250), (520, 262), (380, 258)])
    A.fill(m, '#86aae6', '#6a90d6', line='#3a5a94', light=.16)
    A.fill(A.ell((488, 118, 532, 150)), '#6a90d6', line='#3a5a94')
    A.lines([[(380, 246), (520, 254), (650, 240)]], '#1b3266', 3, .55)
    A.hatch(A.poly([(560, 200), (690, 214), (650, 250), (540, 255)]), '#1b3266', 8, -30, 1.4, .3)


def crown(A):
    pts = [(420, 236), (412, 150), (462, 196), (510, 128), (558, 196), (608, 150), (600, 236)]
    A.fill(A.poly(pts), '#ffd86b', '#e8ad35', line='#8a5a12', light=.18)
    A.fill(A.rrect((414, 222, 606, 252), 8), '#f0bf45', '#d39a26', line='#8a5a12')
    for (x, y, c) in [(510, 236, '#e2474f'), (458, 238, '#5b8fe0'), (562, 238, '#5bbf7f')]:
        A.fill(A.ell((x - 11, y - 11, x + 11, y + 11)), c, lo=.6)
    for (x, y) in [(412, 146), (510, 124), (608, 146)]:
        A.dots([(x, y)], 9, '#fff2b8', .9)


def phones(A):
    A.lines([[(282, 372), (290, 250), (360, 168), (510, 132), (660, 168), (730, 250), (740, 372)]], '#3a4256', 16, .95)
    A.lines([[(300, 360), (306, 252), (370, 182), (510, 150), (650, 182), (714, 252), (722, 360)]], '#8b93a8', 4, .6)
    for cx in (276, 746):
        A.fill(A.ell((cx - 44, 340, cx + 44, 452)), '#3d4558', '#2a3042', line='#151926')
        A.fill(A.ell((cx - 22, 368, cx + 22, 424)), '#5b8fe0', '#3d6fc4', lo=.4)


def glasses(A):
    for (x, y) in (EYE_L, EYE_R):
        A.lines([[(x + 64 * math.cos(t / 20 * math.pi * 2), y + 60 * math.sin(t / 20 * math.pi * 2)) for t in range(21)]], '#b8862c', 9, .95)
        A.lines([[(x - 30, y - 34), (x - 12, y - 44)]], '#ffffff', 4, .55)
    A.lines([[(EYE_L[0] + 62, EYE_L[1] - 6), (510, EYE_L[1] - 18), (EYE_R[0] - 62, EYE_R[1] - 6)]], '#b8862c', 8, .95)
    A.lines([[(EYE_L[0] - 64, EYE_L[1] - 4), (300, 360)], [(EYE_R[0] + 64, EYE_R[1] - 4), (726, 360)]], '#b8862c', 6, .9)


def badge(A):
    cx, cy = CHEST
    cols = ['#e46a6a', '#ef9a5c', '#eccd62', '#69bf8c', '#6c9de6', '#a78ae0', '#e0479a']
    A.fill(A.ell((cx - 40, cy - 40, cx + 40, cy + 40)), '#fff8e6', '#f3e6c4', line='#8a6a3a')
    for i, c in enumerate(cols):
        a0 = i / 7 * 2 * math.pi - math.pi / 2; a1 = (i + 1) / 7 * 2 * math.pi - math.pi / 2
        pts = [(cx, cy)] + [(cx + 31 * math.cos(a0 + (a1 - a0) * t / 6), cy + 31 * math.sin(a0 + (a1 - a0) * t / 6)) for t in range(7)]
        A.fill(A.poly(pts), c, lo=0, pool=.08)
    A.fill(A.ell((cx - 12, cy - 12, cx + 12, cy + 12)), '#fffdf4', lo=.4)


def cape(A):
    m = A.poly([(392, 560), (632, 560), (712, 700), (760, 860), (640, 880), (512, 870), (384, 880), (262, 860), (312, 700)])
    A.fill(m, '#b49ae6', '#9a7fd8', line='#5a4490', light=.14)
    A.hatch(A.poly([(640, 600), (712, 700), (760, 860), (640, 880)]), '#5a4490', 9, -60, 1.6, .25)
    A.fill(A.rrect((382, 548, 642, 580), 14), '#c6b2ef', '#b49ae6', line='#5a4490')


def santa(A):
    m = A.poly([(340, 246), (420, 160), (530, 120), (640, 130), (760, 210), (802, 300), (760, 300), (700, 236), (680, 250)])
    A.fill(m, '#ef7a78', '#de6264', line='#8a3436', light=.16)
    A.fill(A.rrect((320, 222, 700, 278), 26), '#fbfbf6', '#e6eaf0', line='#8090a8')
    A.fill(A.ell((768, 272, 836, 340)), '#fbfbf6', '#e6eaf0', line='#8090a8')


def pinepin(A):
    x, y = 360, 236
    for k in range(-3, 4):
        A.lines([[(x, y), (x + 70 * math.cos(math.radians(-110 + k * 18)), y + 70 * math.sin(math.radians(-110 + k * 18)))]], '#3f8a5c', 6, .85)
    A.fill(A.ell((x - 18, y - 12, x + 18, y + 18)), '#e2474f', '#c23b3b', line='#7a2424')
    A.dots([(x + 26, y + 6), (x + 6, y + 24)], 8, '#f6d36b', .9)


WEAR = {'bowtie': bowtie, 'bell': bell, 'bluescarf': bluescarf, 'scarf': scarf, 'muff-snow': muff_snow,
        'beret': beret, 'crown': crown, 'phones': phones, 'glasses': glasses, 'badge': badge, 'cape': cape,
        'santa': santa, 'kadomatsu-pin': pinepin}
BEHIND = {'cape'}


def main(names):
    src = open(os.path.join(ROOT, 'js', 'gachan-art-data.js')).read()
    art = json.loads(src[src.index('{'):src.rindex('}') + 1])
    x0, y0, x1, y1 = art['crop']; w, h = art['w'], art['h']
    for n in names or WEAR:
        A = Art(1024, 1024, seed=hash(n) % 1000)
        WEAR[n](A)
        im = A.image().crop((x0, y0, x1, y1)).resize((w, h), Image.LANCZOS)
        p = os.path.join(DST, f'w-{n}.webp')
        im.save(p, 'WEBP', quality=88, method=6, alpha_quality=90)
        print(n, os.path.getsize(p) // 1024, 'KB')
    print('behind:', sorted(BEHIND))


if __name__ == '__main__':
    main(sys.argv[1:])
