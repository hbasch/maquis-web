# niveau.py <PRE> <de> <à> : le niveau du mélange, demi-seconde par demi-seconde, et ce qui sonne
import sys, os, json, wave, numpy as np
pre, a, b, C = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), os.environ.get('CAP_DIR') or process.env.CAP_DIR || '.'
def lis(n):
    w = wave.open(f'{C}/{pre}_{n}.wav'); s = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    return s.reshape(-1, w.getnchannels()).mean(1), w.getframerate()
m, sr = lis('mix'); S = json.load(open(f'{C}/{pre}_sons.json'))
db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-6)
for t in np.arange(a, b, .5):
    x = m[int(t * sr):int((t + .5) * sr)]
    if not len(x): break
    l = [str(q.get('cle') or '?')[:14] for q in S['sons'] if t <= q['t0'] < t + .5]
    print(f"{t:6.1f} {db(x):6.1f} dB pointe {20*np.log10(abs(x).max()+1e-6):6.1f}  {' '.join(l)}"[:150])
