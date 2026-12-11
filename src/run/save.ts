import { STARTER_ITEMS } from '../data/items';
import { deckCapacity, mergeDuplicates } from './run';
import type { CardInst, ItemId, State } from '../sim';
import type { Reward, Run } from './types';

const KEY = 'ombrefort.save.v4';
const LEGACY_KEYS = ['ombrefort.save.v3', 'ombrefort.save.v2', 'ombrefort.save.v1'];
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

interface RunV3 extends Omit<Run, 'version' | 'items' | 'reward'> {
  version: 2 | 3;
  reward: (Omit<Reward, 'items'> & { items?: ItemId[] }) | null;
}

const withItems = (run: RunV3 | Omit<RunV1, 'deck'>): Pick<Run, 'version' | 'items' | 'reward'> => ({
  version: 4,
  items: [...STARTER_ITEMS],
  reward: run.reward ? { ...run.reward, items: run.reward.items ?? [] } : null,
});

export function migrate(data: { run: Run | RunV3 | RunV1; fight: State | null }): Save | null {
  const save = upgrade(data);
  if (save) mergeDuplicates(save.run);
  return save;
}

function upgrade(data: { run: Run | RunV3 | RunV1; fight: State | null }): Save | null {
  const run = data.run;
  if (run?.version === 4) return Array.isArray(run.cards) && Array.isArray(run.items) ? (data as Save) : null;
  if (run?.version === 3) return Array.isArray(run.cards) ? { run: { ...run, ...withItems(run) }, fight: data.fight } : null;
  if (run?.version === 2) return Array.isArray(run.cards) ? { run: { ...run, ...withItems(run) }, fight: null } : null;
  if (run?.version !== 1 || !Array.isArray(run.deck)) return null;
  const { deck, ...rest } = run;
  const next: Run = { ...rest, ...withItems(rest), cards: deck, deck: [] };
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
