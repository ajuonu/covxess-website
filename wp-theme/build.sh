#!/usr/bin/env bash
# Build the CovXess WordPress theme into wp-theme/dist/covxess (+ covxess.zip for upload).
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=wp-theme/dist/covxess
rm -rf wp-theme/dist
npx vite build --config vite.wp.config.js --logLevel warn
cp -r wp-theme/theme/. "$OUT/"
rm -rf "$OUT/assets-src"
cp wp-theme/theme/assets-src/sw-wp.js "$OUT/assets/"
cp -r public/icons public/img public/manifest.webmanifest "$OUT/assets/"
python3 wp-theme/tools/convert.py . "$OUT"
cat > "$OUT/assets/editor.css" <<'CSS'
body{font-family:Lato,system-ui,sans-serif;font-size:18px;line-height:1.7;color:#1d1d1f}
h1,h2,h3,h4{font-weight:900;letter-spacing:-.02em;line-height:1.15}
h2 em,h3 em{color:#E3121B;font-family:"Playfair Display",Georgia,serif;font-weight:500}
blockquote{border-left:3px solid #E3121B;padding-left:22px;font-family:"Playfair Display",Georgia,serif;font-style:italic}
a{color:#C40008}
CSS
# a screenshot for Appearance > Themes
[ -f wp-theme/screenshot.png ] && cp wp-theme/screenshot.png "$OUT/screenshot.png" || true
(cd wp-theme/dist && zip -qr covxess.zip covxess)
echo "Theme built: $OUT ($(du -sh wp-theme/dist/covxess.zip | cut -f1) zip)"
