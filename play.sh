#!/usr/bin/env bash
# Menjalankan Rack & Route lewat server lokal.
# Catatan: game HTML5 (GDevelop) TIDAK bisa dibuka dengan klik-ganda index.html (file://) karena kebijakan CORS browser.
cd "$(dirname "$0")/build" || { echo "Folder build/ tidak ditemukan."; exit 1; }
PORT="${1:-8080}"
URL="http://localhost:$PORT"
echo "Rack & Route berjalan di $URL   (tekan Ctrl+C untuk berhenti)"
( sleep 1; if command -v xdg-open >/dev/null 2>&1; then xdg-open "$URL"; elif command -v open >/dev/null 2>&1; then open "$URL"; fi ) >/dev/null 2>&1 &
if command -v python3 >/dev/null 2>&1; then python3 -m http.server "$PORT"; else python -m http.server "$PORT"; fi
