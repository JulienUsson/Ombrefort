# Ombrefort

Jeu de cartes en temps réel, entre tower defense et roguelike. Vous descendez les dix étages d'un donjon envahi par les ombres. Vous choisissez quatre cartes de départ, votre collection grandit à chaque étage et vous choisissez celles qui partent au combat, et votre donjon garde ses blessures d'un combat à l'autre jusqu'au Gardien du dixième étage. Chaque descente dure une vingtaine de minutes.

Le jeu est une PWA : sur téléphone, on l'installe depuis le navigateur et il fonctionne hors ligne.

## Jouer

```sh
npm install
npm run dev
```

Ouvrez l'URL affichée. `--host` est activé, donc le jeu est aussi accessible depuis un téléphone sur le même réseau.

En combat :

- toucher une carte puis le terrain, ou glisser la carte sur l'arène ;
- chaque étage a son agencement : un, deux ou trois ponts, donc autant de couloirs, et une rangée de deux à quatre tours d'ombre en haut (Deux ponts, Pont central, Ponts décalés, Trois ponts, Le goulet, Ponts larges, Grand rempart). Le nom de l'agencement s'affiche au début de l'assaut ;
- une troupe reste dans son couloir : elle peut s'écarter un peu pour contourner ou se battre, mais jamais passer dans un autre. On peut la poser entre deux couloirs : elle apparaît là où on la lâche, puis rejoint à pied le plus proche. Quand toutes les tours de son couloir sont tombées, elle part vers le couloir le plus proche où il en reste. Les troupes d'un couloir visent ensemble la tour la plus proche de leur pont ;
- les troupes se posent sous la rivière, puis remontent leur couloir vers les tours ennemies. Les sorts se lancent n'importe où et ne font qu'un tiers de leurs dégâts aux tours ;
- `1` à `4` pour choisir une carte, `Échap` pour annuler, `Espace` pour la pause.

## La descente

- **Étages** : 10. Pour conquérir un étage, il faut détruire toutes les tours d'ombre de la rangée du haut. Plus elles sont nombreuses, moins chacune a de PV et de dégâts.
- **Ombres** : elles surgissent n'importe où dans la moitié haute de l'arène, dans un couloir au hasard, sans interruption tant qu'il reste une tour, en groupes de plus en plus fournis. Un couloir dont toutes les tours sont tombées reçoit des groupes deux fois plus petits. Avec un seul pont, les vagues sont plus légères, puisque toutes les ombres passent au même endroit. Passé deux minutes et demie de combat, les vagues grossissent et s'enchaînent de plus en plus vite.
- **Bestiaire des ombres** : Rôdeur, Chauve-ombre et Cracheur (étages 1-2), Boutefeu (3, explose sur la première cible au sol), Brute, Chaman (4, soigne les ombres autour de lui), Bélier, Spectre (5, volant robuste), Carapace (5, armure qui retire 30 dégâts par coup, sauf aux sorts), Mère des larves (6, pond trois larves toutes les 7 s), Mortier (7, artillerie à longue portée) et le Colosse.
- **IA des ombres** : quand vos troupes attaquent une tour, une partie des groupes surgit juste devant elles pour les intercepter ; les autres partent par le couloir que vous défendez le moins. Quand votre mana tombe presque à zéro, le groupe suivant arrive plus tôt. Le Gardien (le Colosse) arrive avec la troisième vague aux étages 5 et 10 (deux Colosses au dixième).
- **Difficulté** : à chaque étage, les vagues grossissent et les ombres gagnent en PV et en dégâts, de moins en moins vite (+60 % de PV et +28 % de dégâts au dixième étage). En face, votre mana se recharge un peu plus vite à chaque étage dès le troisième, jusqu'à ×1,4 au dixième, affiché à côté de la barre de mana.
- **Carte du donjon** : toute la descente est visible dès le départ, avec des chemins qui se séparent et se rejoignent, à la manière des roguelikes de cartes. On avance d'une salle reliée à la précédente, ce qui permet de prévoir sa route (« une élite, puis le feu de camp »). Les étages 5 et 10 n'ont qu'une salle, le Gardien ; les étages 4 et 9 n'offrent que des feux de camp et des boutiques. Deux salles sans combat ne se suivent jamais, et les étages 3 et 8 ne proposent que des combats : chaque chemin compte au moins six combats.
  - Combat : de l'or et une carte en récompense.
  - Élite (dès l'étage 3) : un assaut renforcé, plus d'or, une relique puis une carte, souvent rare.
  - Feu de camp : réparer le donjon, ou donner 2 exemplaires à une carte.
  - Autel (dès l'étage 3) : retirer une carte, ou sceller un pacte (le donjon perd des PV contre une relique).
  - Boutique (dès l'étage 2) : quatre cartes, deux reliques, une réparation du donjon et le retrait d'une carte, de plus en plus cher.
  - Inconnu : un événement à choix, jamais le même deux fois dans une descente. Le marchand d'ombres, le prisonnier (une carte gratuite, mais la salle suivante devient une élite), la fontaine trouble, le joueur de dés, l'armurerie abandonnée, le défi du champion (une élite qui rapporte une prime) et le sanctuaire oublié.
- **Or** : 40 au départ, gagné à chaque combat, dépensé à la boutique et dans certains événements.
- **Draft** : la descente commence par le choix de quatre cartes, chacune entre deux propositions : d'abord une troupe qui touche les volants, puis deux troupes, puis un sort. Chaque paire contient au moins une carte commune.
- **Cartes** : 20 cartes. Troupes : Lanciers, Archères, Lucioles, Bombardier, Faucon, Écuyers, Chevalier, Sapeur (fonce sur un bâtiment et explose), Golem, Mage de braise, Baliste, Cavalier (ne vise que les bâtiments), Prêtresse (soigne les troupes autour d'elle), Nécromante (relève deux squelettes toutes les 6 s). Sorts : Flèches, Météore, Gel, Soin, Éclair, Rage (vos troupes vont et frappent 40 % plus vite).
- **Bestiaire** : depuis l'accueil, la carte de l'étage ou la pause, deux onglets décrivent toutes vos cartes (et le squelette invoqué) et toutes les ombres, avec leurs PV, dégâts, portée, vitesse et particularités.
- **Reliques** : 23 reliques, gagnées sur les élites et le Gardien, rangées par archétype pour bâtir une stratégie : Essaim (unité en plus, soin à la mort), Nécro (troupes qui se relèvent en squelettes, squelettes renforcés, mana à chaque ombre tuée), Sorts (premier sort gratuit, sorts moins chers, sorts qui enragent, foudre périodique), Colosses (PV des grosses troupes, mêlée qui frappe en zone), Volants (moins chers, plus forts), Siège (dégâts aux tours, mana et soin à chaque tour abattue), Donjon et Général. Le bestiaire a un onglet Reliques.
- **Deck** : le deck a 4 places, plus une tous les deux étages, jusqu'à 8. Une carte gagnée quand le deck est plein part en réserve. Entre deux étages, l'écran « Gérer le deck » permet de sortir ou faire entrer une carte, ou d'en échanger deux en touchant l'une puis l'autre. Seul le deck part au combat, et tant qu'il compte quatre cartes, la main n'en tient que trois.
- **Exemplaires** : le butin ne donne que des cartes de niveau 1. Une carte gagnée alors qu'on la possède déjà s'ajoute à ses exemplaires : il en faut 2 pour le niveau 2, 4 pour le niveau 3, 7 pour le niveau 4 et 11 pour le niveau 5. Les cartes affichent leurs exemplaires vers le prochain niveau. Une carte au niveau 5 n'est plus proposée au butin. Chaque niveau donne +20 % de PV et de dégâts à une troupe, +25 % à un sort. Les cartes affichent leur niveau, leurs PV et leurs dégâts (ou l'effet du sort et sa zone).
- **Donjon** : votre seule tour, en bas au centre. Ses PV passent d'un étage à l'autre, et s'il tombe, la descente est perdue.
- **Éclats** : chaque descente finie, gagnée ou perdue, rapporte 8 éclats par étage conquis, 60 de plus pour une victoire, et 10 % de plus par niveau d'Ascension. Les éclats débloquent pour de bon de nouvelles cartes et reliques : on commence avec 15 cartes et 12 reliques, et 16 déblocages arrivent dans l'ordre (Sapeur à 30 éclats, puis Hache de guerre, Prêtresse, Calice de sang, Nécromante…). L'accueil affiche le prochain déblocage, et le bestiaire marque ce qui reste à débloquer.
- **Ascension** : gagner une descente débloque le niveau d'Ascension suivant, jusqu'à 10. On choisit son niveau sur l'accueil, et chaque niveau ajoute une contrainte aux précédentes : ombres plus robustes, moins d'or, donjon entamé, plus d'élites, ombres plus féroces, boutique plus chère, feu de camp affaibli, vagues plus fournies, mana plus lent, deux Colosses au cinquième étage.
- **Sauvegarde** : la partie est enregistrée dans le navigateur entre les étages et pendant les combats, et la progression (éclats, Ascension) à la fin de chaque descente.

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
  run/      la descente : carte du donjon, or, récompenses, salles, événements, sauvegarde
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
- [x] Combats offensifs : détruire toutes les tours ennemies, couloirs séparés
- [x] Agencements d'étage variés, une seule tour à défendre, ombres qui surgissent partout
- [x] Fusion des cartes en double, stats affichées sur les cartes
- [x] Draft du deck de départ, 20 cartes dont soin, invocation et kamikaze
- [x] Bestiaire des troupes et des ombres
- [x] 13 types d'ombres : soigneur, kamikaze, volant lourd, armure, pondeuse, artillerie
- [x] Reliques à synergies, par archétype
- [x] Carte du donjon à embranchements, or, boutique et événements
- [x] Descente plus courte : 10 étages, combats plus intenses
- [x] Progression entre les descentes : éclats, déblocages, 10 niveaux d'Ascension
- [ ] Équilibrage : simulateur de parties automatiques en ligne de commande
- [ ] Son et musique
- [ ] Application Android avec Capacitor
