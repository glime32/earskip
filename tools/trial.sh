#!/bin/sh
# tools/trial.sh [folder]: a copy of the extension with a panel that answers "yes" or "no" on real sites. Default: dist/trial.
set -eu
cd "$(dirname "$0")/.."
out=${1:-dist/trial}
mkdir -p "$out/icons"
cp -r src popup _locales LICENSE "$out/"
cp icons/16.png icons/48.png icons/128.png "$out/icons/"
cp tools/trial.js "$out/src/trial.js"
node -e '
const { readFileSync, writeFileSync } = require("node:fs");
const m = JSON.parse(readFileSync("manifest.json"));
m.name += " (trial)";
m.browser_specific_settings.gecko.id = "trial-" + m.browser_specific_settings.gecko.id;
m.content_scripts[0].js.push("src/trial.js");
writeFileSync(process.argv[1] + "/manifest.json", JSON.stringify(m, null, 2) + "\n");
' "$out"
echo "$out"
