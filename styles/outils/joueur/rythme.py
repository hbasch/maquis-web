"""Le rythme d'une partie jouée par le robot : durée de chaque moment, répliques, consignes, et les plus longs passages où rien de neuf ne se dit ni ne se demande.
python3 -I rythme.py <PRE> [seuil en secondes] [H|C : à deux, lequel]"""
import sys, os, re, collections
ici = os.path.dirname(os.path.abspath(__file__)); cap = os.environ.get('CAP_DIR') or (ici + '/cap' if os.path.isdir(ici + '/cap') else '.'); pre = sys.argv[1]; seuil = float(sys.argv[2]) if len(sys.argv) > 2 else 25; qui = sys.argv[3] if len(sys.argv) > 3 else ''
s = lambda t: int(t.split(':')[0]) * 60 + int(t.split(':')[1]); f = lambda t: f'{int(t) // 60}:{int(t) % 60:02d}'
E = []
for l in open(f'{cap}/{pre}{qui}_texte.txt', encoding='utf8'):
    m = re.match(r'(\d+:\d\d) (\w+) \| (.*)', l)
    if m: E.append((s(m[1]), m[2], 'dit', m[3].strip()))
vu = None
for l in open(f'{ici}/{pre}.log', encoding='utf8'):
    m = re.match((qui + ' ' if qui else '') + r'(\d+:\d\d) (\w+) \| ([^|]*)\|', l)
    if m and m[3].strip() != vu: vu = m[3].strip(); E.append((s(m[1]), m[2], 'consigne', vu))
E.sort(key=lambda e: e[0]); P = collections.OrderedDict()
for t, ph, k, x in E: P.setdefault(ph, []).append((t, k, x))
fin = E[-1][0]; ph = list(P)
for i, p in enumerate(ph):
    L = P[p]; a = L[0][0]; b = P[ph[i + 1]][0][0] if i + 1 < len(ph) else fin
    print(f'{p:9s} {f(a)} à {f(b)} = {(b - a) / 60:4.1f} min | {sum(k == "dit" for _, k, _ in L)} répliques, {sum(k == "consigne" and x not in ("(rien)", "(ouverture)") for _, k, x in L)} consignes')
print('--- passages sans rien de neuf'); c = ''
for (t, p, k, x), (u, q, k2, y) in zip(E, E[1:]):
    if k == 'consigne': c = x
    if u - t >= seuil: print(f'{f(t)} à {f(u)} ({u - t} s) {p} | consigne « {c} » | avant : {x[:60]} | après : {y[:60]}')
