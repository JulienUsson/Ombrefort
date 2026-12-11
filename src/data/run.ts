import type { RoomKind } from '../run/types';

export const FLOORS = 12;
export const BOSS_FLOORS: readonly number[] = [6, 12];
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
export const ELITE_FROM = 3;
export const CAMP_FROM = 2;
export const ALTAR_FROM = 3;

export const ROOMS: Record<RoomKind, { name: string; desc: string }> = {
  combat: { name: 'Combat', desc: "Un assaut d'ombres. Une carte en récompense." },
  elite: { name: 'Élite', desc: 'Assaut renforcé. Une relique et une carte, souvent rare.' },
  camp: { name: 'Feu de camp', desc: 'Réparer le donjon ou renforcer une carte.' },
  altar: { name: 'Autel', desc: 'Retirer une carte, ou sceller un pacte.' },
  boss: { name: 'Gardien', desc: "Le Colosse garde l'étage. Relique et carte rare." },
};
