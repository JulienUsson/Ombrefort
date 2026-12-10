import { BETWEEN_SECONDS, BOON_EVERY, BRIDGES, LAST_WAVE, MANA_MAX, SIDE_TOWERS } from '../data/arena';
import { BOON_IDS } from '../data/cards';
import { GROUPS } from '../data/units';
import { pickOne, rand, shuffle } from './rng';
import type { GroupEnemyId, SpawnGroup, State } from './types';

export function makeWave(s: State, w: number): SpawnGroup[] {
  const q: SpawnGroup[] = [];
  let budget = 4 + w * 3;
  let t = 1.5;
  const gap = Math.max(1.1, 3 - w * 0.15);
  if (w % 5 === 0 || w === LAST_WAVE) {
    q.push({ t: 3, u: 'colosse', n: 1, x: pickOne(s, BRIDGES) });
    if (w === LAST_WAVE) q.push({ t: 9, u: 'colosse', n: 1, x: pickOne(s, BRIDGES) });
    budget *= 0.55;
  }
  const pool = (Object.keys(GROUPS) as GroupEnemyId[]).filter((u) => w >= GROUPS[u].from);
  while (budget > 0) {
    const u = pickOne(s, pool);
    const g = GROUPS[u];
    q.push({ t, u, n: g.n, x: pickOne(s, BRIDGES) });
    budget -= g.cost;
    t += gap * (0.7 + rand(s) * 0.6);
  }
  return q.sort((a, b) => a.t - b.t);
}

export function startWave(s: State): void {
  s.wave++;
  s.q = s.nextQ ?? makeWave(s, s.wave);
  s.nextQ = null;
  s.wt = 0;
  s.phase = 'play';
  s.fx.push({ k: 'ban', x: 0, y: 0, t: 0, d: 2, txt: `Vague ${s.wave}` });
}

export const missingTowerX = (s: State): number | undefined =>
  SIDE_TOWERS.find((t) => !s.ents.some((e) => e.u === 'tower' && e.x === t.x))?.x;

export function waveCleared(s: State): void {
  s.mana = Math.min(MANA_MAX, s.mana + 2);
  if (s.wave >= LAST_WAVE) {
    s.phase = 'win';
    return;
  }
  s.nextQ = makeWave(s, s.wave + 1);
  if (s.wave % BOON_EVERY === 0) {
    const lost = missingTowerX(s) !== undefined;
    const pool = shuffle(
      s,
      BOON_IDS.filter((k) => k !== 'rebuild' || lost),
    );
    if (lost && !pool.slice(0, 3).includes('rebuild')) pool.unshift('rebuild');
    s.offer = pool.slice(0, 3);
    s.phase = 'boon';
  } else {
    s.phase = 'between';
    s.bt = BETWEEN_SECONDS;
  }
}
