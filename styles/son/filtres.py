"""Voix entendues à travers quelque chose : les gendarmes derrière la porte de la cuisine, et la radio de Londres.
Usage : python3 son/filtres.py <dossier des prises> <dossier de sortie>
Prises attendues : ge_01, ge_02, ge_03 (gendarmes) ; ra_01, ra_02, ra_03 (radio). Sortie : les mêmes gendarmes, étouffés, et radio.wav d'un seul tenant."""
import sys, os, subprocess, numpy as np
V, S = sys.argv[1:3]; SR = 48000; os.makedirs(S, exist_ok=True); g = np.random.default_rng(1943)
def lire(f, filtre='anull'):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', filtre, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True); return np.frombuffer(r.stdout, '<f4').copy()
def passe(a, filtre):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', filtre, '-f', 'f32le', '-'], input=a.astype('<f4').tobytes(), capture_output=True, check=True); return np.frombuffer(r.stdout, '<f4').copy()
def ecrit(a, f): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', f], input=np.clip(a, -1, 1).astype('<f4').tobytes(), check=True)
def rms(a, pas=.02): n = int(SR * pas); m = len(a) // n; return np.sqrt((a[:m * n].reshape(m, n) ** 2).mean(1) + 1e-12)
def serre(a, trou=.42, bord=.05):
    """Coupe les bords muets, et ramène à « trou » secondes les silences plus longs."""
    e = rms(a); on = e > e.max() * .05; i = np.where(on)[0]; a = a[max(0, i[0] * 960 - int(bord * SR)):i[-1] * 960 + int((bord + .08) * SR)]; e = rms(a); on = e > e.max() * .05; garde = np.ones(len(a), bool); n = 0
    for k in range(len(on) + 1):
        if k < len(on) and not on[k]: n += 1; continue
        if n * .02 > trou: d = (k - n) * 960 + int(trou / 2 * SR); garde[d:k * 960 - int(trou / 2 * SR)] = False
        n = 0
    return a[garde]
def niveau(a, db): e = rms(a, .05); return a * 10 ** (db / 20) / np.sqrt((e[e > e.max() * .1] ** 2).mean())
propre = 'highpass=f=80,afftdn=nr=9:nf=-48:tn=1'

# la porte : le bois ne laisse passer que le grave ; un peu d'aigu fuit par les fentes, et la cour répond
for c in ('ge_01', 'ge_02', 'ge_03'):
    a = np.concatenate([niveau(serre(lire(f'{V}/{c}.wav', propre)), -19), np.zeros(int(.35 * SR), 'f4')])
    b = passe(a, 'lowpass=f=950,lowpass=f=1500,equalizer=f=280:t=q:w=1:g=5') + .11 * passe(a, 'highpass=f=1600,lowpass=f=5200')
    ecrit(niveau(passe(b, 'aecho=.9:.7:29|53|97:.20|.13|.07'), -18.5), f'{S}/{c}.wav'); print(c, round(len(b) / SR, 2))

# la radio : on cherche la station, puis la voix dans une bande étroite, qui va et vient, sous le brouillage allemand
v = [niveau(serre(lire(f'{V}/ra_0{i}.wav', propre)), -18) for i in (1, 2, 3)]; vide = lambda s: np.zeros(int(s * SR), 'f4')
v = np.concatenate([vide(1.5), v[0], vide(.55), v[1], vide(.7), v[2], vide(1.3)]); n = len(v); t = np.arange(n) / SR
v = np.tanh(passe(v, 'highpass=f=330,lowpass=f=2700,lowpass=f=3300,acompressor=threshold=-26dB:ratio=5:attack=4:release=90:makeup=6') * 2.1) * .5
r = lambda: (lambda x: x / x.std())(passe(g.standard_normal(n).astype('f4') * .2, 'highpass=f=300,lowpass=f=2600'))
lent = lambda f: np.interp(t, np.arange(0, t[-1] + 2 / f, 1 / f), g.random(int(t[-1] * f) + 3)) # une variation lente, de 0 à 1
v = v * (.72 + .28 * lent(.8)); tri = 2 * np.abs((t * 4.6) % 1 - .5) # le brouillage : une plainte qui monte et descend sans arrêt
br = np.sin(2 * np.pi * np.cumsum(560 + 420 * tri) / SR) * (.5 + .5 * lent(.6)); br += .4 * np.sin(2 * np.pi * np.cumsum(1180 - 300 * tri) / SR)
ac = np.clip(1 - t / 1.35, 0, 1); siffle = np.sin(2 * np.pi * np.cumsum(180 + 2600 * np.abs(np.interp(t, [0, .35, .8, 1.35], [1, .15, .55, 0]))) / SR) * np.where(t < 1.35, .085 * ac ** .35, 0)
x = v + .012 * br * (.35 + .65 * np.clip(t / 2, 0, 1)) + r() * (.010 + .034 * ac + .006 * lent(1.3)) + siffle
f = np.clip(t / .12, 0, 1) * np.clip((t[-1] - t) / .9, 0, 1); ecrit(niveau(passe((x * f).astype('f4'), 'highpass=f=250,lowpass=f=3400'), -22), f'{S}/radio.wav'); print('radio', round(n / SR, 2))
e = rms(v, .1); on = e > e.max() * .12; print('parole :', [round(i * .1, 1) for i in range(1, len(on)) if on[i] and not on[max(0, i - 4):i].any()])
