#!/bin/sh
# tools/rename.sh NewName: changes the name everywhere (code, texts, addresses). Before the first release only:
# afterwards, browser_specific_settings.gecko.id must never change again.
set -eu
cd "$(dirname "$0")/.."
new=${1:?new name}
low=$(printf %s "$new" | tr '[:upper:]' '[:lower:]')
old=$(sed -n 's/^  "name": "\(.*\)",$/\1/p' manifest.json)
oldlow=$(printf %s "$old" | tr '[:upper:]' '[:lower:]')
git grep -lI -e "$old" -e "$oldlow" | while read -r f; do sed -i "s/$old/$new/g; s/$oldlow/$low/g" "$f"; done
git grep -n "$oldlow" || echo "$old -> $new"
