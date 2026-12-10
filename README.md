# Ombrefort

Tower defense solo en temps réel, joué avec des cartes. Les ombres sortent de deux failles et descendent vers votre donjon par les ponts de la rivière. Avec une main de quatre cartes payées en mana, vous posez troupes et sorts pour tenir douze vagues. Toutes les trois vagues, vous choisissez un bonus.

## Jouer

```sh
npm install
npm run dev
```

Ouvrez l'URL affichée. `--host` est activé, donc le jeu est aussi accessible depuis un téléphone sur le même réseau.

Contrôles :

- toucher une carte puis le terrain, ou glisser la carte sur l'arène ;
- les troupes se posent sous la rivière, les sorts n'importe où ;
- `1` à `4` pour choisir une carte, `Échap` pour annuler, `Espace` pour la pause.

## Commandes

| Commande            | Rôle                                                  |
| ------------------- | ----------------------------------------------------- |
| `npm run dev`       | serveur de dev avec rechargement à chaud              |
| `npm run build`     | vérification des types puis build dans `dist/`        |
| `npm run preview`   | sert le build                                         |
| `npm run typecheck` | vérification des types seule                          |
| `npm test`          | tests de la simulation (Vitest)                       |

Le build produit un unique `dist/index.html` autonome (scripts et styles inclus), facile à héberger ou à partager.

## Architecture

```
src/
  data/     constantes de l'arène, unités, cartes, vagues, bonus
  sim/      simulation pure : état, ciblage, déplacements, vagues, cartes
  render/   dessin Canvas 2D de l'arène et des sprites
  ui/       HUD en HTML (main, mana, écrans) et gestion des entrées
  main.ts   boucle de jeu à pas fixe
tests/      tests de la simulation
```

Règles qui tiennent le projet :

- **La simulation ne touche jamais au DOM ni à `Math.random`.** Elle avance par pas fixes (`TICK`, 1/60 s) et tire ses nombres d'un générateur à graine stocké dans l'état. À graine et actions égales, une partie se rejoue à l'identique. C'est ce qui permet de la tester, de faire jouer des parties automatiques pour l'équilibrage, et plus tard des replays ou des défis à graine fixe.
- **L'équilibrage vit dans `src/data/`.** Points de vie, dégâts, coûts, budget des vagues et bonus sont des données.
- **Le rendu lit l'état sans le modifier.**

## Feuille de route

- [ ] Équilibrage : simulateur de parties automatiques en ligne de commande
- [ ] Son et musique
- [ ] Progression entre les parties (déblocage de cartes, construction du paquet)
- [ ] Cibles à attaquer côté ennemi (les failles)
- [ ] PWA installable
- [ ] Application Android avec Capacitor
