@echo off
rem Menjalankan Rack & Route lewat server lokal (butuh Python 3).
rem Catatan: game HTML5 GDevelop tidak bisa dibuka lewat klik-ganda index.html (file://) karena CORS browser.
cd /d "%~dp0build"
set PORT=8080
echo Rack ^& Route berjalan di http://localhost:%PORT%  (tutup jendela ini untuk berhenti)
start "" http://localhost:%PORT%
python -m http.server %PORT% || py -m http.server %PORT%
