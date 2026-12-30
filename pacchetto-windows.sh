#!/bin/sh
# Crea l'app per Windows a 64 bit, in uno zip. Uso: sh pacchetto-windows.sh cartella-di-uscita
set -e
npm run build
npx electron-packager . "VisiWeb" --platform=win32 --arch=x64 --out="$1" --overwrite --no-asar \
  --icon=icona/icona.ico --win32metadata.CompanyName="Silvestro Scuderi" --win32metadata.FileDescription="VisiWeb" --win32metadata.ProductName="VisiWeb" \
  --ignore="$(cat pacchetto-ignora.txt)"
cd "$1" && rm -rf VisiWeb && mv VisiWeb-win32-x64 VisiWeb
rm -f "VisiWeb (Windows).zip" && zip -qr "VisiWeb (Windows).zip" VisiWeb && rm -rf VisiWeb
