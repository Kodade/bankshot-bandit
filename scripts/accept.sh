#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."

npm run lint
npm test
npm run build
test -s dist/index.html
for asset in wordmark.svg copper-spur.png first-bank.png; do
  cmp "assets/brand/$asset" dist/assets/"${asset%.*}"-*."${asset##*.}"
done
grep -q 'Play the Copper Spur' dist/index.html
grep -q "Trick shots" dist/index.html
grep -q "Play Silver Bell" dist/index.html
grep -q "Play Iron Horse" dist/index.html
grep -q 'id="next"' dist/index.html
grep -q "instruments.svg#barrel" dist/index.html
grep -q 'id="score"' dist/index.html
grep -q '<canvas' dist/index.html
for asset in icons/favicon.svg icons/icon-32.png icons/icon-180.png icons/controls.svg icons/instruments.svg bankshot-bandit-social.png; do
  test -s "dist/$asset"
  cmp "public/$asset" "dist/$asset"
done
cmp node_modules/matter-js/LICENSE dist/matter-js-LICENSE.txt
node --test tests/offline.mjs
echo "accept: ok"
