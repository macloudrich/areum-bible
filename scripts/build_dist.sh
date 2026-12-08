#!/usr/bin/env bash
# 배포용 폴더(dist/) 만들기: 웹에 필요한 파일만 복사한다. 사용: bash scripts/build_dist.sh
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf dist && mkdir -p dist
cp -r index.html install.html share.html manifest.webmanifest sw.js css js icons data dist/
touch dist/.nojekyll   # GitHub Pages 가 파일을 가공하지 않게
echo "dist/ 준비 완료: $(find dist -type f | wc -l)개 파일, $(du -sh dist | cut -f1)"
