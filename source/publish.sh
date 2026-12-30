#!/bin/sh
# Rebuild the app and copy it to the repository root, which GitHub Pages serves. Then commit and push.
set -e
cd "$(dirname "$0")"
npm ci && npm run build
rm -rf ../assets ../art ../audio ../icons
cp -R dist/. ..
