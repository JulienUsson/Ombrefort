export interface Seeded {
  seed: number;
}

const MOD = 2147483647;

export function normalizeSeed(n: number): number {
  return (Math.floor(Math.abs(n)) % (MOD - 1)) + 1;
}

export function rand(s: Seeded): number {
  s.seed = (s.seed * 16807) % MOD;
  return (s.seed - 1) / (MOD - 1);
}

export function pickOne<T>(s: Seeded, items: readonly T[]): T {
  const item = items[Math.floor(rand(s) * items.length)];
  if (item === undefined) throw new Error('pickOne on empty list');
  return item;
}

export function shuffle<T>(s: Seeded, items: readonly T[]): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand(s) * (i + 1));
    const a = out[i] as T;
    out[i] = out[j] as T;
    out[j] = a;
  }
  return out;
}
