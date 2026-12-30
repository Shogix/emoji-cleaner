#!/bin/sh
set -eu
cd "$(dirname "$0")"
mkdir -p dist
cd src
tmp=$(mktemp -d ../dist/build.XXXXXX)
trap 'rm -f "$tmp/package.zip"; rmdir "$tmp"' EXIT
zip -Xq "$tmp/package.zip" background.js options.js view.js manifest.json schema.json options.css options.html Emoji-Cleaner.svg
mv "$tmp/package.zip" ../dist/Emoji-Cleaner-0.1.18.xpi
