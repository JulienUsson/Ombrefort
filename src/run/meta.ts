import { CARD_IDS, RELIC_IDS } from '../data/cards';
import { MAX_ASCENSION, SHARDS, STARTER_CARDS, STARTER_RELICS, UNLOCKS, type Unlock } from '../data/meta';
import { FLOORS } from '../data/run';
import type { CardId, RelicId } from '../sim';
import type { Run } from './types';

export interface Profile {
  version: 1;
  shards: number;
  ascension: number;
  runs: number;
  wins: number;
}

export const newProfile = (): Profile => ({ version: 1, shards: 0, ascension: 0, runs: 0, wins: 0 });

const isOpen = (u: Unlock, shards: number): boolean => u.at <= shards;

export function cardsAt(shards: number): CardId[] {
  const open = new Set<CardId>(STARTER_CARDS);
  for (const u of UNLOCKS) if ('card' in u && isOpen(u, shards)) open.add(u.card);
  return CARD_IDS.filter((k) => open.has(k));
}

export function relicsAt(shards: number): RelicId[] {
  const open = new Set<RelicId>(STARTER_RELICS);
  for (const u of UNLOCKS) if ('relic' in u && isOpen(u, shards)) open.add(u.relic);
  return RELIC_IDS.filter((k) => open.has(k));
}

export const cardPool = (run: Run): CardId[] => (run.unlock === undefined ? CARD_IDS : cardsAt(run.unlock));

export const relicPool = (run: Run): RelicId[] => (run.unlock === undefined ? RELIC_IDS : relicsAt(run.unlock));

export const ascension = (run: { asc?: number }): number => run.asc ?? 0;

export const hasAsc = (run: { asc?: number }, level: number): boolean => ascension(run) >= level;

export const nextUnlock = (shards: number): Unlock | null => UNLOCKS.find((u) => !isOpen(u, shards)) ?? null;

export interface Claim {
  profile: Profile;
  gained: number;
  unlocked: Unlock[];
  ascended: boolean;
}

export function shardsFor(run: Run): number {
  const won = run.screen === 'victory';
  const cleared = won ? FLOORS : Math.max(0, run.floor - 1);
  return Math.round((cleared * SHARDS.perFloor + (won ? SHARDS.win : 0)) * (1 + SHARDS.perAscension * ascension(run)));
}

export function claimRun(profile: Profile, run: Run): Claim {
  const won = run.screen === 'victory';
  const gained = shardsFor(run);
  const shards = profile.shards + gained;
  const unlocked = UNLOCKS.filter((u) => !isOpen(u, profile.shards) && isOpen(u, shards));
  const top = won ? Math.min(MAX_ASCENSION, Math.max(profile.ascension, ascension(run) + 1)) : profile.ascension;
  return {
    profile: { ...profile, shards, ascension: top, runs: profile.runs + 1, wins: profile.wins + (won ? 1 : 0) },
    gained,
    unlocked,
    ascended: top > profile.ascension,
  };
}

export function readProfile(data: unknown): Profile {
  const p = (data ?? {}) as Partial<Profile>;
  const num = (v: unknown, max = Infinity) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
  return { version: 1, shards: num(p.shards), ascension: num(p.ascension, MAX_ASCENSION), runs: num(p.runs), wins: num(p.wins) };
}
