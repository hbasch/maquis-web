# Maquis (prototype web)

Jeu coopératif privé entre amis : un maquis du Vercors, automne 1943. Prototype web en Three.js (WebGPU).

Le rendu (terrain, forêt, herbe, ciel, brume, lumière, ombres) vient de
[The Golden Line](https://github.com/StarKnightt/golden-line), sous licence MIT,
© 2026 Prasenjit (StarKnightt). Voir `LICENSE`. Le train, les rails, les gares et l'eau ne sont pas utilisés.

## Où est le jeu aujourd'hui (à lire d'abord)

La branche `main` ne contient que le premier prototype (16/12). **Le jeu en cours est sur la branche
`claude/project-thread-flvz8i`, dans le dossier `styles/`** : refuge enneigé du Vercors, février 1943,
jouable seul ou à deux (environ 35 minutes). `styles/README.md` y détaille chaque partie.

### Lancer le jeu en cours

Il faut Node 22 ou plus, pnpm, et Chrome ou Edge récent (WebGL2).

```
git clone https://github.com/hbasch/maquis-web.git
cd maquis-web
git checkout claude/project-thread-flvz8i
pnpm install

# serveur de développement, rendu réaliste : ouvrir http://localhost:5173/jour.html
PAGE=vrai npx vite -c styles/vite.config.js

# page autonome d'un seul fichier (environ 38 Mo) dans /tmp/maquis/jour.html
PAGE=vrai OUT_DIR=/tmp/maquis npx vite build -c styles/vite.config.js
```

Sous Windows (PowerShell) : `$env:PAGE="vrai"; npx vite -c styles/vite.config.js`.
`PAGE=jour` donne la même partie dans l'ancien style dessiné (plus léger, environ 22 Mo).
À deux : chacun ouvre la page, l'un clique « Jouer à deux » et donne le code de quatre lettres à l'autre (PeerJS).

Les fichiers `.glb`, textures et sons sont déjà dans le dépôt. Blender et Python ne servent qu'à les refaire
(scripts dans `styles/blender/`).

### Travailler à plusieurs

- Faites une branche à vous depuis `claude/project-thread-flvz8i` et proposez vos changements par pull request.
  Ne poussez pas directement sur les branches `claude/...`, d'autres sessions y travaillent.
- Le scénario (PRD v3) tient en une partie de 35 minutes à deux, qui commence en hiver par les adieux à la famille. Demandez le document complet au propriétaire du dépôt.

### Licences et ce qui ne doit pas entrer dans le dépôt

- Rendu de départ : The Golden Line, MIT (voir `LICENSE`).
- Corps, habits et cheveux : MakeHuman (CC0). Textures, objets, sapin et ciel : Poly Haven (CC0).
  Gestes : capture de mouvement CMU (libre). Polices : SIL OFL (fichiers joints).
- Cris d'oiseaux : xeno-canto, CC BY-NC-SA 4.0, crédités au menu. **Le jeu doit rester non commercial.**
- Voix générées (ElevenLabs, Chatterbox) et photos d'archives du Vercors (ANPCVV) : utilisées avec l'accord
  du propriétaire du projet. Ne les réutilisez pas ailleurs.
- **Jamais dans le dépôt** : objets ou personnages venus d'Unreal ou de Fab (MetaHuman, Megascans, City Sample,
  Game Animation Sample, packs Fab). Le personnage « Janko » se charge seulement depuis un dossier local
  (`UE_DIR`), hors dépôt.

## Ce que fait le prototype (branche main)

1. **Le camp** : une combe en forêt de résineux, la baraque de pierre (réf. Gève, C3), la table et les bancs
   (réf. Baraque des Feuilles), le feu, la tente, la cache, des blocs calcaires. Une clairière au nord
   pour le parachutage (réf. Les Carteaux).
2. **Le multi** : un joueur crée la partie (code de 4 lettres), les autres la rejoignent. PeerJS / WebRTC,
   l'hôte fait foi. Sans réseau, on joue seul.
3. **La boucle** : écouter Londres au poste (message personnel), baliser le L de 4 feux, attendre l'avion,
   le largage, porter le conteneur à deux jusqu'à la cache. Chef tournant à chaque étape.

Interface papier : fiche d'ordre, carnet (N), carte annotable et partagée (M), ordres (O), archives (J),
aide (H), sifflet (T). Touches de machine à écrire et vignettes à l'encre. Tous les sons sont synthétisés.

## Lancer

Il faut Chrome ou Edge récent sur PC (WebGPU).

```
pnpm install
pnpm dev      # serveur de développement
pnpm build    # dist/index.html, un seul fichier autonome
```

`dist/index.html` s'ouvre directement depuis le disque. Pour jouer à plusieurs, chacun ouvre ce fichier
(ou la même adresse web) : l'un clique « Créer la partie » et donne le code aux autres.

## Où est quoi

```
src/main.js        démarrage, boucle de jeu
src/maquis/        le jeu : sites (lieux), camp (objets), player, avatars, net (PeerJS), game (boucle), ui, sound, icons
src/world/         terrain et forêt de golden-line, réglés en forêt fermée avec les clairières du Maquis
src/render/        ciel, brume, lumière, ombres (golden-line)
src/vegetation/    arbres, herbe (golden-line)
```

`?still=1` arrête la boucle de rendu ; `window.__game.shoot(secondes, images)` fait avancer le jeu pour les captures.
