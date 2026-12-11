import type { Card, CardId, RelicId } from '../sim/types';

export const CARDS: Record<CardId, Card> = {
  lance: { name: 'Lanciers', cost: 3, rarity: 'common', kind: 'troop', unit: 'lancier', count: 3, desc: 'Trio de mêlée solide.' },
  arch: { name: 'Archères', cost: 3, rarity: 'common', kind: 'troop', unit: 'archere', count: 2, desc: 'Tir à distance, touche les volants.' },
  lucio: { name: 'Lucioles', cost: 2, rarity: 'common', kind: 'troop', unit: 'luciole', count: 4, desc: 'Essaim volant rapide.' },
  bomb: { name: 'Bombardier', cost: 3, rarity: 'common', kind: 'troop', unit: 'bombardier', count: 1, desc: 'Bombes à zone, ne vise que le sol.' },
  faucon: { name: 'Faucon', cost: 3, rarity: 'common', kind: 'troop', unit: 'faucon', count: 1, desc: 'Rapace volant qui chasse tout.' },
  ecuy: { name: 'Écuyers', cost: 2, rarity: 'common', kind: 'troop', unit: 'ecuyer', count: 4, desc: 'Quatre lames rapides et fragiles.' },
  chev: { name: 'Chevalier', cost: 4, rarity: 'common', kind: 'troop', unit: 'chevalier', count: 1, desc: 'Encaisse et frappe fort.' },
  sape: { name: 'Sapeur', cost: 2, rarity: 'common', kind: 'troop', unit: 'sapeur', count: 1, desc: 'Fonce sur un bâtiment et explose.' },
  fleches: {
    name: 'Flèches',
    cost: 2,
    rarity: 'common',
    kind: 'spell',
    effect: 'damage',
    radius: 4,
    amount: 110,
    delay: 0,
    desc: 'Pluie de flèches sur une large zone.',
  },
  meteor: {
    name: 'Météore',
    cost: 4,
    rarity: 'common',
    kind: 'spell',
    effect: 'damage',
    radius: 2.5,
    amount: 340,
    delay: 0.55,
    desc: 'Gros dégâts de zone.',
  },
  gel: {
    name: 'Gel',
    cost: 3,
    rarity: 'common',
    kind: 'spell',
    effect: 'damage',
    radius: 3,
    amount: 60,
    freeze: 4,
    delay: 0,
    desc: 'Fige les ennemis 4 s.',
  },
  golem: { name: 'Golem', cost: 5, rarity: 'rare', kind: 'troop', unit: 'golem', count: 1, desc: 'Énorme réserve de PV.' },
  mage: { name: 'Mage de braise', cost: 4, rarity: 'rare', kind: 'troop', unit: 'mage', count: 1, desc: 'Boules de feu à zone.' },
  bal: { name: 'Baliste', cost: 4, rarity: 'rare', kind: 'troop', unit: 'baliste', count: 1, desc: "Tourelle, s'use en 30 s." },
  cava: { name: 'Cavalier', cost: 5, rarity: 'rare', kind: 'troop', unit: 'cavalier', count: 1, desc: 'Charge droit sur les tours.' },
  pret: { name: 'Prêtresse', cost: 4, rarity: 'rare', kind: 'troop', unit: 'pretresse', count: 1, desc: "Soigne les troupes autour d'elle." },
  necro: { name: 'Nécromante', cost: 5, rarity: 'rare', kind: 'troop', unit: 'necro', count: 1, desc: 'Relève 2 squelettes toutes les 6 s.' },
  rage: {
    name: 'Rage',
    cost: 3,
    rarity: 'rare',
    kind: 'spell',
    effect: 'rage',
    radius: 3.5,
    amount: 0,
    rage: 6,
    delay: 0,
    desc: 'Vos troupes vont et frappent 40 % plus vite.',
  },
  soin: {
    name: 'Soin',
    cost: 3,
    rarity: 'rare',
    kind: 'spell',
    effect: 'heal',
    radius: 3,
    amount: 350,
    delay: 0,
    desc: 'Soigne vos troupes et le donjon.',
  },
  eclair: {
    name: 'Éclair',
    cost: 5,
    rarity: 'rare',
    kind: 'spell',
    effect: 'bolt',
    radius: 4.5,
    amount: 420,
    targets: 3,
    delay: 0,
    desc: 'Frappe les 3 ennemis les plus robustes.',
  },
};

export const TOWER_SPELL_MULT = 0.35;
export const RAGE_MULT = 1.4;

export const CARD_IDS = Object.keys(CARDS) as CardId[];

export const STARTER_DECK: readonly CardId[] = ['lance', 'arch', 'lucio', 'meteor'];

export const MAX_LEVEL = 5;
export const TROOP_LEVEL_BONUS = 0.2;
export const SPELL_LEVEL_BONUS = 0.25;

export const levelMult = (key: CardId, lvl: number): number =>
  1 + (lvl - 1) * (CARDS[key].kind === 'spell' ? SPELL_LEVEL_BONUS : TROOP_LEVEL_BONUS);

export const RELICS: Record<RelicId, { name: string; desc: string }> = {
  regen: { name: 'Source vive', desc: 'Le mana se recharge 20 % plus vite.' },
  dmg: { name: 'Forge', desc: 'Vos troupes frappent 25 % plus fort.' },
  hp: { name: 'Cottes de mailles', desc: 'Vos troupes ont 25 % de PV en plus.' },
  tdmg: { name: 'Meurtrières', desc: 'Le donjon frappe 30 % plus fort.' },
  sdmg: { name: 'Grimoire', desc: 'Les sorts sont 40 % plus puissants.' },
  ample: { name: 'Réserve', desc: 'Chaque combat commence avec 2 mana de plus.' },
};

export const RELIC_IDS = Object.keys(RELICS) as RelicId[];
