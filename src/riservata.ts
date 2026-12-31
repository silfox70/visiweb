// SPDX-License-Identifier: GPL-3.0-only
// L'area riservata: il programma PHP che sul server chiede la password, custodisce i file e mostra le pagine protette.
// La password non sta da nessuna parte: nel progetto e sul server c'è solo la sua impronta.
import type { Riservata } from "./modello.js";

export const SERVIZIO = "servizio-riservata.php";
/** Il nome non si può indovinare, e il server non ne mostra il contenuto: due protezioni, se una manca resta l'altra. */
export const cartellaRiservata = (r: Riservata) => `riservata-${r.segreto}`;
export const HTACCESS = `# Da qui non si scarica nulla direttamente: ci pensa ${SERVIZIO}, dopo la password.
<IfModule mod_authz_core.c>
  Require all denied
</IfModule>
<IfModule !mod_authz_core.c>
  Order deny,allow
  Deny from all
</IfModule>
`;
/** Dal modo in cui una persona la scrive ("www.sito.it/Archivio/", un indirizzo, un percorso FTP) a "/Archivio". Null se non va bene. */
export function cartellaSulServer(scritta: string, indirizzo: string): string | null {
  let t = scritta.trim().replaceAll("\\", "/");
  if (/^https?:\/\//i.test(t)) {
    if (!URL.canParse(t)) return null;
    try { t = decodeURIComponent(t.replace(/^https?:\/\/[^/]*/i, "").replace(/[?#].*$/, "")); } catch { return null; }
  }
  const parti = t.split("/").filter(Boolean), sito = URL.canParse(indirizzo) ? new URL(indirizzo).hostname : "";
  if (parti.length > 1 && (/^www\.[^.]+\./i.test(parti[0]) || parti[0].toLowerCase() === sito)) parti.shift();
  if (!parti.length || t.length > 500 || parti.some((p) => p.startsWith(".") || /[\0-\x1f]/.test(p))) return null;
  return `/${parti.join("/")}`;
}
/** Una pagina protetta: chi non è entrato vede solo la richiesta della password. */
export const paginaProtetta = (nome: string) => `<?php
// Pagina riservata. Creata da VisiWeb.
define('PAGINA_RISERVATA', '${nome}.html');
require __DIR__ . '/${SERVIZIO}';
`;
/** Nella cartella riservata i file stanno tutti insieme: "immagini/x.jpg" diventa "immagini.x.jpg". */
export const piatto = (file: string) => file.replace("/", ".");

const php = (s: string) => `'${s.replace(/[\\']/g, "\\$&").replace(/[\r\n]+/g, " ")}'`;

export function generaServizio(r: Riservata): string {
  return `<?php
// Area riservata: accesso, pagine protette, carica e scarica dei file. Creato da VisiWeb.
const UTENTE = ${php(r.utente)};
const SALE = ${php(r.sale)};
const GIRI = ${r.giri};
const IMPRONTA = ${php(r.impronta)}; // della password: da qui non si può risalire
const SPAZIO = ${r.spazio} * 1000000; // quanto possono occupare i file, in tutto
const SFOGLIA = ${php(r.cartella ?? "")}; // una cartella che c'era già sul server: si guarda e si scarica, e basta
define('CARTELLA', __DIR__ . '/${cartellaRiservata(r)}');
const BISCOTTO = 'riservata_${r.sale.slice(0, 8)}';
const FERMO = 3600; // dopo un'ora senza fare nulla si esce
const DURATA = 43200; // e comunque dopo dodici ore
const TENTATIVI = 5; // password sbagliate prima di dover aspettare
const ATTESA = 900;
${CORPO}`;
}

const CORPO = String.raw`
function errore(int $codice, string $testo, array $altro = []): void {
    http_response_code($codice);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['errore' => $testo] + $altro);
    exit;
}
function bene(array $dati = []): void {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => true] + $dati);
    exit;
}
function campo(string $nome, array $da): string {
    $v = $da[$nome] ?? '';
    return is_string($v) ? substr($v, 0, 8000) : '';
}
function sicura(): bool {
    $s = $_SERVER;
    if ((!empty($s['HTTPS']) && strtolower($s['HTTPS']) !== 'off') || ($s['SERVER_PORT'] ?? '') == 443) return true;
    if (strtolower($s['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https') return true;
    return diProva();
}
/** Sul proprio computer si può provare anche senza https. */
function diProva(): bool {
    return in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true)
        && preg_match('/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/', $_SERVER['HTTP_HOST'] ?? '') === 1;
}

/** Una cartella che scrive solo il server. */
function cartella(string $quale): string {
    $dati = CARTELLA . '/dati';
    $dove = "$dati/$quale";
    if (!is_dir($dove) && !@mkdir($dove, 0700, true) && !is_dir($dove)) {
        throw new RuntimeException('Il server non riesce a scrivere nella cartella riservata: dal pannello dell\'hosting permetti la scrittura a PHP.');
    }
    // Anche se la pubblicazione avesse saltato questi due, i file restano chiusi.
    foreach (['.htaccess' => "Require all denied\n", 'index.html' => ''] as $f => $testo) if (!file_exists("$dati/$f")) @file_put_contents("$dati/$f", $testo);
    return $dove;
}

function sessione(bool $nuova = false): bool {
    if (session_status() === PHP_SESSION_ACTIVE) return true;
    if (!$nuova && empty($_COOKIE[BISCOTTO])) return false;
    $dove = cartella('sessioni');
    // Non tra quelle di tutti gli altri siti dello stesso server.
    session_save_path($dove);
    session_name(BISCOTTO);
    ini_set('session.save_handler', 'files');
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    ini_set('session.gc_probability', '0');
    session_set_cookie_params([
        'lifetime' => 0, 'path' => rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/')), '/') . '/',
        'secure' => !diProva(), 'httponly' => true, 'samesite' => 'Strict',
    ]);
    session_cache_limiter('');
    return @session_start();
}
/** Vero se chi chiede è già entrato, da non troppo tempo e con la password di adesso. */
function dentro(): bool {
    if (!sessione()) return false;
    $s = $_SESSION;
    $ora = time();
    if (($s['chi'] ?? '') !== IMPRONTA || $ora - ($s['visto'] ?? 0) > FERMO || $ora - ($s['da'] ?? 0) > DURATA) return false;
    $_SESSION['visto'] = $ora;
    return true;
}
function esci(): void {
    if (sessione()) {
        $_SESSION = [];
        session_destroy();
    }
}

/** Prova a entrare. Null se è andata bene, altrimenti che cosa dire. */
function entra(string $utente, string $password): ?string {
    if (!sicura()) return 'L\'area riservata funziona solo con https: apri il sito con https:// davanti.';
    $chi = $_SERVER['REMOTE_ADDR'] ?? '';
    if (strpos($chi, ':') !== false) $chi = bin2hex(substr((string) @inet_pton($chi), 0, 8)); // con IPv6 una casa ha moltissimi indirizzi
    $dove = cartella('tentativi');
    foreach (glob("$dove/*") ?: [] as $f) if (filemtime($f) < time() - 2 * ATTESA) @unlink($f);
    $conto = fopen("$dove/" . hash('sha256', SALE . $chi), 'c+');
    if (!$conto || !flock($conto, LOCK_EX)) return 'Il server non riesce a scrivere nella cartella riservata.';
    [$quanti, $da] = array_map('intval', explode(' ', stream_get_contents($conto) . ' 0 0'));
    if (time() - $da > ATTESA) [$quanti, $da] = [0, time()];
    if ($quanti >= TENTATIVI) return 'Troppi tentativi sbagliati: riprova tra ' . max(1, (int) ceil(($da + ATTESA - time()) / 60)) . ' minuti.';
    // Si conta prima di controllare: mille richieste insieme non valgono più di una.
    $quanti++;
    rewind($conto);
    ftruncate($conto, 0);
    fwrite($conto, "$quanti $da");
    fflush($conto);
    $giusta = strlen($password) <= 1000 && hash_equals(IMPRONTA, hash_pbkdf2('sha512', $password, hex2bin(SALE), GIRI));
    $giusto = hash_equals(hash('sha256', UTENTE), hash('sha256', $utente));
    if (!$giusta || !$giusto) return 'Nome utente o password sbagliati.'; // senza dire quale dei due
    ftruncate($conto, 0);
    fclose($conto);
    foreach (glob(cartella('sessioni') . '/sess_*') ?: [] as $f) if (filemtime($f) < time() - DURATA) @unlink($f);
    if (!sessione(true) || !session_regenerate_id(true)) return 'Il server non riesce ad aprire una sessione.';
    $_SESSION = ['chi' => IMPRONTA, 'da' => time(), 'visto' => time(), 'gettone' => bin2hex(random_bytes(32))];
    return null;
}

// ---------- I file caricati ----------
// Ognuno ha un nome a caso e senza estensione, così il server non può mai eseguirlo; quello vero sta in una scheda accanto.

function schede(string $tipo): array {
    $trovate = [];
    foreach (glob(cartella('file') . "/*.$tipo") ?: [] as $f) {
        $s = json_decode((string) @file_get_contents($f), true);
        if (is_array($s)) $trovate[basename($f, ".$tipo")] = $s;
    }
    return $trovate;
}
function elenco(): array {
    $file = [];
    foreach (schede('scheda') as $id => $s) $file[] = ['id' => (string) $id, 'nome' => $s['nome'], 'grandezza' => $s['grandezza'], 'quando' => $s['quando']];
    usort($file, function ($a, $b) { return $b['quando'] <=> $a['quando'] ?: strcmp($a['nome'], $b['nome']); });
    return $file;
}
function occupato(): int {
    return array_sum(array_column(schede('scheda'), 'grandezza')) + array_sum(array_column(schede('attesa'), 'grandezza'));
}
function identita(string $id): string {
    if (!preg_match('/^[0-9a-f]{32}$/D', $id)) errore(404, 'Questo file non c\'è più.');
    return cartella('file') . "/$id";
}
/** Un nome mostrabile e scaricabile, qualunque cosa sia arrivata. */
function nomeBuono(string $nome): string {
    if (!preg_match('//u', $nome)) $nome = 'file';
    $nome = preg_replace('/[\x00-\x1f\x7f<>:"\/\\\\|?*\x{200e}\x{200f}\x{202a}-\x{202e}\x{2066}-\x{2069}]+/u', '-', $nome);
    $nome = trim($nome, " .");
    if (strlen($nome) > 180) {
        $fine = preg_match('/\.[a-z0-9]{1,10}$/i', $nome, $m) ? $m[0] : '';
        $nome = preg_replace('/[\x80-\xbf]*$|[\xc0-\xff][\x80-\xbf]*$/', '', substr($nome, 0, 180 - strlen($fine))) . $fine;
    }
    if ($nome === '') $nome = 'file';
    $presi = array_map('strtolower', array_column(schede('scheda'), 'nome'));
    $prova = $nome;
    for ($i = 2; in_array(strtolower($prova), $presi, true); $i++) $prova = preg_replace('/(\.[^.]*)?$/', " ($i)$1", $nome, 1);
    return $prova;
}
function finito(string $dove): void {
    $s = json_decode((string) file_get_contents("$dove.attesa"), true);
    $s['nome'] = nomeBuono($s['nome']);
    $s['quando'] = time();
    rename("$dove.parte", "$dove.dati");
    file_put_contents("$dove.scheda", json_encode($s));
    unlink("$dove.attesa");
}
function numero(string $v): int {
    if (preg_match('/^(\d+)\s*([kmg]?)/i', $v, $m) !== 1) return 0;
    return (int) $m[1] * ['' => 1, 'k' => 1024, 'm' => 1048576, 'g' => 1073741824][strtolower($m[2])];
}
function pezzo(): int {
    $massimo = numero((string) ini_get('post_max_size')) ?: 8388608;
    return max(65536, min(4194304, (int) ($massimo * 0.9)));
}
function stato(): array {
    return ['gettone' => $_SESSION['gettone'], 'sfoglia' => basename(SFOGLIA), 'file' => elenco(), 'occupato' => occupato(), 'spazio' => SPAZIO, 'pezzo' => pezzo()];
}

// ---------- La cartella che c'era già ----------
// Qui si legge soltanto. Ogni percorso si risolve davvero prima di usarlo, collegamenti compresi: fuori da SFOGLIA non si arriva.

function sotto(string $percorso, string $base): bool {
    $base = rtrim($base, '/\\');
    return $percorso === $base || strncmp($percorso, $base . DIRECTORY_SEPARATOR, strlen($base) + 1) === 0;
}
function radice(): string {
    if (SFOGLIA === '') errore(404, 'Questa cartella non c\'è.');
    // L'inizio del sito si ricava da dove sta questo file; dove non torna, lo dice il server.
    $web = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/')), '/');
    $qui = str_replace('\\', '/', __DIR__);
    $inizi = [substr($qui, -strlen($web) ?: strlen($qui)) === $web ? substr($qui, 0, strlen($qui) - strlen($web)) : '', rtrim((string) ($_SERVER['DOCUMENT_ROOT'] ?? ''), '/\\')];
    foreach ($inizi as $inizio) {
        $p = $inizio === '' ? false : @realpath($inizio . SFOGLIA);
        if ($p !== false && @is_dir($p)) return $p;
    }
    throw new RuntimeException('Non riesco ad aprire ' . SFOGLIA . ' sul server: controlla che il nome sia scritto uguale, maiuscole comprese. Se è giusto, è l\'hosting che non permette a PHP di leggerla.');
}
/** Un percorso viaggia in base64: sui server vecchi i nomi possono non essere in UTF-8. */
function chiave(string $percorso): string {
    return rtrim(strtr(base64_encode($percorso), '+/', '-_'), '=');
}
function daChiave(string $chiave): string {
    $p = base64_decode(strtr($chiave, '-_', '+/'), true);
    // Niente nomi che cominciano con un punto: né ".." né i file nascosti del server.
    if ($p === false || strpos($p, "\0") !== false || preg_match('#(^|[/\\\\])\.#', $p)) errore(404, 'Questa cartella o questo file non c\'è.');
    return trim($p, '/');
}
function percorsoVero(string $relativo): string {
    $base = radice();
    $p = @realpath($relativo === '' ? $base : "$base/$relativo");
    $chiusa = realpath(CARTELLA);
    if ($p === false || !sotto($p, $base) || ($chiusa !== false && sotto($p, $chiusa))) errore(404, 'Questa cartella o questo file non c\'è più.');
    return $p;
}
function leggibile(string $nome): string {
    if (preg_match('//u', $nome)) return $nome;
    return function_exists('mb_convert_encoding') ? mb_convert_encoding($nome, 'UTF-8', 'Windows-1252') : preg_replace('/[\x80-\xff]/', '_', $nome);
}
function sfoglia(string $relativo): array {
    $dove = percorsoVero($relativo);
    $nomi = is_dir($dove) ? @scandir($dove) : false;
    if ($nomi === false) errore(403, 'L\'hosting non permette a PHP di leggere questa cartella.');
    $base = radice();
    $chiusa = realpath(CARTELLA);
    $voci = [];
    foreach ($nomi as $n) {
        $n = (string) $n;
        if ($n[0] === '.') continue;
        $p = "$dove/$n";
        $vero = @is_link($p) ? @realpath($p) : $dove . DIRECTORY_SEPARATOR . $n;
        if ($vero === false || !sotto($vero, $base) || ($chiusa !== false && sotto($vero, $chiusa))) continue;
        $e = @is_dir($p);
        if (!$e && !@is_file($p)) continue;
        $voci[] = ['id' => chiave($relativo === '' ? $n : "$relativo/$n"), 'nome' => leggibile($n), 'cartella' => $e, 'grandezza' => $e ? 0 : (int) @filesize($p), 'quando' => (int) @filemtime($p)];
    }
    usort($voci, function ($a, $b) { return $b['cartella'] <=> $a['cartella'] ?: strnatcasecmp($a['nome'], $b['nome']); });
    $percorso = [['id' => '', 'nome' => basename(SFOGLIA)]];
    $fin = '';
    foreach ($relativo === '' ? [] : explode('/', $relativo) as $x) {
        $fin .= ($fin === '' ? '' : '/') . $x;
        $percorso[] = ['id' => chiave($fin), 'nome' => leggibile($x)];
    }
    return ['percorso' => $percorso, 'voci' => $voci];
}

/** Manda un file, anche a pezzi: ne hanno bisogno i video, e i file grandi per riprendere da dove si erano interrotti. */
function manda(string $file, string $tipo, string $nome, bool $scarica): void {
    session_write_close(); // intanto si può fare altro
    $f = @fopen($file, 'rb');
    if (!$f) errore(404, 'Questo file non c\'è più.');
    $com = fstat($f);
    $lungo = (int) $com['size'];
    $segno = '"' . dechex($lungo) . '-' . dechex((int) $com['mtime']) . '"';
    header("ETag: $segno");
    header('Last-Modified: ' . gmdate('D, d M Y H:i:s', (int) $com['mtime']) . ' GMT');
    // Si riprende solo se il file è ancora quello di prima.
    $stesso = in_array($_SERVER['HTTP_IF_RANGE'] ?? $segno, [$segno, gmdate('D, d M Y H:i:s', (int) $com['mtime']) . ' GMT'], true);
    $da = 0;
    $a = $lungo - 1;
    if ($stesso && preg_match('/^bytes=(\d*)-(\d*)$/D', $_SERVER['HTTP_RANGE'] ?? '', $m) && $m[1] . $m[2] !== '') {
        if ($m[1] === '') $da = max(0, $lungo - (int) $m[2]);
        else { $da = (int) $m[1]; if ($m[2] !== '') $a = min($a, (int) $m[2]); }
        if ($da > $a) { http_response_code(416); header("Content-Range: bytes */$lungo"); exit; }
        http_response_code(206);
        header("Content-Range: bytes $da-$a/$lungo");
    }
    while (ob_get_level()) ob_end_clean();
    @ini_set('zlib.output_compression', '0');
    @set_time_limit(0);
    header("Content-Type: $tipo");
    header('Accept-Ranges: bytes');
    header('X-Accel-Buffering: no'); // i file grandi passano, senza fermarsi sul disco del server
    header('Content-Length: ' . ($a - $da + 1));
    if ($scarica) header("Content-Security-Policy: sandbox; default-src 'none'");
    header('Content-Disposition: ' . ($scarica ? 'attachment' : 'inline') . '; filename="' . preg_replace('/[^\x20-\x7e]|["\\\\%]/', '_', $nome) . "\"; filename*=UTF-8''" . rawurlencode($nome));
    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'HEAD') exit;
    fseek($f, $da);
    for ($resta = $a - $da + 1; $resta > 0 && !feof($f) && !connection_aborted(); $resta -= strlen($b)) {
        $b = (string) fread($f, min(262144, $resta));
        echo $b;
        flush();
    }
    exit;
}

/** La pagina che chiede la password, per chi apre direttamente una pagina riservata. */
function chiedi(?string $guaio): void {
    http_response_code($guaio === null ? 401 : 403);
    header('Content-Type: text/html; charset=utf-8');
    $guaio = htmlspecialchars((string) $guaio);
    $modulo = <<<HTML
    <label>Nome utente <input name="utente" autocomplete="username" autocapitalize="none" required autofocus></label>
    <label>Password <input name="password" type="password" autocomplete="current-password" required></label>
    <button>Entra</button>
    <p role="alert">$guaio</p>
HTML;
    if (!sicura()) { // senza https la password viaggerebbe in chiaro: non la si chiede nemmeno
        $qui = 'https://' . htmlspecialchars(preg_replace('/[^\w.:\[\]-]/', '', $_SERVER['HTTP_HOST'] ?? '') . ($_SERVER['SCRIPT_NAME'] ?? '/'));
        $modulo = "    <p>Quest'area si apre solo con un collegamento protetto.</p>\n    <a href=\"$qui\">Apri con https</a>";
    }
    echo <<<HTML
<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width">
  <meta name="robots" content="noindex">
  <title>Area riservata</title>
  <style>
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; font: 17px/1.4 system-ui, sans-serif; color: #1d2526; background: #f3f4f4; }
    form { display: grid; gap: 14px; box-sizing: border-box; width: min(360px, 92vw); padding: 28px; background: #ffffff; border: 1px solid #c6cccd; border-radius: 8px; }
    h1 { margin: 0; font-size: 24px; }
    label { display: grid; gap: 4px; }
    input { font: inherit; padding: 9px 11px; border: 1px solid #8a9596; border-radius: 5px; }
    button { font: inherit; font-weight: 700; padding: 11px; border: 0; border-radius: 5px; color: #ffffff; background: #1d2526; cursor: pointer; }
    p { margin: 0; color: #a3261c; }
  </style>
</head>
<body>
  <form method="post">
    <h1>Area riservata</h1>
$modulo
  </form>
</body>
</html>
HTML;
    exit;
}

// ---------- Le richieste ----------

header('Cache-Control: private, no-store');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: SAMEORIGIN');
header('Referrer-Policy: same-origin');
header('X-Robots-Tag: noindex');
if (PHP_VERSION_ID < 70300) errore(500, 'L\'area riservata ha bisogno di PHP 7.3 o più recente: di solito si cambia dal pannello dell\'hosting.');
@ini_set('display_errors', '0');

$metodo = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$posta = $metodo === 'POST';
// Un altro sito non può far partire richieste a nome di chi è entrato.
if ($posta && isset($_SERVER['HTTP_ORIGIN']) && preg_replace('#^https?://#', '', $_SERVER['HTTP_ORIGIN']) !== ($_SERVER['HTTP_HOST'] ?? '')) errore(403, 'Richiesta rifiutata.');

try {
    if (defined('PAGINA_RISERVATA')) {
        if ($posta && isset($_POST['password'])) {
            $guaio = entra(campo('utente', $_POST), campo('password', $_POST));
            if ($guaio !== null) chiedi($guaio);
            header('Location: ' . basename($_SERVER['SCRIPT_NAME']), true, 303);
            exit;
        }
        if (!dentro()) chiedi(null);
        session_write_close();
        header('Content-Type: text/html; charset=utf-8');
        readfile(CARTELLA . '/' . PAGINA_RISERVATA);
        exit;
    }

    // Un'immagine, un video o un documento di una pagina riservata.
    if (!$posta && isset($_GET['f'])) {
        $f = campo('f', $_GET);
        if (!dentro()) errore(401, 'Prima devi entrare.');
        if (!preg_match('/^[a-z0-9][a-z0-9-]*(\.[a-z0-9-]+)+$/D', $f) || !is_file(CARTELLA . "/$f")) errore(404, 'Questo file non c\'è.');
        $tipi = ['css' => 'text/css; charset=utf-8', 'png' => 'image/png', 'jpg' => 'image/jpeg', 'gif' => 'image/gif', 'webp' => 'image/webp', 'svg' => 'image/svg+xml',
            'mp4' => 'video/mp4', 'webm' => 'video/webm', 'mov' => 'video/quicktime', 'mp3' => 'audio/mpeg', 'm4a' => 'audio/mp4', 'ogg' => 'audio/ogg', 'wav' => 'audio/wav', 'pdf' => 'application/pdf', 'txt' => 'text/plain; charset=utf-8'];
        manda(CARTELLA . "/$f", $tipi[pathinfo($f, PATHINFO_EXTENSION)] ?? 'application/octet-stream', preg_replace('/^(immagini|media)\./', '', $f), false);
    }
    if (!$posta && isset($_GET['scarica'])) {
        if (!dentro()) errore(401, 'Prima devi entrare.');
        $dove = identita(campo('scarica', $_GET));
        $s = json_decode((string) @file_get_contents("$dove.scheda"), true);
        if (!is_array($s)) errore(404, 'Questo file non c\'è più.');
        manda("$dove.dati", 'application/octet-stream', $s['nome'], true);
    }

    if (!$posta && isset($_GET['prendi'])) {
        if (!dentro()) errore(401, 'Prima devi entrare.');
        $dove = percorsoVero(daChiave(campo('prendi', $_GET)));
        if (!is_file($dove)) errore(404, 'Questo file non c\'è più.');
        manda($dove, 'application/octet-stream', leggibile(basename($dove)), true);
    }

    $fai = campo('fai', $_GET);
    if (!$posta && $fai === 'cartella') {
        if (!dentro()) errore(401, 'Sei rimasto fermo a lungo: entra di nuovo.');
        session_write_close();
        bene(sfoglia(daChiave(campo('dove', $_GET))));
    }
    if (!$posta) {
        if ($fai !== 'stato') { header('Location: ./'); exit; }
        if (!sicura()) errore(403, 'L\'area riservata funziona solo con https: apri il sito con https:// davanti.');
        bene(dentro() ? stato() : ['fuori' => true]);
    }
    if ($fai === 'entra') {
        $guaio = entra(campo('utente', $_POST), campo('password', $_POST));
        if ($guaio !== null) errore(403, $guaio);
        bene(stato());
    }
    if (!dentro()) errore(401, 'Sei rimasto fermo a lungo: entra di nuovo.');
    if (!hash_equals($_SESSION['gettone'], $_SERVER['HTTP_X_GETTONE'] ?? '')) errore(403, 'Richiesta rifiutata.');
    switch ($fai) {
        case 'esci':
            esci();
            bene();
        case 'elimina':
            $dove = identita(campo('id', $_POST));
            foreach (['scheda', 'attesa', 'parte', 'dati'] as $x) if (is_file("$dove.$x")) unlink("$dove.$x");
            bene(stato());
        case 'inizio':
            // I caricamenti lasciati a metà non occupano spazio per sempre.
            foreach (glob(cartella('file') . '/*.attesa') ?: [] as $f) {
                $p = substr($f, 0, -7) . '.parte';
                if (filemtime(is_file($p) ? $p : $f) < time() - 86400) { @unlink($p); @unlink($f); }
            }
            $grandezza = campo('grandezza', $_POST);
            if (!preg_match('/^\d{1,15}$/D', $grandezza)) errore(400, 'Manca la grandezza del file.');
            $liberi = SPAZIO - occupato();
            $disco = function_exists('disk_free_space') ? @disk_free_space(CARTELLA) : false;
            if ((int) $grandezza > $liberi) errore(413, 'Non c\'è abbastanza spazio: restano ' . max(0, (int) floor($liberi / 1000000)) . ' MB.');
            if (is_float($disco) && (int) $grandezza > $disco) errore(413, 'Il disco del server è pieno.');
            $id = bin2hex(random_bytes(16));
            $dove = identita($id);
            if (file_put_contents("$dove.attesa", json_encode(['nome' => campo('nome', $_POST), 'grandezza' => (int) $grandezza], JSON_INVALID_UTF8_SUBSTITUTE)) === false || !touch("$dove.parte")) errore(507, 'Il server non riesce a scrivere il file.');
            chmod("$dove.parte", 0600);
            if ((int) $grandezza === 0) { finito($dove); bene(stato()); }
            bene(['id' => $id]);
        case 'pezzo':
            session_write_close();
            @set_time_limit(0);
            $dove = identita(campo('id', $_GET));
            $s = json_decode((string) @file_get_contents("$dove.attesa"), true);
            $f = is_array($s) ? @fopen("$dove.parte", 'r+b') : false;
            if (!$f || !flock($f, LOCK_EX)) errore(404, 'Questo caricamento è stato interrotto: ricomincia.');
            $qui = (int) fstat($f)['size'];
            if ((string) $qui !== campo('da', $_GET)) errore(409, 'Pezzo fuori posto.', ['qui' => $qui]);
            fseek($f, $qui);
            $entra = fopen('php://input', 'rb');
            $resta = $s['grandezza'] - $qui;
            $scritti = 0;
            while (!feof($entra)) {
                $b = (string) fread($entra, 65536);
                if ($b === '') continue;
                if (strlen($b) > $resta - $scritti || fwrite($f, $b) !== strlen($b)) {
                    ftruncate($f, $qui);
                    errore(strlen($b) > $resta - $scritti ? 400 : 507, strlen($b) > $resta - $scritti ? 'Il file è cambiato durante il caricamento.' : 'Il disco del server è pieno.');
                }
                $scritti += strlen($b);
            }
            if ($scritti !== (int) ($_SERVER['CONTENT_LENGTH'] ?? $scritti)) { ftruncate($f, $qui); errore(400, 'Pezzo arrivato a metà.', ['qui' => $qui]); }
            fflush($f);
            if ($scritti === $resta) finito($dove);
            fclose($f);
            bene(['qui' => $qui + $scritti, 'finito' => $scritti === $resta]);
    }
    errore(400, 'Richiesta sconosciuta.');
} catch (Throwable $e) {
    $testo = $e instanceof RuntimeException ? $e->getMessage() : 'Il server ha avuto un problema.';
    if (defined('PAGINA_RISERVATA')) chiedi($testo);
    errore(500, $testo);
}
`;
