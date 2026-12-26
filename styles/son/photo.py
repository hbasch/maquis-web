"""Deux sons fabriqués ici pour la pellicule de Paulo (jeu/photo.js, jeu/pages.js), ajoutés à assets/son.json sans refaire toute la banque.
« troupeau » : les clochettes de fer d'un petit troupeau qui passe ; « declic » : l'obturateur d'un appareil pliant, armé puis lâché au 1/25.
Usage : python3 son/photo.py [dossier où écrire aussi les wav, pour écouter]"""
import sys, os, json, base64, subprocess, tempfile, numpy as np
ICI, SR, H = os.path.dirname(os.path.abspath(__file__)), 48000, np.random.default_rng(43)

def coup(f0, force, tau=.26):
    """Un battant sur une clochette de tôle : des partiels qui ne tombent pas juste, les aigus s'éteignent d'abord."""
    t = np.arange(int(SR * tau * 5)) / SR; a = np.zeros_like(t)
    for k, (r, g) in enumerate([(1, 1), (1.47, .62), (2.09, .55), (2.56, .34), (3.39, .26), (4.62, .13)]):
        a += g * np.exp(-t / (tau / r ** .75)) * np.sin(2 * np.pi * f0 * r * (1 + .002 * (k % 2)) * t + H.uniform(0, 6.28))
    n = int(.003 * SR); a[:n] += H.normal(0, .5, n) * np.linspace(1, 0, n); a[:24] *= np.linspace(0, 1, 24); return a * force

def troupeau(duree=7.2):
    a = np.zeros(int(SR * (duree + 1.6)))
    for i in range(7):  # sept bêtes ; chacune a sa note, son pas, et passe à son heure
        f0, pas, t, mid = H.uniform(560, 1500), H.uniform(.42, .66), H.uniform(0, .8), duree * H.uniform(.35, .65)
        while t < duree:
            pres = np.exp(-((t - mid) / (duree * .34)) ** 2) * H.uniform(.35, 1)
            if H.random() < .72:
                for d, g in [(0, 1)] + ([(H.uniform(.09, .15), .55)] if H.random() < .45 else []):
                    c, k = coup(f0 * H.uniform(.996, 1.004), pres * g * .16, H.uniform(.20, .32)), int((t + d) * SR); m = min(len(c), len(a) - k); a[k:k + m] += c[:m]
            t += pas * H.uniform(.7, 1.45)
    n = int(SR * 1.1); r = H.normal(0, 1, n) * np.exp(-np.arange(n) / SR / .24); r[:int(.012 * SR)] = 0; F = 2 ** 20  # un peu d'écho des arbres
    e = np.fft.irfft(np.fft.rfft(a, F) * np.fft.rfft(r, F), F)[:len(a)]; e *= .30 * np.abs(a).max() / np.abs(e).max(); return a + e

def declic():
    a = np.zeros(int(SR * .30)); t = np.arange(len(a)) / SR
    for d, g in [(0, .50), (.022, 1), (.064, .72)]:  # le levier, l'ouverture, la fermeture
        u = np.clip(t - d, 0, None); la = t >= d
        for f, q, k in [(410, .010, .35), (1850, .005, .7), (3300, .0042, 1), (5400, .003, .7), (7900, .0022, .4)]: a += la * g * k * np.exp(-u / q) * np.sin(2 * np.pi * f * u)
        a += la * g * .8 * np.exp(-u / .0011) * H.normal(0, 1, len(a))
    return a + .02 * np.exp(-t / .07) * np.sin(2 * np.pi * 2900 * t) * (t > .064)

def bords(a, avant, apres): n, m = max(1, int(avant * SR)), int(apres * SR); a = a.copy(); a[:n] *= np.linspace(0, 1, n); a[-m:] *= np.linspace(1, 0, m); return a
def mp3(a, debit, sr, wav=None):
    brut = np.clip(a, -1, 1).astype('<f4').tobytes(); E = ['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-']
    if wav: subprocess.run(E + [wav], input=brut, check=True)
    with tempfile.TemporaryDirectory() as d: f = d + '/a.mp3'; subprocess.run(E + ['-ar', str(sr), '-b:a', debit, '-map_metadata', '-1', f], input=brut, check=True); return base64.b64encode(open(f, 'rb').read()).decode()

p = ICI + '/../assets/son.json'; B = json.load(open(p)); S = B['sons']; D = sys.argv[1] if len(sys.argv) > 1 else None
for k, a, v in [('troupeau', bords(troupeau(), .35, 1.4), .42), ('declic', bords(declic(), .0002, .08), .75)]:
    S[k] = mp3(a * v / np.abs(a).max(), '56k', 32000, D and f'{D}/{k}.wav'); print(k, f'{len(a) / SR:.2f} s', len(S[k]) // 1000, 'ko')
json.dump(B, open(p, 'w'), ensure_ascii=False, separators=(',', ':')); print(len(S), 'sons')
