#!/usr/bin/env bash
# يبني مجلد site/ — وهو وحده ما يُرفع على الاستضافة.
# يستبعد ملفات العمل: نسخة الملف الواحد، الأدلّة، السكربتات، مستودع git.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="$ROOT/site"

rm -rf "$OUT"
mkdir -p "$OUT/assets"

cp "$ROOT/index.html"    "$OUT/"
cp "$ROOT/whatsapp.html" "$OUT/"
cp "$ROOT/call.html"     "$OUT/"
cp "$ROOT/robots.txt"  "$OUT/"
cp "$ROOT/sitemap.xml" "$OUT/"
cp "$ROOT"/assets/*.jpg "$OUT/assets/"
cp "$ROOT"/assets/*.svg "$OUT/assets/"

echo "مجلد النشر: $OUT"
echo "الملفات: $(find "$OUT" -type f | wc -l) | الحجم: $(du -sh "$OUT" | cut -f1)"
