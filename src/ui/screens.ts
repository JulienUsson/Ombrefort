import type { App } from '../app';
import { CARDS, RELICS, RELIC_IDS, levelMult } from '../data/cards';
import { EVENTS } from '../data/events';
import { ASCENSIONS, type Unlock } from '../data/meta';
import { DECK_GROWTH_EVERY, DRAFT_ROUNDS, FLOORS, FORGE_COPIES, MAX_DECK, MIN_DECK, ROOMS, SHOP } from '../data/run';
import { GROUPS, SHADOWS, UNITS } from '../data/units';
import { unitIcon } from '../render/icons';
import {
  canEditDeck,
  canPact,
  canPurge,
  currentFloor,
  capacityAt,
  deckCapacity,
  copiesOf,
  levelOf,
  nextLevelAt,
  deckCards,
  pactCost,
  reserveCards,
  purgePrice,
  reachable,
  upgradable,
} from '../run/run';
import { ascension, cardsAt, nextUnlock, relicsAt } from '../run/meta';
import { canShopPurge, cardPrice, eventOptions, healPrice, relicPrice } from '../run/rooms';
import type { RoomKind, Run } from '../run/types';
import type { CardId, CardInst, EnemyId, RelicId, RelicTag, UnitDef, UnitId } from '../sim';
import { escapeHtml as h } from './dom';
import type { Install } from './pwa';

type Icons = Record<CardId, string>;

const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n > 1 ? many : one}`;

export const stars = (lvl: number): string => (lvl > 1 ? '★'.repeat(lvl - 1) : '');

export function statLine(key: CardId, lvl: number): string {
  const c = CARDS[key];
  const m = levelMult(key, lvl);
  if (c.kind === 'spell' && c.effect === 'rage') {
    return `<span class="st"><i>Durée</i> ${((c.rage ?? 0) * m).toFixed(1)} s</span><span class="st"><i>Zone</i> ${c.radius}</span>`;
  }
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
        progress(c) + (extra?.(c) ?? ''),
      ),
    )
    .join('')}</div>`;


const progress = (c: CardInst): string => {
  const at = nextLevelAt(c);
  return `<span class="prog">${at === null ? 'Niveau max' : `${copiesOf(c)} / ${at} exemplaires`}</span>`;
};

const inReserve = (run: Run) => (c: CardInst) => (run.deck.includes(c.uid) ? '' : '<span class="tag">En réserve</span>');

const deckLine = (run: Run): string => {
  const spare = reserveCards(run).length;
  return `${run.deck.length} / ${deckCapacity(run)}${spare ? `, ${plural(spare, 'carte')} en réserve` : ''}`;
};

function towers(run: Run): string {
  const m = UNITS.king.hp;
  return `<div class="towers"><div><span>Donjon</span><span class="hp"><i style="width:${Math.max(0, (run.keep / m) * 100)}%"></i></span><span>${Math.round(run.keep)} / ${m}</span></div></div>`;
}

const relicChips = (run: Run): string =>
  run.relics.length
    ? `<h4>Reliques</h4><ul class="rlist">${run.relics.map((r) => `<li><b>${h(RELICS[r].name)}</b><em>${RELICS[r].tag}</em><span>${h(RELICS[r].desc)}</span></li>`).join('')}</ul>`
    : '';

const unlockName = (u: Unlock): string => ('card' in u ? `la carte ${CARDS[u.card].name}` : `la relique ${RELICS[u.relic].name}`);

function shardLine(app: App): string {
  const p = app.profile;
  const next = nextUnlock(p.shards);
  const goal = next ? ` Prochain déblocage à ${next.at} : ${h(unlockName(next))}.` : ' Tout est débloqué.';
  return `<p class="note shards"><b>${plural(p.shards, 'éclat')}</b>.${goal}</p>`;
}

function ascPicker(app: App): string {
  const top = app.profile.ascension;
  if (!top) return '';
  const a = app.asc;
  const info = a ? `<b>${h(ASCENSIONS[a - 1]!.name)}</b> : ${h(ASCENSIONS[a - 1]!.desc)}${a > 1 ? ` Avec les ${a - 1} niveaux précédents.` : ''}` : 'Descente normale.';
  return `<div class="asc"><button class="btn alt" data-act="asc" data-arg="-1"${a <= 0 ? ' disabled' : ''} aria-label="Baisser l'Ascension">−</button><span>Ascension <b>${a}</b> / ${top}</span><button class="btn alt" data-act="asc" data-arg="1"${a >= top ? ' disabled' : ''} aria-label="Monter l'Ascension">+</button></div><p class="note">${info}</p>`;
}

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
  return `<h2 id="ovt">Ombrefort</h2><p>Descendez les ${FLOORS} étages du donjon. Vous choisissez 4 cartes de départ, votre deck grandit à chaque étage, et votre donjon garde ses blessures jusqu'au bout. À chaque étage, abattez toutes les tours d'ombre.</p>${ascPicker(app)}<div class="acts">${resume}<button class="btn alt" data-act="bestiary">Bestiaire</button>${inst}</div>${shardLine(app)}${best}`;
}

const CARD_ORDER = (Object.keys(CARDS) as CardId[]).sort(
  (a, b) => Number(CARDS[a].kind === 'spell') - Number(CARDS[b].kind === 'spell') || CARDS[a].cost - CARDS[b].cost || CARDS[a].name.localeCompare(CARDS[b].name),
);

const SHADOW_ORDER: (EnemyId | 'obelisk')[] = ['rodeur', 'chauve', 'cracheur', 'boutefeu', 'brute', 'chaman', 'belier', 'spectre', 'carapace', 'mere', 'mortier', 'colosse', 'obelisk'];

const SUMMONED: Partial<Record<UnitId, string>> = { squelette: 'squelettes', larve: 'larves' };

const speed = (v: number): string => (v === 0 ? 'Immobile' : v < 0.8 ? 'Lente' : v < 1.3 ? 'Moyenne' : 'Rapide');

const reach = (d: UnitDef): string => (d.rng <= 1.6 ? 'Mêlée' : `${String(d.rng).replace('.', ',')} cases`);

function traits(d: UnitDef): string[] {
  const out: string[] = [];
  if (d.air) out.push('Volant');
  if (d.hitsAir) out.push('Touche les volants');
  else if (!d.buildingsOnly) out.push('Ne touche pas les volants');
  if (d.splash) out.push('Dégâts de zone');
  if (d.buildingsOnly) out.push('Ne vise que les bâtiments');
  if (d.kamikaze) out.push('Explose au contact');
  if (d.heal) out.push(`Soigne ${d.heal} PV/s autour`);
  if (d.summon) out.push(`Invoque ${d.summon.n} ${SUMMONED[d.summon.u] ?? 'ombres'} toutes les ${d.summon.every} s`);
  if (d.armor) out.push(`Armure : −${d.armor} par coup`);
  if (d.life) out.push(`S'use en ${d.life} s`);
  return out;
}

const chip = (label: string, value: string | number): string => `<span class="st"><i>${label}</i> ${value}</span>`;

function beast(img: string, name: string, head: string, desc: string, stats: string[], tags: string[], rare = false): string {
  const t = tags.length ? `<span class="tr">${tags.map((x) => `<em>${h(x)}</em>`).join('')}</span>` : '';
  return `<div class="beast${rare ? ' rare' : ''}"><img src="${img}" alt=""><div><b>${h(name)}</b><span class="lvl">${head}</span><small>${h(desc)}</small><span class="sts">${stats.join('')}</span>${t}</div></div>`;
}

function troopEntry(icons: Icons, key: CardId, locked: boolean): string {
  const c = CARDS[key];
  const head = `${c.cost} mana · ${c.rarity === 'rare' ? 'Rare' : 'Commune'}${locked ? ' · À débloquer' : ''}`;
  if (c.kind === 'spell') {
    const stats =
      c.effect === 'rage'
        ? [chip('Durée', `${c.rage ?? 0} s`), chip('Zone', c.radius)]
        : [chip(c.effect === 'heal' ? 'Soin' : 'Dégâts', `${c.amount}${c.targets ? ` ×${c.targets}` : ''}`), chip('Zone', c.radius)];
    const tags = c.freeze ? [`Fige ${c.freeze} s`] : c.effect === 'heal' || c.effect === 'rage' ? ['Vos troupes'] : ['Un tiers aux tours'];
    return beast(icons[key], c.name, `Sort · ${head}`, c.desc, stats, tags, c.rarity === 'rare');
  }
  const d = UNITS[c.unit];
  const n = c.count > 1 ? ` ×${c.count}` : '';
  const stats = [chip('PV', `${d.hp}${n}`), chip('Dég', d.dmg), chip('Portée', reach(d)), chip('Vitesse', speed(d.spd))];
  let out = beast(icons[key], c.name, `Troupe · ${head}`, c.desc, stats, traits(d), c.rarity === 'rare');
  if (d.summon) {
    const s = UNITS[d.summon.u];
    out += beast(unitIcon(d.summon.u), 'Squelette', 'Invoqué', `Relevé par la ${c.name}, à son niveau.`, [chip('PV', s.hp), chip('Dég', s.dmg), chip('Portée', reach(s)), chip('Vitesse', speed(s.spd))], traits(s));
  }
  return out;
}

function shadowEntry(u: EnemyId | 'obelisk'): string {
  const d = UNITS[u];
  const info = SHADOWS[u];
  const head = u === 'obelisk' ? 'Bâtiment' : u === 'colosse' ? 'Gardien' : u === 'larve' ? 'Invoquée' : `Dès l'étage ${GROUPS[u].from}`;
  const stats = [chip('PV', d.hp), chip('Dég', d.dmg), chip('Portée', reach(d)), chip('Vitesse', speed(d.spd))];
  const entry = beast(unitIcon(u), info.name, head, info.desc, stats, traits(d), u === 'colosse');
  return d.summon && d.summon.u !== u && d.summon.u in SHADOWS ? entry + shadowEntry(d.summon.u as EnemyId) : entry;
}

const TAG_ORDER: RelicTag[] = ['Essaim', 'Nécro', 'Sorts', 'Colosses', 'Volants', 'Siège', 'Donjon', 'Général'];

const relicBook = (open: RelicId[]): string =>
  TAG_ORDER.map(
    (tag) =>
      `<h4>${tag}</h4><ul class="rlist">${RELIC_IDS.filter((r) => RELICS[r].tag === tag)
        .map((r) => `<li${open.includes(r) ? '' : ' class="locked"'}><b>${h(RELICS[r].name)}</b>${open.includes(r) ? '' : '<em>À débloquer</em>'}<span>${h(RELICS[r].desc)}</span></li>`)
        .join('')}</ul>`,
  ).join('');

function bestiary(icons: Icons, tab: 'troops' | 'shadows' | 'relics', shards: number): string {
  const tabs = `<div class="tabs"><button data-act="bestiary" data-arg="troops"${tab === 'troops' ? ' aria-current="true"' : ''}>Vos troupes</button><button data-act="bestiary" data-arg="shadows"${tab === 'shadows' ? ' aria-current="true"' : ''}>Ombres</button><button data-act="bestiary" data-arg="relics"${tab === 'relics' ? ' aria-current="true"' : ''}>Reliques</button></div>`;
  if (tab === 'relics') {
    return `<h3 id="ovt">Bestiaire</h3>${tabs}${relicBook(relicsAt(shards))}<p class="note">Les reliques se gagnent sur les élites, le Gardien et à la boutique. Celles d'un même archétype se renforcent entre elles. Les reliques à débloquer s'obtiennent avec les éclats gagnés en fin de descente.</p><div class="acts"><button class="btn" data-act="close">Fermer</button></div>`;
  }
  const list = tab === 'troops' ? CARD_ORDER.map((k) => troopEntry(icons, k, !cardsAt(shards).includes(k))).join('') : SHADOW_ORDER.map(shadowEntry).join('');
  const note =
    tab === 'troops'
      ? 'Stats au niveau 1. Chaque niveau ajoute 20 % de PV et de dégâts aux troupes, 25 % aux sorts.'
      : "Stats à l'étage 1. Les ombres gagnent en PV et en dégâts à chaque étage (+60 % de PV et +28 % de dégâts au dixième), plus encore en élite.";
  return `<h3 id="ovt">Bestiaire</h3>${tabs}<div class="beasts">${list}</div><p class="note">${note}</p><div class="acts"><button class="btn" data-act="close">Fermer</button></div>`;
}

function draft(run: Run, icons: Icons): string {
  const n = run.cards.length;
  const offer = (run.draft ?? []).map((k) => tile(icons, k, 1, `data-act="draft" data-arg="${k}"`)).join('');
  const picked = n ? `<p class="note">Déjà choisies : ${run.cards.map((c) => h(CARDS[c.key].name)).join(', ')}.</p>` : '';
  return `<h3 id="ovt">Votre deck de départ</h3><p>Carte ${n + 1} sur ${DRAFT_ROUNDS.length} : choisissez-en une.</p><div class="tiles duo">${offer}</div>${picked}`;
}

const ROOM_ICON: Record<RoomKind, string> = {
  combat: '<path d="M5 19l9-9m0 0l3-3 2 2-3 3m-2-2l2 2M7 17l-2-2M19 19l-9-9m0 0L7 7 5 9l3 3m2-2l-2 2M17 17l2-2"/>',
  elite: '<path d="M12 3a7 7 0 0 0-5 12v3h10v-3a7 7 0 0 0-5-12z"/><circle cx="9.5" cy="11" r="1.6" fill="currentColor"/><circle cx="14.5" cy="11" r="1.6" fill="currentColor"/><path d="M10 18v2m4-2v2"/>',
  camp: '<path d="M12 3c3 4 6 6 6 10a6 6 0 0 1-12 0c0-3 2-4 3-7 1 2 2 3 3 3 0-2 0-4 0-6z"/>',
  shop: '<path d="M6 9h12l-1 11H7zM9 9a3 3 0 0 1 6 0"/>',
  event: '<path d="M9 9a3 3 0 1 1 4 2.8c-.7.3-1 .9-1 1.7V15"/><circle cx="12" cy="18.5" r="1" fill="currentColor"/>',
  altar: '<path d="M5 20h14M7 20v-6h10v6M12 14V5m-3 3l3-3 3 3"/>',
  boss: '<path d="M4 18h16l-1-10-4 4-3-7-3 7-4-4z"/>',
};

const roomIcon = (k: RoomKind): string =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ROOM_ICON[k]}</svg>`;

const ROW = 64;

function mapView(run: Run): string {
  const open = run.screen === 'map' ? reachable(run) : [];
  const lines: string[] = [];
  const nodes: string[] = [];
  const y = (f: number) => f * ROW + ROW / 2;
  run.map.forEach((row, f) => {
    row.forEach((n, i) => {
      for (const j of n.next) {
        const to = run.map[f + 1]?.[j];
        if (!to) continue;
        const walked = run.trail[f] === i && run.trail[f + 1] === j;
        lines.push(`<line x1="${n.x * 100}" y1="${y(f)}" x2="${to.x * 100}" y2="${y(f + 1)}"${walked ? ' class="walked"' : ''}/>`);
      }
      const here = f === run.floor && open.includes(i);
      const done = run.trail[f] === i && f < run.floor;
      const cls = `node ${n.kind}${here ? ' open' : ''}${done ? ' done' : ''}${f < run.floor && !done ? ' past' : ''}`;
      const style = `left:${n.x * 100}%;top:${y(f)}px`;
      const label = `${ROOMS[n.kind].name}, étage ${f + 1}`;
      nodes.push(
        here
          ? `<button class="${cls}" style="${style}" data-act="door" data-arg="${i}" aria-label="${h(label)}"${f === run.floor ? ' data-focus' : ''}>${roomIcon(n.kind)}</button>`
          : `<span class="${cls}" style="${style}" title="${h(label)}">${roomIcon(n.kind)}</span>`,
      );
    });
  });
  const marks = run.map.map((_, f) => `<i style="top:${y(f)}px">${f + 1}</i>`).join('');
  const height = run.map.length * ROW;
  return `<div class="map" style="height:${height}px"><svg viewBox="0 0 100 ${height}" preserveAspectRatio="none" aria-hidden="true">${lines.join('')}</svg>${marks}${nodes.join('')}</div>`;
}

const legend = (): string =>
  `<ul class="legend">${(['combat', 'elite', 'event', 'shop', 'camp', 'altar', 'boss'] as RoomKind[])
    .map((k) => `<li><span class="node ${k}">${roomIcon(k)}</span><b>${ROOMS[k].name}</b><small>${h(ROOMS[k].desc)}</small></li>`)
    .join('')}</ul>`;

const purse = (run: Run): string => `<span class="gold">${run.gold} or</span>`;

function map(run: Run): string {
  const floor = currentFloor(run);
  return `<h3 id="ovt">Étage ${floor} sur ${FLOORS}</h3><p>Choisissez votre chemin : touchez une salle qui brille. ${purse(run)}</p>${towers(run)}${mapView(run)}${legend()}<div class="acts"><button class="btn alt" data-act="deck">Gérer le deck (${deckLine(run)})</button><button class="btn alt" data-act="bestiary">Bestiaire</button></div>`;
}

function shop(run: Run, icons: Icons): string {
  const s = run.shop;
  if (!s) return '';
  const sold = (k: string) => s.sold.includes(k);
  const cards = s.cards
    .map((k) => {
      const price = cardPrice(run, k);
      const off = sold(k) || run.gold < price;
      const owned = run.cards.find((c) => c.key === k);
      return tile(icons, k, owned?.lvl ?? 1, `data-act="buy-card" data-arg="${k}"${off ? ' disabled' : ''}`, `<span class="price">${sold(k) ? 'Vendu' : `${price} or`}</span>${owned ? '<span class="tag">Fusion avec votre carte</span>' : ''}`);
    })
    .join('');
  const relics = s.relics
    .map((id) => {
      const off = sold(id) || run.gold < relicPrice(run);
      return `<button class="opt" data-act="buy-relic" data-arg="${id}"${off ? ' disabled' : ''}><b>${h(RELICS[id].name)} <em class="rtag">${RELICS[id].tag}</em></b><span>${h(RELICS[id].desc)}</span><span class="price">${sold(id) ? 'Vendu' : `${relicPrice(run)} or`}</span></button>`;
    })
    .join('');
  const purge = canShopPurge(run);
  const healOk = !sold('heal') && run.gold >= healPrice(run) && run.keep < UNITS.king.hp;
  const services = `<button class="opt" data-act="purge-open"${purge ? '' : ' disabled'}><b>Retirer une carte</b><span>${sold('purge') ? 'Déjà fait ici.' : canPurge(run) ? 'Une carte quitte votre collection.' : `Il faut plus de ${MIN_DECK} cartes.`}</span><span class="price">${purgePrice(run)} or</span></button><button class="opt" data-act="buy-heal"${healOk ? '' : ' disabled'}><b>Réparer le donjon</b><span>Il regagne ${SHOP.healShare * 100} % de ses PV.</span><span class="price">${sold('heal') ? 'Vendu' : `${healPrice(run)} or`}</span></button>`;
  return `<h3 id="ovt">Boutique</h3><p>Un marchand nain a installé son étal entre deux colonnes. ${purse(run)}</p><h4>Cartes</h4><div class="tiles">${cards}</div><h4>Reliques</h4><div class="opts">${relics || '<p class="note">Plus aucune relique à vendre.</p>'}</div><h4>Services</h4><div class="opts">${services}</div><div class="acts"><button class="btn" data-act="leave">Partir</button></div>`;
}

function event(run: Run): string {
  const ev = run.event;
  if (!ev) return '';
  const e = EVENTS[ev.id];
  if (ev.done) return `<h3 id="ovt">${h(e.name)}</h3><p>${h(ev.done)}</p>${towers(run)}<p>${purse(run)}</p><div class="acts"><button class="btn" data-act="leave">Continuer</button></div>`;
  const opts = eventOptions(run)
    .map((o) => `<button class="opt" data-act="event" data-arg="${o.id}"${o.ok ? '' : ' disabled'}><b>${h(o.label)}</b><span>${h(o.desc)}</span></button>`)
    .join('');
  return `<h3 id="ovt">${h(e.name)}</h3><p>${h(e.text)}</p>${towers(run)}<p>${purse(run)}</p><div class="opts">${opts}</div><div class="acts"><button class="link" data-act="leave">Passer son chemin</button></div>`;
}

function reward(run: Run, icons: Icons): string {
  const r = run.reward;
  if (!r) return '';
  if (r.relics.length) {
    const opts = r.relics
      .map((id) => `<button class="opt" data-act="relic" data-arg="${id}"><b>${h(RELICS[id].name)} <em class="rtag">${RELICS[id].tag}</em></b><span>${h(RELICS[id].desc)}</span></button>`)
      .join('');
    return `<h3 id="ovt">Butin</h3><p>Choisissez une relique. Elle vous suit jusqu'à la fin de la descente.</p><div class="opts">${opts}</div><div class="acts"><button class="link" data-act="relic" data-arg="">Passer</button></div>`;
  }
  const cards = r.cards
    .map((k) => {
      const owned = run.cards.find((c) => c.key === k);
      if (!owned) return tile(icons, k, 1, `data-act="card" data-arg="${k}"`);
      const n = copiesOf(owned) + 1;
      const to = levelOf(n);
      const at = nextLevelAt(owned);
      const tag = to > owned.lvl ? `Fusion : votre carte passe niv. ${to}` : `Fusion : ${n} / ${at} exemplaires vers le niv. ${owned.lvl + 1}`;
      return tile(icons, k, owned.lvl, `data-act="card" data-arg="${k}"`, `<span class="tag">${tag}</span>`);
    })
    .join('');
  const gold = r.gold ? `<p class="gold">+${r.gold} or (${run.gold} au total)</p>` : '';
  return `<h3 id="ovt">${run.room === 'event' ? 'Butin' : 'Étage conquis'}</h3>${gold}<p>${run.deck.length < capacityAt(run.floor + 1) ? 'Choisissez une carte : elle rejoint directement votre deck.' : 'Choisissez une carte : votre deck est plein, elle part en réserve.'}</p><div class="tiles">${cards}</div><div class="acts"><button class="link" data-act="card" data-arg="">Passer</button></div>`;
}

function camp(run: Run): string {
  const up = upgradable(run).length > 0;
  return `<h3 id="ovt">Feu de camp</h3><p>Un moment de répit avant de descendre.</p>${towers(run)}<div class="opts"><button class="opt" data-act="repair"><b>Réparer le donjon</b><span>Il regagne la moitié de ses PV.</span></button><button class="opt" data-act="forge"${up ? '' : ' disabled'}><b>Renforcer une carte</b><span>${up ? `Une carte gagne ${FORGE_COPIES} exemplaires vers son prochain niveau.` : 'Toutes vos cartes sont au niveau maximum.'}</span></button></div>`;
}

const forge = (run: Run, icons: Icons): string =>
  `<h3 id="ovt">Renforcer une carte</h3><p>Elle gagne ${FORGE_COPIES} exemplaires.</p>${deckTiles(icons, upgradable(run), 'upgrade', (c) => `<span class="up">${levelOf(copiesOf(c) + FORGE_COPIES) > c.lvl ? `Niv. ${c.lvl} → ${levelOf(copiesOf(c) + FORGE_COPIES)}` : `+${FORGE_COPIES} exemplaires`}</span>${inReserve(run)(c)}`)}<div class="acts"><button class="link" data-act="back">Retour</button></div>`;

function altar(run: Run): string {
  const purge = canPurge(run);
  const pact = canPact(run);
  return `<h3 id="ovt">Autel</h3><p>Une flamme froide brûle sur la pierre.</p><div class="opts"><button class="opt" data-act="purge-open"${purge ? '' : ' disabled'}><b>Retirer une carte</b><span>${purge ? 'Un deck plus court revient plus vite à vos meilleures cartes.' : `Il faut plus de ${MIN_DECK} cartes.`}</span></button><button class="opt" data-act="pact"${pact ? '' : ' disabled'}><b>Sceller un pacte</b><span>Le donjon perd ${pactCost()} PV, vous choisissez une relique.</span></button></div><div class="acts"><button class="link" data-act="leave">Partir</button></div>`;
}

const purge = (run: Run, icons: Icons): string =>
  `<h3 id="ovt">Retirer une carte</h3><p>Elle quitte votre collection pour le reste de la descente.</p>${deckTiles(icons, run.cards, 'purge', inReserve(run))}<div class="acts"><button class="link" data-act="back">Retour</button></div>`;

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
  return `<h3 id="ovt">Votre deck</h3><p>${lead}</p>${relicChips(run)}<h4>Deck ${active.length} / ${cap}</h4>${deckTiles(icons, active, act, undefined, locked, pick)}<h4>Réserve</h4>${spareTiles}<p class="note">Au moins ${MIN_DECK} cartes. Le deck gagne une place tous les ${DECK_GROWTH_EVERY} étages, jusqu'à ${MAX_DECK}.</p><div class="acts"><button class="btn" data-act="close">Fermer</button></div>`;
}

const pause = (): string =>
  '<h3 id="ovt">Pause</h3><p>Les ombres attendent.</p><div class="acts"><button class="btn" data-act="resume">Reprendre</button><button class="btn alt" data-act="deck">Voir le deck</button><button class="btn alt" data-act="bestiary">Bestiaire</button><button class="link" data-act="abandon">Abandonner la descente</button></div>';

function end(app: App, run: Run, won: boolean): string {
  const head = won ? 'Ombrefort tient bon' : 'Le donjon est tombé';
  const body = won
    ? `Les ${FLOORS} étages sont tenus, avec ${plural(run.cards.length, 'carte')} et ${plural(run.relics.length, 'relique')}.`
    : `Chute à l'étage ${run.floor} sur ${FLOORS}.`;
  const c = app.claim;
  const asc = ascension(run) ? `<p class="note">Ascension ${ascension(run)}.</p>` : '';
  const gains = c
    ? `<p class="gold">+${plural(c.gained, 'éclat')}</p>${c.unlocked.map((u) => `<p class="unlock">Débloqué : ${h(unlockName(u))}</p>`).join('')}${c.ascended ? `<p class="unlock">Ascension ${c.profile.ascension} débloquée : ${h(ASCENSIONS[c.profile.ascension - 1]!.name)}</p>` : ''}`
    : '';
  return `<h2 id="ovt">${head}</h2><p>${body} ${plural(run.kills, 'ombre vaincue', 'ombres vaincues')}.</p>${asc}${gains}<p class="note">Record : étage ${app.best} sur ${FLOORS}.</p><div class="acts"><button class="btn" data-act="new">Nouvelle descente</button><button class="link" data-act="title">Accueil</button></div>`;
}

export function overlayKey(app: App): string | null {
  if (app.bestiary) return `bestiary-${app.bestiary}`;
  const run = app.run;
  if (!run) return 'title';
  if (app.deckOpen) return 'deck';
  if (run.screen === 'fight') return app.fight?.paused ? 'pause' : null;
  return run.screen;
}

export function renderOverlay(app: App, key: string, icons: Icons, install: Install): string {
  if (app.bestiary) return bestiary(icons, app.bestiary, app.profile.shards);
  const run = app.run;
  if (key === 'title' || !run) return title(app, install);
  switch (key) {
    case 'deck':
      return deck(run, icons, app.pick);
    case 'pause':
      return pause();
    case 'draft':
      return draft(run, icons);
    case 'map':
      return map(run);
    case 'shop':
      return shop(run, icons);
    case 'event':
      return event(run);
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
