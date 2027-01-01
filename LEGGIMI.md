# VisiWeb

Il nome era "Editor visivo". In `package.json` e in `src/presa.ts` quello vecchio resta apposta: decide la cartella delle impostazioni, la chiave delle password ricordate e il collegamento con Claude, che cambiando nome andrebbero persi.

VisiWeb: editor visivo per pagine HTML e CSS, in TypeScript con Electron. Più pagine, testi, immagini, riquadri, pulsanti, fasce a tutta larghezza, tabelle ed elenchi, gallerie, confronti prima e dopo, video, codice libero, HTML e CSS scritti a mano, finestre a comparsa, azioni al clic, moduli di contatto, righelli, guide, griglia e miniature delle pagine, effetti, animazioni, livelli e gruppi, interfaccia bianca o nera, link, font, controllo del sito, menù delle pagine e pulsante Home, invio via SFTP/SSH/FTPS/FTP, collegamento con Claude.

- `npm install`, poi `npm start` per avviarlo.
- `node prove/NOME.mjs` prova il programma vero: `prova` (disegno), `progetto` (file), `caratteri` (font, usa la rete), `pagine`, `elementi` (gallerie, video, effetti; servono ImageMagick e ffmpeg), `disegno` (selezione, livelli, zoom, controllo), `pubblica` (server veri in locale, serve `pip install pyftpdlib asyncssh pyopenssl`), `claude` (MCP), `codice` (HTML e CSS a mano), `moduli` (finestre e moduli, serve `php`), `spazio` (righelli, griglia, fine pagina, miniature), `clic` ("Al clic", serve ffmpeg), `fasce`, `tabelle`. Prima `npm run build`; su Linux serve `LC_ALL=C.UTF-8`.
- Per l'area riservata: `riservata` (dall'editor al sito servito da PHP), `forza` (prova a forzare il servizio), `cartella` (una cartella già sul server), `chiudi` (che cosa resta sul server). Servono php e, per l'ultima, i server di `pubblica`.
- `node prove/tutte.mjs [NOMI]` esegue le prove una dopo l'altra, anche su Windows. Con `VISIWEB_APP=percorso-del-programma` provano un pacchetto già fatto invece del sorgente.
- `sh pacchetto-windows.sh cartella` e `sh pacchetto-linux.sh cartella` creano lo zip per Windows, e `.deb` e `.tar.gz` per Linux.
- `sh pacchetto-mac.sh cartella` crea l'app per Mac.

`src/modello.ts` è il cuore (la pagina e il codice che genera), `src/editor.ts` la finestra, `src/main.ts` file e menu, `src/dotazione.ts` il CSS e il JavaScript di gallerie e animazioni, `src/controllo.ts` il controllo del sito, `src/finestre.ts` le finestre piccole, `src/pubblica.ts` l'invio al server. `src/codice.ts` è l'editor di codice (CodeMirror), `src/amano.ts` riporta nella pagina ciò che si scrive a mano, `src/leggicss.ts` legge il CSS. `src/righelli.ts` disegna righelli e griglia, `src/miniature.ts` la colonna delle pagine, `src/alclic.ts` il pannello "Al clic", `src/fasce.ts` decide che cosa contiene una fascia e come si sposta, `src/tabella.ts` è la finestra con le celle.
`src/ponte-mcp.ts` è il programma che Claude avvia: elenca gli strumenti e parla con l'editor da una presa locale (`src/mcp.ts`); `src/strumenti.ts` li esegue.
Una cartella salvata contiene `index.html` con `stile.css`, un file `.html` e uno `.css` per ogni altra pagina, `immagini/`, `media/`, `font/`, `sito.js` e `sitemap.xml` se servono, `modulo.php` se c'è un modulo che spedisce da solo, e `progetto.json`, che serve solo per riaprirla.

I file da scaricare stanno in `media/` e si collegano con `file:nome.pdf`. La favicon nasce da una sola immagine (`src/favicon.ts`): `favicon.ico`, `favicon-192.png`, `apple-touch-icon.png`.

La finestra Informazioni prende la versione e l'autore da `package.json`; `costruisci.mjs` raccoglie le licenze delle librerie davvero incluse in `dist/licenze.txt`.

L'area riservata (`src/riservata.ts`) è spenta finché non la si attiva per un sito, e da spenta non pubblica nulla. Da accesa genera `servizio-riservata.php` (PHP 7.3 o più recente, https) e la cartella `riservata-<nome a caso>`, con dentro le pagine protette, le risorse usate solo da loro e, in `dati/file`, i file caricati: nome a caso, senza estensione vera, quindi il server non può eseguirli. Nel progetto e sul server della password c'è solo l'impronta (PBKDF2). Il nome della cartella resta sempre lo stesso, anche spegnendo e riaccendendo il servizio.

Se la persona la indica, l'area mostra anche una cartella che c'era già sul server (`SFOGLIA` nel PHP): solo lettura, a partire dall'inizio del sito, con ogni percorso risolto da `realpath` prima dell'uso. I file si mandano a blocchi, con `Range`, `ETag` e `If-Range` per riprendere i download interrotti.

I colori e gli stili condivisi stanno in `src/stili.ts` (i conti) e `src/stili-finestra.ts` (la finestra). Ogni elemento tiene il suo valore vero e in più il legame (`usa`, `stile`): cambiando il colore del sito si aggiornano quelli legati, e chi cambia un valore a mano si slega.

Chi usa il programma non legge mai la parola "raccolta": con `blog: true` è il Blog, altrimenti un Catalogo (le parole stanno in `paroleDi`). Nei progetti della 1.4 `blog` manca, e si capisce dai campi. Le raccolte stanno in `src/raccolte.ts` (tutto il ragionamento, senza grafica) e `src/raccolte-finestra.ts` (la finestra). Una scheda è una pagina normale con `raccolta`; i suoi elementi hanno `campo` e tengono il valore vero della voce che si vede, `voce`. `sincronizza` porta sulla voce ciò che si cambia sul disegno, `riempi` il contrario, e `espandi` crea il sito vero, con una pagina per voce: si usa solo quando si salva, si guarda l'anteprima o si pubblica. `ridisponi` sposta ciò che sta sotto a un testo più lungo: è la stessa funzione nell'editor e, copiata dentro a `sito.js`, nelle pagine pubblicate.

Il contatore di visite (`src/contatore.ts`, prova `contatore`) genera `servizio-contatore.php`. Il conto sta in `servizio-contatore-dati.php`, che scrive solo il server: ripubblicare non lo azzera. Una visita vale una volta al giorno per visitatore, riconosciuto da un'impronta di indirizzo e browser fatta con una chiave che cambia ogni giorno; niente cookie, e gli indirizzi non si conservano.

I collegamenti ai social stanno in `src/social.ts` (da un nome utente al link) e `src/icone-social.ts` (i disegni, da Simple Icons). Nel sito finiscono solo link e SVG: nessun codice dei social.

La licenza è la GPL 3 (`LICENSE`), con un permesso in più per i siti creati (`ECCEZIONE.md`): se il programma copia nel sito qualcosa di nuovo, che sia coperto da quel testo.

La parallasse è un numero da -100 a 100 su un elemento o sull'immagine di una fascia; lo script che la muove è in `src/dotazione.ts` e finisce nel sito solo se serve. Chi ha chiesto al computer meno movimento vede tutto fermo.

L'icona si fa da `icona/C.svg`, scelta da Silvestro. Gli altri SVG sono le proposte scartate.

Lo sfondo di pagine e fasce sta in `src/sfondo.ts` (la finestra) e in `sfondoPagina` e `senzaFermi` di `src/modello.ts` (il CSS, e la sua versione per il foglio dell'editor).

## I modelli di sito

Sono in `modelli/`: un file per modello (`1-museo.mjs`, …), scritto con gli attrezzi di `comune.mjs`. `node modelli/crea.mjs [NOME…]` li trasforma in progetti veri in `modelli/pronti/`, con font, anteprima e il controllo dei testi che si toccano; `npm run build` li copia nel programma. Disegni e "fotografie" sono fatti apposta (`foto.py` calcola i paesaggi), testi e nomi sono inventati, i font hanno la licenza OFL in `modelli/font/`. Per aggiungerne uno: nuovo file, `crea.mjs`, e il suo nome nell'elenco di `nuovo_progetto` in `src/ponte-mcp.ts`. Si prova con `prove/modelli.mjs`.
