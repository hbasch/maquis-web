"""Le tic et le tac de la comtoise de la ferme, ajoutés à assets/son.json (tictac1, tictac2).
Aucun enregistrement : l'ancre qui tombe sur une dent d'acier (deux chocs, le second plus faible), entendue à travers une caisse de sapin d'un mètre et demi, puis un reste de pièce.
Usage : python3 son/horloge.py"""
import json, os, subprocess, base64, tempfile, numpy as np
ICI = os.path.dirname(os.path.abspath(__file__)); SR = 48000; h = np.random.default_rng(7)
def mp3(a):
    with tempfile.TemporaryDirectory() as d:
        f = d + '/a.mp3'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-ar', '32000', '-b:a', '48k', '-map_metadata', '-1', f], input=np.clip(a, -1, 1).astype('<f4').tobytes(), check=True); return base64.b64encode(open(f, 'rb').read()).decode()
def passe(a, bas, haut): F = np.fft.rfft(a); q = np.fft.rfftfreq(len(a), 1 / SR); F *= 1 / (1 + (bas / np.maximum(q, 1)) ** 4) ** .5 / (1 + (q / haut) ** 4) ** .5; return np.fft.irfft(F, len(a))
def choc(t, t0, k, acier, caisse): # acier, caisse : (fréquence, durée, force)
    u = t - t0; m = u >= 0; u = np.where(m, u, 0); return m * sum(g * np.exp(-u / d) * np.sin(2 * np.pi * f * k * u) for f, d, g in acier + caisse)
def coup(k, clair): # k : hauteur ; clair : la part de l'acier
    t = np.arange(int(.36 * SR)) / SR; acier = [(3150, .0035, .55 * clair), (4720, .0022, .34 * clair), (1960, .006, .42 * clair)]; caisse = [(176, .042, .50), (298, .034, .62), (467, .024, .55), (812, .014, .46), (1240, .009, .34)]
    a = choc(t, .004, k, acier, caisse) + .38 * choc(t, .019, k * 1.06, acier, caisse); b = passe(h.normal(size=len(t)), 1500, 7000); a += .30 * clair * b / np.abs(b).max() * np.exp(-np.maximum(t - .004, 0) / .0016) * (t >= .004)
    r = passe(h.normal(size=len(t)), 260, 2600); a += .045 * r / np.abs(r).max() * np.exp(-t / .075) * np.clip((t - .012) / .02, 0, 1); a[-2400:] *= np.linspace(1, 0, 2400); return a * .5 / np.abs(a).max()
f = ICI + '/../assets/son.json'; B = json.load(open(f))
for n, k, c in (('tictac1', 1.0, 1.0), ('tictac2', .87, .72)): B['sons'][n] = mp3(coup(k, c)); print(n, len(B['sons'][n]), 'signes')
json.dump(B, open(f, 'w'), ensure_ascii=False, separators=(',', ':'))
