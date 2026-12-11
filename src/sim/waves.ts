import { ASC_FX } from '../data/meta';
import { FLOORS } from '../data/run';
import { GROUP_GAP, GROUPS, LANE_BUDGET, OVERTIME, WAVE_BASE, WAVE_GROWTH, WAVE_PER_FLOOR, WAVE_SHAPES } from '../data/units';
import { pickOne, rand } from './rng';
import type { GroupEnemyId, SpawnGroup, State } from './types';

function makeWave(s: State, budget: number, opening: GroupEnemyId[], bosses: number, rush = 1): SpawnGroup[] {
  const f = s.floor;
  const q: SpawnGroup[] = [];
  let t = 1.5;
  const gap = Math.max(GROUP_GAP.min, GROUP_GAP.base - f * GROUP_GAP.perFloor) / rush;
  const pool = (Object.keys(GROUPS) as GroupEnemyId[]).filter((u) => f >= GROUPS[u].from);
  for (let i = 0; i < bosses; i++) q.push({ t: 3 + i * 6, u: 'colosse', n: 1, ln: Math.floor(rand(s) * s.lanes.length) });
  const push = (u: GroupEnemyId) => {
    const g = GROUPS[u];
    q.push({ t, u, n: g.n, ln: Math.floor(rand(s) * s.lanes.length) });
    budget -= g.cost;
    t += gap * (0.7 + rand(s) * 0.6);
  };
  for (const u of opening) push(u);
  while (budget > 0) push(pickOne(s, pool));
  return q.sort((a, b) => a.t - b.t);
}

const floorBase = (s: State): number => WAVE_BASE + s.floor * WAVE_PER_FLOOR;

const waveBase = (s: State): number => floorBase(s) * (LANE_BUDGET[s.lanes.length] ?? 1) * ((s.asc ?? 0) >= 8 ? ASC_FX.waves : 1);

export function nextWave(s: State): SpawnGroup[] {
  const scripted = s.waves.shift();
  if (scripted) return scripted;
  const shape = WAVE_SHAPES[s.kind];
  const top = Math.max(...shape);
  const extra = s.wave + 1 - shape.length;
  const overtime = (Math.max(0, s.time - OVERTIME.from) / 60) * OVERTIME.perMinute;
  return makeWave(s, waveBase(s) * (top + WAVE_GROWTH * extra) + floorBase(s) * overtime, [], 0, 1 + overtime);
}

export function makeWaves(s: State): SpawnGroup[][] {
  const f = s.floor;
  const base = waveBase(s);
  const shape = WAVE_SHAPES[s.kind];
  const heavy = (): GroupEnemyId => (f >= GROUPS.belier.from && rand(s) < 0.5 ? 'belier' : 'brute');
  return shape.map((mult, i) => {
    const last = i === shape.length - 1;
    const opening = s.kind === 'elite' && i > 0 ? [heavy()] : [];
    const bosses = s.kind === 'boss' && last ? (f >= FLOORS || (s.asc ?? 0) >= 10 ? 2 : 1) : 0;
    return makeWave(s, base * mult, opening, bosses);
  });
}

export function startAssault(s: State): void {
  s.wt = 0;
  s.phase = 'play';
  const label = s.kind === 'boss' ? 'Le Gardien' : s.kind === 'elite' ? 'Élite' : `Étage ${s.floor}`;
  s.fx.push({ k: 'ban', x: 0, y: 0, t: 0, d: 2, txt: s.layout ? `${label} · ${s.layout}` : label });
}
