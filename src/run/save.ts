import type { State } from '../sim';
import type { Run } from './types';

const KEY = 'ombrefort.save.v1';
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

export function loadSave(): Save | null {
  try {
    const raw = storage()?.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Save;
    if (data?.run?.version !== 1 || !Array.isArray(data.run.deck)) return null;
    if (data.run.screen === 'over' || data.run.screen === 'victory') return null;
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
    storage()?.removeItem(KEY);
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
