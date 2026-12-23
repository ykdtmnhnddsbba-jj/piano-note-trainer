"""トロフィーと部屋の絵を書き出す。python3 build.py [trophy|plinth|room]（何も書かなければ全部）
img/trophy/名前.webp（300×300、下のはしをそろえる）、img/trophy/base-部屋-段階.webp、img/trophy/room-部屋.webp（1000×1380）"""
import os, sys
from PIL import Image
from soft import Pic
import motifs_c as M, rooms
from motifs_b import PIANO, plinth

DST = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'trophy')
os.makedirs(DST, exist_ok=True)
KEYS = 'rpgbyvo'
SETS = dict(zip(KEYS, (M.RED, M.PINK, M.GREEN, M.BLUE, M.YELLOW, M.PURPLE, M.ORANGE)))
what = sys.argv[1:] or ['trophy', 'plinth', 'room']


def draw(f, w, h, k, seed):
    p = Pic(w, h, k, seed); f(p); return p.image()

def save(im, name, q=84): im.save(os.path.join(DST, name + '.webp'), 'WEBP', quality=q, method=6, alpha_quality=88)

def ground(im, size):
    """下のはしを、絵のいちばん下にそろえる"""
    b = im.getchannel('A').point(lambda v: 255 * (v > 40)).getbbox(); out = Image.new('RGBA', im.size, (0, 0, 0, 0))
    out.paste(im, (0, im.height - 2 - b[3])); return out.resize((size, size), Image.LANCZOS)

if 'trophy' in what:
    for k in KEYS:
        for i, f in enumerate(SETS[k]): save(ground(draw(f, 400, 400, 2, i + 3), 300), f.__name__)
    for k, f in zip([*KEYS, 'all'], PIANO): save(ground(draw(f, 400, 400, 2, 5), 420), 'piano-' + k)
if 'plinth' in what:
    for k in KEYS:
        for t in (1, 2, 3): save(draw(plinth(t, k), 400, 110, 2, t).resize((300, 83), Image.LANCZOS), f'base-{k}-{t}')
if 'room' in what:
    for k in KEYS: save(draw(rooms.ROOMS[k], 1000, 1380, 1, 7).convert('RGB'), 'room-' + k, 82)
