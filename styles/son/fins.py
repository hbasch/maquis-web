"""Mesure, pour chaque voix de assets/son.json, la fin du dernier mot (transcription faster-whisper), et montre ce qui sonne après.
Usage : python son/fins.py <sortie.json> [début] [fin]   (à lancer dans un environnement qui a faster-whisper)
La sortie {clé: secondes} se donne à son/ajoute_voix.py, qui refait la prise sans ce reste."""
import json, sys, os, base64, subprocess, numpy as np
from faster_whisper import WhisperModel
ICI = os.path.dirname(os.path.abspath(__file__)); SR = 16000; deb, fin_ = (int(x) for x in (sys.argv[2:4] + ['0', '9999'][len(sys.argv) - 2:]))
m = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=2)
B = json.load(open(ICI + '/../assets/son.json'))['voix']; K = {r[2]: r[0] for r in json.load(open(ICI + '/repliques.json'))}
def lire(b): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', '-', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], input=b, capture_output=True, check=True).stdout, '<f4')
R = {}
for t, (d, n, s) in list(B.items())[deb:fin_]:
    if t == 'radio' or t not in K: continue
    a = lire(base64.b64decode(s)); segs, _ = m.transcribe(a, language='fr', word_timestamps=True); w = [x for g in segs for x in g.words]
    if not w: print(K[t], 'RIEN ENTENDU', t, flush=True); continue
    e = np.sqrt((a[:len(a) // 320 * 320].reshape(-1, 320) ** 2).mean(1)); M = np.percentile(e, 95); q = e[int((w[-1].end + .15) * 50):]; reste = float((q > M * .10).sum() * .02)
    R[K[t]] = round(w[-1].end, 2)
    if reste > .05: print(K[t], f'finit à {w[-1].end:.2f} sur {len(a) / SR:.2f} s, {reste:.2f} s de reste |', ''.join(x.word for x in w).strip(), flush=True)
json.dump(R, open(sys.argv[1], 'w'), ensure_ascii=False)
