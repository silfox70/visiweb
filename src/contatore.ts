// SPDX-License-Identifier: GPL-3.0-only
// Il contatore di visite: il programma PHP che conta sul server di chi pubblica, senza cookie e senza servizi esterni.
import type { Contatore, Elemento } from "./modello.js";

export const CONTATORE = "servizio-contatore.php";
/** Lo scrive il server, non VisiWeb: per questo ripubblicare non azzera il numero. */
export const CONTEGGIO = "servizio-contatore-dati.php";

/** Null se nel sito non c'è nessun contatore. */
export function generaContatore(tutti: Elemento[]): string | null {
  const contatori = tutti.filter((e): e is Contatore => e.tipo === "contatore");
  if (!contatori.length) return null;
  return `<?php
// Conta le visite al sito: una al giorno per ogni visitatore. Creato da VisiWeb.
const PARTENZE = [${contatori.map((e) => `'${e.id}' => ${e.partenza}`).join(", ")}];
${CORPO}`;
}

const CORPO = String.raw`// Il conto sta qui accanto. Comincia con "exit": chi apre quell'indirizzo non legge nulla.
const DATI = __DIR__ . '/${CONTEGGIO}';
const TESTA = "<?php exit; // Le visite contate. Per ripartire da zero cancella questo file. ?>\n";
const MASSIMO = 50000; // visitatori ricordati in un giorno

function rispondi(int $codice, array $dati): void {
    http_response_code($codice);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    header('X-Robots-Tag: noindex');
    echo json_encode($dati);
    exit;
}
/** Da dove arriva la visita. Dietro a un altro server conta l'indirizzo che quello dichiara. */
function indirizzo(): string {
    $chi = $_SERVER['REMOTE_ADDR'] ?? '';
    if (!filter_var($chi, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) && !empty($_SERVER['HTTP_X_FORWARDED_FOR'])) {
        $tappe = explode(',', $_SERVER['HTTP_X_FORWARDED_FOR']);
        $chi = trim(end($tappe));
    }
    $b = strpos($chi, ':') !== false ? @inet_pton($chi) : false;
    return $b !== false ? bin2hex(substr($b, 0, 8)) : substr($chi, 0, 100); // con IPv6 una casa ha moltissimi indirizzi
}

@ini_set('display_errors', '0');
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') rispondi(405, ['errore' => 'Qui si contano solo le visite.']);
if (isset($_SERVER['HTTP_ORIGIN']) && preg_replace('#^https?://#', '', $_SERVER['HTTP_ORIGIN']) !== ($_SERVER['HTTP_HOST'] ?? '')) rispondi(403, ['errore' => 'Richiesta rifiutata.']);
$programma = (string) ($_SERVER['HTTP_USER_AGENT'] ?? '');
$robot = $programma === '' || preg_match('/(?<!cu)bot\b|bot[\/;_-]|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|curl|wget|python|java\/|monitor|scanner/i', $programma);

$f = @fopen(DATI, 'c+b');
if (!$f || !flock($f, LOCK_EX)) rispondi(500, ['errore' => 'Il server non riesce a scrivere il conteggio: permetti a PHP di scrivere nella cartella del sito.']);
$righe = explode("\n", (string) stream_get_contents($f), 4);
if ($righe === ['']) {
    [$totale, $giorno, $sale, $visti] = [0, '', '', ''];
} elseif (preg_match('/^(\d{12}) (\d{4}-\d\d-\d\d) ([0-9a-f]{32})$/D', $righe[1] ?? '', $m)) {
    [$totale, $giorno, $sale, $visti] = [(int) $m[1], $m[2], $m[3], $righe[2] ?? ''];
} else {
    rispondi(500, ['errore' => 'Il file del conteggio è rovinato: non lo tocco.']); // meglio fermo che ripartito da zero
}
// Ogni giorno una chiave nuova: le tracce di ieri spariscono, e da quelle di oggi non si risale a un indirizzo.
if ($giorno !== date('Y-m-d')) [$giorno, $sale, $visti] = [date('Y-m-d'), bin2hex(random_bytes(16)), ''];

if (!$robot && ($_POST['conta'] ?? '') === '1') {
    $segno = substr(hash_hmac('sha256', indirizzo() . '|' . $programma, $sale), 0, 16);
    $dove = strpos($visti, $segno);
    while ($dove !== false && $dove % 16 !== 0) $dove = strpos($visti, $segno, $dove + 1);
    if ($dove === false) {
        $totale++;
        if (strlen($visti) >= 16 * MASSIMO) $visti = substr($visti, 16 * intdiv(MASSIMO, 2));
        rewind($f);
        // Il totale sta sempre nello stesso punto: anche se la scrittura si interrompe, non si perde.
        fwrite($f, TESTA . sprintf("%012d %s %s\n", $totale, $giorno, $sale) . $visti . $segno . "\n");
        ftruncate($f, ftell($f));
        fflush($f);
    }
}
fclose($f);
$numeri = [];
foreach (PARTENZE as $id => $partenza) $numeri[$id] = $partenza + $totale;
rispondi(200, ['numeri' => $numeri]);
`;
