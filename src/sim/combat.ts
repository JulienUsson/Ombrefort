import { AGGRO_RANGE, COLS, RIVER_BOTTOM, RIVER_MID, RIVER_TOP, ROWS } from '../data/arena';
import { CARDS, RAGE_MULT, RELIC_FX, TOWER_SPELL_MULT, levelMult } from '../data/cards';
import { ARMOR_MIN, UNITS } from '../data/units';
import { addEntity, hasRelic, isTower, laneOf } from './state';
import type { CardId, Entity, Side, State, UnitDef, UnitId } from './types';

export const gap = (a: Entity, b: Entity): number => Math.hypot(a.x - b.x, a.y - b.y) - UNITS[a.u].r - UNITS[b.u].r;

export const canHit = (e: Entity, o: Entity): boolean =>
  (!UNITS[o.u].air || !!UNITS[e.u].hitsAir) && (!UNITS[e.u].buildingsOnly || !!UNITS[o.u].building);

export const sameLane = (e: Entity, o: Entity): boolean => e.ln < 0 || o.ln < 0 || e.ln === o.ln;

function allowed(s: State, e: Entity, o: Entity, g: number): boolean {
  const d = UNITS[e.u];
  const building = !!UNITS[o.u].building;
  if (d.spd === 0) return g <= d.rng;
  if (!sameLane(e, o) || (o.u === 'obelisk' && e.ln >= 0 && !towerInLane(s, o, e.ln))) return false;
  return building || g <= AGGRO_RANGE;
}

export function pickTarget(s: State, e: Entity): Entity | null {
  const focus = e.side === 'p' && UNITS[e.u].spd > 0 ? s.lanes[e.ln] : undefined;
  let best: Entity | null = null;
  let bd = Infinity;
  for (const o of s.ents) {
    if (o.side === e.side || o.hp <= 0 || !canHit(e, o)) continue;
    const g = gap(e, o);
    if (!allowed(s, e, o, g)) continue;
    const r = focus && UNITS[o.u].building ? AGGRO_RANGE + Math.hypot(o.x - focus.x, o.y - RIVER_TOP) * 0.01 + o.x * 1e-6 : g;
    if (r < bd) {
      bd = r;
      best = o;
    }
  }
  return best;
}

export function clampLane(s: State, e: Entity, from = e.x): void {
  const lane = s.lanes[e.ln];
  if (lane) e.x = Math.max(Math.min(lane.min, from), Math.min(Math.max(lane.max, from), e.x));
}

const intoLane = (s: State, e: Entity, x: number): number => {
  const lane = s.lanes[e.ln];
  return lane ? Math.max(lane.min, Math.min(lane.max, x)) : x;
};

const BRIDGE_LANE = 0.7;

export function waypoint(s: State, e: Entity, tx: number, ty: number): [number, number] {
  if (UNITS[e.u].air) return [tx, ty];
  const top = e.y < RIVER_MID;
  const targetTop = ty < RIVER_MID;
  const inRiver = e.y > RIVER_TOP - 0.05 && e.y < RIVER_BOTTOM + 0.05;
  if (top === targetTop && !inRiver) return [tx, ty];
  let bx = s.lanes[e.ln]?.x;
  if (bx === undefined) {
    let bd = Infinity;
    for (const l of s.lanes) {
      const d = Math.abs(e.x - l.x) + Math.abs(tx - l.x);
      if (d < bd) {
        bd = d;
        bx = l.x;
      }
    }
  }
  if (bx === undefined) return [tx, ty];
  const lane = Math.max(bx - BRIDGE_LANE, Math.min(bx + BRIDGE_LANE, e.x));
  if (inRiver || Math.abs(e.x - bx) <= BRIDGE_LANE + 0.05) return [lane, targetTop ? RIVER_TOP - 0.5 : RIVER_BOTTOM + 0.5];
  return [lane, top ? RIVER_TOP - 0.25 : RIVER_BOTTOM + 0.25];
}

export const damageOf = (e: Entity): number => UNITS[e.u].dmg * e.pow;

export const armored = (o: Entity, dmg: number): number => {
  const a = UNITS[o.u].armor;
  return a ? Math.max(dmg * ARMOR_MIN, dmg - a) : dmg;
};

export function strike(
  s: State,
  side: Side,
  target: Entity | null,
  dmg: number,
  x: number,
  y: number,
  splash: number,
  hitsAir: boolean,
): void {
  const siege = side === 'p' && hasRelic(s, 'siege') ? RELIC_FX.siege : 1;
  const hurt = (o: Entity) => armored(o, UNITS[o.u].building ? dmg * siege : dmg);
  if (splash > 0) {
    for (const o of s.ents) {
      if (o.side === side || o.hp <= 0 || (UNITS[o.u].air && !hitsAir)) continue;
      if (Math.hypot(o.x - x, o.y - y) <= splash + UNITS[o.u].r) {
        o.hp -= hurt(o);
        o.fl = 0.12;
      }
    }
    s.fx.push({ k: 'boom', x, y, r: splash, t: 0, d: 0.35, c: side === 'p' ? '255,140,40' : '182,255,74' });
  } else if (target) {
    target.hp -= hurt(target);
    target.fl = 0.12;
  }
}

export function castSpell(s: State, key: CardId, lvl: number, x: number, y: number): void {
  const c = CARDS[key];
  if (c.kind !== 'spell') return;
  const amount = c.amount * levelMult(key, lvl) * s.mods.sdmg;
  const inside = (o: Entity) => o.hp > 0 && Math.hypot(o.x - x, o.y - y) <= c.radius + UNITS[o.u].r * 0.5;
  const hurt = (o: Entity) => amount * (isTower(o.u) ? TOWER_SPELL_MULT : 1);
  if (hasRelic(s, 'surge') && c.effect !== 'rage') {
    for (const o of s.ents) if (o.side === 'p' && !UNITS[o.u].building && inside(o)) o.rg = Math.max(o.rg ?? 0, RELIC_FX.surge);
  }
  if (c.effect === 'heal') {
    for (const o of s.ents) if (o.side === 'p' && inside(o)) o.hp = Math.min(o.max, o.hp + amount);
    s.fx.push({ k: 'heal', x, y, r: c.radius, t: 0, d: 0.7, c: '120,255,150' });
    return;
  }
  if (c.effect === 'rage') {
    const t = (c.rage ?? 0) * levelMult(key, lvl);
    for (const o of s.ents) if (o.side === 'p' && !UNITS[o.u].building && inside(o)) o.rg = Math.max(o.rg ?? 0, t);
    s.fx.push({ k: 'heal', x, y, r: c.radius, t: 0, d: 0.7, c: '255,80,160' });
    return;
  }
  if (c.effect === 'bolt') {
    const hits = s.ents
      .filter((o) => o.side === 'e' && inside(o))
      .sort((a, b) => Number(isTower(a.u)) - Number(isTower(b.u)) || b.hp - a.hp)
      .slice(0, c.targets ?? 1);
    for (const o of hits) {
      o.hp -= hurt(o);
      o.fl = 0.2;
      s.fx.push({ k: 'bolt', x: o.x, y: o.y, t: 0, d: 0.35 });
    }
    return;
  }
  for (const o of s.ents) {
    if (o.side !== 'e' || !inside(o)) continue;
    o.hp -= hurt(o);
    o.fl = 0.15;
    if (c.freeze) o.frz = c.freeze;
  }
  const ice = c.freeze !== undefined;
  s.fx.push({ k: ice ? 'ice' : 'boom', x, y, r: c.radius, t: 0, d: ice ? 0.7 : 0.5, c: '255,120,40' });
}

export function think(s: State, e: Entity, dt: number, byId: Map<number, Entity>): void {
  const d = UNITS[e.u];
  e.fl = Math.max(0, e.fl - dt);
  e.atk = Math.max(0, e.atk - dt);
  if (d.life) e.hp -= (e.max / d.life) * dt;
  if (e.frz > 0) {
    e.frz -= dt;
    return;
  }
  const rate = e.rg ? RAGE_MULT : 1;
  if (e.rg) e.rg = e.rg > dt ? e.rg - dt : 0;
  if (d.heal) mend(s, e, d.heal * e.pow * dt, d.healR ?? 0);
  if (d.summon) raise(s, e, d.summon, dt);
  e.cd -= dt * rate;
  e.rt -= dt;
  let t = byId.get(e.tid) ?? null;
  const locked = !!t && t.hp > 0 && e.lk === t.id;
  if (!locked && (!t || t.hp <= 0 || (e.rt <= 0 && gap(e, t) > d.rng))) {
    t = pickTarget(s, e);
    if (!t && followTowers(s, e)) t = pickTarget(s, e);
    e.rt = 0.3;
    e.tid = t ? t.id : 0;
  }
  if (!t) return;
  if (gap(e, t) <= d.rng) {
    if (UNITS[t.u].building) e.lk = t.id;
    if (e.cd > 0) return;
    e.cd = d.hit;
    e.atk = 0.18;
    const dmg = damageOf(e);
    const splash = d.splash ?? relicSplash(s, e, t);
    if (e.side === 'p' && !d.building && hasRelic(s, 'vampire')) e.hp = Math.min(e.max, e.hp + dmg * RELIC_FX.vampire);
    if (d.proj) {
      s.proj.push({
        x: e.x,
        y: e.y - (isTower(e.u) ? 0.6 : 0),
        tid: t.id,
        tx: t.x,
        ty: t.y,
        dmg,
        splash,
        side: e.side,
        k: e.u,
        hitsAir: !!d.hitsAir,
      });
    } else {
      strike(s, e.side, t, dmg, t.x, t.y, splash, !!d.hitsAir);
    }
    if (d.kamikaze) e.hp = 0;
  } else if (d.spd > 0) {
    walk(s, e, t.x, t.y, dt * rate);
  }
}

function relicSplash(s: State, e: Entity, t: Entity): number {
  if (e.side !== 'p') return 0;
  if (e.u === 'king') return hasRelic(s, 'bastion') ? RELIC_FX.bastion : 0;
  return !UNITS[e.u].proj && !UNITS[e.u].building && hasRelic(s, 'cleave') ? RELIC_FX.cleave + UNITS[t.u].r * 0.5 : 0;
}

export function raiseOne(s: State, u: UnitId, side: Side, x: number, y: number, mult: number, ln: number): Entity {
  const o = addEntity(s, u, side, x, y, mult);
  o.ln = ln;
  if (side === 'p' && u === 'squelette' && hasRelic(s, 'phylactery')) {
    o.hp = o.max = Math.round(o.max * RELIC_FX.phylactery);
    o.pow *= RELIC_FX.phylactery;
  }
  return o;
}

function mend(s: State, e: Entity, amount: number, r: number): void {
  for (const o of s.ents) {
    if (o.side !== e.side || o.hp <= 0 || o.hp >= o.max || UNITS[o.u].building) continue;
    if (Math.hypot(o.x - e.x, o.y - e.y) <= r + UNITS[o.u].r) o.hp = Math.min(o.max, o.hp + amount);
  }
}

function raise(s: State, e: Entity, sm: NonNullable<UnitDef['summon']>, dt: number): void {
  e.sm = (e.sm ?? sm.every * 0.5) - dt;
  if (e.sm > 0) return;
  e.sm = sm.every;
  const mult = e.side === 'p' ? e.pow / s.mods.dmg : 1;
  const dy = e.side === 'p' ? -0.6 : 0.6;
  const n = sm.n + (e.side === 'p' && hasRelic(s, 'phylactery') ? 1 : 0);
  for (let i = 0; i < n; i++) {
    const x = Math.max(0.5, Math.min(COLS - 0.5, e.x + (i - (n - 1) / 2) * 0.8));
    raiseOne(s, sm.u, e.side, x, e.y + dy, mult, e.ln);
  }
  s.fx.push({ k: 'puff', x: e.x, y: e.y + dy, r: 0.8, t: 0, d: 0.5, c: '170,140,220' });
}

const towerInLane = (s: State, o: Entity, ln: number): boolean => {
  if (o.ln === ln) return true;
  const lane = s.lanes[ln];
  return o.ln < 0 && !!lane && o.x >= lane.min - 0.5 && o.x <= lane.max + 0.5;
};

function followTowers(s: State, e: Entity): boolean {
  if (e.side !== 'p' || UNITS[e.u].spd === 0) return false;
  const towers = s.ents.filter((o) => o.u === 'obelisk' && o.hp > 0);
  if (!towers.length || towers.some((o) => towerInLane(s, o, e.ln))) return false;
  let best = towers[0]!;
  for (const o of towers) if (Math.abs(o.x - e.x) < Math.abs(best.x - e.x)) best = o;
  const ln = laneOf(s, best.x);
  if (ln === e.ln) return false;
  e.ln = ln;
  return true;
}

function walk(s: State, e: Entity, tx: number, ty: number, dt: number): void {
  const [px, wy] = waypoint(s, e, tx, ty);
  const wx = intoLane(s, e, px);
  const dx = wx - e.x;
  const dy = wy - e.y;
  const l = Math.hypot(dx, dy);
  if (l > 1e-3) {
    const m = Math.min(UNITS[e.u].spd * dt, l);
    e.x += (dx / l) * m;
    e.y += (dy / l) * m;
  }
}

export function separate(s: State): void {
  const a = s.ents;
  const x0 = a.map((e) => e.x);
  for (let i = 0; i < a.length; i++) {
    for (let j = i + 1; j < a.length; j++) {
      const p = a[i] as Entity;
      const q = a[j] as Entity;
      const up = UNITS[p.u];
      const uq = UNITS[q.u];
      if (!!up.air !== !!uq.air) continue;
      let dx = q.x - p.x;
      let dy = q.y - p.y;
      const dd = Math.hypot(dx, dy) || 0.01;
      const min = up.r + uq.r;
      if (dd >= min) continue;
      const ps = up.building ? 0 : uq.r ** 2;
      const qs = uq.building ? 0 : up.r ** 2;
      const tot = ps + qs;
      if (!tot) continue;
      const o = min - dd;
      dx /= dd;
      dy /= dd;
      p.x -= (dx * o * ps) / tot;
      p.y -= (dy * o * ps) / tot;
      q.x += (dx * o * qs) / tot;
      q.y += (dy * o * qs) / tot;
    }
  }
  a.forEach((e, i) => {
    const u = UNITS[e.u];
    if (u.building) return;
    e.x = Math.max(u.r * 0.6, Math.min(COLS - u.r * 0.6, e.x));
    clampLane(s, e, x0[i]);
    e.y = Math.max(0.3, Math.min(ROWS - 0.3, e.y));
    if (!u.air && e.y > RIVER_TOP && e.y < RIVER_BOTTOM) {
      const bx = s.lanes.reduce((b, l) => (Math.abs(l.x - e.x) < Math.abs(b - e.x) ? l.x : b), Infinity);
      if (Math.abs(e.x - bx) > 1.1) e.y = e.y < RIVER_MID ? RIVER_TOP : RIVER_BOTTOM;
      else e.x = Math.max(bx - 0.8, Math.min(bx + 0.8, e.x));
    }
  });
}
