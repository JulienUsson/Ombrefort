import type { App } from '../app';
import { CARDS, MAX_LEVEL, RELICS } from '../data/cards';
import { FLOORS, MIN_DECK, ROOMS } from '../data/run';
import { UNITS } from '../data/units';
import { canPact, canPurge, currentFloor, pactCost, upgradable } from '../run/run';
import type { Run } from '../run/types';
import type { CardId, CardInst } from '../sim';
import { escapeHtml as h } from './dom';
import type { Install } from './pwa';

type Icons = Record<CardId, string>;

const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n > 1 ? many : one}`;

export const stars = (lvl: number): string => (lvl > 1 ? '★'.repeat(lvl - 1) : '');

function tile(icons: Icons, key: CardId, lvl: number, attrs = '', extra = ''): string {
  const c = CARDS[key];
  const tag = attrs ? 'button' : 'div';
  return `<${tag} class="tile${c.rarity === 'rare' ? ' rare' : ''}" ${attrs}><span class="cost">${c.cost}</span><span class="stars">${stars(lvl)}</span><img src="${icons[key]}" alt=""><b>${h(c.name)}</b><small>${h(c.desc)}</small>${extra}</${tag}>`;
}

const deckTiles = (icons: Icons, deck: readonly CardInst[], act?: string, extra?: (c: CardInst) => string): string =>
  `<div class="tiles">${[...deck]
    .sort((a, b) => CARDS[a.key].cost - CARDS[b.key].cost || a.key.localeCompare(b.key))
    .map((c) => tile(icons, c.key, c.lvl, act ? `data-act="${act}" data-arg="${c.uid}"` : '', extra?.(c) ?? ''))
    .join('')}</div>`;

function towers(run: Run): string {
  const names = ['Tour gauche', 'Tour droite', 'Donjon'];
  const max = [UNITS.tower.hp, UNITS.tower.hp, UNITS.king.hp];
  return `<div class="towers">${run.towers
    .map((hp, i) => {
      const m = max[i] ?? 1;
      const label = hp === null || hp <= 0 ? 'détruite' : `${Math.round(hp)} / ${m}`;
      return `<div><span>${names[i]}</span><span class="hp"><i style="width:${Math.max(0, ((hp ?? 0) / m) * 100)}%"></i></span><span>${label}</span></div>`;
    })
    .join('')}</div>`;
}

const relicChips = (run: Run): string =>
  run.relics.length ? `<div class="relics">${run.relics.map((r) => `<span>${h(RELICS[r].name)}</span>`).join('')}</div>` : '';

function title(app: App, install: Install): string {
  const save = app.saved;
  const resume = save
    ? `<button class="btn" data-act="continue">Continuer, étage ${currentFloor(save.run)}</button><button class="btn alt" data-act="new">Nouvelle descente</button>`
    : '<button class="btn" data-act="new">Commencer la descente</button>';
  const inst = install.canPrompt
    ? '<button class="btn alt" data-act="install">Installer le jeu</button>'
    : install.iosHint
      ? '<p class="note">Pour l\'installer : bouton Partager, puis « Sur l\'écran d\'accueil ».</p>'
      : '';
  const best = app.best ? `<p class="note">Record : étage ${app.best} sur ${FLOORS}.</p>` : '';
  return `<h2 id="ovt">Ombrefort</h2><p>Descendez les ${FLOORS} étages du donjon. Vous partez avec 4 cartes, votre deck grandit à chaque étage, et vos tours gardent leurs blessures jusqu'au bout.</p><div class="acts">${resume}${inst}</div>${best}`;
}

function map(run: Run): string {
  const floor = currentFloor(run);
  const doors = run.doors
    .map((k, i) => `<button class="door ${k}" data-act="door" data-arg="${i}"><b>${ROOMS[k].name}</b><span>${ROOMS[k].desc}</span></button>`)
    .join('');
  const lead = run.doors.length > 1 ? 'Choisissez une porte.' : run.doors[0] === 'boss' ? 'Le Gardien vous attend.' : 'Une seule porte mène plus bas.';
  return `<h3 id="ovt">Étage ${floor} sur ${FLOORS}</h3><p>${lead}</p>${towers(run)}<div class="opts">${doors}</div><div class="acts"><button class="link" data-act="deck">Voir le deck (${plural(run.deck.length, 'carte')})</button></div>`;
}

function reward(run: Run, icons: Icons): string {
  const r = run.reward;
  if (!r) return '';
  if (r.relics.length) {
    const opts = r.relics
      .map((id) => `<button class="opt" data-act="relic" data-arg="${id}"><b>${h(RELICS[id].name)}</b><span>${h(RELICS[id].desc)}</span></button>`)
      .join('');
    return `<h3 id="ovt">Butin</h3><p>Choisissez une relique. Elle vous suit jusqu'à la fin de la descente.</p><div class="opts">${opts}</div><div class="acts"><button class="link" data-act="relic" data-arg="">Passer</button></div>`;
  }
  const cards = r.cards.map((k) => tile(icons, k, 1, `data-act="card" data-arg="${k}"`)).join('');
  return `<h3 id="ovt">Étage tenu</h3><p>Ajoutez une carte à votre deck (${plural(run.deck.length, 'carte')} actuellement).</p><div class="tiles">${cards}</div><div class="acts"><button class="link" data-act="card" data-arg="">Passer</button></div>`;
}

function camp(run: Run): string {
  const up = upgradable(run).length > 0;
  return `<h3 id="ovt">Feu de camp</h3><p>Un moment de répit avant de descendre.</p>${towers(run)}<div class="opts"><button class="opt" data-act="repair"><b>Réparer les tours</b><span>Chaque tour regagne la moitié de ses PV. Une tour détruite se relève.</span></button><button class="opt" data-act="forge"${up ? '' : ' disabled'}><b>Améliorer une carte</b><span>${up ? 'Une carte gagne un niveau : +20 % de PV et de dégâts, +25 % pour un sort.' : 'Toutes vos cartes sont au niveau maximum.'}</span></button></div>`;
}

const forge = (run: Run, icons: Icons): string =>
  `<h3 id="ovt">Améliorer une carte</h3><p>Choisissez la carte à renforcer.</p>${deckTiles(icons, upgradable(run), 'upgrade', (c) => `<span class="up">Niv. ${c.lvl} → ${c.lvl + 1}</span>`)}<div class="acts"><button class="link" data-act="back">Retour</button></div>`;

function altar(run: Run): string {
  const purge = canPurge(run);
  const pact = canPact(run);
  return `<h3 id="ovt">Autel</h3><p>Une flamme froide brûle sur la pierre.</p><div class="opts"><button class="opt" data-act="purge-open"${purge ? '' : ' disabled'}><b>Retirer une carte</b><span>${purge ? 'Un deck plus court revient plus vite à vos meilleures cartes.' : `Il faut plus de ${MIN_DECK} cartes.`}</span></button><button class="opt" data-act="pact"${pact ? '' : ' disabled'}><b>Sceller un pacte</b><span>Le donjon perd ${pactCost()} PV, vous choisissez une relique.</span></button></div><div class="acts"><button class="link" data-act="leave">Partir</button></div>`;
}

const purge = (run: Run, icons: Icons): string =>
  `<h3 id="ovt">Retirer une carte</h3><p>Elle quitte le deck pour le reste de la descente.</p>${deckTiles(icons, run.deck, 'purge')}<div class="acts"><button class="link" data-act="back">Retour</button></div>`;

const deck = (run: Run, icons: Icons): string =>
  `<h3 id="ovt">Votre deck</h3><p>${plural(run.deck.length, 'carte')}, niveau maximum ${MAX_LEVEL}.</p>${relicChips(run)}${deckTiles(icons, run.deck)}<div class="acts"><button class="btn" data-act="close">Fermer</button></div>`;

const pause = (): string =>
  '<h3 id="ovt">Pause</h3><p>Les ombres attendent.</p><div class="acts"><button class="btn" data-act="resume">Reprendre</button><button class="btn alt" data-act="deck">Voir le deck</button><button class="link" data-act="abandon">Abandonner la descente</button></div>';

function end(app: App, run: Run, won: boolean): string {
  const head = won ? 'Ombrefort tient bon' : 'Le donjon est tombé';
  const body = won
    ? `Les ${FLOORS} étages sont tenus, avec un deck de ${plural(run.deck.length, 'carte')} et ${plural(run.relics.length, 'relique')}.`
    : `Chute à l'étage ${run.floor} sur ${FLOORS}.`;
  return `<h2 id="ovt">${head}</h2><p>${body} ${plural(run.kills, 'ombre vaincue', 'ombres vaincues')}.</p><p class="note">Record : étage ${app.best} sur ${FLOORS}.</p><div class="acts"><button class="btn" data-act="new">Nouvelle descente</button><button class="link" data-act="title">Accueil</button></div>`;
}

export function overlayKey(app: App): string | null {
  const run = app.run;
  if (!run) return 'title';
  if (app.deckOpen) return 'deck';
  if (run.screen === 'fight') return app.fight?.paused ? 'pause' : null;
  return run.screen;
}

export function renderOverlay(app: App, key: string, icons: Icons, install: Install): string {
  const run = app.run;
  if (key === 'title' || !run) return title(app, install);
  switch (key) {
    case 'deck':
      return deck(run, icons);
    case 'pause':
      return pause();
    case 'map':
      return map(run);
    case 'reward':
      return reward(run, icons);
    case 'camp':
      return camp(run);
    case 'forge':
      return forge(run, icons);
    case 'altar':
      return altar(run);
    case 'purge':
      return purge(run, icons);
    case 'over':
      return end(app, run, false);
    case 'victory':
      return end(app, run, true);
    default:
      return '';
  }
}
