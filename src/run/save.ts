import { deckCapacity } from './run';
import type { CardInst, State } from '../sim';
import type { Run } from './types';

const KEY = 'ombrefort.save.v3';
const LEGACY_KEYS = ['ombrefort.save.v2', 'ombrefort.save.v1'];
const BEST_KEY = 'ombrefort.best.v1';

export interface Save {
  run: Run;
  fight: State | null;
}

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

interface RunV1 extends Omit<Run, 'version' | 'cards' | 'deck'> {
  version: 1;
  deck: CardInst[];
}

interface RunV2 extends Omit<Run, 'version'> {
  version: 2;
}

export function migrate(data: { run: Run | RunV2 | RunV1; fight: State | null }): Save | null {
  const run = data.run;
  if (run?.version === 3) return Array.isArray(run.cards) ? (data as Save) : null;
  if (run?.version === 2) return Array.isArray(run.cards) ? { run: { ...run, version: 3 }, fight: null } : null;
  if (run?.version !== 1 || !Array.isArray(run.deck)) return null;
  const { deck, ...rest } = run;
  const next: Run = { ...rest, version: 3, cards: deck, deck: [] };
  next.deck = deck.slice(0, deckCapacity(next)).map((c) => c.uid);
  return { run: next, fight: null };
}

export function loadSave(): Save | null {
  try {
    const store = storage();
    const raw = store?.getItem(KEY) ?? LEGACY_KEYS.map((k) => store?.getItem(k)).find(Boolean);
    if (!raw) return null;
    const data = migrate(JSON.parse(raw));
    if (!data || data.run.screen === 'over' || data.run.screen === 'victory') return null;
    return data;
  } catch {
    return null;
  }
}

export function writeSave(save: Save): void {
  try {
    storage()?.setItem(KEY, JSON.stringify(save));
  } catch {
    return;
  }
}

export function clearSave(): void {
  try {
    const store = storage();
    for (const k of [KEY, ...LEGACY_KEYS]) store?.removeItem(k);
  } catch {
    return;
  }
}

export function bestFloor(): number {
  try {
    return Number(storage()?.getItem(BEST_KEY) ?? 0) || 0;
  } catch {
    return 0;
  }
}

export function recordFloor(floor: number): number {
  const best = Math.max(bestFloor(), floor);
  try {
    storage()?.setItem(BEST_KEY, String(best));
  } catch {
    return best;
  }
  return best;
}
