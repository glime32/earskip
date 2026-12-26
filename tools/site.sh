#!/bin/sh
# tools/site.sh: the site, ready to publish, in dist/site. The demo player runs the extension's own files.
set -eu
cd "$(dirname "$0")/.."
mkdir -p dist/site
cp -R site/. dist/site/
cp -R src dist/site/
cp icons/icon.svg dist/site/icon.svg
echo "dist/site $(du -sh dist/site | cut -f1)"
