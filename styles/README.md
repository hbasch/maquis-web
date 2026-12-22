# Banc d'essai : deux styles pour la version web

Le même camp, construit dans Blender (Python `bpy`) d'après les photos du C3, rendu dans Three.js (WebGL2) façon Firewatch et en réaliste.

- `blender/construire.sh` refait `camp.glb`, `arbres.glb` et `plan.json` (`construire.sh tout` refait aussi l'atlas et les textures). Il faut Python 3.13 avec `bpy`, `scipy`, `pillow`.
- `src/` : la page. `npx vite build -c styles/vite.config.js` donne un seul `dist-styles/index.html`.
- `?still=1` arrête la boucle, `window.__b` pilote les captures. `?q=0.7` baisse la définition.

Sources : textures Poly Haven (CC0), corps MakeHuman (CC0), carte d'état-major et photo du dossier `photos_menu` (Pionniers du Vercors), usage privé.
