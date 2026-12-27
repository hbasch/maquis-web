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

## Le vrai visage de la photo (abandonné le 22/12)
Essai de la photo projetée telle quelle sur la tête : voir le commit 24d792f. Les outils restent dans `blender/photo/` ; seules les mesures de la photo (`homme_photo.json`) servent encore au visage modelé.

## La journée jouable à deux
`PAGE=jour OUT_DIR=/tmp/dj npx vite build -c styles/vite.config.js` fabrique une page unique. Code dans `src/jeu/` : `partie.js` (règles, l'hôte fait foi), `corps.js` (mains posées sur les outils), `lieux.js` (où l'on se tient, obstacles, chemins), `son.js`, `jeu.js` (caméra, réseau, écran). Outils modelés par `blender/outils.py`. `src/ambiance.js` : litière, éclats, flammèches, feuilles, ronds de pluie.
Le réseau passe par `src/maquis/net.js` (PeerJS, code de quatre lettres). Pour tester sans Internet : un serveur `peer` local et `--host-resolver-rules`.

Son et voix : `son/repliques.json` (qui dit quoi, rangé par nom de prise) et `son/banque.py <voix> <sons_refuge> <sons ajoutés> [dossier de sortie des voix]`, qui nettoie, découpe et range tout dans `assets/son.json`. Une réplique est retrouvée par son texte exact : si un texte change dans `partie.js` ou `jeu.js`, il faut refaire la prise, sinon elle reste muette (sous-titre seul). `src/jeu/son.js` place les sons dans l'espace ; rien ne sonne sans cause visible, aucune musique. Cris d'oiseaux xeno-canto en CC BY-NC-SA 4.0, crédités dans le menu : l'usage doit rester non commercial.
Gestes : `TRAIT` dans `src/jeu/corps.js` donne pour chaque geste joué d'un trait sa durée et l'instant du contact ; l'objet ne bouge qu'à cet instant.

## Essai réaliste (`PAGE=reel`)
Le même camp sous la neige, sur une page à part : `PAGE=reel npx vite build -c styles/vite.config.js`. Objets, sapin, neige et ciel : Poly Haven (CC0), préparés par `blender/reel/` (`textures.sh`, `sapin.py`, `atlas.py`, `objets.py`, `camp.mjs`).
Cinq versions du même coin de camp (`?version=hiver|automne|archive|cinema|peint`) : réglages dans `src/reel/reel.js`, passe finale dans `image.js`, automne dans `saison.js`. Les hommes (`hommes.js`) viennent de `blender/reel/hommes_reel.py` (peaux MakeHuman, CC0), les hêtres, fougères et herbes de `plantes.mjs`.
Avec `UE_DIR=<dossier>`, la page contient aussi Janko, personnage exporté d'Unreal et préparé par `blender/reel/janko.mjs` dans ce dossier. Il est sous licence Fab Standard et MetaHuman : ni son fichier ni cette page ne vont dans un dépôt ou en ligne.

## PAGE=vrai : le refuge jouable en rendu réaliste

`PAGE=vrai npx vite build -c styles/vite.config.js` : la même journée que `PAGE=jour`, dans le décor enneigé de `src/reel/`. Le jeu (`src/jeu/`) ne change pas.
- Hommes : `blender/reel/hommes_reel.py jeu ../../assets/reel`, puis `blender/reel/hommes.mjs` pour alléger le fichier. Finir par `python3 poids.py <hommes_jeu.glb> <hommes_jeu.glb>` (et la même chose pour `soldats.glb`), une seule fois : entrejambe, bas des vestes et aisselles. Peaux MakeHuman (CC0), retouchées par `peau_bouche.py`.
- Grain de la peau (`peau_teint.webp`, `peau_relief.webp`) : `blender/reel/peau_vraie.py <dossier LeePerrySmith> assets/reel`, d'après « Infinite, 3D Head Scan » de Lee Perry-Smith (triplegangers.com), **CC BY 3.0 : à citer partout où le jeu est montré** (écran des crédits). Le dossier est dans le dépôt public de three.js, `examples/models/gltf/LeePerrySmith`. Force et sens par personne : `grain`, `rouge`, `miroir` dans `TENUES` (`src/reel/peau.js`).
- Habits et cheveux : `blender/reel/tenues.py` ajuste ceux de MakeHuman 1.1.1 (CC0) sur chaque homme et les retaille comme sur les photos (pantalons hauts et larges, chemises rentrées, fuseau de ski, brodequins). `habits.py` les lit dans le dossier `data` de MakeHuman (variable `MH`), `habits_tex.py <assets/reel>` prépare leurs images : relief et usure seulement, les couleurs sont dans `TENUES` (`src/reel/peau.js`). Les plis viennent d'un vrai tissu simulé : `plis_gens.py` range chaque homme au repos, `plis_tombe.py <homme> <bas|haut> <sortie.npz> clé=valeur…` jette l'habit, taillé un peu trop long, sur l'homme à demi accroupi qui se redresse, `plis_cuit.py <habit> <dossier> <sim.npz>,<bas|haut>…` en tire un déplacement par point (`blender/data/plis.npz`), un relief et l'ombre des creux, `plis_compose.py <habit> <dossier>` les réunit aux coutures d'origine. `plis.py` pose ces plis sur la maille quand on reconstruit les hommes. Réglages retenus : en tête de `plis_tombe.py`. Les mains : `mains_tex.py` (ongles, plis des doigts, jointures).
- Heures (matin, doré, pluie, soir, nuit, aube) : `src/reel/heures.js`. Traces de pas : `src/reel/traces.js`.
- Le réglage `SAISON` passe le même camp en automne ; il n'est pas encore branché au jeu.
- Route du convoi : `src/reel/convoi.js` donne le sol (ornières, talus), les rochers et la forêt ; `jeu/convoi/decor.js` l'appelle quand `S.convoi` existe. Camion, soldats, parachutes : encore en formes simples.
- Cuisines de l'ouverture : `src/reel/cuisine.js` remplace `jeu/cuisine/decor.js` (voir `vite.config.js`), une pièce et deux décors, sans image. Heure `cuisine` dans `heures.js`.
- Tissus et bois calculés dans Blender (chaque script dit ses commandes en tête) : `soies.py` (parachutes couchés), `pendus.py` (manteau, veste et musettes de l'abri), `brancard.py` (toile et couverture de Léon), `buches.py` et `bois_fendu.py` (bois de chauffage), `feu3d.cpp` puis `feu_planche.py` (flammes).
- Les deux mères : `blender/reel/meres.py`, `python3 hommes_reel.py meres ../../assets/reel` puis `node hommes.mjs <assets/reel> meres`. Coiffures, jupes, tabliers et cols dessinés par le script ; `chev_lisse.webp` est une texture de mèches dessinée pour le projet.
- La page en ligne : `node styles/outils/alleger.mjs <jour.html> <dossier>` sort de la page unique son code, ses modèles, ses images et ses sons, un fichier chacun. Elle lit le code d'abord, ouvre le menu (`src/jeu/menu/depart.js`), puis les modèles, les images et les sons de la cuisine : on peut jouer. Les images du camp et les autres voix arrivent pendant ce temps. Les images des cuisines sont dans `assets/reel/cuisine.json` : `node styles/outils/cuisine.mjs <jour.html>`, à refaire quand une cuisine reçoit une matière nouvelle. Pour essayer la page : `python3 -m http.server` dans ce dossier.
- Les mailles allégées (`src/mailles.js`) sont calculées d'avance dans `assets/reel/mailles.bin` : `node styles/outils/mailles.mjs <jour.html>`, à refaire quand un modèle ou un décor change. Ce qui n'y est pas se calcule au chargement.
- Les robots qui jouent pour vérifier : `styles/outils/joueur/`, chaque fichier dit ses options en tête.
- Le chemin d'Henry n'a pas encore ce rendu.
