#!/bin/sh
# 改過 rules/ 裡的 .ts 才需要執行，平常用不到
set -e; cd "$(dirname "$0")"
npx --yes esbuild@0.28.2 rules/bridge.ts --bundle --platform=node --target=node20 --charset=utf8 --outfile=rules/bridge.cjs
