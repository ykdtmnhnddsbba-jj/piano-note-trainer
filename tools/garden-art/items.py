"""がちゃんの庭に置く物。水彩と色えんぴつのタッチ（brush.py）で描く。
python3 items.py [名前…] → img/garden/名前.webp と js/garden-data.js（絵の大きさ。庭のはば1200のときの px）"""
import sys, os, json, math
from brush import Art, crop_save

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DST = os.path.join(ROOT, 'img', 'garden')


def kennel():
    A = Art(420, 400, 11)
    A.fill(A.poly([(70, 170), (350, 170), (350, 370), (70, 370)]), '#e2b98a', '#cf9f6c', line='#7a5432')
    for x in range(96, 340, 34):
        A.lines([[(x, 176), (x + 2, 364)]], '#a97a4c', 2, .45)
    A.fill(A.poly([(30, 190), (210, 40), (390, 190), (360, 206), (210, 82), (60, 206)]), '#ef8f86', '#dc7470', line='#8a3a36')
    A.fill(A.ell((160, 230, 260, 330)), '#5d4632', '#47341f', lo=.5)
    A.fill(A.poly([(160, 280), (260, 280), (260, 370), (160, 370)]), '#5d4632', '#47341f', lo=.5)
    A.fill(A.rrect((176, 340, 244, 370), 10), '#f6b9c8', lo=.4)
    A.fill(A.rrect((150, 196, 270, 226), 8), '#fff4d8', line='#8a6a3a')
    A.lines([[(176, 210), (192, 204), (206, 212)], [(222, 206), (244, 212)]], '#5b8fe0', 3, .8)
    return A


def house():
    A = Art(560, 520, 12)
    A.fill(A.poly([(70, 220), (490, 220), (490, 500), (70, 500)]), '#fbf3e4', '#ecdfc6', line='#8a7558')
    A.fill(A.poly([(380, 60), (430, 60), (430, 170), (380, 150)]), '#d9876a', '#c06e55', line='#7a3e2c')
    A.fill(A.poly([(30, 240), (280, 60), (530, 240), (500, 256), (280, 104), (60, 256)]), '#ef8f86', '#d96f6d', line='#8a3a36')
    A.hatch(A.poly([(280, 104), (500, 256), (60, 256)]), '#c46262', 9, 30, 1.2, .2)
    for x in (110, 370):
        A.fill(A.rrect((x, 290, x + 80, 370), 6), '#cfe6f6', '#b6d6ee', line='#5d7a96')
        A.lines([[(x + 40, 292), (x + 40, 368)], [(x + 2, 330), (x + 78, 330)]], '#8a7558', 3, .7)
        A.fill(A.rrect((x - 8, 372, x + 88, 392), 6), '#c99566', line='#7a5432')
        A.dots([(x + 14, 366), (x + 40, 364), (x + 66, 366)], 8, '#f4a7b9')
    A.fill(A.rrect((236, 330, 324, 500), 30), '#8cb2ec', '#729dde', line='#3d5f9a')
    A.dots([(306, 420)], 6, '#ffd76a')
    A.lines([[(90, 500), (470, 500)]], '#8a7558', 3, .5)
    return A


def tree():
    A = Art(440, 560, 13)
    A.fill(A.poly([(196, 330), (244, 330), (256, 540), (184, 540)]), '#b48a62', '#93694a', line='#5f4230')
    A.lines([[(214, 360), (210, 520)], [(232, 380), (236, 530)]], '#7a5436', 2, .5)
    for (x, y, r, c1, c2) in [(220, 170, 150, '#9fd09a', '#7fbf7f'), (120, 250, 105, '#a8d6a0', '#86c288'), (320, 250, 105, '#93c98f', '#74b479'), (220, 300, 120, '#a2d39b', '#82c384')]:
        A.fill(A.ell((x - r, y - r * .85, x + r, y + r * .85)), c1, c2, line='#4d7a55', pool=.25)
    for (x, y) in [(160, 160), (270, 120), (300, 280), (140, 290), (230, 230)]:
        A.lines([[(x, y), (x + 14, y - 8), (x + 28, y)]], '#4d7a55', 2, .45)
    A.dots([(170, 200), (290, 190), (230, 320), (120, 260), (330, 290)], 9, '#f6a6a0', .85)
    return A


def piano():
    A = Art(520, 380, 14)
    body = A.poly([(60, 150), (300, 120), (420, 140), (470, 190), (440, 230), (90, 240)])
    A.fill(body, '#4a4f66', '#3a3f55', line='#1e2130', light=.2)
    A.fill(A.poly([(140, 140), (300, 40), (330, 60), (200, 150)]), '#565c76', '#454a63', line='#1e2130')
    A.fill(A.rrect((70, 230, 330, 262), 6), '#fbfbf6', line='#6b7088')
    for x in range(78, 330, 18):
        A.lines([[(x, 232), (x, 260)]], '#9aa0b8', 1.4, .6)
    for x in range(86, 320, 36):
        A.fill(A.rrect((x, 230, x + 10, 248), 2), '#2a2e3e', lo=0)
    for x in (100, 300, 430):
        A.fill(A.rrect((x, 240, x + 16, 350), 4), '#3a3f55', line='#1e2130')
    A.lines([[(330, 160), (380, 150)]], '#9aa0b8', 3, .5)
    A.dots([(250, 90), (275, 76)], 7, '#ffe08a', .7)
    return A


def swing():
    A = Art(420, 440, 15)
    for x in (60, 340):
        A.fill(A.poly([(x, 40), (x + 22, 40), (x + 30, 420), (x - 8, 420)]), '#c99566', '#ad7c50', line='#6b4a2e')
    A.fill(A.rrect((40, 30, 380, 56), 10), '#c99566', '#ad7c50', line='#6b4a2e')
    A.lines([[(150, 56), (150, 300)], [(270, 56), (270, 300)]], '#7a5a3a', 3, .85)
    A.fill(A.rrect((126, 292, 294, 318), 8), '#ef8f86', '#d96f6d', line='#8a3a36')
    A.dots([(120, 420), (300, 424)], 10, '#a8d6a0', .6)
    return A


def flowers():
    A = Art(360, 200, 16)
    A.fill(A.ell((20, 120, 340, 196)), '#a07a5a', '#8a6648', line='#5f4230', light=.05)
    cols = ['#f4a7b9', '#ffe08a', '#c8b6ff', '#f7b58c', '#f4a7b9', '#ffffff']
    for i, x in enumerate(range(50, 320, 40)):
        y = 92 + (i % 2) * 22
        A.lines([[(x, y + 18), (x + 2, 150)]], '#5e9a5e', 3, .85)
        A.fill(A.ell((x - 16, 132, x + 2, 144)), '#8cc68a', line='#4d7a55')
        for k in range(5):
            a = k / 5 * 2 * math.pi
            A.fill(A.ell((x + 14 * math.cos(a) - 11, y + 14 * math.sin(a) - 11, x + 14 * math.cos(a) + 11, y + 14 * math.sin(a) + 11)), cols[i % 6], lo=.55, line='#9a6a7a')
        A.fill(A.ell((x - 8, y - 8, x + 8, y + 8)), '#f6c85a', lo=.4)
    return A


def mushroom():
    A = Art(240, 220, 17)
    for (x, s) in [(80, 1.0), (170, .7)]:
        A.fill(A.rrect((x - 22 * s, 120 - 10 * s + 80 * (1 - s), x + 22 * s, 200), 12), '#fbf3e4', '#e8dcc6', line='#8a7558')
        cap = A.poly([(x - 70 * s, 130 + 70 * (1 - s)), (x - 50 * s, 80 + 90 * (1 - s)), (x, 60 + 100 * (1 - s)), (x + 50 * s, 80 + 90 * (1 - s)), (x + 70 * s, 130 + 70 * (1 - s))])
        A.fill(cap, '#ef8f86', '#dc6f6c', line='#8a3a36')
        A.dots([(x - 26 * s, 100 + 80 * (1 - s)), (x + 20 * s, 92 + 85 * (1 - s)), (x + 40 * s, 118 + 75 * (1 - s))], 9 * s, '#fff8ec', .95)
    A.lines([[(20, 200), (220, 200)]], '#5e9a5e', 3, .5)
    return A


def pond():
    A = Art(420, 200, 18)
    A.fill(A.ell((20, 40, 400, 180)), '#cfd3d6', '#b8bfc6', line='#6b7380', pool=.3)
    A.fill(A.ell((44, 56, 376, 164)), '#9fcbf0', '#7fb1e3', line='#4d7aa8', light=.2)
    A.lines([[(110, 100), (170, 96)], [(230, 130), (300, 126)]], '#e8f4ff', 3, .7)
    A.fill(A.ell((260, 80, 320, 110)), '#8cc68a', line='#4d7a55')
    A.fill(A.ell((140, 110, 186, 128)), '#f7b58c', line='#a8643a')
    return A


def lamp():
    A = Art(200, 420, 19)
    A.fill(A.rrect((92, 150, 108, 400), 6), '#5d6680', line='#2c3246')
    A.fill(A.rrect((60, 392, 140, 412), 8), '#5d6680', line='#2c3246')
    A.fill(A.poly([(56, 60), (144, 60), (132, 150), (68, 150)]), '#fff1bf', '#ffe08a', line='#8a6a3a', light=.04)
    A.fill(A.poly([(46, 60), (100, 20), (154, 60)]), '#5d6680', line='#2c3246')
    A.dots([(100, 104)], 22, '#ffd66b', .75)
    return A


def sign():
    A = Art(280, 300, 20)
    A.fill(A.rrect((128, 140, 152, 290), 6), '#c99566', line='#6b4a2e')
    A.fill(A.rrect((30, 40, 250, 170), 18), '#f3dfb8', '#e5cc9c', line='#7a5a3a')
    for (x, y) in [(110, 106), (170, 106)]:
        A.dots([(x, y)], 14, '#8cb2ec', .9)
        A.dots([(x - 14, y - 20), (x, y - 26), (x + 14, y - 20)], 6, '#8cb2ec', .9)
    A.lines([[(60, 150), (220, 150)]], '#a07a50', 2, .4)
    return A


def fence():
    A = Art(1200, 170, 21)
    A.fill(A.rrect((0, 60, 1200, 82), 6), '#fbfbf6', '#e6e9ee', line='#8a93a8')
    A.fill(A.rrect((0, 116, 1200, 138), 6), '#fbfbf6', '#e6e9ee', line='#8a93a8')
    for x in range(14, 1200, 66):
        A.fill(A.poly([(x, 40), (x + 14, 20), (x + 28, 40), (x + 28, 168), (x, 168)]), '#fdfdf9', '#e6e9ee', line='#8a93a8', pool=.12)
    return A


def balloon():
    A = Art(260, 380, 22)
    A.fill(A.ell((20, 10, 240, 240)), '#f4a7b9', '#e98aa2', line='#8a4a5a', light=.2)
    for x in (80, 130, 180):
        A.lines([[(x, 18), (x + (130 - x) * .2, 236)]], '#fbe3ea', 6, .6)
    A.lines([[(90, 220), (104, 300)], [(170, 220), (156, 300)]], '#7a5a3a', 2, .8)
    A.fill(A.rrect((96, 296, 164, 350), 8), '#c99566', '#ad7c50', line='#6b4a2e')
    return A


def xmastree():
    A = Art(340, 480, 23)
    A.fill(A.rrect((150, 400, 190, 460), 6), '#a87a52', line='#5f4230')
    A.fill(A.poly([(120, 440), (220, 440), (210, 476), (130, 476)]), '#ef8f86', line='#8a3a36')
    for i, (y, w) in enumerate([(380, 150), (290, 120), (200, 90)]):
        A.fill(A.poly([(170, y - 140), (170 + w, y + 20), (170 - w, y + 20)]), '#7fbf8f', '#5ea877', line='#3e6e52')
    A.lines([[(70, 330), (170, 300), (270, 340)], [(96, 240), (170, 220), (240, 250)]], '#ffe08a', 4, .8)
    A.dots([(110, 360), (230, 380), (170, 330), (130, 270), (210, 280), (170, 200)], 11, '#ef8f86', .95)
    star = [(170 + 34 * math.cos(math.pi / 2 + k * math.pi / 5) * (1 if k % 2 == 0 else .45), 66 - 34 * math.sin(math.pi / 2 + k * math.pi / 5) * (1 if k % 2 == 0 else .45)) for k in range(10)]
    A.fill(A.poly(star), '#ffe08a', '#f6c85a', line='#8a6a1a')
    return A


def snowman():
    A = Art(260, 340, 24)
    A.fill(A.ell((40, 150, 220, 320)), '#fbfdff', '#e3ebf5', line='#7088a6')
    A.fill(A.ell((70, 50, 190, 170)), '#fbfdff', '#e3ebf5', line='#7088a6')
    A.dots([(110, 100), (150, 100)], 6, '#3a4256')
    A.fill(A.poly([(128, 118), (170, 126), (128, 132)]), '#f7a35c', line='#a8643a')
    A.fill(A.rrect((70, 152, 190, 176), 10), '#8cb2ec', line='#3d5f9a')
    A.fill(A.poly([(74, 66), (186, 66), (170, 20), (90, 20)]), '#5d6680', line='#2c3246')
    A.dots([(130, 220), (130, 260)], 7, '#5d6680')
    return A


def kagami():
    A = Art(240, 240, 25)
    A.fill(A.rrect((40, 170, 200, 222), 8), '#f3dfb8', '#e5cc9c', line='#7a5a3a')
    A.fill(A.ell((44, 110, 196, 186)), '#fdfcf6', '#ece6d8', line='#8a7f68')
    A.fill(A.ell((70, 70, 170, 130)), '#fdfcf6', '#ece6d8', line='#8a7f68')
    A.fill(A.ell((96, 34, 146, 82)), '#f7b25c', '#ef9a3c', line='#a8643a')
    A.lines([[(118, 34), (130, 20), (146, 24)]], '#5e9a5e', 4, .8)
    return A


ITEMS = {'kennel': kennel, 'house': house, 'tree': tree, 'piano': piano, 'swing': swing, 'flowers': flowers,
         'mushroom': mushroom, 'pond': pond, 'lamp': lamp, 'sign': sign, 'fence': fence, 'balloon': balloon,
         'xmastree': xmastree, 'snowman': snowman, 'kagami': kagami}


def main(names):
    os.makedirs(DST, exist_ok=True)
    p = os.path.join(ROOT, 'js', 'garden-data.js')
    size = {}
    if os.path.exists(p):
        s = open(p).read(); size = json.loads(s[s.index('{'):s.rindex('}') + 1])
    for n in names or ITEMS:
        A = ITEMS[n]()
        w, h = crop_save(A.image(), os.path.join(DST, n + '.webp'), 520 if n != 'fence' else 1200)
        # 庭のはば1200のときの大きさ。描いた絵の px をそのまま使う（fence は横いっぱい）
        size[n] = [w, h]
        print(n, w, h, os.path.getsize(os.path.join(DST, n + '.webp')) // 1024, 'KB')
    with open(p, 'w') as f:
        f.write('/* tools/garden-art/items.py が書く（手で直さない）：庭の物の絵の大きさ [よこ, たて]（庭のはばが1200のとき） */\n')
        f.write('export const GSIZE = ' + json.dumps(size, separators=(',', ':')) + ';\n')


if __name__ == '__main__':
    main(sys.argv[1:])
