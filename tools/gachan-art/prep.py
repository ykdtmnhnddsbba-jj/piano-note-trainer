"""新しいがちゃん（Gemini で作った透明 PNG）を、サイト用の WebP にして img/gachan-art/ に置き、js/gachan-art-data.js を書く。

使い方:
  python3 tools/gachan-art/prep.py /mnt/project-files/gachan-gemini

- フォルダーの中の「がちゃん_ふつう.png」などを読む（下の FACES の名前）。あとから表情を足すときは FACES に1行足す
- ふつう・うれしい・しょんぼりの3つがそろったときだけ ready: true になる
- まばたきは、おやすみの絵（目を閉じたほほえみ）を使う。おやすみが無いときだけ、ふつうの絵にうれしい顔の閉じた目を重ねて blink を作る
- 背景に残ったごく薄い半透明の点は消す
- どの絵も同じ大きさ・同じ位置で切りぬくので、表情を切りかえても体がずれない
"""
import sys, os, json, time
from PIL import Image, ImageFilter
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DST = os.path.join(ROOT, 'img', 'gachan-art')
HEIGHT = 480
ALPHA_MIN = 28
PAD = 6
MARGIN = (90, 80, 90, 10)   # 服や小物がはみ出せるように、左・上・右・下にあける
# ファイルの名前 → アプリでの名前
FACES = {'ふつう': 'normal', 'うれしい': 'happy', 'しょんぼり': 'sad',
         'ほほえみ': 'smile', 'おやすみ': 'sleep', 'びっくり': 'surprise'}
EYES = [(362, 312, 474, 440), (552, 312, 664, 440)]   # 元の絵（1024×1024）で、左目と右目のあるところ（まばたき用）


def clean(im):
    a = np.asarray(im.convert('RGBA')).copy()
    al = a[..., 3]
    al[al < ALPHA_MIN] = 0
    solid = al >= 200
    near = solid.copy()
    for _ in range(8):
        n = near.copy()
        n[1:] |= near[:-1]; n[:-1] |= near[1:]; n[:, 1:] |= near[:, :-1]; n[:, :-1] |= near[:, 1:]
        near = n
    al[(~near) & (al < 200)] = 0
    a[..., 3] = al
    return Image.fromarray(a, 'RGBA')


def blink_of(normal, happy):
    """ふつうの絵に、うれしい顔の閉じた目を、ふちをぼかして重ねる"""
    m = Image.new('L', normal.size, 0)
    for x0, y0, x1, y1 in EYES:
        m.paste(255, (x0 + 6, y0 + 6, x1 - 6, y1 - 6))
    m = m.filter(ImageFilter.GaussianBlur(5))
    return Image.composite(happy, normal, m)


def main(folder):
    ims = {}
    for jp, en in FACES.items():
        p = os.path.join(folder, f'がちゃん_{jp}.png')
        if os.path.exists(p):
            ims[en] = clean(Image.open(p))
    if 'sleep' not in ims and 'normal' in ims and 'happy' in ims:   # おやすみの絵がないときだけ、まばたきを作る
        ims['blink'] = blink_of(ims['normal'], ims['happy'])
    size = ims['normal'].size
    assert all(im.size == size for im in ims.values()), '絵の大きさをそろえてください'
    boxes = [im.getbbox() for im in ims.values()]
    x0 = max(0, min(b[0] for b in boxes) - PAD - MARGIN[0]); y0 = max(0, min(b[1] for b in boxes) - PAD - MARGIN[1])
    x1 = min(size[0], max(b[2] for b in boxes) + PAD + MARGIN[2]); y1 = min(size[1], max(b[3] for b in boxes) + PAD + MARGIN[3])
    W, H = x1 - x0, y1 - y0
    w = round(W * HEIGHT / H)
    os.makedirs(DST, exist_ok=True)
    faces = {}
    for k, im in ims.items():
        out = im.crop((x0, y0, x1, y1)).resize((w, HEIGHT), Image.LANCZOS)
        out.save(os.path.join(DST, k + '.webp'), 'WEBP', quality=88, method=6, alpha_quality=90)
        faces[k] = k
        print(k, os.path.getsize(os.path.join(DST, k + '.webp')) // 1024, 'KB')
    data = {'faces': faces, 'dressed': {}, 'layers': {}, 'w': w, 'h': HEIGHT,
            'crop': [x0, y0, x1, y1],
            'ready': all(f in faces for f in ('normal', 'happy', 'sad')), 'v': time.strftime('%Y%m%d%H%M')}
    with open(os.path.join(ROOT, 'js', 'gachan-art-data.js'), 'w') as f:
        f.write('/* tools/gachan-art/prep.py が書き出したもの（手で直さない）：新しいがちゃんの絵 */\n')
        f.write('export const ART = ' + json.dumps(data, ensure_ascii=False) + ';\n')
    print('ready' if data['ready'] else 'not ready', w, HEIGHT, sorted(ims))


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/gachan-gemini')
