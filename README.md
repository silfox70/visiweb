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
- Un'area riservata con password per caricare e scaricare file (serve PHP sul server).
- Pubblicazione via SFTP, SSH, FTPS e FTP.
- Un collegamento facoltativo con Claude, che può lavorare sulla pagina insieme a te. È spento finché non lo accendi.

I siti hanno una larghezza fissa, pensata per lo schermo di un computer: non c'è una versione per il telefono.

## Provarlo

Serve [Node.js](https://nodejs.org/) 22 o più recente.

```sh
npm install
npm start
```

È scritto per Mac, Windows e Linux. Finora le prove automatiche girano su Linux, e l'unico pacchetto pronto è quello per Mac con Apple Silicon (`sh pacchetto-mac.sh cartella`).

Per chi vuole metterci le mani, com'è fatto dentro è spiegato in [LEGGIMI.md](LEGGIMI.md).

## Licenza

Copyright © 2026 Silvestro Scuderi. VisiWeb è software libero con la [GNU General Public License versione 3](LICENSE), senza alcuna garanzia. I siti che crei restano tuoi, senza obblighi: vedi [ECCEZIONE.md](ECCEZIONE.md).

I caratteri dei modelli hanno la SIL Open Font License (`modelli/font/*/OFL.txt`). Le icone dei social vengono quasi tutte da [Simple Icons](https://simpleicons.org/) (CC0); i marchi sono dei rispettivi proprietari.

Ideato da [Silvestro Scuderi](https://www.rc-retrocomputer.it/), realizzato in collaborazione con Claude.
