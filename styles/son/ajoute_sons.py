"""Ajoute ou retire des sons d'animaux, et le vent, dans assets/son.json sans refaire toute la banque (même traitement que banque.py).
Usage : python3 son/ajoute_sons.py <dossier sons_refuge> [dossier sons_global]
AJOUTE : {nom dans la banque: (fichier de foret_reel, passe-haut en Hz)}. Les auteurs sont dans foret_reel/CREDITS.md et dans les crédits du menu (src/jour.html)."""
import sys, json, os, subprocess, base64, tempfile, numpy as np
ICI = os.path.dirname(os.path.abspath(__file__)); R = sys.argv[1]; SR = 48000
AJOUTE = { 'geai3':('geai_03', 200), 'geai4':('geai_07', 200), 'noir1':('pic_noir_01', 120), 'noir2':('pic_noir_05', 120), 'aboie1':('chevreuil_aboie_01', 120), 'aboie2':('chevreuil_aboie_02', 120), 'aboie3':('chevreuil_aboie_05', 120) }
def lire(f, filtre):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', filtre, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True); return np.frombuffer(r.stdout, '<f4').copy()
def mp3(a, debit, sr):
    with tempfile.TemporaryDirectory() as d:
        f = d + '/a.mp3'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-ar', str(sr), '-b:a', debit, '-map_metadata', '-1', f], input=np.clip(a, -1, 1).astype('<f4').tobytes(), check=True); return base64.b64encode(open(f, 'rb').read()).decode()
def bords(a, avant, apres):
    n, m = int(avant * SR), int(apres * SR); a = a.copy(); a[:n] *= np.linspace(0, 1, n); a[-m:] *= np.linspace(1, 0, m); return a
def force(a, db): n = int(SR * .05); m = len(a) // n; e = np.sqrt((a[:m * n].reshape(m, n) ** 2).mean(1) + 1e-12); return a * 10 ** (db / 20) / np.sqrt((e[e > e.max() * .1] ** 2).mean())
B = json.load(open(ICI + '/../assets/son.json')); S = B['sons']
for k, (f, hz) in AJOUTE.items(): S[k] = mp3(bords(force(lire(f'{R}/foret_reel/{f}.wav', f'highpass=f={hz}'), -22), .02 if 'aboie' in k else .05, .25), '48k', 32000); print(k, f, len(S[k]) // 1000, 'ko')
if len(sys.argv) > 2: # le vent de la version Unreal : le fond (une boucle), quatre rafales, et six paquets de neige qui glissent d'une branche (Freesound 720057 et 673266, CC0)
    def boucle(a, T, f=2.0): n, m = int(T * SR), int(f * SR); u = np.linspace(0, np.pi / 2, m); b = a[m:m + n].copy(); b[-m:] = b[-m:] * np.cos(u) + a[:m] * np.sin(u); k = int(.15 * SR); return np.concatenate([b[-k:], b, b[:k]])
    def met(k, a, debit='48k', sr=32000): S[k] = mp3(a, debit, sr); print(k, len(S[k]) // 1000, 'ko')
    a = boucle(lire(f'{R}/foret/foret_fond_boucle_1.wav', 'highpass=f=70'), 26); met('vent', a * 10 ** (-30 / 20) / np.sqrt((a ** 2).mean())); B['boucles']['vent'] = 26
    for i in range(1, 5): met(f'rafale{i}', bords(force(lire(f'{R}/foret/vent_rafale_{i}.wav', 'highpass=f=90'), -30), .3, .8))
    for i in range(1, 7): met(f'tombe{i}', bords(force(lire(f'{sys.argv[2]}/neige_branche_{i}.wav', 'highpass=f=70,lowpass=f=7000'), -25), .01, .3), '40k')
json.dump(B, open(ICI + '/../assets/son.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(S), 'sons')
