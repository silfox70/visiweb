#!/bin/sh
# Crea l'app per Mac Apple Silicon. Uso: sh pacchetto-mac.sh cartella-di-uscita
# Fuori da macOS serve rcodesign nel PATH per la firma locale (ad hoc).
set -e
npm run build
npx electron-packager . "VisiWeb" --platform=darwin --arch=arm64 --out="$1" --overwrite --no-asar \
  --icon=icona/icona.icns \
  --app-bundle-id=it.rc-retrocomputer.editor-visivo \
  --ignore='^/(src|prove|modelli|icona|node_modules|tsconfig\.json|costruisci\.mjs|pacchetto-mac\.sh|LEGGIMI\.md|README\.md|ECCEZIONE\.md|immagini|\.git)'
cd "$1/VisiWeb-darwin-arm64"
rcodesign sign "VisiWeb.app"
rm -f "../VisiWeb (Mac).zip"
zip -qry "../VisiWeb (Mac).zip" "VisiWeb.app"
