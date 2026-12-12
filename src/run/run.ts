import { CARDS, MAX_LEVEL } from '../data/cards';
import { ASC_FX } from '../data/meta';
import { EVENT_IDS } from '../data/events';
import {
  BOSS_FLOORS,
  CAMP_FLOORS,
  DECK_GROWTH_EVERY,
  DRAFT_CHOICES,
  DRAFT_ROUNDS,
  MAX_DECK,
  CAMP_REPAIR,
  FORGE_COPIES,
  FLOORS,
  GOLD,
  MAP,
  MIN_DECK,
  PACT_COST,
  RARE_CHANCE,
  REWARD_CHOICES,
  SHOP,
} from '../data/run';
import { UNITS } from '../data/units';
import { LAYOUTS } from '../data/layouts';
import { type Seeded, createFight, keepHp, normalizeSeed, pickOne, rand, shuffle } from '../sim';
import type { CardId, CardInst, FightKind, RelicId, State } from '../sim';
import { cardPool, hasAsc, relicPool } from './meta';
import type { MapNode, RoomKind, Run } from './types';


export interface RunOptions {
  asc?: number;
  unlock?: number;
}

export function newRun(seed: number, opts: RunOptions = {}): Run {
  const run: Run = {
    version: 12,
    seed: normalizeSeed(seed),
    floor: 0,
    cards: [],
    deck: [],
    nextUid: 1,
    relics: [],
    keep: UNITS.king.hp,
    gold: GOLD.start,
    screen: 'draft',
    room: null,
    map: [],
    pos: -1,
    trail: [],
    reward: null,
    shop: null,
    event: null,
    seen: [],
    purges: 0,
    kills: 0,
  };
  if (opts.asc) run.asc = opts.asc;
  if (opts.unlock !== undefined) run.unlock = opts.unlock;
  if (hasAsc(run, 3)) run.keep = Math.round(run.keep * ASC_FX.keepStart);
  run.map = generateMap(run, run.asc ?? 0);
  run.draft = rollDraft(run);
  return run;
}

const draftKind = (key: CardId): 'air' | 'troop' | 'spell' => {
  const c = CARDS[key];
  if (c.kind === 'spell') return 'spell';
  return UNITS[c.unit].hitsAir ? 'air' : 'troop';
};

export function rollDraft(run: Run): CardId[] {
  const round = DRAFT_ROUNDS[run.cards.length] ?? 'troop';
  const owned = (k: CardId) => run.cards.some((c) => c.key === k);
  const pool = cardPool(run).filter((k) => !owned(k) && (round === 'troop' ? draftKind(k) !== 'spell' : draftKind(k) === round));
  const commons = pool.filter((k) => CARDS[k].rarity === 'common');
  const out: CardId[] = [pickOne(run, commons.length ? commons : pool)];
  while (out.length < Math.min(DRAFT_CHOICES, pool.length)) out.push(pickOne(run, pool.filter((k) => !out.includes(k))));
  return out;
}

export function draftCard(run: Run, key: CardId): boolean {
  if (run.screen !== 'draft' || !run.draft?.includes(key)) return false;
  addCard(run, key);
  if (run.cards.length < DRAFT_ROUNDS.length) {
    run.draft = rollDraft(run);
    return true;
  }
  delete run.draft;
  run.screen = 'map';
  return true;
}

export const capacityAt = (floor: number): number => Math.min(MAX_DECK, MIN_DECK + Math.floor(floor / DECK_GROWTH_EVERY));

export const deckCapacity = (run: Run): number => capacityAt(currentFloor(run));

export const deckCards = (run: Run): CardInst[] =>
  run.deck.map((uid) => run.cards.find((c) => c.uid === uid)).filter((c): c is CardInst => c !== undefined);

export const reserveCards = (run: Run): CardInst[] => run.cards.filter((c) => !run.deck.includes(c.uid));

export const copiesFor = (lvl: number): number => 1 + (lvl * (lvl - 1)) / 2;

export const copiesOf = (c: CardInst): number => c.n ?? copiesFor(c.lvl);

export function levelOf(n: number): number {
  let lvl = 1;
  while (lvl < MAX_LEVEL && copiesFor(lvl + 1) <= n) lvl++;
  return lvl;
}

export const nextLevelAt = (c: CardInst): number | null => (c.lvl >= MAX_LEVEL ? null : copiesFor(c.lvl + 1));

function gainCopies(c: CardInst, n: number): void {
  c.n = Math.min(copiesFor(MAX_LEVEL), copiesOf(c) + n);
  c.lvl = Math.max(c.lvl, levelOf(c.n));
}

export const maxedCard = (run: Run, key: CardId): boolean => run.cards.some((c) => c.key === key && c.lvl >= MAX_LEVEL);

export function addCard(run: Run, key: CardId, lvl = 1): CardInst {
  const owned = run.cards.find((c) => c.key === key);
  if (owned) {
    gainCopies(owned, copiesFor(lvl));
    return owned;
  }
  const card = { uid: run.nextUid++, key, lvl, n: copiesFor(lvl) };
  run.cards.push(card);
  if (run.deck.length < deckCapacity(run)) run.deck.push(card.uid);
  return card;
}

export function fillDeck(run: Run): void {
  const spare = reserveCards(run).reverse();
  while (run.deck.length < deckCapacity(run) && spare.length) {
    const c = spare.shift();
    if (c) run.deck.push(c.uid);
  }
}

export const canEditDeck = (run: Run): boolean => run.screen !== 'draft' && run.screen !== 'fight' && run.screen !== 'over' && run.screen !== 'victory';

export function toggleDeck(run: Run, uid: number): boolean {
  if (!canEditDeck(run) || !run.cards.some((c) => c.uid === uid)) return false;
  if (run.deck.includes(uid)) {
    if (run.deck.length <= MIN_DECK) return false;
    run.deck = run.deck.filter((u) => u !== uid);
    return true;
  }
  if (run.deck.length >= deckCapacity(run)) return false;
  run.deck.push(uid);
  return true;
}

export function swapDeck(run: Run, out: number, inn: number): boolean {
  if (!canEditDeck(run) || !run.deck.includes(out) || run.deck.includes(inn)) return false;
  if (!run.cards.some((c) => c.uid === inn)) return false;
  run.deck = run.deck.map((u) => (u === out ? inn : u));
  return true;
}

export function tapDeckCard(run: Run, pick: number | null, uid: number): number | null {
  if (!canEditDeck(run) || !run.cards.some((c) => c.uid === uid) || pick === uid) return null;
  const inDeck = run.deck.includes(uid);
  if (pick !== null && run.deck.includes(pick) !== inDeck) {
    if (inDeck) swapDeck(run, uid, pick);
    else swapDeck(run, pick, uid);
    return null;
  }
  if (toggleDeck(run, uid)) return null;
  return inDeck && !reserveCards(run).length ? null : uid;
}

export function mergeDuplicates(run: Run): void {
  for (const key of new Set(run.cards.map((c) => c.key))) {
    const copies = run.cards.filter((c) => c.key === key).sort((a, b) => b.lvl - a.lvl || Number(run.deck.includes(b.uid)) - Number(run.deck.includes(a.uid)));
    const [keep, ...rest] = copies;
    if (!keep) continue;
    for (const lose of rest) {
      if (run.cards.length <= MIN_DECK) return;
      gainCopies(keep, copiesOf(lose));
      const slot = run.deck.indexOf(lose.uid);
      run.cards = run.cards.filter((c) => c.uid !== lose.uid);
      if (slot >= 0) {
        if (run.deck.includes(keep.uid)) run.deck.splice(slot, 1);
        else run.deck[slot] = keep.uid;
      }
    }
  }
  fillDeck(run);
}

export const currentFloor = (run: Run): number => Math.min(FLOORS, run.screen === 'map' ? run.floor + 1 : Math.max(1, run.floor));

export const isBossFloor = (floor: number): boolean => BOSS_FLOORS.includes(floor);

function roomAt(r: Seeded, floor: number, asc: number): RoomKind {
  const w = MAP.weights;
  const options: Array<[RoomKind, number]> = [
    ['combat', w.combat],
    ['event', w.event],
    ['elite', floor >= MAP.eliteFrom ? w.elite * (asc >= 4 ? ASC_FX.elite : 1) : 0],
    ['shop', floor >= MAP.shopFrom ? w.shop : 0],
    ['altar', floor >= MAP.altarFrom ? w.altar : 0],
  ];
  let roll = rand(r) * options.reduce((a, [, v]) => a + v, 0);
  for (const [k, v] of options) {
    roll -= v;
    if (roll < 0) return k;
  }
  return 'combat';
}

export function generateMap(r: Seeded, asc = 0): MapNode[][] {
  const floors: MapNode[][] = [];
  for (let f = 1; f <= FLOORS; f++) {
    const boss = isBossFloor(f);
    const [lo, hi] = MAP.width;
    const n = boss ? 1 : f === 1 ? MAP.first : lo + Math.floor(rand(r) * (hi - lo + 1));
    const row: MapNode[] = [];
    for (let i = 0; i < n; i++) {
      const kind: RoomKind = boss ? 'boss' : f === 1 ? 'combat' : CAMP_FLOORS.includes(f) ? (i === 0 || rand(r) < 0.5 ? 'camp' : 'shop') : roomAt(r, f, asc);
      row.push({ kind, x: (i + 1) / (n + 1), next: [] });
    }
    if (!row.some((k) => k.kind === 'combat' || k.kind === 'event' || k.kind === 'camp' || k.kind === 'boss')) row[0]!.kind = 'combat';
    floors.push(row);
  }
  for (let f = 0; f < floors.length - 1; f++) {
    const row = floors[f]!;
    const m = floors[f + 1]!.length;
    row.forEach((node, i) => {
      const a = Math.floor((i * m) / row.length);
      const b = Math.max(a, Math.ceil(((i + 1) * m) / row.length) - 1);
      for (let j = a; j <= b; j++) node.next.push(j);
    });
  }
  for (let f = 2; f <= FLOORS; f++) {
    if (isBossFloor(f) || CAMP_FLOORS.includes(f)) continue;
    const before = CAMP_FLOORS.includes(f + 1);
    floors[f - 1]!.forEach((node, j) => {
      if (isFight(node.kind)) return;
      if (before || floors[f - 2]!.some((p) => p.next.includes(j) && !isFight(p.kind))) node.kind = 'combat';
    });
  }
  return floors;
}

export const isFight = (room: RoomKind): boolean => room === 'combat' || room === 'elite' || room === 'boss';

export function reachable(run: Run): number[] {
  const row = run.map[run.floor];
  if (!row) return [];
  const from = run.floor > 0 && run.pos >= 0 ? run.map[run.floor - 1]?.[run.pos] : undefined;
  return from ? from.next.filter((j) => j < row.length) : row.map((_, i) => i);
}

export const fightKind = (room: RoomKind): FightKind | null =>
  room === 'combat' || room === 'elite' || room === 'boss' ? room : null;

export function enterRoom(run: Run, node: number): State | null {
  const room = run.map[run.floor]?.[node]?.kind;
  if (run.screen !== 'map' || !room || !reachable(run).includes(node)) return null;
  run.floor++;
  run.pos = node;
  run.trail.push(node);
  run.room = room;
  let kind = fightKind(room);
  if (kind === 'combat' && run.ambush) {
    kind = 'elite';
    run.ambush = false;
  }
  if (kind) {
    run.screen = 'fight';
    return startFight(run, kind);
  }
  if (room === 'shop') {
    run.shop = rollShop(run);
    run.screen = 'shop';
  } else if (room === 'event') {
    const fresh = EVENT_IDS.filter((e) => !run.seen.includes(e));
    const id = pickOne(run, fresh.length ? fresh : EVENT_IDS);
    run.seen.push(id);
    run.event = { id };
    run.screen = 'event';
  } else run.screen = room === 'camp' ? 'camp' : 'altar';
  return null;
}

export function rollShop(run: Run): Run['shop'] {
  const open = cardPool(run).filter((k) => !maxedCard(run, k));
  const rares = shuffle(run, open.filter((k) => CARDS[k].rarity === 'rare'));
  const commons = shuffle(run, open.filter((k) => CARDS[k].rarity === 'common'));
  const cards = [...commons.slice(0, SHOP.cards - 1), ...rares.slice(0, 1)];
  return { cards, relics: rollRelics(run).slice(0, SHOP.relics), sold: [] };
}

export function startFight(run: Run, kind: FightKind): State {
  return createFight({
    seed: run.seed + run.floor * 7919,
    floor: run.floor,
    kind,
    deck: deckCards(run),
    relics: run.relics,
    keep: run.keep,
    layout: layoutFor(run.seed, run.floor),
    asc: run.asc ?? 0,
  });
}

export function layoutFor(seed: number, floor: number): number {
  const pool = LAYOUTS.map((l, i) => (l.from <= floor ? i : -1)).filter((i) => i >= 0);
  const r = { seed: normalizeSeed(seed + floor * 104729) };
  rand(r);
  rand(r);
  return pickOne(r, pool);
}

export function rollCards(run: Run, rareChance: number): CardId[] {
  const open = cardPool(run).filter((k) => !maxedCard(run, k));
  const commons = open.filter((k) => CARDS[k].rarity === 'common');
  const rares = open.filter((k) => CARDS[k].rarity === 'rare');
  const out: CardId[] = [];
  while (out.length < Math.min(REWARD_CHOICES, open.length)) {
    const rare = rand(run) < rareChance;
    const pool = (rare && rares.length) || !commons.length ? rares : commons;
    const left = pool.filter((k) => !out.includes(k));
    const k = pickOne(run, left.length ? left : open.filter((x) => !out.includes(x)));
    out.push(k);
  }
  return out;
}

export function rollRelics(run: Run): RelicId[] {
  return shuffle(
    run,
    relicPool(run).filter((r) => !run.relics.includes(r)),
  ).slice(0, REWARD_CHOICES);
}

export function endFight(run: Run, fight: State): void {
  if (run.screen !== 'fight') return;
  run.kills += fight.kills;
  if (fight.phase === 'over') {
    run.keep = keepHp(fight);
    run.screen = 'over';
    return;
  }
  if (fight.phase !== 'won') return;
  run.keep = keepHp(fight);
  const kind = fight.kind;
  if (kind === 'boss' && run.floor >= FLOORS) {
    run.screen = 'victory';
    return;
  }
  const [lo, hi] = GOLD[kind];
  const gold = Math.round((lo + rand(run) * (hi - lo)) * (hasAsc(run, 2) ? ASC_FX.gold : 1)) + (run.bounty ?? 0);
  run.gold += gold;
  delete run.bounty;
  run.reward = {
    relics: kind === 'combat' ? [] : rollRelics(run),
    cards: rollCards(run, RARE_CHANCE[kind]),
    gold,
  };
  run.screen = 'reward';
}

const rewardDone = (run: Run): void => {
  if (run.reward && !run.reward.relics.length && !run.reward.cards.length) nextFloor(run);
};

export function takeRelic(run: Run, relic: RelicId | null): void {
  if (run.screen !== 'reward' || !run.reward?.relics.length) return;
  if (relic && run.reward.relics.includes(relic)) run.relics.push(relic);
  run.reward.relics = [];
  rewardDone(run);
}

export function takeCard(run: Run, key: CardId | null): void {
  if (run.screen !== 'reward' || !run.reward || run.reward.relics.length) return;
  if (key && run.reward.cards.includes(key)) addCard(run, key);
  nextFloor(run);
}

export function nextFloor(run: Run): void {
  run.reward = null;
  run.room = null;
  run.shop = null;
  run.event = null;
  run.screen = 'map';
  fillDeck(run);
}

export function repairKeep(run: Run): void {
  if (run.screen !== 'camp') return;
  run.keep = Math.min(UNITS.king.hp, run.keep + UNITS.king.hp * CAMP_REPAIR * (hasAsc(run, 7) ? ASC_FX.camp : 1));
  nextFloor(run);
}

export const upgradable = (run: Run) => run.cards.filter((c) => c.lvl < MAX_LEVEL);

export function openForge(run: Run): void {
  if (run.screen === 'camp' && upgradable(run).length) run.screen = 'forge';
}

export function upgradeCard(run: Run, uid: number): void {
  const card = run.cards.find((c) => c.uid === uid);
  if (run.screen !== 'forge' || !card || card.lvl >= MAX_LEVEL) return;
  gainCopies(card, FORGE_COPIES);
  nextFloor(run);
}

export const canPurge = (run: Run): boolean => run.cards.length > MIN_DECK;

export const priceMult = (run: Run): number => (hasAsc(run, 6) ? ASC_FX.prices : 1);

export const purgePrice = (run: Run): number => Math.round((SHOP.purge + SHOP.purgeStep * run.purges) * priceMult(run));

export function openPurge(run: Run): void {
  if (!canPurge(run)) return;
  if (run.screen === 'altar') run.screen = 'purge';
  else if (run.screen === 'shop' && run.shop && !run.shop.sold.includes('purge') && run.gold >= purgePrice(run)) run.screen = 'purge';
}

export function purgeCard(run: Run, uid: number): void {
  if (run.screen !== 'purge' || !canPurge(run)) return;
  const card = run.cards.find((c) => c.uid === uid);
  if (!card) return;
  run.cards = run.cards.filter((c) => c.uid !== uid);
  run.deck = run.deck.filter((u) => u !== uid);
  if (run.room === 'shop' && run.shop) {
    run.gold -= purgePrice(run);
    run.purges++;
    run.shop.sold.push('purge');
    run.screen = 'shop';
    fillDeck(run);
    return;
  }
  nextFloor(run);
}

export const pactCost = (): number => Math.round(UNITS.king.hp * PACT_COST);

export const canPact = (run: Run): boolean => run.keep > pactCost() && rollRelicsLeft(run) > 0;

const rollRelicsLeft = (run: Run): number => relicPool(run).filter((r) => !run.relics.includes(r)).length;

export function sealPact(run: Run): void {
  if (run.screen !== 'altar' || !canPact(run)) return;
  run.keep -= pactCost();
  run.reward = { relics: rollRelics(run), cards: [] };
  run.screen = 'reward';
}

export function backTo(run: Run): void {
  if (run.screen === 'forge') run.screen = 'camp';
  else if (run.screen === 'purge') run.screen = run.room === 'shop' ? 'shop' : 'altar';
}

export function leaveRoom(run: Run): void {
  if (run.screen === 'altar' || run.screen === 'shop' || run.screen === 'event') nextFloor(run);
}
