import { ASC_FX } from '../data/meta';
import { AI, MANA_MAX, MANA_SECONDS, PROJECTILE_SPEED, RIVER_TOP, SPAWN_ZONE, TIDE_FLOOR, TIDE_MULT, WAVE_LULL } from '../data/arena';
import { RELIC_FX } from '../data/cards';
import { FALLEN_LANE_SHARE, UNITS } from '../data/units';
import { castSpell, raiseOne, separate, strike, think } from './combat';
import { rand } from './rng';
import { addEntity, hasRelic, isTower } from './state';
import type { Entity, SpawnGroup, State } from './types';
import { nextWave, startAssault } from './waves';

export const TICK = 1 / 60;

export const manaRate = (s: State): number =>
  (s.mods.regen * (s.floor >= TIDE_FLOOR ? TIDE_MULT : 1) * ((s.asc ?? 0) >= 9 ? ASC_FX.regen : 1)) / MANA_SECONDS;

interface Spot {
  ln: number;
  x: number;
  y: number;
}

function laneForces(s: State): { push: number[]; guard: number[]; at: Array<{ x: number; y: number; w: number }> } {
  const push = s.lanes.map(() => 0);
  const guard = s.lanes.map(() => 0);
  const at = s.lanes.map(() => ({ x: 0, y: 0, w: 0 }));
  for (const e of s.ents) {
    if (e.side !== 'p' || e.hp <= 0 || UNITS[e.u].building || e.ln < 0) continue;
    if (e.y < RIVER_TOP + 1) {
      push[e.ln] = (push[e.ln] ?? 0) + e.hp;
      const a = at[e.ln];
      if (a) {
        a.x += e.x * e.hp;
        a.y += e.y * e.hp;
        a.w += e.hp;
      }
    } else guard[e.ln] = (guard[e.ln] ?? 0) + e.hp;
  }
  return { push, guard, at };
}

function pickSpot(s: State, g: SpawnGroup): Spot {
  const randomIn = (ln: number, top: number, bottom: number): Spot => {
    const lane = s.lanes[ln]!;
    const x = lane.min + SPAWN_ZONE.edge + rand(s) * Math.max(0, lane.max - lane.min - 2 * SPAWN_ZONE.edge);
    return { ln, x, y: top + rand(s) * Math.max(0, bottom - top) };
  };
  const base = s.lanes[g.ln] ? g.ln : 0;
  if (g.u === 'colosse' || s.lanes.length === 0) return randomIn(base, SPAWN_ZONE.top, SPAWN_ZONE.bottom);
  const { push, guard, at } = laneForces(s);
  const hot = push.reduce((b, v, i) => (v > (push[b] ?? 0) ? i : b), 0);
  const roll = rand(s);
  const a = at[hot];
  if ((push[hot] ?? 0) > 0 && a && a.w > 0 && roll < AI.defend) {
    const lane = s.lanes[hot]!;
    const cx = a.x / a.w;
    const cy = a.y / a.w;
    const y = Math.max(SPAWN_ZONE.top, Math.min(SPAWN_ZONE.bottom, cy - AI.ambush));
    return { ln: hot, x: Math.max(lane.min + SPAWN_ZONE.edge, Math.min(lane.max - SPAWN_ZONE.edge, cx + (rand(s) - 0.5) * 2)), y };
  }
  let weak = base;
  for (let i = 0; i < s.lanes.length; i++) if ((guard[i] ?? 0) < (guard[weak] ?? 0)) weak = i;
  return randomIn(weak, SPAWN_ZONE.top, SPAWN_ZONE.bottom);
}

function spawn(s: State, g: SpawnGroup): void {
  if (!s.lanes.length) return;
  const { ln, x, y } = pickSpot(s, g);
  const guarded = s.ents.some((e) => e.u === 'obelisk' && (e.ln === ln || e.ln < 0) && e.hp > 0);
  const n = guarded || g.u === 'colosse' ? g.n : Math.ceil(g.n * FALLEN_LANE_SHARE);
  s.fx.push({ k: 'puff', x, y, r: 1.2, t: 0, d: 0.6, c: '90,40,130' });
  for (let i = 0; i < n; i++) {
    const e = addEntity(s, g.u, 'e', x + (i - (n - 1) / 2) * 0.8, y + (i % 2) * 0.5);
    e.ln = ln;
  }
}

function zap(s: State, dt: number): void {
  s.zap = (s.zap ?? RELIC_FX.static.every) - dt;
  if (s.zap > 0) return;
  s.zap = RELIC_FX.static.every;
  let t: Entity | null = null;
  for (const o of s.ents) if (o.side === 'e' && o.hp > 0 && !isTower(o.u) && (!t || o.hp > t.hp)) t = o;
  if (!t) return;
  t.hp -= RELIC_FX.static.dmg * s.mods.sdmg;
  t.fl = 0.2;
  s.fx.push({ k: 'bolt', x: t.x, y: t.y, t: 0, d: 0.35 });
}

function fallen(s: State, e: Entity): void {
  if (hasRelic(s, 'martyr')) {
    const { heal, r } = RELIC_FX.martyr;
    for (const o of s.ents) {
      if (o.side !== 'p' || o.hp <= 0 || UNITS[o.u].building) continue;
      if (Math.hypot(o.x - e.x, o.y - e.y) <= r + UNITS[o.u].r) o.hp = Math.min(o.max, o.hp + heal);
    }
    s.fx.push({ k: 'heal', x: e.x, y: e.y, r, t: 0, d: 0.5, c: '255,230,140' });
  }
  if (hasRelic(s, 'ossuary') && e.u !== 'squelette') raiseOne(s, 'squelette', 'p', e.x, e.y, 1, e.ln);
}

function plunder(s: State): void {
  s.mana = Math.min(MANA_MAX, s.mana + RELIC_FX.plunder.mana);
  const king = s.ents.find((o) => o.u === 'king' && o.hp > 0);
  if (king) king.hp = Math.min(king.max, king.hp + RELIC_FX.plunder.heal);
}

function punish(s: State, dt: number): void {
  s.punish = Math.max(0, (s.punish ?? 0) - dt);
  const next = s.q[0];
  if (s.punish > 0 || s.mana >= AI.punishMana || !next || next.t <= s.wt) return;
  const shift = Math.min(AI.punishPull, next.t - s.wt);
  for (const g of s.q) g.t -= shift;
  s.punish = AI.punishCooldown;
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
    punish(s, dt);
    if (hasRelic(s, 'static')) zap(s, dt);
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
    if (e.side === 'e' && !isTower(e.u)) {
      s.kills++;
      if (hasRelic(s, 'harvest')) s.mana = Math.min(MANA_MAX, s.mana + RELIC_FX.harvest);
    }
    if (e.side === 'p' && !UNITS[e.u].building) fallen(s, e);
    if (e.u === 'obelisk' && hasRelic(s, 'plunder')) plunder(s);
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
