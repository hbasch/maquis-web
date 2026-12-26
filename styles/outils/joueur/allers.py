# Les consignes qui vont et viennent, dans le journal d'un robot : la même qui revient trois fois ou plus en quarante secondes, c'est souvent un écran qui trompe. usage : python3 allers.py journal.log …
import re, sys, collections
for f in sys.argv[1:]:
    J = collections.defaultdict(list)
    for l in open(f, errors='replace'):
        m = re.match(r'^(?:([HC]) )?(\d+):(\d\d) (\w+) \| ([^|\[]+)', l)
        if m: J[m[1] or 'seul'].append((int(m[2]) * 60 + int(m[3]), m[4], m[5].strip()))
    for q, L in J.items():
        vus = set()
        for i, (t, ph, n) in enumerate(L):
            r = [k for k in range(i, len(L)) if L[k][2] == n and L[k][1] == ph and L[k][0] - t <= 40]
            # ce qui revient, avec autre chose entre deux
            k = [r[0]] + [b for a, b in zip(r, r[1:]) if b > a + 1] if r else []
            if len(k) >= 3 and (ph, n) not in vus and n not in ('(rien)', '(carton)'):
                vus.add((ph, n)); print(f'{f} {q} {t // 60}:{t % 60:02d} {ph} : « {n} » {len(k)} fois en {L[k[-1]][0] - t} s ; entre : {", ".join(sorted({L[x][2] for x in range(k[0], k[-1]) if L[x][2] != n}))}')
