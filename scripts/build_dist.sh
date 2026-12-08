#!/usr/bin/env bash
# 배포용 폴더(dist/) 만들기 + 버전 자동 기입. 사용: bash scripts/build_dist.sh
# 버전이 바뀌면 사용자의 앱이 새 버전을 감지해 자동으로 새로고침한다. (손으로 숫자를 올릴 필요 없음)
set -euo pipefail
cd "$(dirname "$0")/.."
SHA="${GITHUB_SHA:-$(git rev-parse HEAD 2>/dev/null || echo local)}"
VER="$(TZ=Asia/Seoul date +%Y.%m.%d-%H%M)-${SHA:0:7}"
rm -rf dist && mkdir -p dist
cp -r index.html install.html share.html manifest.webmanifest sw.js css js icons data dist/
sed -i "s/^const VERSION = 'dev';/const VERSION = '${VER}';/" dist/sw.js
sed -i "s/^export const APP_VERSION = 'dev';/export const APP_VERSION = '${VER}';/" dist/js/config.js
grep -q "'${VER}'" dist/sw.js && grep -q "'${VER}'" dist/js/config.js || { echo "버전 기입 실패"; exit 1; }
touch dist/.nojekyll   # GitHub Pages 가 파일을 가공하지 않게
echo "dist/ 준비 완료 · 버전 ${VER} · $(find dist -type f | wc -l)개 파일"
