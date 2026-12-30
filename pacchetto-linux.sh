#!/bin/sh
# Crea l'app per Linux a 64 bit: un .deb per Debian, Ubuntu e Mint, e un .tar.gz per gli altri. Uso: sh pacchetto-linux.sh cartella-di-uscita
set -e
umask 022
npm run build
V=$(node -p 'require("./package.json").version')
npx electron-packager . "VisiWeb" --platform=linux --arch=x64 --out="$1" --overwrite --no-asar --executable-name=visiweb --ignore="$(cat pacchetto-ignora.txt)"
ICONA="$PWD/icona/icona.png"
cd "$1" && rm -rf visiweb deb && mv VisiWeb-linux-x64 visiweb && cp "$ICONA" visiweb/visiweb.png
chmod -R u=rwX,go=rX visiweb # deve poterlo aprire ogni utente del computer
tar --owner=0 --group=0 -czf "VisiWeb (Linux).tar.gz" visiweb
mkdir -p deb/DEBIAN deb/opt deb/usr/bin deb/usr/share/applications deb/usr/share/pixmaps deb/usr/share/doc/visiweb
mv visiweb deb/opt/visiweb
chmod 4755 deb/opt/visiweb/chrome-sandbox # senza, Ubuntu non fa partire la parte isolata di Chromium
ln -s /opt/visiweb/visiweb deb/usr/bin/visiweb
cp "$ICONA" deb/usr/share/pixmaps/visiweb.png
cp deb/opt/visiweb/resources/app/dist/licenza-visiweb.txt deb/usr/share/doc/visiweb/copyright
cat > deb/usr/share/applications/visiweb.desktop <<F
[Desktop Entry]
Type=Application
Name=VisiWeb
Comment=Editor visivo per siti in HTML e CSS
Exec=/opt/visiweb/visiweb
Icon=visiweb
Terminal=false
Categories=Development;WebDevelopment;
F
cat > deb/DEBIAN/control <<F
Package: visiweb
Version: $V
Architecture: amd64
Maintainer: Silvestro Scuderi <75389270+silfox70@users.noreply.github.com>
Installed-Size: $(du -sk deb/opt | cut -f1)
Depends: libgtk-3-0 | libgtk-3-0t64, libnotify4, libnss3, libxss1, libxtst6, xdg-utils, libatspi2.0-0 | libatspi2.0-0t64, libuuid1, libsecret-1-0, libgbm1, libasound2 | libasound2t64
Section: web
Priority: optional
Homepage: https://github.com/silfox70/visiweb
Description: Editor visivo libero per siti in HTML e CSS
 Si disegna la pagina trascinando gli elementi, e VisiWeb scrive il codice
 e lo manda sul server.
F
chmod 755 deb
dpkg-deb --root-owner-group -Zxz --build deb "VisiWeb (Linux).deb" >/dev/null && rm -rf deb
