#!/bin/sh
# 立体版がちゃんの画像を作り直す（数分）。python は bpy を入れたもの
set -e
cd "$(dirname "$0")"
PY=${PY:-python3}
mkdir -p out ../../img/gachan3d
for st in baby young adult; do for k in front blink walk1 walk2; do $PY gachan3d.py $st $k 0 out/$st-$k.png; done; done
for k in front blink walk1 walk2; do $PY gachan3d.py adult $k 1 out/adult-$k-gold.png; done
python3 -c "
from PIL import Image; import glob, os
for f in glob.glob('out/*.png'):
    Image.open(f).save('../../img/gachan3d/' + os.path.basename(f)[:-4] + '.webp', 'WEBP', quality=88, method=6, alpha_quality=90)"
