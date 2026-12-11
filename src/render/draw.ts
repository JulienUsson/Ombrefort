import { COLS, DEPLOY_MIN_Y, FORMATIONS, ROWS } from '../data/arena';
import { CARDS } from '../data/cards';
import { UNITS } from '../data/units';
import { canAct, cardCost, cardOf, deployPos, hasRelic, isTower } from '../sim';
import type { Entity, Fx, Projectile, State } from '../sim';
import { drawField } from './field';
import { GOLD, OUTLINE, SHADOW_EYE } from './palette';
import { type Ctx, circ, line, outlinedText } from './shapes';
import { drawUnit } from './sprites';

export interface Pointer {
  x: number;
  y: number;
  inside: boolean;
}

export interface View {
  scale: number;
  dpr: number;
}

const facing = new Map<number, number>();

function faceAngle(e: Entity, byId: Map<number, Entity>): number {
  const prev = facing.get(e.id) ?? 0;
  const t = byId.get(e.tid);
  const goal = t ? (e.side === 'p' ? Math.atan2(t.x - e.x, e.y - t.y) : Math.atan2(e.x - t.x, t.y - e.y)) : 0;
  const diff = Math.atan2(Math.sin(goal - prev), Math.cos(goal - prev));
  const next = prev + diff * (t ? 0.25 : 0.06);
  facing.set(e.id, next);
  return next;
}

export function render(c: Ctx, s: State, view: View, ptr: Pointer | null, clock: number): void {
  c.setTransform(view.scale * view.dpr, 0, 0, view.scale * view.dpr, 0, 0);
  c.clearRect(0, 0, COLS, ROWS);
  drawField(c, clock, s);
  const selUid = s.sel !== null ? s.hand[s.sel] : undefined;
  const selInst = selUid !== undefined ? cardOf(s, selUid) : undefined;
  const sel = selInst ? CARDS[selInst.key] : null;
  if (sel?.kind === 'troop') {
    c.fillStyle = 'rgba(120,10,30,.22)';
    c.fillRect(0, 0, COLS, DEPLOY_MIN_Y);
    c.setLineDash([0.4, 0.3]);
    line(c, 0, DEPLOY_MIN_Y, COLS, DEPLOY_MIN_Y, 'rgba(255,255,255,.7)', 0.06);
    c.setLineDash([]);
  }
  const list = s.ents
    .filter((e) => e.hp > 0)
    .sort((a, b) => Number(!!UNITS[a.u].air) - Number(!!UNITS[b.u].air) || a.y - b.y);
  const byId = new Map(s.ents.map((e) => [e.id, e]));
  if (facing.size > s.ents.length * 2 + 50) for (const id of facing.keys()) if (!byId.has(id)) facing.delete(id);
  for (const e of list) {
    const healR = UNITS[e.u].healR;
    if (healR) circ(c, e.x, e.y, healR, `rgba(${e.side === 'p' ? '120,255,150' : '150,90,200'},${0.08 + Math.sin(clock * 4) * 0.025})`);
  }
  for (const e of list) {
    drawUnit(c, e.u, e.x, e.y, clock, e, UNITS[e.u].building ? 0 : faceAngle(e, byId));
    const r = UNITS[e.u].r;
    const yy = e.y - (UNITS[e.u].air ? 0.35 : 0);
    if (e.frz > 0) circ(c, e.x, yy, r + 0.08, 'rgba(170,225,255,.55)');
    if (e.rg) circ(c, e.x, yy, r + 0.1, `rgba(255,70,160,${0.25 + Math.sin(clock * 12) * 0.1})`);
    if (e.fl > 0) circ(c, e.x, yy, r, `rgba(255,255,255,${e.fl * 4})`);
  }
  for (const p of s.proj) drawProjectile(c, p);
  for (const d of s.del) {
    const card = CARDS[d.key];
    if (card.kind !== 'spell') continue;
    const q = Math.min(1, (s.time - d.st) / (d.at - d.st));
    const x = d.x + 4 * (1 - q);
    const y = d.y - 9 * (1 - q);
    circ(c, d.x, d.y, card.radius * q, 'rgba(255,90,30,.12)');
    circ(c, x + 0.5 * (1 - q), y - 0.8, 0.45, 'rgba(255,150,50,.5)');
    circ(c, x, y, 0.4, '#6b3b22');
    circ(c, x - 0.1, y - 0.1, 0.18, '#ffb347');
  }
  for (const e of list) if (isTower(e.u) || e.hp < e.max) drawBar(c, e);
  for (const f of s.fx) drawFx(c, f);
  if (s.phase === 'between' && !s.paused) {
    outlinedText(c, `L'assaut commence dans ${Math.ceil(s.bt)} s`, COLS / 2, 11.6, 1, '#fff', OUTLINE);
  }
  if (sel && ptr?.inside && canAct(s)) {
    const ok = !!selInst && s.mana >= cardCost(s, selInst.key);
    if (sel.kind === 'spell') {
      c.beginPath();
      c.arc(ptr.x, ptr.y, sel.radius, 0, Math.PI * 2);
      c.fillStyle = sel.effect === 'heal' ? 'rgba(120,255,150,.25)' : sel.effect === 'bolt' ? 'rgba(255,240,120,.22)' : sel.freeze ? 'rgba(150,210,255,.28)' : 'rgba(255,120,40,.25)';
      c.fill();
      c.setLineDash([0.3, 0.25]);
      c.strokeStyle = ok ? '#fff' : '#ff6b6b';
      c.lineWidth = 0.07;
      c.stroke();
      c.setLineDash([]);
    } else {
      const p = deployPos(ptr.x, ptr.y);
      const u = UNITS[sel.unit];
      if (u.rng > 2) {
        c.beginPath();
        c.arc(p.x, p.y, u.rng + u.r, 0, Math.PI * 2);
        c.strokeStyle = 'rgba(255,255,255,.5)';
        c.lineWidth = 0.06;
        c.stroke();
      }
      c.globalAlpha = ok ? 0.6 : 0.3;
      const n = sel.count >= 3 && hasRelic(s, 'banner') ? ((sel.count + 1) as 4 | 5) : sel.count;
      for (const [ox, oy] of FORMATIONS[n]) drawUnit(c, sel.unit, p.x + ox, p.y + oy, clock, null);
      c.globalAlpha = 1;
    }
  }
}

function drawProjectile(c: Ctx, p: Projectile): void {
  const a = Math.atan2(p.ty - p.y, p.tx - p.x);
  const cx = Math.cos(a);
  const sy = Math.sin(a);
  if (p.k === 'mage') {
    circ(c, p.x, p.y, 0.3, 'rgba(255,140,40,.4)');
    circ(c, p.x, p.y, 0.16, '#ffcf3a');
  } else if (p.k === 'bombardier') {
    circ(c, p.x, p.y, 0.17, '#2a2a2e');
    circ(c, p.x + 0.08, p.y - 0.12, 0.05, '#ffcf3a');
  } else if (p.k === 'mortier') {
    circ(c, p.x, p.y, 0.22, '#33343c');
    circ(c, p.x - 0.06, p.y - 0.06, 0.07, 'rgba(182,255,74,.8)');
  } else if (p.k === 'cracheur' || p.k === 'chaman') {
    circ(c, p.x, p.y, 0.2, 'rgba(182,255,74,.4)');
    circ(c, p.x, p.y, 0.1, SHADOW_EYE);
  } else {
    const l = p.k === 'baliste' ? 0.9 : 0.5;
    line(c, p.x - cx * l, p.y - sy * l, p.x, p.y, isTower(p.k) ? '#ffe27a' : '#4a2f17', p.k === 'baliste' ? 0.12 : 0.07);
  }
}

function drawBar(c: Ctx, e: Entity): void {
  const u = UNITS[e.u];
  const tower = isTower(e.u);
  const w = tower ? 2.4 : Math.max(0.9, u.r * 1.7);
  const y = e.y - u.r - (u.air ? 0.75 : 0.4) - (tower ? 0.1 : 0);
  c.fillStyle = 'rgba(0,0,0,.55)';
  c.fillRect(e.x - w / 2 - 0.05, y - 0.05, w + 0.1, 0.28);
  c.fillStyle = e.side === 'p' ? GOLD : SHADOW_EYE;
  c.fillRect(e.x - w / 2, y, w * Math.max(0, e.hp / e.max), 0.18);
}

function drawFx(c: Ctx, f: Fx): void {
  const q = f.t / f.d;
  switch (f.k) {
    case 'puff':
      for (let i = 0; i < 5; i++) {
        const a = i * 1.256;
        circ(c, f.x + Math.cos(a) * f.r * q, f.y + Math.sin(a) * f.r * q, f.r * 0.45 * (1 - q) + 0.05, `rgba(${f.c},${0.7 * (1 - q)})`);
      }
      break;
    case 'boom':
      circ(c, f.x, f.y, f.r * (0.4 + 0.6 * q), `rgba(${f.c},${0.45 * (1 - q)})`);
      break;
    case 'ice':
      circ(c, f.x, f.y, f.r * (0.5 + 0.5 * q), `rgba(170,225,255,${0.5 * (1 - q)})`);
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047;
        line(c, f.x, f.y, f.x + Math.cos(a) * f.r * q, f.y + Math.sin(a) * f.r * q, `rgba(255,255,255,${1 - q})`, 0.08);
      }
      break;
    case 'heal':
      circ(c, f.x, f.y, f.r * (0.5 + 0.5 * q), `rgba(${f.c},${0.4 * (1 - q)})`);
      for (let i = 0; i < 8; i++) {
        const a = i * 0.785;
        const rr = f.r * 0.6 * (0.4 + (i % 3) * 0.25);
        outlinedText(c, '+', f.x + Math.cos(a) * rr, f.y + Math.sin(a) * rr - q * 1.2, 0.7, `rgba(255,255,255,${1 - q})`, `rgba(30,110,50,${1 - q})`);
      }
      break;
    case 'bolt': {
      c.globalAlpha = 1 - q;
      let px = f.x + 0.6;
      let py = 0;
      for (let i = 1; i <= 6; i++) {
        const ny = (f.y * i) / 6;
        const nx = f.x + (i === 6 ? 0 : Math.sin(i * 7.3 + f.x) * 0.5);
        line(c, px, py, nx, ny, '#fff6a8', 0.16);
        line(c, px, py, nx, ny, '#ffffff', 0.06);
        px = nx;
        py = ny;
      }
      circ(c, f.x, f.y, 0.6 * (1 - q) + 0.2, 'rgba(255,240,150,.6)');
      c.globalAlpha = 1;
      break;
    }
    case 'ban':
      c.globalAlpha = Math.min(1, (1 - q) * 3);
      {
        const [head, sub] = f.txt.split(' · ');
        outlinedText(c, head ?? f.txt, COLS / 2, 9.5, 2.4, GOLD, OUTLINE);
        if (sub) outlinedText(c, sub, COLS / 2, 11.3, 1.3, '#fff', OUTLINE);
      }
      c.globalAlpha = 1;
      break;
    case 'txt':
      c.globalAlpha = 1 - q;
      outlinedText(c, f.txt, Math.max(3, Math.min(COLS - 3, f.x)), f.y - q * 1.2, 0.8, '#fff', OUTLINE);
      c.globalAlpha = 1;
      break;
  }
}
