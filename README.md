# Maquis (prototype web)

Jeu coopératif privé entre amis : un maquis du Vercors, automne 1943. Prototype web en Three.js (WebGPU).

Le rendu (terrain, forêt, herbe, ciel, brume, lumière, ombres) vient de
[The Golden Line](https://github.com/StarKnightt/golden-line), sous licence MIT,
© 2026 Prasenjit (StarKnightt). Voir `LICENSE`. Le train, les rails, les gares et l'eau ne sont pas utilisés.

## Ce que fait le prototype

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
