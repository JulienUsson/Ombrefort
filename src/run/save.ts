import { UNITS } from '../data/units';
import { FLOORS } from '../data/run';
import { normalizeSeed } from '../sim';
import { type Profile, readProfile } from './meta';
import { deckCapacity, generateMap, mergeDuplicates } from './run';
import type { CardInst, State } from '../sim';
import type { Run } from './types';

const KEY = 'ombrefort.save.v12';
const LEGACY_KEYS = ['ombrefort.save.v11', 'ombrefort.save.v10', 'ombrefort.save.v9', 'ombrefort.save.v8', 'ombrefort.save.v7', 'ombrefort.save.v6', 'ombrefort.save.v5', 'ombrefort.save.v4', 'ombrefort.save.v3', 'ombrefort.save.v2', 'ombrefort.save.v1'];
const BEST_KEY = 'ombrefort.best.v1';
const PROFILE_KEY = 'ombrefort.profile.v1';
const FAST_KEY = 'ombrefort.fast.v1';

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

type Legacy = Record<string, unknown> & { version?: number; cards?: unknown; deck?: unknown; reward?: Record<string, unknown> | null };

const clean = (run: Legacy, cards: CardInst[], deck: number[]): Run => {
  const { items: _items, towers, reward, ...rest } = run;
  const old = Array.isArray(towers) ? Number(towers[2]) : NaN;
  const strip = cards.map(({ item: _item, ...c }: CardInst & { item?: unknown }) => c);
  return {
    ...(rest as unknown as Run),
    version: 12,
    keep: Number.isFinite(old) ? Math.max(1, Math.min(UNITS.king.hp, old)) : UNITS.king.hp,
    cards: strip,
    deck,
    reward: reward ? { relics: (reward.relics as Run['relics']) ?? [], cards: (reward.cards as CardInst['key'][]) ?? [] } : null,
  };
};

export function migrate(data: { run: unknown; fight: State | null }): Save | null {
  const old = upgrade(data);
  if (!old) return null;
  const save = withMap(old);
  mergeDuplicates(save.run);
  return save;
}

function withMap(save: Save): Save {
  const run = save.run as Omit<Run, 'version'> & { doors?: unknown; version: number };
  if ((run.version === 11 || run.version === 12) && Array.isArray(run.map) && run.map.length) return { run: { ...run, version: 12 }, fight: save.fight };
  const { doors: _doors, ...rest } = run;
  const next: Run = {
    ...rest,
    version: 12,
    gold: rest.gold ?? 0,
    map: generateMap({ seed: normalizeSeed(run.seed + 1) }),
    pos: -1,
    trail: [],
    shop: null,
    event: null,
    seen: [],
    purges: 0,
  };
  if (next.floor >= FLOORS && next.screen !== 'victory' && next.screen !== 'over') {
    next.floor = FLOORS - 1;
    next.screen = 'map';
    next.room = null;
    next.reward = null;
    return { run: next, fight: null };
  }
  return { run: next, fight: save.fight };
}

function upgrade(data: { run: unknown; fight: State | null }): Save | null {
  const run = data.run as Legacy | null;
  if (!run || typeof run !== 'object') return null;
  if (run.version === 12 || run.version === 11 || run.version === 10) return Array.isArray(run.cards) ? { run: run as unknown as Run, fight: data.fight } : null;
  if (run.version && run.version >= 6 && run.version <= 9) {
    if (!Array.isArray(run.cards)) return null;
    const next = run as unknown as Run;
    return { run: next, fight: data.fight ? { ...data.fight, relics: data.fight.relics ?? [...next.relics] } : null };
  }
  if (run.version && run.version >= 2 && run.version <= 5) {
    if (!Array.isArray(run.cards) || !Array.isArray(run.deck)) return null;
    return { run: clean(run, run.cards as CardInst[], run.deck as number[]), fight: null };
  }
  if (run.version !== 1 || !Array.isArray(run.deck)) return null;
  const cards = run.deck as CardInst[];
  const next = clean(run, cards, []);
  next.deck = cards.slice(0, deckCapacity(next)).map((c) => c.uid);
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

export function loadProfile(): Profile {
  try {
    const raw = storage()?.getItem(PROFILE_KEY);
    return readProfile(raw ? JSON.parse(raw) : null);
  } catch {
    return readProfile(null);
  }
}

export function writeProfile(profile: Profile): void {
  try {
    storage()?.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    return;
  }
}

export function loadFast(): boolean {
  try {
    return storage()?.getItem(FAST_KEY) === '1';
  } catch {
    return false;
  }
}

export function writeFast(fast: boolean): void {
  try {
    storage()?.setItem(FAST_KEY, fast ? '1' : '0');
  } catch {
    return;
  }
}
