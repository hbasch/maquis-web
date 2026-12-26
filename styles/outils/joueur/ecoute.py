# Ce que le joueur entend vraiment. Pour chaque réplique : la force de la voix face au reste (de 300 à 3400 Hz), si elle est coupée,
# et, avec --mots, ce qu'une machine comprend du mélange complet. Lit les fichiers écrits par joueur.mjs avec OREILLE=1.
# usage : python ecoute.py <PRE> [--mots] [--quoi=134-152] [--son=…/son.json] ; --quoi : seulement ce qui sonne entre ces deux secondes ; --mots demande faster_whisper
import sys, os, json, wave, base64, re, unicodedata
import numpy as np
pre, C, SR = sys.argv[1], (os.environ.get('CAP_DIR') or '.') + '/', 16000
son = next((a[6:] for a in sys.argv if a.startswith('--son=')), os.path.dirname(os.path.abspath(__file__)) + '/../../assets/son.json')
def lit(n):
    w = wave.open(f'{C}{pre}_{n}.wav'); return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
def bande(x):
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); F[(f < 300) | (f > 3400)] = 0; return np.fft.irfft(F, len(x)).astype(np.float32)
def emp(s):
    b = base64.b64decode(s); h = 2166136261
    for x in b[::7]: h = ((h ^ x) * 16777619) & 0xffffffff
    return f'{len(b)}:{h}'
B = json.load(open(son)); nom = {emp(v[2]): ('voix', t, v[0]) for t, v in B['voix'].items()} | {emp(s): ('son', k, 0) for k, s in B['sons'].items()}
D = json.load(open(f'{C}{pre}_sons.json')); H = SR // 20
def hms(t): return f'{int(t // 60)}:{int(t % 60):02d}'
for q in sys.argv:
    if q.startswith('--quoi='):
        a, b = map(float, q[7:].split('-')); [print(f"{hms(s['t0'])} {s['t1'] - s['t0']:5.1f} s", s['bus'], nom.get(s['cle'], ('', s['cle']))[1][:80], f"force {s['v']:.2f} à {s['d']} m") for s in sorted(D['sons'], key=lambda s: s['t0']) if s['t0'] < b and s['t1'] > a]; sys.exit()
db = lambda e: 10 * np.log10(e + 1e-10)
mix, V, R = lit('mix'), bande(lit('voix')), bande(lit('reste'))
def force(x, a, b): y = x[int(a * SR):int(b * SR)]; n = len(y) // H; return (y[:n * H].reshape(n, H) ** 2).mean(1) if n else np.zeros(1)
qui = sorted((t, q, s) for t, ph, q, s in D['texte'])
L = []
for s in D['sons']:
    if s['bus'] != 'voix': continue
    k = nom.get(s['cle'], ('?', '?', 0)); v, r = force(V, s['t0'], s['t1']), force(R, s['t0'], s['t1']); n = min(len(v), len(r)); v, r = v[:n], r[:n]; act = v > v.max() / 300
    L.append(dict(t=s['t0'], d=s['t1'] - s['t0'], dur=k[2], texte=k[1], dist=s['d'], voix=db(v[act].mean()), sur=db(v[act].mean()) - db(r[act].mean()), pire=float(np.percentile(db(v[act]) - db(r[act]), 25))))
L.sort(key=lambda l: l['t'])
print(len(L), 'répliques,', f'{sum(l["d"] for l in L) / D["T"] * 100:.0f} % du temps')
print('\nCOUPÉES avant la fin :'); [print('  ', hms(l['t']), f'{l["d"]:.1f} s sur {l["dur"]:.1f}', '|', l['texte'][:90]) for l in L if l['dur'] - l['d'] > .35]
print('\nDEUX À LA FOIS :'); [print('  ', hms(b['t']), a['texte'][:50], '//', b['texte'][:50]) for a, b in zip(L, L[1:]) if a['t'] + a['d'] - b['t'] > .3]
print('\nCOUVERTES (moins de 8 dB au-dessus du reste) ou FAIBLES (moins de -38 dB) :')
for l in sorted(L, key=lambda l: l['sur']):
    if l['sur'] < 8 or l['voix'] < -38: print('  ', hms(l['t']), f'voix {l["voix"]:.0f} dB, {l["sur"]:+.0f} dB sur le reste (quart le plus dur {l["pire"]:+.0f}), à {l["dist"]} m |', l['texte'][:100])
m = np.array([l['sur'] for l in L]); print('\nMARGE de la voix sur le reste : médiane', f'{np.median(m):.0f} dB, dixième le plus bas {np.percentile(m, 10):.0f} dB') if len(m) else None
f = np.sqrt(force(mix, 0, D['T'])); print('PLUS FORT :', f'{db(np.abs(mix).max() ** 2):.1f} dB ;', 'silence complet (moins de -60 dB) :', f'{(db(f ** 2) < -60).mean() * 100:.0f} % du temps')
tr, d, long = db(f ** 2) < -60, 0, []
for i, x in enumerate(list(tr) + [False]):
    if x: d += 1
    else:
        if d > 160: long.append((i * .05 - d * .05, d * .05))
        d = 0
print('LONGS SILENCES (plus de 8 s) :', ', '.join(f'{hms(a)} ({b:.0f} s)' for a, b in long) or 'aucun')
fort = {}
for s in D['sons']:
    if s['bus'] == 'voix': continue
    k = nom.get(s['cle'], ('?', '?', 0))[1]; e = db(np.abs(R[int(s['t0'] * SR):int(min(s['t1'], s['t0'] + 3) * SR)]).max(initial=0) ** 2); a = fort.setdefault(k, [0, -99]); a[0] += 1; a[1] = max(a[1], e)
print('LES BRUITS (nombre, pointe) :', ' ; '.join(f'{k} {n} fois {e:.0f} dB' for k, (n, e) in sorted(fort.items(), key=lambda x: -x[1][1])[:24]))
if '--mots' in sys.argv:
    from faster_whisper import WhisperModel
    W = WhisperModel('small', device='cpu', compute_type='int8')
    def norm(s): s = unicodedata.normalize('NFD', s.lower().replace('’', "'")); return re.findall('[a-z]+', ''.join(c for c in s if not unicodedata.combining(c)))
    print('\nCE QU’UNE MACHINE COMPREND DU MÉLANGE (seulement les écarts) :')
    for l in L:
        x = mix[max(0, int((l['t'] - .15) * SR)):int((l['t'] + l['d'] + .25) * SR)]; h = ' '.join(s.text for s in W.transcribe(x, language='fr')[0]); a, b = norm(l['texte']), norm(h); mq = [w for w in a if w not in b and len(w) > 2]
        if len(mq) > max(1, .25 * len(a)): print('  ', hms(l['t']), f'{l["sur"]:+.0f} dB', mq, '|', h.strip()[:110], flush=True)
