import type { RoomKind } from '../run/types';

export const FLOORS = 10;
export const BOSS_FLOORS: readonly number[] = [5, 10];
export const CAMP_FLOORS: readonly number[] = [4, 9];
export const MIN_DECK = 4;
export const MAX_DECK = 8;
export const DECK_GROWTH_EVERY = 2;
export const MAX_HAND = 4;
export const REWARD_CHOICES = 3;
export const DRAFT_ROUNDS: readonly ('air' | 'troop' | 'spell')[] = ['air', 'troop', 'troop', 'spell'];
export const DRAFT_CHOICES = 2;
export const RARE_CHANCE: Record<'combat' | 'elite' | 'boss', number> = { combat: 0.25, elite: 0.6, boss: 0.6 };
export const CAMP_REPAIR = 0.5;
export const FORGE_COPIES = 2;
export const PACT_COST = 0.3;
export const MAP = {
  first: 3,
  width: [2, 4] as const,
  weights: { combat: 40, event: 24, elite: 14, shop: 11, altar: 11 },
  eliteFrom: 3,
  shopFrom: 2,
  altarFrom: 3,
} as const;
export const GOLD = { start: 40, combat: [15, 25], elite: [30, 40], boss: [60, 75] } as const;
export const SHOP = { cards: 4, relics: 2, common: 45, rare: 80, relic: 140, purge: 60, purgeStep: 25, heal: 45, healShare: 0.25 } as const;

export const ROOMS: Record<RoomKind, { name: string; desc: string }> = {
  combat: { name: 'Combat', desc: "Un assaut d'ombres. Une carte et de l'or." },
  elite: { name: 'Élite', desc: "Assaut renforcé. Une relique, une carte souvent rare, plus d'or." },
  camp: { name: 'Feu de camp', desc: 'Réparer le donjon ou renforcer une carte.' },
  altar: { name: 'Autel', desc: 'Retirer une carte, ou sceller un pacte.' },
  shop: { name: 'Boutique', desc: 'Dépenser votre or : cartes, reliques, retrait de carte, soin.' },
  event: { name: 'Inconnu', desc: 'Une rencontre, un choix, parfois un risque.' },
  boss: { name: 'Gardien', desc: "Le Colosse garde l'étage. Relique et carte rare." },
};
