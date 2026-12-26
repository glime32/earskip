#!/bin/sh
# tools/package.sh: dist/NAME-VERSION.zip, the same file for Firefox, Edge and Chrome.
set -eu
cd "$(dirname "$0")/.."
name=$(sed -n 's/^  "name": "\(.*\)",$/\1/p' manifest.json | tr '[:upper:]' '[:lower:]')
version=$(sed -n 's/^  "version": "\(.*\)",$/\1/p' manifest.json)
mkdir -p dist
out=dist/$name-$version.zip
rm -f "$out"
bsdtar --format zip -cf "$out" manifest.json src popup _locales icons/16.png icons/48.png icons/128.png LICENSE
echo "$out $(wc -c < "$out") bytes"
