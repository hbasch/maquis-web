"""Range les voix et les vrais sons du camp dans assets/son.json (mp3 mono, en base64).
Usage : python3 son/banque.py <dossier des voix> <dossier sons_refuge> <dossier des sons ajoutés> [dossier où garder les voix traitées]
voix : [durée, niveau 25 fois par seconde (0 à 9, pour la bouche), mp3], rangées par texte. sons : mp3 ; les boucles portent leur durée."""
import sys, json, subprocess, base64, os, tempfile, numpy as np
ICI = os.path.dirname(os.path.abspath(__file__)); V, R, A = sys.argv[1:4]; GARDE = sys.argv[4] if len(sys.argv) > 4 else None; SR = 48000
def lire(f, filtre='anull'):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', filtre, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True); return np.frombuffer(r.stdout, '<f4').copy()
def ecrit(a, f, *o): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', *o, f], input=np.clip(a, -1, 1).astype('<f4').tobytes(), check=True)
def mp3(a, debit, sr):
    with tempfile.TemporaryDirectory() as d: f = d + '/a.mp3'; ecrit(a, f, '-ar', str(sr), '-b:a', debit, '-map_metadata', '-1'); return base64.b64encode(open(f, 'rb').read()).decode()
def rms(a, pas): n = int(SR * pas); m = len(a) // n; return np.sqrt((a[:m * n].reshape(m, n) ** 2).mean(1) + 1e-12)
def bords(a, avant=.004, apres=.03):
    n, m = int(avant * SR), int(apres * SR); a = a.copy(); a[:n] *= np.linspace(0, 1, n); a[-m:] *= np.linspace(1, 0, m); return a
def attaque(a, garde=.006, seuil=.10): i = int(np.argmax(np.abs(a) > np.abs(a).max() * seuil)); return a[max(0, i - int(garde * SR)):]
def crete(a, v): return a * v / np.abs(a).max()
def force(a, db): e = rms(a, .05); return a * 10 ** (db / 20) / np.sqrt((e[e > e.max() * .1] ** 2).mean())
def boucle(a, T, f=1.2): # la fin se fond dans le début, et le fichier déborde de chaque côté pour que le mp3 ne claque pas
    n, m = int(T * SR), int(f * SR); u = np.linspace(0, np.pi / 2, m); b = a[m:m + n].copy(); b[-m:] = b[-m:] * np.cos(u) + a[:m] * np.sin(u); k = int(.15 * SR); return np.concatenate([b[-k:], b, b[:k]])
# ---------- voix
voix = {}
for cle, qui, texte, *_ in json.load(open(ICI + '/repliques.json')):
    f = f'{V}/{cle}.wav'
    if not os.path.exists(f): print('manque', cle); continue
    a = lire(f, 'highpass=f=80,afftdn=nr=9:nf=-48:tn=1'); e = rms(a, .02); on = np.where(e > e.max() * .045)[0]; a = a[max(0, on[0] * 960 - 1900):on[-1] * 960 + 5200]
    a = force(a, -19.5); p = np.abs(a).max(); a = np.tanh(a * 1.0) if p > .9 else a; a = bords(a, .01, .06)
    if GARDE: os.makedirs(GARDE, exist_ok=True); ecrit(a, f'{GARDE}/{cle}.wav', '-c:a', 'pcm_s16le')
    n = rms(a, .04); n = np.clip(n / np.percentile(n, 92), 0, 1) ** .7; voix[texte] = [round(len(a) / SR, 2), ''.join(str(int(x * 9.99)) for x in np.minimum(n, .99)), mp3(a, '48k', 24000)]
# ---------- sons
S = {}; B = {}; o = R + '/outils/'; r = R + '/foret_reel/'
def met(k, a, debit='56k', sr=32000): S[k] = mp3(a, debit, sr)
for i in range(1, 9): met(f'pas{i}', bords(crete(attaque(lire(f'{R}/pas/pas_terre_0{i}.wav', 'highpass=f=70,lowpass=f=5200'))[:int(.26 * SR)], .5), .003, .08), '40k', 24000)
for i, k in enumerate((4, 5, 6, 7, 9, 2), 1): met(f'scie{i}', bords(force(lire(f'{o}scie_trait_0{k}.wav', 'atempo=.5'), -20), .03, .10))
for i in (1, 2, 3): met(f'hache{i}', bords(crete(attaque(lire(f'{o}hache_{i}.wav'))[:int(.9 * SR)], .8), .002, .2))
for i, k in enumerate(('02', '04', '10', '12', '14', '15'), 1): met(f'clou{i}', bords(crete(attaque(lire(f'{o}marteau_{k}.wav'))[:int(.40 * SR)], .7), .002, .1))
for i in (1, 2, 4): met(f'bois{i}', bords(crete(attaque(lire(f'{R}/feu/feu_buche_{i}.wav'), .01, .2)[:int(.7 * SR)], .7), .003, .25))
for i in (1, 3, 4): met(f'goutte{i}', bords(crete(attaque(lire(f'{R}/pluie/goutte_toile_{i}.wav'))[:int(.45 * SR)], .5), .003, .1), '40k')
met('pluie0', bords(force(lire(f'{R}/pluie/pluie_debut_2.wav')[:int(4.5 * SR)], -24), .05, 1))
for k, f, T, db in (('feu', 'feu/feu_boucle_2', 14, -24), ('pluie', 'pluie/pluie_boucle_2', 9, -22)): B[k] = T; met(k, force(boucle(lire(f'{R}/{f}.wav'), T), db))
for k, n in (('toile', 3.0), ('seau', 4.5)):
    f = f'{A}/{k}.wav'
    if os.path.exists(f): met(k, bords(crete(attaque(lire(f), .02)[:int(n * SR)], .7), .01, .6))
    else: print('manque', k)
# l'avion : on rallonge l'approche en miroir, puis on lui donne une montée lente ; le sommet tombe à 15 s
a = lire(f'{R}/avion/avion_passage_1.wav', 'highpass=f=40'); e = rms(a, .1); e = np.convolve(np.pad(e, 6, 'edge'), np.ones(13) / 13, 'valid'); som = int(np.argmax(e)); d = som * 4800 - int(8 * SR); a = a[d:]; a = np.concatenate([a[:int(7 * SR)][::-1], a]); e = rms(a, .1); e = np.convolve(np.pad(e, 6, 'edge'), np.ones(13) / 13, 'valid'); t = np.arange(len(e)) * .1; but = np.where(t < 15, .05 + .95 * np.exp(-((t - 15) / 4.6) ** 2), np.exp(-((t - 15) / 4.2) ** 2)) * np.clip(t / 2.5, 0, 1); g = but / np.maximum(e, e.max() * .02); a = a[:int(26 * SR)]; a = a * np.interp(np.arange(len(a)) / SR, t, g); met('avion', bords(force(a, -17), .3, 1.5))
for k, l in dict(pinson=('01', '05', '07'), grive=('01', '05'), rouge_gorge=('01', '05'), geai=('01', '05', '03', '07'), pic_epeiche=('01', '05'), pic_noir=('01', '05'), chouette_hulotte=('01', '05'), grand_corbeau=('02',), chevreuil_aboie=('01', '02', '05')).items():
    for i, n in enumerate(l, 1): met(f'{k.split("_")[-1] if k != "pic_epeiche" else "pic"}{i}', bords(force(lire(f'{r}{k}_{n}.wav', 'highpass=f=200' if k not in ('chouette_hulotte', 'pic_epeiche', 'pic_noir', 'chevreuil_aboie') else 'highpass=f=120'), -22), .05, .25), '48k')
json.dump({ 'voix':voix, 'sons':S, 'boucles':B }, open(ICI + '/../assets/son.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(voix), 'voix', sum(len(v[2]) for v in voix.values()) // 1000, 'ko ;', len(S), 'sons', sum(map(len, S.values())) // 1000, 'ko')
