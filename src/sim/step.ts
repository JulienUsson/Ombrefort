import { MANA_MAX, MANA_SECONDS, PROJECTILE_SPEED, SPAWN_ZONE, TIDE_FLOOR, TIDE_MULT, WAVE_LULL } from '../data/arena';
import { FALLEN_LANE_SHARE, UNITS } from '../data/units';
import { castSpell, separate, strike, think } from './combat';
import { rand } from './rng';
import { addEntity, isTower } from './state';
import type { Entity, SpawnGroup, State } from './types';
import { nextWave, startAssault } from './waves';

export const TICK = 1 / 60;

export const manaRate = (s: State): number =>
  (s.mods.regen * (s.floor >= TIDE_FLOOR ? TIDE_MULT : 1)) / MANA_SECONDS;

function spawn(s: State, g: SpawnGroup): void {
  const ln = s.lanes[g.ln] ? g.ln : 0;
  const lane = s.lanes[ln];
  if (!lane) return;
  const guarded = s.ents.some((e) => e.u === 'obelisk' && (e.ln === ln || e.ln < 0) && e.hp > 0);
  const n = guarded || g.u === 'colosse' ? g.n : Math.ceil(g.n * FALLEN_LANE_SHARE);
  const x = lane.min + SPAWN_ZONE.edge + rand(s) * Math.max(0, lane.max - lane.min - 2 * SPAWN_ZONE.edge);
  const y = SPAWN_ZONE.top + rand(s) * (SPAWN_ZONE.bottom - SPAWN_ZONE.top);
  s.fx.push({ k: 'puff', x, y, r: 1.2, t: 0, d: 0.6, c: '90,40,130' });
  for (let i = 0; i < n; i++) {
    const e = addEntity(s, g.u, 'e', x + (i - (n - 1) / 2) * 0.8, y + (i % 2) * 0.5);
    e.ln = ln;
  }
}

export function step(s: State, dt: number): void {
  if (s.paused || (s.phase !== 'play' && s.phase !== 'between' && s.phase !== 'won')) return;
  s.time += dt;
  if (s.phase === 'won') s.wonT += dt;
  const byId = new Map<number, Entity>(s.ents.map((e) => [e.id, e]));
  s.mana = Math.min(MANA_MAX, s.mana + dt * manaRate(s));
  if (s.phase === 'between') {
    s.bt -= dt;
    if (s.bt <= 0) startAssault(s);
  }
  if (s.phase === 'play') {
    s.wt += dt;
    while (s.q.length && (s.q[0]?.t ?? Infinity) <= s.wt) {
      const g = s.q.shift();
      if (!g) break;
      spawn(s, g);
    }
  }
  for (const d of s.del) {
    if (s.time >= d.at) {
      castSpell(s, d.key, d.lvl, d.x, d.y);
      d.done = true;
    }
  }
  s.del = s.del.filter((d) => !d.done);
  for (const e of s.ents) if (e.hp > 0) think(s, e, dt, byId);
  separate(s);
  for (const p of s.proj) {
    const t = byId.get(p.tid);
    const alive = t && t.hp > 0 ? t : null;
    if (alive) {
      p.tx = alive.x;
      p.ty = alive.y - (UNITS[alive.u].air ? 0.35 : 0);
    }
    const dx = p.tx - p.x;
    const dy = p.ty - p.y;
    const l = Math.hypot(dx, dy);
    const m = PROJECTILE_SPEED * dt;
    if (l <= m) {
      p.done = true;
      strike(s, p.side, alive, p.dmg, p.tx, p.ty, p.splash, p.hitsAir);
    } else {
      p.x += (dx / l) * m;
      p.y += (dy / l) * m;
    }
  }
  s.proj = s.proj.filter((p) => !p.done);
  for (const f of s.fx) f.t += dt;
  s.fx = s.fx.filter((f) => f.t < f.d);
  for (const e of s.ents) {
    if (e.hp > 0) continue;
    e.dead = true;
    if (e.side === 'e' && !isTower(e.u)) s.kills++;
    s.fx.push({ k: 'puff', x: e.x, y: e.y, r: UNITS[e.u].r, t: 0, d: 0.5, c: e.side === 'e' ? '60,40,80' : '230,230,230' });
    if (isTower(e.u)) s.ruins.push({ x: e.x, y: e.y, r: UNITS[e.u].r });
    if (e.u === 'king') s.phase = 'over';
    else if (e.u === 'obelisk' && s.phase !== 'over' && !s.ents.some((o) => o.u === 'obelisk' && o.hp > 0)) conquer(s);
  }
  s.ents = s.ents.filter((e) => !e.dead);
  if (s.phase !== 'play' || s.q.length) return;
  s.q = nextWave(s).map((g) => ({ ...g, t: g.t + WAVE_LULL }));
  s.wave++;
  s.wt = 0;
}

function conquer(s: State): void {
  s.phase = 'won';
  s.q = [];
  for (const o of s.ents) {
    if (o.side !== 'e' || o.dead || o.hp <= 0) continue;
    o.dead = true;
    s.fx.push({ k: 'puff', x: o.x, y: o.y, r: UNITS[o.u].r, t: 0, d: 0.5, c: '60,40,80' });
    if (isTower(o.u)) s.ruins.push({ x: o.x, y: o.y, r: UNITS[o.u].r });
  }
  s.fx.push({ k: 'ban', x: 0, y: 0, t: 0, d: 1.6, txt: 'Étage conquis' });
}

export function advance(s: State, seconds: number): void {
  const n = Math.round(seconds / TICK);
  for (let i = 0; i < n; i++) step(s, TICK);
}
