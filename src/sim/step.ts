import { BRIDGES, ENEMY_KEEP, MANA_MAX, MANA_SECONDS, PROJECTILE_SPEED, SPAWN_Y, TIDE_FLOOR, TIDE_MULT, WAVE_INTERVAL, WAVE_PAUSE } from '../data/arena';
import { UNITS } from '../data/units';
import { castSpell, separate, strike, think } from './combat';
import { addEntity, isTower, laneOf, riftOpen } from './state';
import type { Entity, SpawnGroup, State } from './types';
import { nextWave, startAssault } from './waves';

export const TICK = 1 / 60;

export const manaRate = (s: State): number =>
  (s.mods.regen * (s.floor >= TIDE_FLOOR ? TIDE_MULT : 1)) / MANA_SECONDS;

function spawn(s: State, g: SpawnGroup): void {
  let ln = laneOf(g.x);
  if (!riftOpen(s, ln)) {
    if (g.u !== 'colosse') return;
    ln = riftOpen(s, 1 - ln) ? 1 - ln : ln;
  }
  const open = riftOpen(s, ln);
  const x = open ? (BRIDGES[ln as 0 | 1] ?? g.x) : ENEMY_KEEP.x + (ln ? 2.6 : -2.6);
  const y = open ? SPAWN_Y : ENEMY_KEEP.y + 1.5;
  for (let i = 0; i < g.n; i++) {
    const e = addEntity(s, g.u, 'e', x + (i - (g.n - 1) / 2) * 0.8, y + (i % 2) * 0.5);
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
    else if (e.u === 'coeur' && s.phase !== 'over') conquer(s);
  }
  s.ents = s.ents.filter((e) => !e.dead);
  if (s.phase !== 'play' || s.q.length) return;
  const clear = !s.ents.some((e) => e.side === 'e' && !isTower(e.u));
  if (!clear && s.wt < WAVE_INTERVAL) return;
  s.q = nextWave(s);
  s.wave++;
  if (clear) {
    s.phase = 'between';
    s.bt = WAVE_PAUSE;
  } else {
    startAssault(s);
  }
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
