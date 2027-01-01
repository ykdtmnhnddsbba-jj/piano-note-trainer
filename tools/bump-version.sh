#!/bin/sh
# 公開サイトの更新がすぐ反映されるよう、CSS/JS の読み込みに ?v=版 を付け直す（GitHub Pages は10分キャッシュするため）
# 使い方: sh tools/bump-version.sh
set -e
cd "$(dirname "$0")/.."
V=$(date +%Y%m%d%H%M)
sed -i -E "s#(css/style\.css|css/trophy\.css|css/recital\.css|css/guests\.css|css/party\.css|css/omikuji\.css|js/app\.js)(\?v=[0-9]+)?\"#\1?v=$V\"#g" index.html
for f in js/*.js; do
  sed -i -E "s#from '(\./[a-z0-9-]+\.js)(\?v=[0-9]+)?'#from '\1?v=$V'#g" "$f"
done
sed -i -E "s#^const VERSION = .*#const VERSION = 'v$V';#" sw.js
echo "version $V"
