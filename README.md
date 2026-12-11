# Ombrefort

Jeu de cartes en temps réel, entre tower defense et roguelike. Vous descendez les douze étages d'un donjon envahi par les ombres. Vous partez avec quatre cartes, votre collection grandit à chaque étage et vous choisissez celles qui partent au combat, et vos tours gardent leurs blessures d'un combat à l'autre jusqu'au Gardien du douzième étage.

Le jeu est une PWA : sur téléphone, on l'installe depuis le navigateur et il fonctionne hors ligne.

## Jouer

```sh
npm install
npm run dev
```

Ouvrez l'URL affichée. `--host` est activé, donc le jeu est aussi accessible depuis un téléphone sur le même réseau.

En combat :

- toucher une carte puis le terrain, ou glisser la carte sur l'arène ;
- l'arène a deux couloirs, un par pont. Une troupe reste dans son couloir : elle peut s'écarter un peu pour contourner ou se battre, mais jamais passer dans l'autre. On peut la poser au milieu : elle apparaît là où on la lâche, puis rejoint à pied le couloir le plus proche ;
- les troupes se posent sous la rivière, puis remontent leur couloir vers les tours ennemies. Les sorts se lancent n'importe où et ne font qu'un tiers de leurs dégâts aux tours ;
- `1` à `4` pour choisir une carte, `Échap` pour annuler, `Espace` pour la pause.

## La descente

- **Étages** : 12. Pour conquérir un étage, il faut détruire le Cœur d'ombre, tout en haut de l'arène. Deux obélisques le protègent, un par couloir.
- **Ombres** : elles sortent d'une faille devant chaque obélisque, sans interruption tant que le Cœur tient, en groupes de plus en plus fournis. Les failles restent ouvertes même quand leur obélisque tombe, mais il en sort des groupes deux fois plus petits : seul le Cœur détruit arrête les ombres. Le Gardien (le Colosse) arrive avec la troisième vague aux étages 6 et 12.
- **Portes** : après chaque étage, on choisit la suivante parmi deux ou trois.
  - Combat : une carte en récompense.
  - Élite (dès l'étage 3) : un assaut renforcé, une relique puis une carte, souvent rare.
  - Feu de camp (dès l'étage 2) : réparer les tours, ou améliorer une carte d'un niveau (jusqu'au niveau 5).
  - Autel (dès l'étage 3) : retirer une carte, ou sceller un pacte (le donjon perd des PV contre une relique).
- **Deck** : on part de Lanciers, Archères, Lucioles et Météore. Le deck a 4 places, plus une tous les deux étages, jusqu'à 8. Une carte gagnée quand le deck est plein part en réserve. Entre deux étages, l'écran « Gérer le deck » permet de sortir ou faire entrer une carte, ou d'en échanger deux en touchant l'une puis l'autre. Seul le deck part au combat, et tant qu'il compte quatre cartes, la main n'en tient que trois.
- **Fusion** : deux exemplaires d'une même carte se fusionnent en une seule, d'un niveau au-dessus du meilleur des deux (niveau 5 au maximum), depuis « Gérer le deck ». La carte garde sa place dans le deck et son objet. Chaque niveau donne +20 % de PV et de dégâts à une troupe, +25 % à un sort. Les cartes affichent leur niveau, leurs PV et leurs dégâts (ou l'effet du sort et sa zone).
- **Objets** : un objet s'équipe sur une carte de troupe et change ses priorités. On en a deux au départ, et les élites et le Gardien en proposent d'autres. On les équipe entre deux étages, depuis « Équiper les troupes » sur la carte du donjon.
  - Bannière de siège : ignore les ombres et fonce sur les tours ennemies.
  - Cor de garde : reste de son côté de la rivière, défend, puis revient à son poste.
  - Œil du chasseur : vise les volants en priorité.
  - Lame du bourreau : vise l'ennemi le plus affaibli.
  - Brise-géant : vise l'ennemi le plus robuste.
- **Tours** : leurs PV passent d'un étage à l'autre. Une tour détruite reste en ruine jusqu'au prochain feu de camp. Si le donjon tombe, la descente est perdue.
- **Sauvegarde** : la partie est enregistrée dans le navigateur entre les étages et pendant les combats.

## Commandes

| Commande               | Rôle                                                              |
| ---------------------- | ----------------------------------------------------------------- |
| `npm run dev`          | serveur de dev avec rechargement à chaud                          |
| `npm run build`        | vérification des types puis build PWA dans `dist/`                |
| `npm run build:single` | build en une seule page autonome dans `dist-single/`, sans PWA    |
| `npm run preview`      | sert le build                                                     |
| `npm run typecheck`    | vérification des types seule                                      |
| `npm test`             | tests de la simulation et de la descente (Vitest)                 |
| `npm run icons`        | régénère les icônes PNG depuis `public/favicon.svg`               |

## Architecture

```
src/
  data/     constantes de l'arène, unités, cartes, reliques, salles
  sim/      simulation pure d'un combat : état, ciblage, déplacements, vagues, cartes
  run/      la descente : étages, portes, récompenses, feu de camp, autel, sauvegarde
  render/   dessin Canvas 2D de l'arène et des sprites
  ui/       HUD en HTML, écrans entre les étages, entrées, PWA
  app.ts    relie la descente, le combat en cours et la sauvegarde
  main.ts   boucle de jeu à pas fixe
tests/      tests du combat et de la descente
```

Règles qui tiennent le projet :

- **La simulation et la descente ne touchent jamais au DOM ni à `Math.random`.** Le combat avance par pas fixes (`TICK`, 1/60 s). Les nombres aléatoires viennent d'un générateur à graine stocké dans l'état. À graine et actions égales, une partie se rejoue à l'identique.
- **L'équilibrage vit dans `src/data/`.**
- **L'état est du JSON pur**, ce qui rend la sauvegarde triviale.
- **Le rendu lit l'état sans le modifier.**

## Déploiement

Le workflow `Pages` publie `dist/` sur GitHub Pages à chaque push sur `main`. Il faut d'abord :

- choisir « GitHub Actions » comme source dans *Settings → Pages* ;
- créer la variable de dépôt `PAGES_ENABLED` avec la valeur `true`.

## Feuille de route

- [x] PWA installable et jouable hors ligne
- [x] Descente roguelike : étages, deck qui grandit, reliques, feu de camp, autel
- [x] Gestion du deck et de la réserve
- [x] Combats offensifs : détruire le Cœur d'ombre, deux couloirs séparés
- [x] Objets à équiper pour régler les priorités des troupes
- [x] Fusion des cartes en double, stats affichées sur les cartes
- [ ] Équilibrage : simulateur de parties automatiques en ligne de commande
- [ ] Son et musique
- [ ] Progression entre les descentes (déblocage de cartes)
- [ ] Application Android avec Capacitor
