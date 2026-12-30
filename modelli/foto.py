# Le "fotografie" del modello Portfolio: paesaggi inventati, calcolati qui e quindi liberi da diritti.
import numpy as np
from PIL import Image, ImageFilter
import sys
W, A = 1500, 1000
def liscio(n, passo, r):
    p = r.random(n // passo + 3); x = np.arange(n) / passo; i = x.astype(int); f = x - i; f = f * f * (3 - 2 * f)
    return p[i] * (1 - f) + p[i + 1] * f
def crinale(r, w, ampiezza, passo):
    return sum(liscio(w, max(2, passo >> k), r) * ampiezza / 1.9 ** k for k in range(8))
def nube(r, w, a, passo):
    t = np.zeros((a, w))
    for k in range(6):
        s = max(2, passo >> k); g = r.random((a // s + 3, w // s + 3)).astype(np.float32)
        t += np.asarray(Image.fromarray(g).resize((g.shape[1] * s, g.shape[0] * s), 3))[:a, :w] / 1.9 ** k
    return (t - t.min()) / np.ptp(t)
c = lambda *h: np.array([[int(x[i:i + 2], 16) / 255 for i in (0, 2, 4)] for x in h])
def cielo(w, a, colori, curva=1):
    y = np.linspace(0, 1, a) ** curva * (len(colori) - 1); i = np.minimum(y.astype(int), len(colori) - 2); f = (y - i)[:, None]
    return np.repeat((colori[i] * (1 - f) + colori[i + 1] * f)[:, None], w, 1)
def finisci(t, r, nome, grana=0.03, velo=0.35):
    a, w = t.shape[:2]; y, x = np.mgrid[-1:1:a * 1j, -1:1:w * 1j]
    t = t * (1 - velo * np.clip((x * x + y * y) / 2, 0, 1) ** 1.5)[..., None] + r.normal(0, grana, (a, w, 1))
    Image.fromarray((np.clip(t, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6)).save(f"modelli/immagini/{nome}.jpg", quality=80, optimize=True, progressive=True)
def sole(t, x, y, raggio, colore, forza, alone):
    a, w = t.shape[:2]; Y, X = np.mgrid[:a, :w]; d = np.hypot(X - x * w, Y - y * a)
    m = np.clip((raggio - d) / 2 + 0.5, 0, 1) * forza + np.exp(-d / alone) * 0.45
    return t + (colore - t) * np.clip(m, 0, 1)[..., None]
def monti(nome, seme, w, a, colori, lontano, vicino, strati, s=None, inizio=0.35):
    r = np.random.default_rng(seme); t = cielo(w, a, colori) + (nube(r, w, a, 400)[..., None] - 0.5) * 0.09
    if s: t = sole(t, *s)
    Y = np.arange(a)[:, None]
    for i in range(strati):
        k = i / (strati - 1); alto = a * (inizio + (0.97 - inizio) * k ** 1.15) - crinale(r, w, a * (0.16 + 0.1 * k), 420 - int(170 * k)) + a * 0.1
        m = np.clip(Y - alto, 0, 1)[..., None]; giu = np.clip((Y - alto) / (a * 0.3), 0, 1)[..., None]
        base = lontano * (1 - k) + vicino * k; nebbia = base + (lontano - base) * 0.55 * giu * (1 - k * 0.7)
        t = t * (1 - m) + nebbia * m
    finisci(t, r, nome)
def dune(nome, seme, w, a, colori, luce, ombra):
    r = np.random.default_rng(seme); t = cielo(w, a, colori); Y = np.arange(a)[:, None]; X = np.arange(w)
    for i in range(6):
        k = i / 5; cr = a * (0.42 + 0.5 * k) - liscio(w, int(520 - 150 * k), r) * a * 0.26; m = np.clip(Y - cr, 0, 1)[..., None]
        pend = np.gradient(cr); g = np.convolve(pend, np.ones(41) / 41, "same"); l = np.clip(0.5 + g * 1.5, 0, 1)
        onde = 0.05 * np.sin((Y - cr) / (4 + 5 * k) + np.sin(X / 90) * 2 + X / 60) * np.clip((Y - cr) / 60, 0, 1)
        lum = np.clip(l[None] * np.exp(-(Y - cr) / (a * 0.22)) + 0.3 * l[None] + onde, 0, 1)[..., None]
        t = t * (1 - m) + (ombra * (1 - lum) + luce * lum) * m
    finisci(t, r, nome, 0.035)
def mare(nome, seme, w, a, colori, acqua, s, riflesso):
    r = np.random.default_rng(seme); o = int(a * 0.56); t = cielo(w, a, colori, 0.8) + (nube(r, w, a, 500)[..., None] - 0.5) * 0.13; t = sole(t, *s); Y = np.arange(a - o)[:, None]; X = np.arange(w)[None]
    n = np.zeros((a - o, w))
    for p in range(1, 26): n += np.sin(X / (6 + 9 * r.random()) / (0.25 + Y / 260) * (0.3 + r.random()) + r.random() * 9 + (Y * 1.0) ** 0.72 * (0.6 + 2 * r.random())) / 25
    d = np.exp(-((X - s[0] * w) / (40 + Y * 0.55)) ** 2); b = np.clip(0.5 + n * 2.2, 0, 1)
    sotto = acqua[0] * (1 - Y[..., None] / (a - o)) + acqua[1] * (Y[..., None] / (a - o)); sotto = np.broadcast_to(sotto, (a - o, w, 3)) * (0.75 + 0.5 * b[..., None])
    t[o:] = sotto + (riflesso - sotto) * np.clip(d * (b > 0.55) * 0.95 + d * 0.25, 0, 1)[..., None]
    finisci(t, r, nome)
def citta(nome, seme, w, a):
    r = np.random.default_rng(seme); t = cielo(w, a, c("0b1026", "27305a", "a8607a", "f0a36b"), 1.2); 
    for i in range(4):
        k = i / 3; col = c("6d4b69")[0] * (1 - k) + c("090b16")[0] * k; x = -20
        while x < w:
            l = int(r.integers(50, 130) * (0.6 + 0.7 * k)); h = int(a * (0.25 + 0.42 * r.random()) * (1 - 0.32 * k)); y = a - h; t[y:, max(0, x):x + l] = col
            if k > 0.3:
                p = int(9 + 8 * k)
                for yy in range(y + 12, a - 6, p + 6):
                    for xx in range(x + 8, x + l - p, p + 2):
                        if xx > 0 and r.random() < 0.26: t[yy:yy + p - 3, xx:xx + p - 6] = c("ffd58a", "ffefc4", "9fc3e8")[r.choice(3, p=[.6, .3, .1])] * (0.55 + 0.45 * r.random())
            x += l + int(r.integers(-4, 14))
    alone = np.asarray(Image.fromarray((np.clip(t, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(14))) / 255
    finisci(np.clip(t * 0.85 + alone * 0.35, 0, 1), r, nome)
def notte(nome, seme, w, a):
    r = np.random.default_rng(seme); t = cielo(w, a, c("050914", "101c3a", "27406a", "5c7a8c")); n = nube(r, w, a, 380); y, x = np.mgrid[0:a, 0:w]; f = np.exp(-(((x - w * .25) * .55 - (y - a * .2)) / 210) ** 2)
    t += (f * n ** 1.6)[..., None] * c("8fa5d8")[0] * 0.75; q = r.random((a, w)); st = np.where(q > 0.9988, r.random((a, w)) ** 2.2, 0) + np.where((q > .996) & (q < .9965), f * .5, 0)
    st = np.asarray(Image.fromarray((st * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.8))) / 255; t += st[..., None] * 1.5
    cr = a * .97 - crinale(r, w, a * .11, 380); m = np.clip(y - cr, 0, 1)[..., None]; t = t * (1 - m) + c("04070d")[0] * m; finisci(t, r, nome, .02)
monti("foto-nebbia", 4, W, A, c("8fa3b5", "d9dcd8", "f1e6d6"), c("b9c3c8")[0], c("16222a")[0], 7)
monti("foto-alba", 21, W, A, c("39446b", "c9798a", "ffc48c"), c("dd9a8c")[0], c("1b1830")[0], 6, (0.66, 0.42, 34, c("fff1cf")[0], 1, 170))
monti("foto-valle", 33, 1000, 1400, c("5f7f8c", "a9c0bd", "e8e6d0"), c("9fb8b0")[0], c("10241f")[0], 8, None, 0.3)
monti("foto-blu", 52, 1000, 1300, c("101a3a", "33508c", "9db8dc"), c("6d8fc4")[0], c("070c1c")[0], 6, (0.32, 0.2, 26, c("f4f3e6")[0], 1, 90), 0.42)
dune("foto-dune", 8, W, A, c("4b7fa8", "a9cbd6", "f3e3c9"), c("f0b06a")[0], c("5a2a1c")[0])
dune("foto-sabbia", 19, 1000, 1300, c("d8c7b3", "f0e2cf"), c("ecc9a0")[0], c("6b4636")[0])
mare("foto-mare", 5, W, A, c("2b3a5c", "b06a74", "ffb37a"), c("8a5a68", "10182c"), (0.4, 0.5, 40, c("fff0c8")[0], 1, 150), c("ffe0a8")[0])
mare("foto-inverno", 11, W, A, c("7f929c", "c5cfd1", "e9e9e2"), c("8fa0a5", "26343b"), (0.7, 0.3, 24, c("ffffff")[0], .8, 220), c("f4f6f2")[0])
citta("foto-citta", 7, W, A)
notte("foto-notte", 3, 1000, 1300)
