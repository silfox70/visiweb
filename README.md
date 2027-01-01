# VisiWeb

<img src="icona/icona.png" width="96" alt="L'icona di VisiWeb: una grande W con un occhio tra le braccia">

Un editor visivo, libero e gratuito, per fare siti in HTML e CSS. Disegni la pagina trascinando gli elementi, accanto vedi il codice, e quando sei pronto la mandi sul tuo server.

![La finestra per iniziare un sito, con i modelli già pronti](immagini/nuovo.png)

## Che cosa fa

- Testi, immagini, pulsanti, fasce, tabelle, gallerie, video, moduli di contatto e collegamenti ai social.
- Sette siti già fatti da cui partire, compreso un blog.
- Blog e cataloghi: disegni una pagina sola, scrivi le voci, e le altre pagine e gli elenchi si fanno da soli.
- Colori e stili di testo condivisi, font di Google, animazioni, parallasse.
- HTML e CSS si possono anche scrivere a mano: il disegno si aggiorna.
- Un'area riservata con password per caricare e scaricare file, e per sfogliare una cartella che hai già sul server (serve PHP).
- Un contatore di visite che gira sul tuo server, senza cookie e senza servizi esterni (serve PHP).
- Pubblicazione via SFTP, SSH, FTPS e FTP.
- Un collegamento facoltativo con Claude, che può lavorare sulla pagina insieme a te. È spento finché non lo accendi.

I siti hanno una larghezza fissa, pensata per lo schermo di un computer: non c'è una versione per il telefono.

## Scaricarlo

I programmi pronti sono nella pagina delle [versioni](https://github.com/silfox70/visiweb/releases/latest). Scaricali solo da lì.

| Computer | File |
| --- | --- |
| Mac con Apple Silicon (M1 o più recente), macOS 13 o successivo | `VisiWeb-1.8-Mac.zip` |
| Windows 10 o 11 a 64 bit | `VisiWeb-1.8-Windows.zip` |
| Ubuntu, Debian e Mint a 64 bit | `VisiWeb-1.8-Linux.deb` |
| Altri Linux a 64 bit | `VisiWeb-1.8-Linux.tar.gz` |

VisiWeb non è registrato presso Apple e Microsoft, quindi la prima volta il computer ti avvisa.

### Mac

1. Apri lo zip con un doppio clic e sposta VisiWeb nella cartella Applicazioni.
2. Apri VisiWeb: il Mac dice che non può verificarla. Chiudi l'avviso, senza spostarla nel Cestino.
3. Apri Impostazioni di Sistema, Privacy e sicurezza, scorri fino a Sicurezza e premi "Apri comunque".
4. Conferma con "Apri", e con la tua password se la chiede. Dalla volta dopo si apre normalmente.

### Windows

1. Fai clic destro sullo zip e scegli "Estrai tutto". Non aprire il programma da dentro lo zip.
2. Nella cartella VisiWeb apri `VisiWeb.exe`.
3. Se compare l'avviso di Windows, premi "Ulteriori informazioni" e poi "Esegui comunque".

### Linux

Con Ubuntu, Debian o Mint apri il Terminale nella cartella del file e scrivi:

```sh
sudo apt install ./VisiWeb-1.8-Linux.deb
```

Poi trovi VisiWeb tra le applicazioni. Con gli altri Linux estrai il `.tar.gz` e apri `visiweb`. Se la distribuzione blocca la protezione interna di Chromium, il programma non parte.

## Avviarlo dal sorgente

Serve [Node.js](https://nodejs.org/) 22 o più recente.

```sh
npm install
npm start
```

I pacchetti si creano con `sh pacchetto-mac.sh cartella`, `sh pacchetto-windows.sh cartella` e `sh pacchetto-linux.sh cartella`. Le prove automatiche girano tutte su Linux, e in parte su Windows.

Com'è fatto dentro è spiegato in [LEGGIMI.md](LEGGIMI.md).

## Licenza

Copyright © 2026 Silvestro Scuderi. VisiWeb è software libero con la [GNU General Public License versione 3](LICENSE), senza alcuna garanzia. I siti che crei restano tuoi, senza obblighi: vedi [ECCEZIONE.md](ECCEZIONE.md).

I caratteri dei modelli hanno la SIL Open Font License (`modelli/font/*/OFL.txt`). Le icone dei social vengono quasi tutte da [Simple Icons](https://simpleicons.org/) (CC0); i marchi sono dei rispettivi proprietari.

Ideato da [Silvestro Scuderi](https://www.rc-retrocomputer.it/), realizzato in collaborazione con Claude.
