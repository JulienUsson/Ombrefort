import { CARDS } from '../data/cards';
import { EVENTS, EVENT_FX } from '../data/events';
import { MIN_DECK, REWARD_CHOICES, SHOP } from '../data/run';
import { UNITS } from '../data/units';
import { type State, pickOne, rand, shuffle } from '../sim';
import { cardPool, relicPool } from './meta';
import { addCard, canPurge, copiesFor, deckCards, maxedCard, priceMult, purgePrice, startFight } from './run';
import type { Run } from './types';

export const cardPrice = (run: Run, key: keyof typeof CARDS): number => Math.round((CARDS[key].rarity === 'rare' ? SHOP.rare : SHOP.common) * priceMult(run));

export const relicPrice = (run: Run): number => Math.round(SHOP.relic * priceMult(run));

export const healPrice = (run: Run): number => Math.round(SHOP.heal * priceMult(run));

export function buyCard(run: Run, key: keyof typeof CARDS): boolean {
  const shop = run.shop;
  if (run.screen !== 'shop' || !shop?.cards.includes(key) || shop.sold.includes(key) || run.gold < cardPrice(run, key)) return false;
  run.gold -= cardPrice(run, key);
  shop.sold.push(key);
  addCard(run, key);
  return true;
}

export function buyRelic(run: Run, id: Run['relics'][number]): boolean {
  const shop = run.shop;
  if (run.screen !== 'shop' || !shop?.relics.includes(id) || shop.sold.includes(id) || run.gold < relicPrice(run)) return false;
  run.gold -= relicPrice(run);
  shop.sold.push(id);
  run.relics.push(id);
  return true;
}

export function buyHeal(run: Run): boolean {
  const shop = run.shop;
  if (run.screen !== 'shop' || !shop || shop.sold.includes('heal') || run.gold < healPrice(run) || run.keep >= UNITS.king.hp) return false;
  run.gold -= healPrice(run);
  shop.sold.push('heal');
  run.keep = Math.min(UNITS.king.hp, run.keep + UNITS.king.hp * SHOP.healShare);
  return true;
}

export const canShopPurge = (run: Run): boolean =>
  !!run.shop && !run.shop.sold.includes('purge') && canPurge(run) && run.gold >= purgePrice(run);

const freeRelics = (run: Run) => relicPool(run).filter((r) => !run.relics.includes(r));

export function eventOptions(run: Run): Array<{ id: string; label: string; desc: string; ok: boolean }> {
  if (!run.event) return [];
  return EVENTS[run.event.id].options.map((o) => ({ ...o, ok: optionOk(run, o.id) }));
}

function optionOk(run: Run, id: string): boolean {
  switch (id) {
    case 'trade':
      return run.cards.length > 0;
    case 'relic':
      return run.keep > EVENT_FX.merchantKeep && freeRelics(run).length > 0;
    case 'card':
      return run.cards.length > MIN_DECK;
    case 'gold':
      return run.gold >= EVENT_FX.betGold;
    case 'swap':
      return run.relics.length > 0 && freeRelics(run).length >= 2;
    default:
      return true;
  }
}

const heal = (run: Run, share: number): void => {
  run.keep = Math.min(UNITS.king.hp, run.keep + UNITS.king.hp * share);
};

const loseCard = (run: Run, uid: number): void => {
  run.cards = run.cards.filter((c) => c.uid !== uid);
  run.deck = run.deck.filter((u) => u !== uid);
};

const rareTroops = (run: Run) => cardPool(run).filter((k) => CARDS[k].rarity === 'rare' && CARDS[k].kind === 'troop');

export function resolveEvent(run: Run, id: string): State | null {
  const ev = run.event;
  if (run.screen !== 'event' || !ev || ev.done || !EVENTS[ev.id].options.some((o) => o.id === id) || !optionOk(run, id)) return null;
  switch (id) {
    case 'trade': {
      const lost = pickOne(run, run.cards);
      const owned = (k: keyof typeof CARDS) => run.cards.some((c) => c.key === k && c.uid !== lost.uid);
      const rares = cardPool(run).filter((k) => CARDS[k].rarity === 'rare' && !maxedCard(run, k) && k !== lost.key);
      const fresh = rares.filter((k) => !owned(k));
      const got = pickOne(run, run.cards.length <= MIN_DECK && fresh.length ? fresh : rares);
      loseCard(run, lost.uid);
      addCard(run, got);
      ev.done = `Vous cédez ${CARDS[lost.key].name} et recevez ${CARDS[got].name}.`;
      break;
    }
    case 'relic': {
      const r = pickOne(run, freeRelics(run));
      run.keep -= EVENT_FX.merchantKeep;
      run.relics.push(r);
      ev.done = 'Le marchand vous tend une relique et disparaît.';
      break;
    }
    case 'free': {
      const got = pickOne(run, rareTroops(run));
      addCard(run, got);
      run.ambush = true;
      ev.done = `${CARDS[got].name} rejoint vos rangs. Au loin, des cors sonnent l'alerte.`;
      break;
    }
    case 'drink': {
      heal(run, EVENT_FX.fountainHeal);
      const leveled = run.cards.filter((c) => c.lvl > 1);
      if (leveled.length) {
        const c = pickOne(run, leveled);
        c.lvl -= 1;
        c.n = copiesFor(c.lvl);
        ev.done = `L'eau répare le donjon. ${CARDS[c.key].name} redescend au niveau ${c.lvl}.`;
      } else ev.done = "L'eau répare le donjon, sans rien prendre en échange.";
      break;
    }
    case 'fill':
      run.gold += EVENT_FX.fountainGold;
      ev.done = `Vous remplissez une fiole : +${EVENT_FX.fountainGold} or.`;
      break;
    case 'card': {
      if (rand(run) < 0.5) {
        for (const c of deckCards(run)) addCard(run, c.key);
        ev.done = 'Pile ! Chaque carte de votre deck gagne un exemplaire.';
      } else {
        const lost = pickOne(run, run.cards);
        loseCard(run, lost.uid);
        ev.done = `Face. Le squelette empoche ${CARDS[lost.key].name}.`;
      }
      break;
    }
    case 'gold': {
      run.gold -= EVENT_FX.betGold;
      const win = rand(run) < 0.5;
      if (win) run.gold += EVENT_FX.betWin;
      ev.done = win ? `Pile ! Vous repartez avec ${EVENT_FX.betWin} or.` : 'Face. La mise est perdue.';
      break;
    }
    case 'spell':
    case 'air':
    case 'ground': {
      const pool = cardPool(run).filter((k) => {
        const c = CARDS[k];
        if (maxedCard(run, k)) return false;
        if (id === 'spell') return c.kind === 'spell';
        return c.kind === 'troop' && !!UNITS[c.unit].hitsAir === (id === 'air');
      });
      run.reward = { relics: [], cards: shuffle(run, pool).slice(0, Math.min(EVENT_FX.armory, REWARD_CHOICES)) };
      run.event = null;
      run.screen = 'reward';
      return null;
    }
    case 'fight':
      run.bounty = EVENT_FX.championGold;
      run.event = null;
      run.screen = 'fight';
      return startFight(run, 'elite');
    case 'swap': {
      const lost = pickOne(run, run.relics);
      run.relics = run.relics.filter((r) => r !== lost);
      const got = shuffle(run, freeRelics(run).filter((r) => r !== lost)).slice(0, 2);
      run.relics.push(...got);
      ev.done = 'La statue accepte votre offrande. Deux reliques apparaissent à ses pieds.';
      break;
    }
    case 'pray':
      heal(run, EVENT_FX.prayHeal);
      ev.done = 'Une chaleur douce traverse les murs du donjon.';
      break;
  }
  return null;
}
