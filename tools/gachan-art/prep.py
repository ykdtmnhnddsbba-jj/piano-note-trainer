"""新しいがちゃん（Gemini で作った透明 PNG）を、サイト用の WebP にして img/gachan-art/ に置き、js/gachan-art-data.js を書く。

使い方:
  python3 tools/gachan-art/prep.py normal=ふつう.png happy=笑顔.png sad=しょんぼり.png [bowtie=蝶ネクタイを着た絵.png ...]

- normal / happy / sad の3つがそろったときだけ ready: true になり、アプリの絵が新しいがちゃんに切りかわる
- そのほかの名前は「その小物を着た絵（丸ごと）」として入る（例 bowtie=...）。重ねる小物は layer-bowtie=... のように書く
- 背景に残ったごく薄い半透明の点は消す（不透明度が低い画素と、体から離れた小さなかたまり）
- どの絵も同じ大きさ・同じ位置で切りぬくので、表情を切りかえても体がずれない
"""
import sys, os, json, time
from PIL import Image
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DST = os.path.join(ROOT, 'img', 'gachan-art')
HEIGHT = 480          # 書き出す高さ（px）
ALPHA_MIN = 28        # これより薄い画素は背景のもやとして消す
PAD = 6


def clean(im):
    a = np.asarray(im.convert('RGBA')).copy()
    al = a[..., 3]
    al[al < ALPHA_MIN] = 0
    # 体から離れた小さな点を消す：不透明な画素の近く（8px以内）にない、うすい画素は背景のもや
    solid = al >= 200
    near = solid.copy()
    for _ in range(8):
        n = near.copy()
        n[1:] |= near[:-1]; n[:-1] |= near[1:]; n[:, 1:] |= near[:, :-1]; n[:, :-1] |= near[:, 1:]
        near = n
    al[(~near) & (al < 200)] = 0
    a[..., 3] = al
    return Image.fromarray(a, 'RGBA')


def main(args):
    src = dict(a.split('=', 1) for a in args)
    ims = {k: clean(Image.open(v)) for k, v in src.items()}
    size = next(iter(ims.values())).size
    assert all(im.size == size for im in ims.values()), '絵の大きさをそろえてください'
    boxes = [im.getbbox() for im in ims.values()]
    x0 = max(0, min(b[0] for b in boxes) - PAD); y0 = max(0, min(b[1] for b in boxes) - PAD)
    x1 = min(size[0], max(b[2] for b in boxes) + PAD); y1 = min(size[1], max(b[3] for b in boxes) + PAD)
    W, H = x1 - x0, y1 - y0
    w = round(W * HEIGHT / H)
    os.makedirs(DST, exist_ok=True)
    data = json.load(open(os.path.join(DST, 'art.json'))) if os.path.exists(os.path.join(DST, 'art.json')) else {}
    data.setdefault('faces', {}); data.setdefault('dressed', {}); data.setdefault('layers', {})
    for k, im in ims.items():
        out = im.crop((x0, y0, x1, y1)).resize((w, HEIGHT), Image.LANCZOS)
        out.save(os.path.join(DST, k + '.webp'), 'WEBP', quality=90, method=6, alpha_quality=90)
        if k in ('normal', 'happy', 'sad'):
            data['faces'][k] = k
        elif k.startswith('layer-'):
            data['layers'][k[6:]] = k
        else:
            data['dressed'][k] = k
    data['w'], data['h'] = w, HEIGHT
    data['ready'] = all(f in data['faces'] for f in ('normal', 'happy', 'sad'))
    data['v'] = time.strftime('%Y%m%d%H%M')
    json.dump(data, open(os.path.join(DST, 'art.json'), 'w'), ensure_ascii=False, indent=1)
    with open(os.path.join(ROOT, 'js', 'gachan-art-data.js'), 'w') as f:
        f.write('/* tools/gachan-art/prep.py が書き出したもの（手で直さない）：新しいがちゃんの絵 */\n')
        f.write('export const ART = ' + json.dumps(data, ensure_ascii=False) + ';\n')
    print('ready' if data['ready'] else 'not ready', w, HEIGHT, sorted(ims))


if __name__ == '__main__':
    main(sys.argv[1:])
