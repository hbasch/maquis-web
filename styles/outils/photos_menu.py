# Prépare les photos d'archives du menu pour une page PRIVÉE (jamais en ligne : droits réservés ANPCVV).
# usage : python3 photos_menu.py <dossier selection/ avec selection.json> <dossier de sortie> [--sans-tracts]
# Écrit <sortie>/photos.js (+ les jpg réduits), à passer à la compilation : PHOTOS=<sortie>/photos.js
import json, sys, pathlib
from PIL import Image
src, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
sel = json.load(open(src / 'selection.json')); lignes, imps = [], []
if '--sans-tracts' in sys.argv: sel = [p for p in sel if p['fichier'].split('_')[1] != 'p']
for i, p in enumerate(sel):
    im = Image.open(src / p['fichier']).convert('L'); im.thumbnail((900, 900)); n = f'p{i:02d}.jpg'; im.save(out / n, quality=80)
    imps.append(f"import i{i} from './{n}?inline';")
    tract = p['fichier'].split('_')[1] == 'p'
    lignes.append('  { src:i%d, lieu:%s, legende:%s, source:%s, tract:%s },' % (i, json.dumps(p['lieu'], ensure_ascii=False), json.dumps(p['legende'], ensure_ascii=False), json.dumps(p['source'].split(',')[0], ensure_ascii=False), 'true' if tract else 'false'))
(out / 'photos.js').write_text('// Généré par outils/photos_menu.py : page privée seulement.\n' + '\n'.join(imps) + '\nexport const PRIVE = true;\nexport default [\n' + '\n'.join(lignes) + '\n];\n', encoding='utf-8')
print(len(sel), 'photos')
