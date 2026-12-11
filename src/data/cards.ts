import type { Card, CardId, RelicId, RelicTag } from '../sim/types';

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

export const RELICS: Record<RelicId, { name: string; desc: string; tag: RelicTag }> = {
  regen: { name: 'Source vive', desc: 'Le mana se recharge 20 % plus vite.', tag: 'Général' },
  dmg: { name: 'Forge', desc: 'Vos troupes frappent 25 % plus fort.', tag: 'Général' },
  hp: { name: 'Cottes de mailles', desc: 'Vos troupes ont 25 % de PV en plus.', tag: 'Général' },
  tdmg: { name: 'Meurtrières', desc: 'Le donjon frappe 30 % plus fort.', tag: 'Donjon' },
  sdmg: { name: 'Grimoire', desc: 'Les sorts sont 40 % plus puissants.', tag: 'Sorts' },
  ample: { name: 'Réserve', desc: 'Chaque combat commence avec 2 mana de plus.', tag: 'Général' },
  banner: { name: 'Bannière de meute', desc: 'Les cartes de 3 unités ou plus en posent une de plus.', tag: 'Essaim' },
  martyr: { name: 'Reliquaire du martyr', desc: 'Quand une de vos troupes meurt, elle soigne de 80 PV les troupes autour.', tag: 'Essaim' },
  ossuary: { name: 'Ossuaire', desc: 'Chaque troupe qui meurt se relève en squelette.', tag: 'Nécro' },
  phylactery: { name: 'Phylactère', desc: 'Les squelettes ont 50 % de PV et de dégâts en plus, et la Nécromante en relève un de plus.', tag: 'Nécro' },
  harvest: { name: 'Faux de moisson', desc: 'Chaque ombre tuée rend 0,15 mana.', tag: 'Nécro' },
  echo: { name: 'Écho arcanique', desc: 'Le premier sort de chaque combat ne coûte rien.', tag: 'Sorts' },
  focus: { name: 'Pierre de focalisation', desc: 'Les sorts coûtent 1 mana de moins.', tag: 'Sorts' },
  surge: { name: 'Surcharge', desc: 'Chaque sort enrage 3 s vos troupes dans sa zone.', tag: 'Sorts' },
  static: { name: 'Bobine statique', desc: "Toutes les 8 s, la foudre frappe l'ombre la plus robuste.", tag: 'Sorts' },
  bulwark: { name: 'Rempart vivant', desc: 'Les troupes à 4 mana ou plus ont 40 % de PV en plus.', tag: 'Colosses' },
  cleave: { name: 'Hache de guerre', desc: 'Vos troupes de mêlée frappent tout autour de leur cible.', tag: 'Colosses' },
  wings: { name: "Plumes d'aigle", desc: 'Les troupes volantes coûtent 1 mana de moins.', tag: 'Volants' },
  sky: { name: 'Ciel dégagé', desc: 'Vos volants ont 35 % de PV et de dégâts en plus.', tag: 'Volants' },
  siege: { name: 'Bélier de siège', desc: 'Vos troupes font 50 % de dégâts en plus aux tours.', tag: 'Siège' },
  plunder: { name: 'Butin de guerre', desc: 'Chaque tour abattue rend 3 mana et 250 PV au donjon.', tag: 'Siège' },
  bastion: { name: 'Bastion', desc: 'Les tirs du donjon touchent tout autour de leur cible.', tag: 'Donjon' },
  vampire: { name: 'Calice de sang', desc: 'Vos troupes se soignent de 15 % des dégâts de chaque coup.', tag: 'Général' },
};

export const RELIC_FX = {
  martyr: { heal: 80, r: 2 },
  phylactery: 1.5,
  harvest: 0.15,
  surge: 3,
  static: { every: 8, dmg: 120 },
  bulwark: { from: 4, hp: 1.4 },
  cleave: 0.8,
  sky: 1.35,
  siege: 1.5,
  plunder: { mana: 3, heal: 250 },
  bastion: 1.5,
  vampire: 0.15,
} as const;

export const RELIC_IDS = Object.keys(RELICS) as RelicId[];
