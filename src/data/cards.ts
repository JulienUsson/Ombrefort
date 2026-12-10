import type { BoonId, Card, CardId } from '../sim/types';

export const CARDS: Record<CardId, Card> = {
  lance: { name: 'Lanciers', cost: 3, kind: 'troop', unit: 'lancier', count: 3, desc: 'Trio de mêlée solide' },
  arch: { name: 'Archères', cost: 3, kind: 'troop', unit: 'archere', count: 2, desc: 'Tir à distance, touche les volants' },
  golem: { name: 'Golem', cost: 5, kind: 'troop', unit: 'golem', count: 1, desc: 'Énorme réserve de PV' },
  mage: { name: 'Mage de braise', cost: 4, kind: 'troop', unit: 'mage', count: 1, desc: 'Boules de feu à zone' },
  lucio: { name: 'Lucioles', cost: 2, kind: 'troop', unit: 'luciole', count: 4, desc: 'Essaim volant rapide' },
  bal: { name: 'Baliste', cost: 4, kind: 'troop', unit: 'baliste', count: 1, desc: "Tourelle, s'use en 30 s" },
  meteor: { name: 'Météore', cost: 4, kind: 'spell', radius: 2.5, dmg: 340, delay: 0.55, desc: 'Gros dégâts de zone' },
  gel: { name: 'Gel', cost: 3, kind: 'spell', radius: 3, dmg: 60, freeze: 4, delay: 0, desc: 'Fige les ennemis 4 s' },
};

export const CARD_IDS = Object.keys(CARDS) as CardId[];

export const BOONS: Record<BoonId, { name: string; desc: string }> = {
  heal: { name: 'Maçons', desc: 'Les tours debout regagnent 60 % de leurs PV.' },
  rebuild: { name: 'Rebâtir', desc: 'Une tour détruite se relève avec la moitié de ses PV.' },
  regen: { name: 'Source vive', desc: 'Le mana se recharge 20 % plus vite.' },
  dmg: { name: 'Forge', desc: 'Vos troupes frappent 25 % plus fort.' },
  hp: { name: 'Cottes de mailles', desc: 'Vos troupes ont 25 % de PV en plus.' },
  tdmg: { name: 'Meurtrières', desc: 'Les tours frappent 30 % plus fort.' },
  sdmg: { name: 'Grimoire', desc: 'Les sorts infligent 40 % de dégâts en plus.' },
};

export const BOON_IDS = Object.keys(BOONS) as BoonId[];
