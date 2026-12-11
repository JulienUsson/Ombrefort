import type { CardId, RelicId } from '../sim/types';

export const STARTER_CARDS: CardId[] = ['lance', 'arch', 'lucio', 'bomb', 'faucon', 'ecuy', 'chev', 'fleches', 'meteor', 'gel', 'golem', 'mage', 'bal', 'soin', 'eclair'];

export const STARTER_RELICS: RelicId[] = ['regen', 'dmg', 'hp', 'tdmg', 'sdmg', 'ample', 'banner', 'echo', 'focus', 'bulwark', 'wings', 'siege'];

export type Unlock = { at: number } & ({ card: CardId } | { relic: RelicId });

export const UNLOCKS: Unlock[] = [
  { at: 30, card: 'sape' },
  { at: 70, relic: 'cleave' },
  { at: 120, card: 'pret' },
  { at: 180, relic: 'vampire' },
  { at: 250, card: 'necro' },
  { at: 330, relic: 'ossuary' },
  { at: 420, relic: 'phylactery' },
  { at: 520, card: 'rage' },
  { at: 630, relic: 'surge' },
  { at: 750, relic: 'static' },
  { at: 880, relic: 'sky' },
  { at: 1020, card: 'cava' },
  { at: 1170, relic: 'plunder' },
  { at: 1330, relic: 'bastion' },
  { at: 1500, relic: 'martyr' },
  { at: 1680, relic: 'harvest' },
];

export const SHARDS = { perFloor: 8, win: 60, perAscension: 0.1 };

export const ASCENSIONS: Array<{ name: string; desc: string }> = [
  { name: 'Ombres robustes', desc: 'Les ombres ont 10 % de PV en plus.' },
  { name: 'Bourse légère', desc: "Les combats rapportent 25 % d'or en moins." },
  { name: 'Donjon fissuré', desc: 'Le donjon commence la descente à 85 % de ses PV.' },
  { name: 'Embuscades', desc: 'Les élites sont deux fois plus fréquentes sur la carte.' },
  { name: 'Ombres féroces', desc: 'Les ombres frappent 10 % plus fort.' },
  { name: 'Marchands avides', desc: 'La boutique est 25 % plus chère.' },
  { name: 'Braises froides', desc: 'Le feu de camp répare deux fois moins.' },
  { name: 'Marée noire', desc: 'Les vagues sont 15 % plus fournies.' },
  { name: 'Mana lent', desc: 'Le mana se recharge 10 % moins vite.' },
  { name: 'Double Gardien', desc: 'Deux Colosses gardent le cinquième étage.' },
];

export const ASC_FX = {
  enemyHp: 1.1,
  gold: 0.75,
  keepStart: 0.85,
  elite: 2,
  enemyDmg: 1.1,
  prices: 1.25,
  camp: 0.5,
  waves: 1.15,
  regen: 0.9,
};

export const MAX_ASCENSION = ASCENSIONS.length;
