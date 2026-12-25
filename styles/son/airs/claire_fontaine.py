# « À la claire fontaine », air traditionnel (domaine public), joué seul à l'harmonica en do, lentement, comme au bord d'un feu :
# une ligne, quelques notes prises avec le trou voisin, des respirations entre les phrases.
# python3 claire_fontaine.py air.mid ; puis fluidsynth avec la banque FluidR3 GM (Frank Wen, licence MIT), et mp3 : c'est le son « harmonica » de son.json.
import random, sys
random.seed(4); T = 480; C, D, E, G = 72, 74, 76, 79; VOISIN = {C:67, D:71, E:72, G:76}
verse = [(C,2),(C,1),(E,1),(E,1),(D,1),(E,1),(D,1),(C,2),(C,1),(E,1),(E,1),(D,1),(E,2,'s'), (E,2),(E,1),(D,1),(C,1),(E,1),(G,1),(E,1),(G,2),(G,1),(E,1),(C,1),(E,1),(D,2,'s')]
refrain = [(C,2),(C,1),(E,1),(E,1),(D,.5),(C,.5),(E,1),(C,1),(E,2),(E,1),(D,.5),(C,.5),(E,1),(D,1),(C,4,'s')]
ev = []; t = 240
def tempo(b, t): ev.append((t, 0, bytes([0xFF, 0x51, 3]) + int(60e6 / b).to_bytes(3, 'big')))
def cc(n, v, t): ev.append((int(t), 1, bytes([0xB0, n, max(0, min(127, int(v)))])))
tempo(66, 0); ev.append((0, 1, bytes([0xC0, 22]))); cc(11, 90, 0)
L = verse + refrain
for i, q in enumerate(L):
    n, d = q[0], q[1] * T / 2; fin = len(q) > 2; j = d * (.80 if fin else .95 if d > T * .4 else .90); v = 74 + (6 if d >= T else 0) + random.randint(-5, 5) - (10 if i >= len(L) - 3 else 0)
    on = int(t + random.uniform(-8, 10)); off = int(t + j)
    dbl = d >= T and random.random() < .75 or fin
    for m, w in [(n, v)] + ([(VOISIN[n], v - 20)] if dbl else []): ev.append((on, 2, bytes([0x90, m, w]))); ev.append((off, 1, bytes([0x80, m, 0])))
    if d >= T: # le souffle enfle puis retombe ; les mains s'ouvrent et se ferment : un tremblement lent
        for k in range(12): u = k / 11; cc(11, 78 + 26 * (4 * u * (1 - u)) - (22 * u if fin else 0), on + u * j); cc(1, 34 * u, on + u * j)
        cc(1, 0, off + 5); cc(11, 90, off + 8)
    if fin: tempo(54, int(t)); tempo(66, int(t + d)); t += T * .42 if i < len(L) - 1 else 0 # il reprend son souffle
    t += d
ev.sort(key=lambda e: (e[0], e[1]))
def var(n):
    b = [n & 127]; n >>= 7
    while n: b.insert(0, n & 127 | 128); n >>= 7
    return bytes(b)
tr = b''; p = 0
for a, _, b in ev: tr += var(max(0, a - p)) + b; p = max(p, a)
tr += var(T) + bytes([0xFF, 0x2F, 0]); open(sys.argv[1], 'wb').write(b'MThd' + (6).to_bytes(4, 'big') + (0).to_bytes(2, 'big') + (1).to_bytes(2, 'big') + T.to_bytes(2, 'big') + b'MTrk' + len(tr).to_bytes(4, 'big') + tr)
