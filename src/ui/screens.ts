import type { App } from '../app';
import { CARDS, RELICS, levelMult } from '../data/cards';
import { ITEMS } from '../data/items';
import { DECK_GROWTH_EVERY, FLOORS, MAX_DECK, MIN_DECK, ROOMS } from '../data/run';
import { UNITS } from '../data/units';
import {
  canEditDeck,
  canEquip,
  canPact,
  canPurge,
  currentFloor,
  capacityAt,
  deckCapacity,
  deckCards,
  fusions,
  pactCost,
  reserveCards,
  upgradable,
} from '../run/run';
import type { Run } from '../run/types';
import type { CardId, CardInst, ItemId } from '../sim';
import { escapeHtml as h } from './dom';
import type { Install } from './pwa';

type Icons = Record<CardId, string>;

const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n > 1 ? many : one}`;

export const stars = (lvl: number): string => (lvl > 1 ? '★'.repeat(lvl - 1) : '');

export function statLine(key: CardId, lvl: number): string {
  const c = CARDS[key];
  const m = levelMult(key, lvl);
  if (c.kind === 'spell') {
    const label = c.effect === 'heal' ? 'Soin' : 'Dégâts';
    const n = c.targets ? ` ×${c.targets}` : '';
    return `<span class="st"><i>${label}</i> ${Math.round(c.amount * m)}${n}</span><span class="st"><i>Zone</i> ${c.radius}</span>`;
  }
  const u = UNITS[c.unit];
  const n = c.count > 1 ? ` ×${c.count}` : '';
  return `<span class="st"><i>PV</i> ${Math.round(u.hp * m)}${n}</span><span class="st"><i>Dég</i> ${Math.round(u.dmg * m)}</span>`;
}

function tile(icons: Icons, key: CardId, lvl: number, attrs = '', extra = ''): string {
  const c = CARDS[key];
  const tag = attrs.includes('data-act') ? 'button' : 'div';
  return `<${tag} class="tile${c.rarity === 'rare' ? ' rare' : ''}" ${attrs}><span class="cost">${c.cost}</span><span class="stars">${stars(lvl)}</span><img src="${icons[key]}" alt=""><b>${h(c.name)}</b><span class="lvl">Niv. ${lvl}</span><small>${h(c.desc)}</small><span class="sts">${statLine(key, lvl)}</span>${extra}</${tag}>`;
}

const deckTiles = (
  icons: Icons,
  deck: readonly CardInst[],
  act?: string,
  extra?: (c: CardInst) => string,
  disabled = false,
  pick: number | null = null,
): string =>
  `<div class="tiles">${[...deck]
    .sort((a, b) => CARDS[a.key].cost - CARDS[b.key].cost || a.key.localeCompare(b.key))
    .map((c) =>
      tile(
        icons,
        c.key,
        c.lvl,
        act ? `data-act="${act}" data-arg="${c.uid}"${disabled ? ' disabled' : ''}${c.uid === pick ? ' data-picked' : ''}` : '',
        (extra?.(c) ?? '') + itemTag(c),
      ),
    )
    .join('')}</div>`;

const itemTag = (c: CardInst): string => (c.item ? `<span class="tag item">${h(ITEMS[c.item].name)}</span>` : '');

const inReserve = (run: Run) => (c: CardInst) => (run.deck.includes(c.uid) ? '' : '<span class="tag">En réserve</span>');

const deckLine = (run: Run): string => {
  const spare = reserveCards(run).length;
  return `${run.deck.length} / ${deckCapacity(run)}${spare ? `, ${plural(spare, 'carte')} en réserve` : ''}`;
};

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
  return `<h3 id="ovt">Étage ${floor} sur ${FLOORS}</h3><p>${lead}</p>${towers(run)}<div class="opts">${doors}</div><div class="acts"><button class="btn alt" data-act="deck">Gérer le deck (${deckLine(run)})</button><button class="btn alt" data-act="equip">Équiper les troupes${run.items.length ? ` (${plural(run.items.length, 'objet')})` : ''}</button></div>`;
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
  if (r.items.length) {
    const opts = r.items
      .map((id) => `<button class="opt" data-act="item" data-arg="${id}"><b>${h(ITEMS[id].name)}</b><span>${h(ITEMS[id].desc)}</span></button>`)
      .join('');
    return `<h3 id="ovt">Butin</h3><p>Choisissez un objet. Vous pourrez l'équiper sur une troupe depuis la carte du donjon.</p><div class="opts">${opts}</div><div class="acts"><button class="link" data-act="item" data-arg="">Passer</button></div>`;
  }
  const owned = (k: CardId) => run.cards.filter((c) => c.key === k).length;
  const cards = r.cards
    .map((k) => tile(icons, k, 1, `data-act="card" data-arg="${k}"`, owned(k) ? `<span class="tag">Déjà ${owned(k) > 1 ? `${owned(k)} exemplaires` : 'dans la collection'} : fusion possible</span>` : ''))
    .join('');
  return `<h3 id="ovt">Étage conquis</h3><p>${run.deck.length < capacityAt(run.floor + 1) ? 'Choisissez une carte : elle rejoint directement votre deck.' : 'Choisissez une carte : votre deck est plein, elle part en réserve.'}</p><div class="tiles">${cards}</div><div class="acts"><button class="link" data-act="card" data-arg="">Passer</button></div>`;
}

function camp(run: Run): string {
  const up = upgradable(run).length > 0;
  return `<h3 id="ovt">Feu de camp</h3><p>Un moment de répit avant de descendre.</p>${towers(run)}<div class="opts"><button class="opt" data-act="repair"><b>Réparer les tours</b><span>Chaque tour regagne la moitié de ses PV. Une tour détruite se relève.</span></button><button class="opt" data-act="forge"${up ? '' : ' disabled'}><b>Améliorer une carte</b><span>${up ? 'Une carte gagne un niveau : +20 % de PV et de dégâts, +25 % pour un sort.' : 'Toutes vos cartes sont au niveau maximum.'}</span></button></div>`;
}

const forge = (run: Run, icons: Icons): string =>
  `<h3 id="ovt">Améliorer une carte</h3><p>Choisissez la carte à renforcer.</p>${deckTiles(icons, upgradable(run), 'upgrade', (c) => `<span class="up">Niv. ${c.lvl} → ${c.lvl + 1}</span>${inReserve(run)(c)}`)}<div class="acts"><button class="link" data-act="back">Retour</button></div>`;

function altar(run: Run): string {
  const purge = canPurge(run);
  const pact = canPact(run);
  return `<h3 id="ovt">Autel</h3><p>Une flamme froide brûle sur la pierre.</p><div class="opts"><button class="opt" data-act="purge-open"${purge ? '' : ' disabled'}><b>Retirer une carte</b><span>${purge ? 'Un deck plus court revient plus vite à vos meilleures cartes.' : `Il faut plus de ${MIN_DECK} cartes.`}</span></button><button class="opt" data-act="pact"${pact ? '' : ' disabled'}><b>Sceller un pacte</b><span>Le donjon perd ${pactCost()} PV, vous choisissez une relique.</span></button></div><div class="acts"><button class="link" data-act="leave">Partir</button></div>`;
}

const purge = (run: Run, icons: Icons): string =>
  `<h3 id="ovt">Retirer une carte</h3><p>Elle quitte votre collection pour le reste de la descente.</p>${deckTiles(icons, run.cards, 'purge', inReserve(run))}<div class="acts"><button class="link" data-act="back">Retour</button></div>`;

function fuseBlock(run: Run, edit: boolean): string {
  const list = fusions(run);
  if (!list.length) return '';
  const opts = list
    .map(
      (f) =>
        `<button class="opt" data-act="fuse" data-arg="${f.key}"${edit ? '' : ' disabled'}><b>Fusionner : ${h(CARDS[f.key].name)}</b><span>Niv. ${f.from[0]} + niv. ${f.from[1]} → une seule carte niv. ${f.to}.</span></button>`,
    )
    .join('');
  return `<h4>Fusions</h4><div class="opts">${opts}</div>`;
}

function deck(run: Run, icons: Icons, pick: number | null): string {
  const edit = canEditDeck(run);
  const cap = deckCapacity(run);
  const active = deckCards(run);
  const spare = reserveCards(run);
  const locked = run.deck.length <= MIN_DECK && !spare.length;
  const picked = pick === null ? undefined : run.cards.find((c) => c.uid === pick);
  const lead = !edit
    ? 'Le deck se modifie entre deux étages.'
    : picked
      ? run.deck.includes(picked.uid)
        ? `Touchez la carte de réserve qui remplace ${h(CARDS[picked.key].name)}.`
        : `Touchez la carte du deck que ${h(CARDS[picked.key].name)} remplace.`
      : spare.length
        ? 'Touchez une carte pour la sortir du deck ou l\'y faire entrer. Deck plein ou au minimum : touchez une carte, puis celle à échanger.'
        : 'Seul le deck part au combat. Les cartes gagnées quand le deck est plein vont en réserve.';
  const act = edit ? 'toggle' : undefined;
  const spareTiles = spare.length
    ? deckTiles(icons, spare, act, undefined, false, pick)
    : '<p class="note">Aucune carte en réserve.</p>';
  return `<h3 id="ovt">Votre deck</h3><p>${lead}</p>${relicChips(run)}<h4>Deck ${active.length} / ${cap}</h4>${deckTiles(icons, active, act, undefined, locked, pick)}<h4>Réserve</h4>${spareTiles}${fuseBlock(run, edit)}<p class="note">Au moins ${MIN_DECK} cartes. Le deck gagne une place tous les ${DECK_GROWTH_EVERY} étages, jusqu'à ${MAX_DECK}.</p><div class="acts"><button class="btn" data-act="close">Fermer</button></div>`;
}

function equip(run: Run, icons: Icons, pick: ItemId | null): string {
  const edit = canEditDeck(run);
  const troops = [...deckCards(run), ...reserveCards(run)].filter((c) => CARDS[c.key].kind === 'troop');
  const counts = new Map<ItemId, number>();
  for (const i of run.items) counts.set(i, (counts.get(i) ?? 0) + 1);
  const chips = counts.size
    ? `<div class="opts items">${[...counts]
        .map(
          ([id, n]) =>
            `<button class="opt${id === pick ? ' picked' : ''}" data-act="item-pick" data-arg="${id}"${edit ? '' : ' disabled'}><b>${h(ITEMS[id].name)}${n > 1 ? ` × ${n}` : ''}</b><span>${h(ITEMS[id].desc)}</span></button>`,
        )
        .join('')}</div>`
    : '<p class="note">Aucun objet en réserve. Les élites et le Gardien en laissent.</p>';
  const lead = !edit
    ? 'L\'équipement se change entre deux étages.'
    : pick
      ? `Touchez la troupe qui recevra : ${h(ITEMS[pick].name)}.`
      : 'Touchez un objet, puis la troupe qui le porte. Touchez une troupe équipée pour lui retirer son objet.';
  const tiles = `<div class="tiles">${troops
    .map((c) => {
      const ok = edit && (!pick || canEquip(c, pick));
      const reserve = run.deck.includes(c.uid) ? '' : '<span class="tag">En réserve</span>';
      return tile(icons, c.key, c.lvl, `data-act="equip-card" data-arg="${c.uid}"${ok ? '' : ' disabled'}`, reserve + itemTag(c));
    })
    .join('')}</div>`;
  return `<h3 id="ovt">Équipement</h3><p>${lead}</p><h4>Objets</h4>${chips}<h4>Troupes</h4>${tiles}<p class="note">Une troupe ne porte qu'un objet. Les objets de mouvement ne vont pas sur la Baliste.</p><div class="acts"><button class="btn" data-act="close">Fermer</button></div>`;
}

const pause = (): string =>
  '<h3 id="ovt">Pause</h3><p>Les ombres attendent.</p><div class="acts"><button class="btn" data-act="resume">Reprendre</button><button class="btn alt" data-act="deck">Voir le deck</button><button class="link" data-act="abandon">Abandonner la descente</button></div>';

function end(app: App, run: Run, won: boolean): string {
  const head = won ? 'Ombrefort tient bon' : 'Le donjon est tombé';
  const body = won
    ? `Les ${FLOORS} étages sont tenus, avec ${plural(run.cards.length, 'carte')} et ${plural(run.relics.length, 'relique')}.`
    : `Chute à l'étage ${run.floor} sur ${FLOORS}.`;
  return `<h2 id="ovt">${head}</h2><p>${body} ${plural(run.kills, 'ombre vaincue', 'ombres vaincues')}.</p><p class="note">Record : étage ${app.best} sur ${FLOORS}.</p><div class="acts"><button class="btn" data-act="new">Nouvelle descente</button><button class="link" data-act="title">Accueil</button></div>`;
}

export function overlayKey(app: App): string | null {
  const run = app.run;
  if (!run) return 'title';
  if (app.deckOpen) return 'deck';
  if (app.equipOpen) return 'equip';
  if (run.screen === 'fight') return app.fight?.paused ? 'pause' : null;
  return run.screen;
}

export function renderOverlay(app: App, key: string, icons: Icons, install: Install): string {
  const run = app.run;
  if (key === 'title' || !run) return title(app, install);
  switch (key) {
    case 'deck':
      return deck(run, icons, app.pick);
    case 'equip':
      return equip(run, icons, app.itemPick);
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
