#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
SRC="$ROOT/scripts/cv/cv-es.html"
OUT="$ROOT/public/files/CV-Jose-Braulio-Echeverria.pdf"
TMP_HTML="/tmp/cv-jose-braulio-echeverria.html"
TMP_PDF="/tmp/cv-jose-braulio-echeverria.pdf"

cp "$SRC" "$TMP_HTML"

CHROME="${CHROME_BIN:-}"
if [[ -z "$CHROME" ]]; then
  for candidate in google-chrome google-chrome-stable chromium chromium-browser; do
    if command -v "$candidate" >/dev/null 2>&1; then
      CHROME="$(command -v "$candidate")"
      break
    fi
  done
fi

if [[ -z "${CHROME:-}" ]]; then
  echo "Chrome/Chromium not found" >&2
  exit 1
fi

"$CHROME" \
  --headless=new \
  --disable-gpu \
  --no-pdf-header-footer \
  --print-to-pdf="$TMP_PDF" \
  --print-to-pdf-no-header \
  "file://$TMP_HTML" 2>/dev/null

mkdir -p "$(dirname "$OUT")"
cp "$TMP_PDF" "$OUT"
echo "Wrote $OUT ($(wc -c < "$OUT") bytes)"
