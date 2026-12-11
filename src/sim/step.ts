import { MANA_MAX, MANA_SECONDS, PROJECTILE_SPEED, TIDE_FLOOR, TIDE_MULT, WAVE_PAUSE } from '../data/arena';
import { UNITS } from '../data/units';
import { castSpell, separate, strike, think } from './combat';
import { addEntity, isTower } from './state';
import type { Entity, State } from './types';
import { startAssault } from './waves';

export const TICK = 1 / 60;

export const manaRate = (s: State): number =>
  (s.mods.regen * (s.floor >= TIDE_FLOOR ? TIDE_MULT : 1)) / MANA_SECONDS;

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
      for (let i = 0; i < g.n; i++) addEntity(s, g.u, 'e', g.x + (i - (g.n - 1) / 2) * 0.8, 0.7 + (i % 2) * 0.5);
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
    if (e.side === 'e') s.kills++;
    s.fx.push({ k: 'puff', x: e.x, y: e.y, r: UNITS[e.u].r, t: 0, d: 0.5, c: e.side === 'e' ? '60,40,80' : '230,230,230' });
    if (isTower(e.u)) s.ruins.push({ x: e.x, y: e.y, r: UNITS[e.u].r });
    if (e.u === 'king') s.phase = 'over';
  }
  s.ents = s.ents.filter((e) => !e.dead);
  if (s.phase === 'play' && !s.q.length && !s.ents.some((e) => e.side === 'e')) {
    const next = s.waves.shift();
    if (next) {
      s.q = next;
      s.wave++;
      s.phase = 'between';
      s.bt = WAVE_PAUSE;
      return;
    }
    s.phase = 'won';
    s.fx.push({ k: 'ban', x: 0, y: 0, t: 0, d: 1.6, txt: 'Étage tenu' });
  }
}

export function advance(s: State, seconds: number): void {
  const n = Math.round(seconds / TICK);
  for (let i = 0; i < n; i++) step(s, TICK);
}
