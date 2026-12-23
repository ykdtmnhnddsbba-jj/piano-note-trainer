"""トロフィーと部屋の絵を書き出す。python3 build.py [trophy|plinth|room]（何も書かなければ全部）
img/trophy/名前.webp（木。300×300、下のはしをそろえる）、名前-2.webp・名前-3.webp（銀と金。tiers.py）、img/trophy/base-部屋-段階.webp、img/trophy/room-部屋.webp（1000×1380）"""
import os, sys
from PIL import Image
from soft import Pic
import motifs_c as M, rooms, tiers
from concurrent.futures import ProcessPoolExecutor
from motifs_b import PIANOS, ROOM_COL, plinth

DST = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'trophy')
os.makedirs(DST, exist_ok=True)
KEYS = 'rpgbyvo'
SETS = dict(zip(KEYS, (M.RED, M.PINK, M.GREEN, M.BLUE, M.YELLOW, M.PURPLE, M.ORANGE)))
what = sys.argv[1:] or ['trophy', 'plinth', 'room']


def draw(f, w, h, k, seed):
    p = Pic(w, h, k, seed); f(p); return p.image()

def save(im, name, q=84): im.save(os.path.join(DST, name + '.webp'), 'WEBP', quality=q, method=6, alpha_quality=88)

def ground(im):
    """下のはしを、絵のいちばん下にそろえる"""
    b = im.getchannel('A').point(lambda v: 255 * (v > 40)).getbbox(); out = Image.new('RGBA', im.size, (0, 0, 0, 0))
    out.paste(im, (0, im.height - 2 - b[3])); return out

def shrink(im, r): return im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS)

def trophy(a):
    k, i = a; f = SETS[k][i]; n = f.__name__; b = ground(draw(f, 400, 400, 2, i + 3)); save(shrink(b, .375), n)
    for t in (2, 3): save(shrink(tiers.dress(b, t, ROOM_COL[k][0], n), .375), f'{n}-{t}', 82)

def piano(a):
    i, t = a; n = 'piano-' + [*KEYS, 'all'][i]; b = ground(draw(PIANOS[t][i], 400, 400, 2, 5))
    if t == 1: save(shrink(b, .525), n)
    else: save(shrink(tiers.dress(b, t, ROOM_COL[KEYS[i]][0] if i < 7 else '#f29ac0', 'piano', True), .525), f'{n}-{t}', 82)

def base(a): k, t = a; save(draw(plinth(t, k), 400, 110, 2, t).resize((300, 83), Image.LANCZOS), f'base-{k}-{t}')

def room(k): save(draw(rooms.ROOMS[k], 1000, 1380, 1, 7).convert('RGB'), 'room-' + k, 82)

if __name__ == '__main__':
    with ProcessPoolExecutor() as ex:
        if 'trophy' in what: list(ex.map(trophy, [(k, i) for k in KEYS for i in range(len(SETS[k]))])); list(ex.map(piano, [(i, t) for i in range(8) for t in (1, 2, 3)]))
        if 'plinth' in what: list(ex.map(base, [(k, t) for k in KEYS for t in (1, 2, 3)]))
        if 'room' in what: list(ex.map(room, KEYS))
