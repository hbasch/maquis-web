# Banc d'essai : deux styles pour la version web

Le même camp, construit dans Blender (Python `bpy`) d'après les photos du C3, rendu dans Three.js (WebGL2) façon Firewatch et en réaliste.

- `blender/construire.sh` refait `camp.glb`, `arbres.glb` et `plan.json` (`construire.sh tout` refait aussi l'atlas et les textures). Il faut Python 3.13 avec `bpy`, `scipy`, `pillow`.
- `src/` : la page. `npx vite build -c styles/vite.config.js` donne un seul `dist-styles/index.html`.
- `?still=1` arrête la boucle, `window.__b` pilote les captures. `?q=0.7` baisse la définition.

Sources : textures Poly Haven (CC0), corps MakeHuman (CC0), carte d'état-major et photo du dossier `photos_menu` (Pionniers du Vercors), usage privé.

## Le camp vivant (Firewatch seul, six maquisards animés)

`PAGE=vivant OUT_DIR=/tmp/dv npx vite build -c styles/vite.config.js` donne `vivant.html`, un seul fichier.

- `blender/hommes.py` fabrique les six hommes : corps, vêtements, squelette, gestes. `BVH=<dossier> python3 hommes.py ../assets` écrit `hommes.glb` et `hommes.json`.
- `blender/visage.py` fait les têtes : fards peints par sommet, ligne de cheveux, mèches, sourcils, moustache, et six expressions (clin, ouvre, sourire, leve, fronce, arrondi).
- `src/hommes.js` les fait vivre : gestes, porteur de bûches, regard vers le joueur, clignements, parole, ombre portée.
- Gestes : capture CMU, fichiers `XX_YY.bvh` pris sur le miroir GitHub una-dinosauria/cmu-mocap (07_01, 18_08, 26_10, 40_10), non copiés ici.
- Corps et cibles de visage : MakeHuman, données sous CC0 (`blender/data`). Les visages partent de types vus sur les photos du C3 et du C2 ; ce ne sont pas des portraits.

### Un homme d'après une photo

`blender/photo/` : 1. rendu de la tête neutre, 2. 468 points relevés sur la photo, 3. ajustement des cibles MakeHuman. Le résultat, retouché à la main (cheveux, chapeau, sourcils, largeur du crâne), est dans `blender/data/homme_photo.json`. Modèle : l'homme au chapeau de la photo « Baraque des Feuilles, Méaudre, 1943 » (ANPCVV, vercors-resistance.fr). La légende ne le nomme pas et le jeu ne doit pas lui donner d'identité réelle.

## Le vrai visage de la photo
`blender/photo/4_agrandir.py` agrandit le visage (GFPGAN 1.4, ONNX, poids hors du dépôt), `5_points_net.py` relève 468 points dessus, `3_ajuster.py` ajuste la tête 3D, et `6_visage.py` déroule la photo en cylindre dans `assets/visage_inconnu.webp` (rouge : tons de la photo non retouchés, vert : masque de fondu). Le shader de `hommes.js` affiche la photo sans ombre du camp ; `PHOTO.nb` choisit noir et blanc ou teinté. Le côté caché par le trois quarts est un miroir. L'agrandissement reconstitue les détails fins. Le visage est fixe et l'homme n'est pas nommé.
