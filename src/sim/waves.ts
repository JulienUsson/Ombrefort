import { BRIDGES } from '../data/arena';
import { FLOORS } from '../data/run';
import { BOSS_BUDGET_MULT, ELITE_BUDGET_MULT, GROUPS } from '../data/units';
import { pickOne, rand } from './rng';
import type { GroupEnemyId, SpawnGroup, State } from './types';

export function makeWave(s: State): SpawnGroup[] {
  const f = s.floor;
  const q: SpawnGroup[] = [];
  let budget = 5 + f * 3;
  let t = 1.5;
  const gap = Math.max(1.1, 3 - f * 0.15);
  const pool = (Object.keys(GROUPS) as GroupEnemyId[]).filter((u) => f >= GROUPS[u].from);
  const push = (u: GroupEnemyId) => {
    const g = GROUPS[u];
    q.push({ t, u, n: g.n, x: pickOne(s, BRIDGES) });
    budget -= g.cost;
    t += gap * (0.7 + rand(s) * 0.6);
  };
  if (s.kind === 'boss') {
    q.push({ t: 3, u: 'colosse', n: 1, x: pickOne(s, BRIDGES) });
    if (f >= FLOORS) q.push({ t: 9, u: 'colosse', n: 1, x: pickOne(s, BRIDGES) });
    budget *= BOSS_BUDGET_MULT;
  } else if (s.kind === 'elite') {
    budget *= ELITE_BUDGET_MULT;
    push(f >= GROUPS.belier.from && rand(s) < 0.5 ? 'belier' : 'brute');
  }
  while (budget > 0) push(pickOne(s, pool));
  return q.sort((a, b) => a.t - b.t);
}

export function startAssault(s: State): void {
  s.wt = 0;
  s.phase = 'play';
  const label = s.kind === 'boss' ? 'Le Gardien' : s.kind === 'elite' ? 'Élite' : `Étage ${s.floor}`;
  s.fx.push({ k: 'ban', x: 0, y: 0, t: 0, d: 2, txt: label });
}
