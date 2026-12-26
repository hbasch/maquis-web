# serie.py <page.html> <nom> <fichier> [ensemble] : joue beaucoup de parties sans image (SEC=1), plusieurs à la fois, et ne garde que ce qui cloche.
# fichier : une partie par ligne, « solo|duo VAR=valeur VAR=valeur … » ; résumé dans <nom>_serie.txt, journaux dans <nom>_<n>.log
import sys, os, re, shlex, subprocess, threading, queue, time
ici = os.path.dirname(os.path.abspath(__file__)); page, nom, liste = sys.argv[1:4]; K = int(sys.argv[4]) if len(sys.argv) > 4 else 3
J = [l.strip() for l in open(liste, encoding='utf8') if l.strip() and l[0] != '#']; F = queue.Queue(); [F.put((i + 1, l)) for i, l in enumerate(J)]; sortie = open(f'{ici}/{nom}_serie.txt', 'w', encoding='utf8'); verrou = threading.Lock()
BASE = dict(SEC='1', DOIGTS='1', CAPS='0', TEXTE='1', LIBRE='1', ECRAN='320x180'); SOLO = dict(ARRET='180', MAX='70'); DUO = dict(PAS='.25', TEMPS='1500', MAX='70', CROISE='1')
def resume(n, l, t, code):
    s = open(f'{ici}/{nom}_{n}.log', encoding='utf8', errors='replace').read(); r = []
    for k in ('SANS VOIX', 'NOIRS', 'LECTURE', 'PERDUS', 'ERREURS', 'CROISEMENTS', 'MOMENTS SAUTÉS', 'CADRE'):
        for m in re.finditer(rf'^{k}(?: [HC])? (\d+)(.*(?:\n   .*)*)', s, re.M):
            if int(m[1]): r.append(m[0][:900])
    r += [x[:260] for x in re.findall(r'^.*(?:!!|ABANDON|bloqué).*$', s, re.M)][:8]; m = re.search(r'--- total ([\d.]+)', s) or re.search(r'--- H : ([\d.]+)', s); fini = 'MOMENTS SAUTÉS' in s
    with verrou: sortie.write(f"== {nom}_{n} | {l} | {m[1] if m else '?'} min de jeu, {t:.0f} s{'' if fini else ' | PAS FINI, code ' + str(code)}\n" + ''.join('   ' + x.replace('\n', '\n   ') + '\n' for x in r)); sortie.flush()
def libre(): return int(re.search(r'MemAvailable:\s+(\d+)', open('/proc/meminfo').read())[1]) / 1e6 # Go : une partie prend 2 Go, à deux 3,5 ; la moitié avec la page légère (une adresse http)
porte = threading.Lock()
def ouvrier():
    while True:
        try: n, l = F.get_nowait()
        except queue.Empty: return
        q, *v = shlex.split(l); v = [x for x in v if '=' in x]; e = {**os.environ, **BASE, **(DUO if q == 'duo' else SOLO), **dict(x.split('=', 1) for x in v), 'PRE':f'{nom}_{n}', 'PAGE_URL' if page.startswith('http') else 'PAGE_HTML':page}
        with porte: # l'une après l'autre : la mémoire se remplit pendant le chargement
            while libre() < (4.5 if q == 'duo' else 2.8) * (.55 if page.startswith('http') else 1): time.sleep(2)
            t = time.time()
            g = open(f'{ici}/{nom}_{n}.log', 'w'); P = subprocess.Popen(['node', 'joueur2.mjs' if q == 'duo' else 'joueur.mjs'], cwd=ici, env=e, stdout=g, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL); time.sleep(14 if q == 'duo' else 9)
        try: c = P.wait(1500)
        except subprocess.TimeoutExpired: P.kill(); c = 'temps dépassé'
        g.close()
        resume(n, l, time.time() - t, c)
T = [threading.Thread(target=ouvrier) for _ in range(K)]; [t.start() for t in T]; [t.join() for t in T]; sortie.write('FINI\n'); sortie.close()
