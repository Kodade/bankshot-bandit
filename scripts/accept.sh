#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."

npm run lint
npm test
npm run build
test -s dist/index.html
for asset in icons/favicon.svg icons/icon-32.png icons/icon-180.png icons/controls.svg icons/instruments.svg bankshot-bandit-social.png; do
  test -s "dist/$asset"
  cmp "public/$asset" "dist/$asset"
done
cmp node_modules/matter-js/LICENSE dist/matter-js-LICENSE.txt
echo "accept: ok"
