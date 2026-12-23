"""Ajoute des répliques à assets/son.json sans refaire toute la banque (même traitement que banque.py).
Usage : python3 son/ajoute_voix.py <dossier des wav> <liste.json : [[clé, homme, texte], …]>
Les répliques ajoutées sont aussi notées dans son/repliques.json, pour qu'un prochain banque.py les garde."""
import sys, json, os, subprocess, base64, tempfile, numpy as np
ICI = os.path.dirname(os.path.abspath(__file__)); V, LISTE = sys.argv[1:3]; SR = 48000
def lire(f, filtre):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', filtre, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True); return np.frombuffer(r.stdout, '<f4').copy()
def ecrit(a, f, *o): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', *o, f], input=np.clip(a, -1, 1).astype('<f4').tobytes(), check=True)
def mp3(a, debit, sr):
    with tempfile.TemporaryDirectory() as d: f = d + '/a.mp3'; ecrit(a, f, '-ar', str(sr), '-b:a', debit, '-map_metadata', '-1'); return base64.b64encode(open(f, 'rb').read()).decode()
def rms(a, pas): n = int(SR * pas); m = len(a) // n; return np.sqrt((a[:m * n].reshape(m, n) ** 2).mean(1) + 1e-12)
def bords(a, avant, apres):
    n, m = int(avant * SR), int(apres * SR); a = a.copy(); a[:n] *= np.linspace(0, 1, n); a[-m:] *= np.linspace(1, 0, m); return a
def force(a, db): e = rms(a, .05); return a * 10 ** (db / 20) / np.sqrt((e[e > e.max() * .1] ** 2).mean())
B = json.load(open(ICI + '/../assets/son.json')); R = json.load(open(ICI + '/repliques.json')); connus = {r[0] for r in R}
for cle, qui, texte in json.load(open(LISTE)):
    f = f'{V}/{cle}.wav'
    if not os.path.exists(f): print('manque', cle); continue
    a = lire(f, 'highpass=f=80,afftdn=nr=9:nf=-48:tn=1'); e = rms(a, .02); on = np.where(e > e.max() * .045)[0]; a = a[max(0, on[0] * 960 - 1900):on[-1] * 960 + 5200]
    a = force(a, -19.5); a = np.tanh(a) if np.abs(a).max() > .9 else a; a = bords(a, .01, .06)
    n = rms(a, .04); n = np.clip(n / np.percentile(n, 92), 0, 1) ** .7
    B['voix'][texte] = [round(len(a) / SR, 2), ''.join(str(int(x * 9.99)) for x in np.minimum(n, .99)), mp3(a, '48k', 24000)]
    if cle not in connus: R.append([cle, qui, texte, .5])
json.dump(B, open(ICI + '/../assets/son.json', 'w'), ensure_ascii=False, separators=(',', ':'))
json.dump(R, open(ICI + '/repliques.json', 'w'), ensure_ascii=False, indent=1)
print(len(B['voix']), 'voix')
