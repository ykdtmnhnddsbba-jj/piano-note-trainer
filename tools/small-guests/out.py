"""小さなお客さん6匹の絵を書き出す（生成AIは使わない。numpy と Pillow だけ。画材は furkit.py、動物は animals.py）
python3 out.py [名前…] → img/guest/名前.webp と js/guest-art-data.js（絵の大きさ）。1匹1分くらい
python3 out.py --from フォルダ → 描いてある PNG（animals.py の出力）を切りぬいて書き出すだけ"""
import os
import sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'garden-art'))
import guest_out
import animals

IDS = {'risu': 'risu', 'shimaenaga': 'shimaenaga', 'fukurou': 'fukurou', 'kogamo': 'kogamo', 'hamster': 'hamster', 'usagi': 'tareusagi'}   # 絵の名前 → お客さんの id（usagi は前の主役が使っている）
SIZE = 400


def save(n, im):
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox()); s = SIZE / max(im.size)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS); im.save(os.path.join(guest_out.DST, IDS[n] + '.webp'), quality=88, method=6); return IDS[n], im.size


def one(n): return save(n, animals.ALL[n](3).out())


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['--from']: guest_out.write(dict(save(n, Image.open(os.path.join(a[1], n + '.png')).convert('RGBA')) for n in IDS))
    else:
        with ProcessPoolExecutor(3) as ex: guest_out.write(dict(ex.map(one, a or IDS)))
